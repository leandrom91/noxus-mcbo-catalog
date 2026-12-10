import type { ReactNode } from "react";

type BadgeVariant = "neutral" | "accent" | "dark" | "error";

export interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-[#343434] text-[var(--text-primary)] border border-[#454545]",
  accent: "bg-[var(--brand-accent)] text-[#F2F2F2]",
  dark: "bg-[#101010]/90 text-[#F2F2F2] border border-[#343434]",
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
