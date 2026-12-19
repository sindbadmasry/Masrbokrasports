import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";

export const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex",
  display: "swap",
});

export const fontVariables = `${cairo.variable} ${ibmPlexArabic.variable}`;

export function fontVar(font: "cairo" | "ibm_plex") {
  return font === "ibm_plex" ? "var(--font-ibm-plex)" : "var(--font-cairo)";
}
