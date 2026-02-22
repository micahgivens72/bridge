"use client";

import { cn } from "@/lib/utils";

export function LabelTag({
  children,
  color,
  className,
}: {
  children: React.ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-sans text-[10px] font-semibold uppercase tracking-[0.08em] inline-block",
        className
      )}
      style={{ color: color || "var(--muted-foreground)" }}
    >
      {children}
    </span>
  );
}
