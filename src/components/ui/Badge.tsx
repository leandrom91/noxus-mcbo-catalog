import type { ReactNode } from "react";

type BadgeVariant = "neutral" | "accent" | "dark" | "error";

export interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
  accent: "bg-[var(--brand-accent)]/15 text-[#8A6D33] border border-[var(--brand-accent)]/40",
  dark: "bg-[var(--brand-primary)] text-white",
  error: "bg-[var(--status-error)] text-white",
};

export function Badge({ variant = "neutral", className = "", children }: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider",
        BADGE_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
