import { describe, it, expect } from "vitest";
import { tokenizeSentences } from "../sentences";

describe("tokenizeSentences", () => {
  it("returns empty array for empty string", () => {
    expect(tokenizeSentences("")).toEqual([]);
  });

  it("returns empty array for whitespace-only string", () => {
    expect(tokenizeSentences("   \n\t  ")).toEqual([]);
  });

  it("handles single sentence", () => {
    const result = tokenizeSentences("Hello world.");
    expect(result).toHaveLength(1);
    expect(result[0].text).toBe("Hello world.");
    expect(result[0].index).toBe(0);
  });

  it("splits simple sentences on periods", () => {
    const result = tokenizeSentences(
      "The project is on track. We are pivoting to a new strategy."
    );
    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result[0].text).toContain("The project is on track.");
    expect(result[result.length - 1].text).toContain("pivoting");
  });

  it("handles question marks and exclamation marks", () => {
    const result = tokenizeSentences(
      "What is happening? This is great! The end."
    );
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("handles paragraphs separated by blank lines", () => {
    const result = tokenizeSentences(
      "First paragraph here.\n\nSecond paragraph here."
    );
    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result[0].text).toContain("First");
    expect(result[1].text).toContain("Second");
  });

  it("assigns correct start and end positions", () => {
    const text = "Hello. World.";
    const result = tokenizeSentences(text);
    for (const sentence of result) {
      expect(sentence.start).toBeGreaterThanOrEqual(0);
      expect(sentence.end).toBeGreaterThan(sentence.start);
      expect(sentence.end).toBeLessThanOrEqual(text.length);
    }
  });

  it("assigns sequential indexes starting from 0", () => {
    const result = tokenizeSentences(
      "One. Two. Three."
    );
    result.forEach((sentence, i) => {
      expect(sentence.index).toBe(i);
    });
  });

  it("normalizes CRLF to LF", () => {
    const result = tokenizeSentences("Line one.\r\n\r\nLine two.");
    expect(result.length).toBeGreaterThanOrEqual(2);
    // Should not contain \r in any sentence text
    for (const sentence of result) {
      expect(sentence.text).not.toContain("\r");
    }
  });

  it("handles multiple consecutive blank lines", () => {
    const result = tokenizeSentences("First.\n\n\n\nSecond.");
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("trims sentence text", () => {
    const result = tokenizeSentences("  Hello world.  ");
    expect(result[0].text).toBe("Hello world.");
  });

  it("returns Sentence objects with correct shape", () => {
    const result = tokenizeSentences("Test sentence.");
    expect(result[0]).toEqual(
      expect.objectContaining({
        index: expect.any(Number),
        text: expect.any(String),
        start: expect.any(Number),
        end: expect.any(Number),
      })
    );
  });
});
