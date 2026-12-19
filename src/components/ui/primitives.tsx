import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type ButtonSize = "sm" | "md" | "lg";

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 select-none whitespace-nowrap",
    size === "sm" && "h-9 px-3 text-sm",
    size === "md" && "h-11 px-5 text-sm",
    size === "lg" && "h-13 px-7 text-base",
    variant === "primary" &&
      "bg-brand text-white shadow-[0_8px_24px_-8px_var(--brand)] hover:bg-brand-strong hover:-translate-y-0.5",
    variant === "secondary" && "bg-surface-3 text-fg hover:bg-white/15",
    variant === "ghost" && "text-fg hover:bg-white/8",
    variant === "outline" && "border border-line text-fg hover:border-brand hover:text-brand",
    variant === "danger" && "bg-danger text-white hover:bg-red-600",
    extra,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-line bg-surface", className)} {...props} />;
}

export function Badge({
  className,
  tone = "default",
  ...props
}: ComponentProps<"span"> & { tone?: "default" | "brand" | "accent" | "success" | "warning" | "danger" | "live" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold",
        tone === "default" && "bg-white/10 text-fg",
        tone === "brand" && "bg-brand text-white",
        tone === "accent" && "bg-accent text-black",
        tone === "success" && "bg-success/20 text-green-300",
        tone === "warning" && "bg-warning/20 text-amber-300",
        tone === "danger" && "bg-danger/20 text-red-300",
        tone === "live" && "bg-live text-white",
        className,
      )}
      {...props}
    />
  );
}

export function SectionHeader({
  title,
  action,
  eyebrow,
  className,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>}
        <h2 className="flex items-center gap-3 text-2xl font-black sm:text-3xl">
          <span aria-hidden className="h-7 w-1.5 rounded-full bg-brand" />
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function PageHero({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-broadcast">
      <div aria-hidden className="absolute inset-0 opacity-30 [background:repeating-linear-gradient(115deg,transparent_0_40px,rgb(255_255_255/0.02)_40px_80px)]" />
      <div className="container-site relative py-12 sm:py-16">
        <h1 className="text-3xl font-black sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function EmptyState({ title, text, icon }: { title: string; text?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/50 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <p className="font-bold">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-surface-2", className)} />;
}

export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-2 w-2 rounded-full bg-live animate-pulse-live", className)} />;
}
