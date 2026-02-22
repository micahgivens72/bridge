import { describe, it, expect } from "vitest";
import { calculateDeadline } from "../urgency";

describe("calculateDeadline", () => {
  const baseDate = new Date("2025-01-15T10:00:00.000Z");

  it('returns 2 hours ahead for "now"', () => {
    const result = calculateDeadline("now", baseDate);
    expect(result).toBe("2025-01-15T12:00:00.000Z");
  });

  it('returns 8 hours ahead for "today"', () => {
    const result = calculateDeadline("today", baseDate);
    expect(result).toBe("2025-01-15T18:00:00.000Z");
  });

  it('returns 24 hours ahead for "tomorrow"', () => {
    const result = calculateDeadline("tomorrow", baseDate);
    expect(result).toBe("2025-01-16T10:00:00.000Z");
  });

  it('returns null for "none"', () => {
    const result = calculateDeadline("none", baseDate);
    expect(result).toBeNull();
  });

  it("returns an ISO string", () => {
    const result = calculateDeadline("now", baseDate);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("uses current time when no base date provided", () => {
    const before = Date.now();
    const result = calculateDeadline("now");
    const after = Date.now();

    expect(result).not.toBeNull();
    const deadline = new Date(result!).getTime();
    // Should be ~2 hours from now (7200000ms)
    expect(deadline).toBeGreaterThanOrEqual(before + 2 * 60 * 60 * 1000);
    expect(deadline).toBeLessThanOrEqual(after + 2 * 60 * 60 * 1000);
  });
});
