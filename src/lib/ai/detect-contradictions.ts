import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { extractJson } from "./analyze-document";
import type { ContradictionItem } from "@/lib/db/types";

// ─── Response Schema ───────────────────────────────────

const contradictionSchema = z.object({
  doc_excerpt: z.string(),
  expert_says: z.string(),
  explanation: z.string(),
});

const contradictionResponseSchema = z.object({
  contradictions: z.array(contradictionSchema),
});

// ─── Input Types ───────────────────────────────────────

interface DetectContradictionsInput {
  documentText: string;
  questionText: string;
  responseText: string;
  predraftText: string | null;
}

// ─── Main Function ─────────────────────────────────────

export async function detectContradictions(
  input: DetectContradictionsInput
): Promise<ContradictionItem[]> {
  const client = new Anthropic();

  const prompt = buildPrompt(input);

  const message = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }],
    system: SYSTEM_PROMPT,
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from Claude");
  }

  const jsonStr = extractJson(textBlock.text);
  const parsed = JSON.parse(jsonStr);
  const result = contradictionResponseSchema.parse(parsed);
  return result.contradictions;
}

// ─── Prompt Building ───────────────────────────────────

const SYSTEM_PROMPT = `You are a contradiction detector for Bridge, an AI-mediated context transfer tool. Your job is to compare an expert's answer against the original document and identify genuine factual contradictions.

Rules:
- Only flag FACTUAL contradictions where the expert directly disagrees with what the document states
- Do NOT flag: additional context the expert provides, differences in interpretation, clarifications, or corrections of the document (the expert may be right and the document wrong)
- Be conservative — false positives are worse than misses
- Return an empty array if there are no contradictions

You always respond with valid JSON matching the requested schema. No markdown, no explanation — just the JSON object.`;

export function buildPrompt(input: DetectContradictionsInput): string {
  const parts: string[] = [];

  parts.push("## Document\n");
  parts.push(input.documentText);
  parts.push("\n\n## Question\n");
  parts.push(input.questionText);

  if (input.predraftText) {
    parts.push("\n\n## Pre-drafted answer\n");
    parts.push(input.predraftText);
  }

  parts.push("\n\n## Expert's response\n");
  parts.push(input.responseText);

  parts.push(`\n\n## Instructions

Compare the expert's response against the document. Identify any genuine factual contradictions where the expert's answer directly disagrees with a specific claim in the document.

Return a JSON object with this exact structure:

{
  "contradictions": [
    {
      "doc_excerpt": "The specific text from the document that is contradicted",
      "expert_says": "What the expert said that contradicts the document",
      "explanation": "Brief explanation of the contradiction"
    }
  ]
}

If there are no contradictions, return: { "contradictions": [] }

Return ONLY the JSON object. No markdown code blocks, no explanation.`);

  return parts.join("\n");
}
