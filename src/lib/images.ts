import { publicEnv } from "@/lib/env";

/** True when next/image may optimize the URL (our storage, local files, YouTube thumbs). */
export function isOptimizable(src: string | null | undefined): boolean {
  if (!src) return false;
  if (src.endsWith(".svg")) return false;
  if (src.startsWith("/")) return true;
  try {
    const u = new URL(src);
    const supa = new URL(publicEnv.supabaseUrl || "http://127.0.0.1:54321");
    return (u.host === supa.host && u.pathname.startsWith("/storage/v1/object/public/")) || u.host === "i.ytimg.com";
  } catch {
    return false;
  }
}
