/**
 * Database security tests against a running Supabase (local: `npm run db:start`).
 * Run with: npm run test:integration   (skipped unless SUPABASE_INTEGRATION=1)
 *
 * Every test talks to Postgres through the real API with the anon key or a signed-in
 * user's JWT, so Row Level Security, grants and triggers are exercised exactly as in production.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { randomUUID } from "node:crypto";

config({ path: ".env.local" });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const enabled = process.env.SUPABASE_INTEGRATION === "1" && !!URL && !!ANON && !!SERVICE;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

const suite = enabled ? describe : describe.skip;

suite("RLS, RBAC and integrity (integration)", () => {
  const service = enabled ? createClient(URL, SERVICE, opts) : (null as unknown as SupabaseClient);
  const anon = enabled ? createClient(URL, ANON, opts) : (null as unknown as SupabaseClient);
  const created: string[] = [];
  const tag = randomUUID().slice(0, 8);
  let editor: SupabaseClient;
  let admin: SupabaseClient;
  let adminId: string;
  let editorId: string;

  async function makeUser(role: string) {
    const email = `it-${role}-${tag}@example.com`;
    const password = `It-${randomUUID()}`;
    const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    created.push(data.user.id);
    await service.from("profiles").update({ role_key: role, is_active: true }).eq("id", data.user.id);
    const client = createClient(URL, ANON, opts);
    const { error: e2 } = await client.auth.signInWithPassword({ email, password });
    if (e2) throw e2;
    return { client, id: data.user.id };
  }

  beforeAll(async () => {
    ({ client: editor, id: editorId } = await makeUser("news_editor"));
    ({ client: admin, id: adminId } = await makeUser("super_admin"));
  });

  afterAll(async () => {
    await service.from("news").delete().like("slug", `it-${tag}%`);
    for (const id of created) await service.auth.admin.deleteUser(id);
  });

  describe("anonymous visitors", () => {
    it("can read published content", async () => {
      const { data, error } = await anon.from("news").select("id, status, published_at").limit(50);
      expect(error).toBeNull();
      expect(data!.length).toBeGreaterThan(0);
      for (const n of data!) {
        expect(n.status).toBe("published");
        expect(new Date(n.published_at!).getTime()).toBeLessThanOrEqual(Date.now());
      }
    });

    it("cannot see drafts or scheduled articles", async () => {
      const { data } = await anon.from("news").select("id").in("status", ["draft", "archived"]);
      expect(data).toEqual([]);
    });

    it("cannot write content or settings", async () => {
      const ins = await anon.from("news").insert({ slug: `it-${tag}-anon`, title_ar: "x" });
      expect(ins.error).not.toBeNull();
      const upd = await anon.from("site_settings").update({ value: { name_ar: "hacked" } }).eq("key", "identity").select();
      expect(upd.data ?? []).toEqual([]);
      const del = await anon.from("matches").delete().neq("id", "00000000-0000-0000-0000-000000000000").select();
      expect(del.data ?? []).toEqual([]);
    });

    it("cannot read private data", async () => {
      for (const table of ["contact_messages", "subscribers", "academy_applications", "audit_logs", "profiles", "poll_votes", "rate_limits"]) {
        const { data } = await anon.from(table).select("*").limit(1);
        expect(data ?? [], table).toEqual([]);
      }
      const pending = await anon.from("comments").select("id").neq("status", "approved");
      expect(pending.data).toEqual([]);
    });

    it("cannot call privileged functions", async () => {
      expect((await anon.rpc("cast_vote", { p_poll_id: randomUUID(), p_option_id: randomUUID(), p_voter_hash: "x" })).error).not.toBeNull();
      expect((await anon.rpc("check_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 1 })).error).not.toBeNull();
      expect((await anon.rpc("purge_demo_data")).error).not.toBeNull();
    });

    it("cannot self-register an account", async () => {
      const client = createClient(URL, ANON, opts);
      const { data, error } = await client.auth.signUp({ email: `it-signup-${tag}@example.com`, password: `It-${randomUUID()}` });
      if (data.user) created.push(data.user.id);
      expect(error).not.toBeNull();
    });

    it("cannot upload files", async () => {
      const { error } = await anon.storage.from("media").upload(`it/${tag}.png`, new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" }));
      expect(error).not.toBeNull();
    });
  });

  describe("role-based access", () => {
    it("news editor can create and read drafts", async () => {
      const { data, error } = await editor.from("news").insert({ slug: `it-${tag}-draft`, title_ar: "مسودة", status: "draft" }).select("id").single();
      expect(error).toBeNull();
      const read = await editor.from("news").select("id").eq("id", data!.id);
      expect(read.data).toHaveLength(1);
      const asAnon = await anon.from("news").select("id").eq("id", data!.id);
      expect(asAnon.data).toEqual([]);
    });

    it("news editor cannot manage matches, players, settings or users", async () => {
      const m = await editor.from("matches").update({ venue: "x" }).neq("id", "00000000-0000-0000-0000-000000000000").select("id");
      expect(m.data ?? []).toEqual([]);
      const p = await editor.from("players").insert({ slug: `it-${tag}-p`, full_name_ar: "x", full_name_en: "x", position: "FW" });
      expect(p.error).not.toBeNull();
      const s = await editor.from("site_settings").upsert({ key: "identity", value: {} }).select();
      expect(s.error).not.toBeNull();
      const lineup = await editor.rpc("replace_match_lineup", { p_match_id: randomUUID(), p_team_id: randomUUID(), p_rows: [] });
      expect(lineup.error).not.toBeNull();
      const roles = await editor.from("role_permissions").insert({ role_key: "news_editor", permission_key: "users.manage" });
      expect(roles.error).not.toBeNull();
    });

    it("users cannot change their own role", async () => {
      const own = await editor.from("profiles").update({ role_key: "super_admin" }).eq("id", editorId).select();
      // Either RLS hides the row (no users.manage) or the guard trigger raises.
      expect(own.error !== null || (own.data ?? []).length === 0).toBe(true);
      const selfAdmin = await admin.from("profiles").update({ is_active: false }).eq("id", adminId).select();
      expect(selfAdmin.error?.message).toMatch(/own role or status/i);
    });

    it("super admin permissions cannot be removed, other roles can be edited", async () => {
      const lock = await admin.from("role_permissions").delete().match({ role_key: "super_admin", permission_key: "users.manage" });
      expect(lock.error?.message).toMatch(/super admin role/i);
      const { count } = await service.from("role_permissions").select("*", { count: "exact", head: true }).eq("role_key", "super_admin");
      const { count: all } = await service.from("permissions").select("*", { count: "exact", head: true });
      expect(count).toBe(all);

      const grant = await admin.from("role_permissions").insert({ role_key: "news_editor", permission_key: "media.manage" });
      expect(grant.error).toBeNull();
      const revoke = await admin.from("role_permissions").delete().match({ role_key: "news_editor", permission_key: "media.manage" });
      expect(revoke.error).toBeNull();
    });

    it("permissions are reported per role", async () => {
      const { data } = await editor.rpc("my_permissions");
      expect(data).toContain("news.manage");
      expect(data).not.toContain("matches.manage");
      const { data: adminPerms } = await admin.rpc("my_permissions");
      expect(adminPerms).toContain("users.manage");
    });

    it("deactivated accounts lose all permissions immediately", async () => {
      await service.from("profiles").update({ is_active: false }).eq("id", editorId);
      const { data } = await editor.rpc("my_permissions");
      expect(data ?? []).toEqual([]);
      const ins = await editor.from("news").insert({ slug: `it-${tag}-inactive`, title_ar: "x" });
      expect(ins.error).not.toBeNull();
      await service.from("profiles").update({ is_active: true }).eq("id", editorId);
    });
  });

  describe("integrity", () => {
    it("audits API changes with the acting user", async () => {
      const { data } = await editor.from("news").insert({ slug: `it-${tag}-audit`, title_ar: "تدقيق" }).select("id").single();
      const { data: log } = await service.from("audit_logs").select("actor_id, action, entity").eq("entity_id", data!.id);
      expect(log).toEqual(expect.arrayContaining([expect.objectContaining({ actor_id: editorId, action: "insert", entity: "news" })]));
    });

    it("rejects invalid data via constraints", async () => {
      const bad = await admin.from("news").insert({ slug: "Not A Slug", title_ar: "x" });
      expect(bad.error?.code).toBe("23514");
      const { data: m } = await service.from("matches").select("home_team_id").limit(1).single();
      const same = await admin.from("matches").insert({ slug: `it-${tag}-m`, competition_id: randomUUID(), home_team_id: m!.home_team_id, away_team_id: m!.home_team_id, kickoff_at: new Date().toISOString() });
      expect(same.error).not.toBeNull();
    });

    it("counts one vote per voter fingerprint", async () => {
      const { data: poll } = await service.from("polls").select("id, poll_options(id)").eq("is_active", true).limit(1).single();
      const option = (poll!.poll_options as { id: string }[])[0].id;
      const voter = `it-${tag}-voter`;
      const first = await service.rpc("cast_vote", { p_poll_id: poll!.id, p_option_id: option, p_voter_hash: voter });
      const second = await service.rpc("cast_vote", { p_poll_id: poll!.id, p_option_id: option, p_voter_hash: voter });
      expect(first.data).toBe("ok");
      expect(second.data).toBe("already_voted");
      const wrong = await service.rpc("cast_vote", { p_poll_id: poll!.id, p_option_id: randomUUID(), p_voter_hash: `${voter}-2` });
      expect(wrong.data).toBe("invalid_option");
      await service.from("poll_votes").delete().like("voter_hash", `it-${tag}%`);
    });

    it("rate limits within a window", async () => {
      const key = `it-${tag}-rl`;
      const results = [];
      for (let i = 0; i < 4; i++) results.push((await service.rpc("check_rate_limit", { p_key: key, p_max: 3, p_window_seconds: 60 })).data);
      expect(results).toEqual([true, true, true, false]);
      await service.from("rate_limits").delete().eq("key", key);
    });

    it("keeps at most one current season", async () => {
      const { data } = await anon.from("seasons").select("id").eq("is_current", true);
      expect(data!.length).toBeLessThanOrEqual(1);
    });
  });
});
