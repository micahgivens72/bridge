import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { ExpertNotificationEmail } from "../expert-notification";

describe("ExpertNotificationEmail", () => {
  const defaultProps = {
    confusionSummary: "The sender is confused about the Q3 budget allocation.",
    stakesSummary: "Incorrect allocation could delay the project by weeks.",
    questionCount: 5,
    urgencyLevel: "today" as const,
    urgencyDeadline: "2025-06-15T18:00:00Z",
    respondUrl: "http://localhost:3000/respond/test-token-123",
  };

  it("renders confusion summary", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} />
    );
    expect(container.textContent).toContain(
      "confused about the Q3 budget allocation"
    );
  });

  it("renders stakes summary", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} />
    );
    expect(container.textContent).toContain(
      "Incorrect allocation could delay"
    );
  });

  it("renders question count", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} />
    );
    expect(container.textContent).toContain("5 questions");
  });

  it("renders singular question text for single question", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} questionCount={1} />
    );
    expect(container.textContent).toContain("1 question");
  });

  it("renders urgency label", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} />
    );
    expect(container.textContent).toContain("Needed today");
  });

  it("renders respond URL in CTA button", () => {
    const { container } = render(
      <ExpertNotificationEmail {...defaultProps} />
    );
    const link = container.querySelector('a[href*="respond"]');
    expect(link).not.toBeNull();
    expect(link?.getAttribute("href")).toBe(
      "http://localhost:3000/respond/test-token-123"
    );
  });
});
