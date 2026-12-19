import { AppImage } from "./app-image";
import { cn, initials } from "@/lib/utils";

export function TeamCrest({
  name,
  logoUrl,
  shortName,
  size = 48,
  className,
}: {
  name: string;
  logoUrl?: string | null;
  shortName?: string | null;
  size?: number;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <AppImage
        src={logoUrl}
        alt={name}
        width={size}
        height={size}
        className={cn("shrink-0 object-contain", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white/15 bg-gradient-to-br from-surface-3 to-surface font-black text-fg",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, size / 3.2) }}
    >
      {(shortName || initials(name)).slice(0, 3)}
    </span>
  );
}
