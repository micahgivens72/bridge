"use client";

export function TypingIndicator({ color = "var(--primary)", className }: { color?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[3px] ml-1 align-middle ${className ?? ""}`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1 h-1 rounded-full"
          style={{
            background: color,
            animation: `pulse-dot 1s ease ${i * 0.15}s infinite`,
          }}
        />
      ))}
    </span>
  );
}
