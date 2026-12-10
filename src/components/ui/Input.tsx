import type { InputHTMLAttributes, ReactNode } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
}

export function Input({
  leadingIcon,
  trailingAction,
  className = "",
  ...props
}: InputProps) {
  return (
    <div className="relative flex w-full items-center">
      {leadingIcon ? (
        <span className="pointer-events-none absolute left-3.5 flex items-center text-[var(--text-secondary)]">
          {leadingIcon}
        </span>
      ) : null}
      <input
        className={[
          "h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-sm text-[var(--text-primary)]",
          "placeholder:text-[var(--text-secondary)]/80 transition-all duration-200",
          "focus:border-[var(--brand-primary)] focus:bg-[var(--bg-surface)] focus:outline-none",
          leadingIcon ? "pl-10" : "pl-3.5",
          trailingAction ? "pr-10" : "pr-3.5",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      {trailingAction ? (
        <span className="absolute right-2 flex items-center">{trailingAction}</span>
      ) : null}
    </div>
  );
}
