import { describe, it, expect } from "vitest";
import { buildPrompt, extractJson } from "../analyze-document";

describe("extractJson", () => {
  it("extracts JSON from markdown code block", () => {
    const input = '```json\n{"key": "value"}\n```';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("extracts JSON from code block without language tag", () => {
    const input = '```\n{"key": "value"}\n```';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("extracts raw JSON object", () => {
    const input = '{"key": "value"}';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("extracts JSON with surrounding text", () => {
    const input = 'Here is the result: {"key": "value"} done.';
    expect(extractJson(input)).toBe('{"key": "value"}');
  });

  it("handles nested JSON objects", () => {
    const input = '{"outer": {"inner": "value"}}';
    const result = extractJson(input);
    expect(JSON.parse(result)).toEqual({ outer: { inner: "value" } });
  });

  it("returns trimmed text when no JSON pattern found", () => {
    const input = "  no json here  ";
    expect(extractJson(input)).toBe("no json here");
  });

  it("prefers code block extraction over raw JSON", () => {
    const input = '```json\n{"from": "block"}\n```\n\n{"from": "raw"}';
    expect(extractJson(input)).toBe('{"from": "block"}');
  });
});

describe("buildPrompt", () => {
  it("builds prompt for document mode with highlights", () => {
    const prompt = buildPrompt({
      documentText: "The project is pivoting to a new strategy.",
      sentences: [
        { index: 0, text: "The project is pivoting to a new strategy.", start: 0, end: 43 },
      ],
      highlightedRanges: [
        { sentenceIndex: 0, text: "The project is pivoting to a new strategy." },
      ],
      freeformText: null,
      documentType: "paste",
      expertEmail: "expert@test.com",
    });

    expect(prompt).toContain("## Document");
    expect(prompt).toContain("The project is pivoting to a new strategy.");
    expect(prompt).toContain("## Sentences the sender highlighted as confusing");
    expect(prompt).toContain("[Sentence 0]");
    expect(prompt).toContain("expert@test.com");
  });

  it("builds prompt for freeform mode", () => {
    const prompt = buildPrompt({
      documentText: null,
      sentences: null,
      highlightedRanges: null,
      freeformText: "I don't understand the new pricing model.",
      documentType: "freeform",
      expertEmail: null,
    });

    expect(prompt).toContain("## Situation");
    expect(prompt).toContain("I don't understand the new pricing model.");
    expect(prompt).not.toContain("## Document");
    expect(prompt).not.toContain("## Expert");
  });

  it("omits expert section when no email provided", () => {
    const prompt = buildPrompt({
      documentText: "Some document text.",
      sentences: null,
      highlightedRanges: null,
      freeformText: null,
      documentType: "paste",
      expertEmail: null,
    });

    expect(prompt).not.toContain("## Expert");
  });

  it("omits highlighted section when no ranges provided", () => {
    const prompt = buildPrompt({
      documentText: "Some document text.",
      sentences: null,
      highlightedRanges: [],
      freeformText: null,
      documentType: "pdf",
      expertEmail: null,
    });

    expect(prompt).not.toContain("## Sentences the sender highlighted");
  });

  it("includes multiple highlighted ranges", () => {
    const prompt = buildPrompt({
      documentText: "Sentence one. Sentence two. Sentence three.",
      sentences: null,
      highlightedRanges: [
        { sentenceIndex: 0, text: "Sentence one." },
        { sentenceIndex: 2, text: "Sentence three." },
      ],
      freeformText: null,
      documentType: "docx",
      expertEmail: null,
    });

    expect(prompt).toContain("[Sentence 0]");
    expect(prompt).toContain("[Sentence 2]");
    expect(prompt).toContain("Sentence one.");
    expect(prompt).toContain("Sentence three.");
  });

  it("always includes instructions section", () => {
    const prompt = buildPrompt({
      documentText: "Text.",
      sentences: null,
      highlightedRanges: null,
      freeformText: null,
      documentType: "paste",
      expertEmail: null,
    });

    expect(prompt).toContain("## Instructions");
    expect(prompt).toContain("confusion_summary");
    expect(prompt).toContain("highlight_explanations");
    expect(prompt).toContain("sections");
  });
});
