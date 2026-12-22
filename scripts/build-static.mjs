#!/usr/bin/env node
/**
 * Builds a static snapshot of the public site (for GitHub Pages or any static host).
 *
 *   NEXT_PUBLIC_BASE_PATH=/Masrbokrasports NEXT_PUBLIC_SITE_URL=https://<user>.github.io/Masrbokrasports npm run build:static
 *
 * Needs a reachable Supabase with data (local: `npm run db:start`). Steps:
 *  1. `next build` with NEXT_PUBLIC_STATIC_PREVIEW=1 (forms/search/filters are switched off and labelled)
 *  2. `next start` on a free port and crawl every public page reachable from /ar/ and /en/
 *  3. write HTML + _next/static + public/ into ./out, plus 404.html, a root redirect and .nojekyll
 *  4. verify that every local link and asset referenced by the saved pages exists in ./out
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
const port = Number(process.env.STATIC_PORT ?? 4310);
const origin = `http://127.0.0.1:${port}`;
const outDir = "out";
const env = { ...process.env, NEXT_PUBLIC_STATIC_PREVIEW: "1", NEXT_PUBLIC_BASE_PATH: base };

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: "inherit", env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (!process.argv.includes("--skip-build")) run("npx", ["next", "build"]);

// Own process group, so stopping it also stops the next-server child that npx starts.
const server = spawn("npx", ["next", "start", "-p", String(port)], { env, stdio: "ignore", detached: true });
const stop = () => {
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
};
process.on("exit", stop);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${origin}${base}/ar/`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("server did not start");
}

const SKIP = [/^\/admin/, /^\/search/, /^\/_next\//, /^\/api\//];
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

/** Root-relative URLs referenced by a page (href, src, srcset, poster, content of og tags ignored). */
function references(html) {
  const refs = new Set();
  for (const m of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) refs.add(decode(m[1]));
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g))
    for (const part of decode(m[1]).split(",")) refs.add(part.trim().split(/\s+/)[0]);
  return [...refs].filter((u) => u.startsWith("/") && !u.startsWith("//"));
}

function fileFor(pathname) {
  const rel = pathname.slice(base.length) || "/";
  return rel.endsWith("/") ? join(outDir, rel, "index.html") : join(outDir, rel);
}

function save(file, body) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
}

await waitForServer();
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const queue = [`${base}/ar/`, `${base}/en/`];
const seen = new Set(queue);
const allRefs = new Map(); // ref -> first page that used it
let pages = 0;

while (queue.length) {
  const path = queue.shift();
  const res = await fetch(`${origin}${path}`, { redirect: "manual" });
  if (res.status !== 200) {
    console.error(`✖ ${res.status} ${path}`);
    process.exitCode = 1;
    continue;
  }
  const html = await res.text();
  save(fileFor(path), html);
  pages++;
  for (const ref of references(html)) {
    if (!allRefs.has(ref)) allRefs.set(ref, path);
    const [p, q] = ref.split("?");
    if (q || !p.startsWith(`${base}/`) || SKIP.some((r) => r.test(p.slice(base.length)))) continue;
    if (!p.endsWith("/")) continue; // files (assets, feeds) are handled below
    if (!seen.has(p)) {
      seen.add(p);
      queue.push(p);
    }
  }
}

// Non-HTML routes
for (const [route, file] of [
  ["/sitemap.xml", "sitemap.xml"],
  ["/robots.txt", "robots.txt"],
  ["/manifest.webmanifest", "manifest.webmanifest"],
  ["/feed.xml", "feed.xml"],
]) {
  const res = await fetch(`${origin}${base}${route}`);
  if (res.ok) save(join(outDir, file), Buffer.from(await res.arrayBuffer()));
}

// 404 page (GitHub Pages serves /404.html for unknown paths)
const nf = await fetch(`${origin}${base}/ar/__static_not_found__/`);
save(join(outDir, "404.html"), await nf.text());

// Root: send visitors to the default language
const target = `${base}/ar/`;
save(
  join(outDir, "index.html"),
  `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${target}"><link rel="canonical" href="${target}"><title>…</title></head><body><a href="${target}">${target}</a></body></html>`,
);

cpSync(".next/static", join(outDir, "_next/static"), { recursive: true });
cpSync("public", outDir, { recursive: true });
writeFileSync(join(outDir, ".nojekyll"), "");
stop();

// Verify every local reference resolves to a file in ./out
const missing = [];
for (const [ref, page] of allRefs) {
  const p = ref.split("?")[0].split("#")[0];
  if (!p.startsWith(`${base}/`) && p !== base) {
    missing.push(`${ref}  (outside base path, on ${page})`);
    continue;
  }
  if (SKIP.some((r) => r.test(p.slice(base.length))) && !p.slice(base.length).startsWith("/_next/")) {
    missing.push(`${ref}  (server-only route, on ${page})`);
    continue;
  }
  if (!existsSync(fileFor(p))) missing.push(`${ref}  (on ${page})`);
}

console.log(`\n✔ ${pages} pages written to ./${outDir}`);
if (missing.length) {
  console.error(`✖ ${missing.length} broken references:\n  ${missing.slice(0, 40).join("\n  ")}`);
  process.exitCode = 1;
} else {
  console.log("✔ every local link and asset resolves");
}
process.exit(process.exitCode ?? 0);
