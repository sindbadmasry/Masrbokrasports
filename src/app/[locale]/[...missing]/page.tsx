import { notFound } from "next/navigation";

/** Catches unmatched URLs under a locale so they render the localized 404 inside the site layout. */
export default function Missing() {
  notFound();
}
