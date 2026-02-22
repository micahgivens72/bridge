import { describe, it, expect } from "vitest";
import { buildPrompt } from "../detect-contradictions";

describe("detect-contradictions", () => {
  describe("buildPrompt", () => {
    it("includes document text, question, and response", () => {
      const prompt = buildPrompt({
        documentText: "The project deadline is March 15.",
        questionText: "When is the deadline?",
        responseText: "The deadline is March 20.",
        predraftText: null,
      });

      expect(prompt).toContain("The project deadline is March 15.");
      expect(prompt).toContain("When is the deadline?");
      expect(prompt).toContain("The deadline is March 20.");
    });

    it("includes predraft when provided", () => {
      const prompt = buildPrompt({
        documentText: "Budget is $50,000.",
        questionText: "What is the budget?",
        responseText: "The budget is $75,000.",
        predraftText: "The budget appears to be $50,000.",
      });

      expect(prompt).toContain("## Pre-drafted answer");
      expect(prompt).toContain("The budget appears to be $50,000.");
    });

    it("omits predraft section when null", () => {
      const prompt = buildPrompt({
        documentText: "Test document.",
        questionText: "Test question?",
        responseText: "Test response.",
        predraftText: null,
      });

      expect(prompt).not.toContain("## Pre-drafted answer");
    });

    it("includes instructions section", () => {
      const prompt = buildPrompt({
        documentText: "Some doc.",
        questionText: "Some question?",
        responseText: "Some response.",
        predraftText: null,
      });

      expect(prompt).toContain("## Instructions");
      expect(prompt).toContain("contradictions");
      expect(prompt).toContain("doc_excerpt");
      expect(prompt).toContain("expert_says");
    });
  });
});
