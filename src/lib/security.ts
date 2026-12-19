import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getServiceClient } from "@/lib/supabase/service";

/** Best-effort client IP (behind Vercel / proxies). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    "0.0.0.0"
  );
}

/** One-way fingerprint of the connection (IP + UA + secret). The IP itself is never stored. */
export async function clientFingerprint(scope: string): Promise<string> {
  const h = await headers();
  const ip = await clientIp();
  const ua = h.get("user-agent") ?? "";
  const secret = process.env.FINGERPRINT_SECRET ?? "dev-secret";
  return createHash("sha256").update(`${scope}|${ip}|${ua}|${secret}`).digest("hex");
}

/**
 * Database-backed fixed-window rate limiter (works across serverless instances).
 * Returns true when the request is allowed. Fails open if the DB is unreachable
 * so a DB hiccup does not lock out every visitor; the DB constraints still apply.
 */
export async function rateLimit(action: string, max: number, windowSeconds: number): Promise<boolean> {
  const key = `${action}:${(await clientFingerprint("rl")).slice(0, 32)}`;
  const { data, error } = await getServiceClient().rpc("check_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("[rate-limit]", error.message);
    return true;
  }
  return data === true;
}

/** Very small spam heuristic for public text submissions. */
export function looksLikeSpam(text: string): boolean {
  const links = (text.match(/https?:\/\/|www\./gi) ?? []).length;
  if (links > 2) return true;
  if (/(.)\1{14,}/.test(text)) return true;
  return /\b(viagra|casino|crypto giveaway|loan offer|xxx)\b/i.test(text);
}
