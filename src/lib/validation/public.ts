import { z } from "zod";

/** Hidden field that real users never fill (bot trap). */
const honeypot = z.string().max(0).optional().or(z.literal(""));
const phone = z.string().trim().regex(/^[0-9+()\s-]{7,20}$/, "phone");
const email = z.string().trim().toLowerCase().email("email").max(200);

export const subscribeSchema = z.object({
  email,
  locale: z.enum(["ar", "en"]),
  website: honeypot,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "tooShort").max(100, "tooLong"),
  email,
  phone: z.union([z.literal(""), phone]).optional(),
  subject: z.string().trim().min(2, "tooShort").max(150, "tooLong"),
  message: z.string().trim().min(10, "tooShort").max(3000, "tooLong"),
  website: honeypot,
});

export const academyApplicationSchema = z.object({
  player_name: z.string().trim().min(3, "tooShort").max(100, "tooLong"),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "required")
    .refine((d) => {
      const year = Number(d.slice(0, 4));
      const now = new Date().getFullYear();
      return year >= now - 25 && year <= now - 4;
    }, "invalid"),
  guardian_name: z.string().trim().min(3, "tooShort").max(100, "tooLong"),
  phone,
  email: z.union([z.literal(""), email]).optional(),
  academy_group_id: z.union([z.literal(""), z.string().uuid()]).optional(),
  preferred_position: z.string().trim().max(40).optional(),
  current_club: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(1000, "tooLong").optional(),
  website: honeypot,
});

export const commentSchema = z.object({
  news_id: z.string().uuid(),
  author_name: z.string().trim().min(2, "tooShort").max(60, "tooLong"),
  body: z.string().trim().min(2, "tooShort").max(1500, "tooLong"),
  website: honeypot,
});

export const voteSchema = z.object({
  poll_id: z.string().uuid(),
  option_id: z.string().uuid(),
});

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: "rate_limited" | "invalid" | "server" | "already_voted" | "closed"; fieldErrors?: Record<string, string> };

export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
