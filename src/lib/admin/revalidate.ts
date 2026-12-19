import "server-only";
import { revalidatePath } from "next/cache";

/** Invalidate every public page (ISR) plus feeds after an admin mutation. */
export function revalidatePublicSite() {
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/feed.xml");
  revalidatePath("/manifest.webmanifest");
}
