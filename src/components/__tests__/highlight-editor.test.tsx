import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HighlightEditor } from "../highlight-editor";
import type { Sentence } from "@/lib/docs/sentences";

const mockSentences: Sentence[] = [
  { index: 0, text: "The project is on track.", start: 0, end: 24 },
  {
    index: 1,
    text: "We are pivoting to a new strategy.",
    start: 25,
    end: 58,
  },
  { index: 2, text: "The deadline is next Friday.", start: 59, end: 87 },
];

describe("HighlightEditor", () => {
  it("renders all sentences", () => {
    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set()}
        onToggleHighlight={vi.fn()}
      />
    );

    expect(
      screen.getByText("The project is on track.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("We are pivoting to a new strategy.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("The deadline is next Friday.")
    ).toBeInTheDocument();
  });

  it("calls onToggleHighlight when a sentence is clicked", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set()}
        onToggleHighlight={onToggle}
      />
    );

    await user.click(
      screen.getByText("We are pivoting to a new strategy.")
    );
    expect(onToggle).toHaveBeenCalledWith(1);
  });

  it("shows instruction text when nothing is highlighted", () => {
    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set()}
        onToggleHighlight={vi.fn()}
      />
    );

    expect(
      screen.getByText("Click sentences that confuse you")
    ).toBeInTheDocument();
  });

  it("shows highlight count when sentences are highlighted", () => {
    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set([0, 2])}
        onToggleHighlight={vi.fn()}
      />
    );

    expect(
      screen.getByText("2 sentences highlighted")
    ).toBeInTheDocument();
  });

  it("shows singular count for one highlighted sentence", () => {
    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set([1])}
        onToggleHighlight={vi.fn()}
      />
    );

    expect(
      screen.getByText("1 sentence highlighted")
    ).toBeInTheDocument();
  });

  it("shows annotation text for highlighted sentences with annotations", () => {
    const annotations = new Map([[0, "This needs more context."]]);

    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set([0])}
        onToggleHighlight={vi.fn()}
        annotations={annotations}
      />
    );

    expect(
      screen.getByText("This needs more context.")
    ).toBeInTheDocument();
  });

  it("does not show annotations for non-highlighted sentences", () => {
    const annotations = new Map([[0, "This needs more context."]]);

    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set()}
        onToggleHighlight={vi.fn()}
        annotations={annotations}
      />
    );

    expect(
      screen.queryByText("This needs more context.")
    ).not.toBeInTheDocument();
  });

  it("renders the Document label", () => {
    render(
      <HighlightEditor
        sentences={mockSentences}
        highlightedIndexes={new Set()}
        onToggleHighlight={vi.fn()}
      />
    );

    expect(screen.getByText("Document")).toBeInTheDocument();
  });
});
