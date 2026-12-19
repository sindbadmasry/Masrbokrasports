"use server";

import { cookies } from "next/headers";
import { getServiceClient } from "@/lib/supabase/service";
import { clientFingerprint, looksLikeSpam, rateLimit } from "@/lib/security";
import { sanitizePlain } from "@/lib/sanitize";
import {
  academyApplicationSchema,
  commentSchema,
  contactSchema,
  fieldErrorsOf,
  subscribeSchema,
  voteSchema,
  type ActionResult,
} from "@/lib/validation/public";

export async function subscribeAction(input: unknown): Promise<ActionResult> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid", fieldErrors: fieldErrorsOf(parsed.error) };
  if (parsed.data.website) return { ok: true }; // honeypot: silently accept
  if (!(await rateLimit("subscribe", 5, 3600))) return { ok: false, error: "rate_limited" };

  const { error } = await getServiceClient()
    .from("subscribers")
    .upsert({ email: parsed.data.email, locale: parsed.data.locale, unsubscribed_at: null }, { onConflict: "email" });
  if (error) {
    console.error("[subscribe]", error.message);
    return { ok: false, error: "server" };
  }
  return { ok: true };
}

export async function contactAction(input: unknown): Promise<ActionResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid", fieldErrors: fieldErrorsOf(parsed.error) };
  const d = parsed.data;
  if (d.website || looksLikeSpam(d.message)) return { ok: true };
  if (!(await rateLimit("contact", 3, 600))) return { ok: false, error: "rate_limited" };

  const { error } = await getServiceClient().from("contact_messages").insert({
    name: sanitizePlain(d.name),
    email: d.email,
    phone: d.phone || null,
    subject: sanitizePlain(d.subject),
    message: sanitizePlain(d.message),
  });
  if (error) {
    console.error("[contact]", error.message);
    return { ok: false, error: "server" };
  }
  return { ok: true };
}

export async function academyApplicationAction(input: unknown): Promise<ActionResult> {
  const parsed = academyApplicationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid", fieldErrors: fieldErrorsOf(parsed.error) };
  const d = parsed.data;
  if (d.website) return { ok: true };
  if (!(await rateLimit("academy", 3, 3600))) return { ok: false, error: "rate_limited" };

  const supabase = getServiceClient();
  if (d.academy_group_id) {
    const { data: group } = await supabase
      .from("academy_groups")
      .select("id, accepting_applications")
      .eq("id", d.academy_group_id)
      .is("deleted_at", null)
      .maybeSingle();
    if (!group || !group.accepting_applications) return { ok: false, error: "invalid", fieldErrors: { academy_group_id: "invalid" } };
  }
  const { error } = await supabase.from("academy_applications").insert({
    player_name: sanitizePlain(d.player_name),
    birth_date: d.birth_date,
    guardian_name: sanitizePlain(d.guardian_name),
    phone: d.phone,
    email: d.email || null,
    academy_group_id: d.academy_group_id || null,
    preferred_position: sanitizePlain(d.preferred_position) || null,
    current_club: sanitizePlain(d.current_club) || null,
    notes: sanitizePlain(d.notes) || null,
  });
  if (error) {
    console.error("[academy]", error.message);
    return { ok: false, error: "server" };
  }
  return { ok: true };
}

export async function commentAction(input: unknown): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid", fieldErrors: fieldErrorsOf(parsed.error) };
  const d = parsed.data;
  if (d.website) return { ok: true };
  if (!(await rateLimit("comment", 5, 600))) return { ok: false, error: "rate_limited" };

  const supabase = getServiceClient();
  const { data: article } = await supabase
    .from("news")
    .select("id, allow_comments")
    .eq("id", d.news_id)
    .eq("status", "published")
    .is("deleted_at", null)
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (!article || !article.allow_comments) return { ok: false, error: "closed" };

  const body = sanitizePlain(d.body);
  const { error } = await supabase.from("comments").insert({
    news_id: d.news_id,
    author_name: sanitizePlain(d.author_name),
    body,
    status: looksLikeSpam(body) ? "spam" : "pending",
    client_hash: (await clientFingerprint("comment")).slice(0, 32),
  });
  if (error) {
    console.error("[comment]", error.message);
    return { ok: false, error: "server" };
  }
  return { ok: true };
}

export async function voteAction(input: unknown): Promise<ActionResult<{ results: { option_id: string; votes: number }[] }>> {
  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (!(await rateLimit("vote", 20, 600))) return { ok: false, error: "rate_limited" };

  // Fingerprint (IP + UA) plus a long-lived cookie id: both must be new to vote again.
  const jar = await cookies();
  let voterId = jar.get("voter_id")?.value;
  if (!voterId || !/^[a-f0-9-]{36}$/.test(voterId)) {
    voterId = crypto.randomUUID();
    jar.set("voter_id", voterId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  const supabase = getServiceClient();
  const fingerprint = await clientFingerprint(`poll:${parsed.data.poll_id}`);

  // 1) cookie identity: one vote per poll per browser (marker kept for a year)
  const { data: cookieFree } = await supabase.rpc("check_rate_limit", {
    p_key: `voted:${parsed.data.poll_id}:${voterId}`,
    p_max: 1,
    p_window_seconds: 60 * 60 * 24 * 365,
  });
  if (cookieFree === false) return { ok: false, error: "already_voted" };

  // 2) connection fingerprint: unique (poll_id, voter_hash) constraint in the database
  const { data, error } = await supabase.rpc("cast_vote", {
    p_poll_id: parsed.data.poll_id,
    p_option_id: parsed.data.option_id,
    p_voter_hash: fingerprint,
  });
  if (error) {
    console.error("[vote]", error.message);
    return { ok: false, error: "server" };
  }
  if (data === "already_voted") return { ok: false, error: "already_voted" };
  if (data === "closed") return { ok: false, error: "closed" };
  if (data !== "ok") return { ok: false, error: "invalid" };
  const { data: results } = await supabase.rpc("poll_results", { p_poll_id: parsed.data.poll_id });
  return { ok: true, data: { results: (results ?? []).map((r) => ({ option_id: r.option_id, votes: Number(r.votes) })) } };
}

export async function trackViewAction(path: string | null, newsId?: string) {
  if (!(await rateLimit("view", 120, 60))) return;
  const supabase = getServiceClient();
  if (typeof path === "string" && path.startsWith("/") && path.length <= 300) {
    await supabase.rpc("track_page_view", { p_path: path.split("?")[0] });
  }
  if (newsId && /^[0-9a-f-]{36}$/.test(newsId)) {
    if (await rateLimit(`news-view:${newsId}`, 1, 1800)) {
      await supabase.rpc("increment_news_views", { p_news_id: newsId });
    }
  }
}
