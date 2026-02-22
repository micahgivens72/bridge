import type { UrgencyLevel } from "@/lib/db/types";

const URGENCY_HOURS: Record<UrgencyLevel, number | null> = {
  now: 2,
  today: 8,
  tomorrow: 24,
  none: null,
};

export function calculateDeadline(
  urgency: UrgencyLevel,
  from: Date = new Date()
): string | null {
  const hours = URGENCY_HOURS[urgency];
  if (hours == null) return null;
  return new Date(from.getTime() + hours * 60 * 60 * 1000).toISOString();
}
