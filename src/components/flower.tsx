"use client";

export function Flower({
  size = 16,
  color = "var(--primary)",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 5 5"
      style={{ imageRendering: "pixelated", flexShrink: 0 }}
    >
      <rect x={2} y={0} width={1} height={1} fill={color} />
      <rect x={0} y={2} width={1} height={1} fill={color} />
      <rect x={4} y={2} width={1} height={1} fill={color} />
      <rect x={2} y={4} width={1} height={1} fill={color} />
      <rect x={1} y={1} width={1} height={1} fill={color} opacity={0.5} />
      <rect x={3} y={1} width={1} height={1} fill={color} opacity={0.5} />
      <rect x={1} y={3} width={1} height={1} fill={color} opacity={0.5} />
      <rect x={3} y={3} width={1} height={1} fill={color} opacity={0.5} />
      <rect x={2} y={2} width={1} height={1} fill="currentColor" />
    </svg>
  );
}
