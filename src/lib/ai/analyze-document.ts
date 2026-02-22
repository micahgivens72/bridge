import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { SentenceRow, HighlightedRange } from "@/lib/db/types";

// ─── Response Schema ───────────────────────────────────

const questionSchema = z.object({
  question_text: z.string(),
  highlighted_sentence_indices: z.array(z.number()),
  predraft_text: z.string(),
  predraft_confidence: z.number().min(0).max(1),
});

const sectionSchema = z.object({
  title: z.string(),
  questions: z.array(questionSchema),
});

const analysisResponseSchema = z.object({
  confusion_summary: z.string(),
  highlight_explanations: z.array(
    z.object({
      sentenceIndex: z.number(),
      explanation: z.string(),
    })
  ),
  stakes_summary: z.string(),
  expert_reason: z.string().nullable(),
  sections: z.array(sectionSchema),
});

export type AnalysisResponse = z.infer<typeof analysisResponseSchema>;

// ─── Input Types ───────────────────────────────────────

interface AnalyzeDocumentInput {
  documentText: string | null;
  sentences: SentenceRow[] | null;
  highlightedRanges: HighlightedRange[] | null;
  freeformText: string | null;
  documentType: "paste" | "pdf" | "docx" | "freeform";
  expertEmail: string | null;
}

// ─── Main Function ─────────────────────────────────────

export async function analyzeDocument(
  input: AnalyzeDocumentInput
): Promise<AnalysisResponse> {
  const client = new Anthropic();

  const prompt = buildPrompt(input);

  const message = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
    system: SYSTEM_PROMPT,
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from Claude");
  }

  // Extract JSON from response (handle markdown code blocks)
  const jsonStr = extractJson(textBlock.text);
  const parsed = JSON.parse(jsonStr);
  return analysisResponseSchema.parse(parsed);
}

// ─── Prompt Building ───────────────────────────────────

const SYSTEM_PROMPT = `You are Bridge, an AI that mediates context transfer between people. Someone is confused about a document or situation and needs help from an expert. Your job is to:

1. Understand WHY they're confused based on what they highlighted or described
2. Generate targeted questions that will extract the specific context they need
3. Pre-draft likely answers so the expert can confirm rather than compose from scratch
4. Assess the stakes and urgency

You always respond with valid JSON matching the requested schema. No markdown, no explanation — just the JSON object.`;

export function buildPrompt(input: AnalyzeDocumentInput): string {
  const parts: string[] = [];

  if (input.documentType === "freeform") {
    parts.push("## Situation\n\nThe sender described their confusion directly:\n");
    parts.push(`"${input.freeformText}"\n`);
  } else {
    parts.push("## Document\n");
    parts.push(`${input.documentText}\n`);

    if (input.highlightedRanges && input.highlightedRanges.length > 0) {
      parts.push("\n## Sentences the sender highlighted as confusing\n");
      for (const range of input.highlightedRanges) {
        parts.push(`- [Sentence ${range.sentenceIndex}]: "${range.text}"`);
      }
      parts.push("");
    }
  }

  if (input.expertEmail) {
    parts.push(
      `\n## Expert\n\nThe sender is sending this to: ${input.expertEmail}\n`
    );
  }

  parts.push(`\n## Instructions

Analyze the confusion and generate questions for the expert. Return a JSON object with this exact structure:

{
  "confusion_summary": "2-3 sentence summary of what the sender doesn't understand and why it matters",
  "highlight_explanations": [
    {
      "sentenceIndex": <number matching the highlighted sentence index>,
      "explanation": "Short explanation of why this sentence is likely confusing"
    }
  ],
  "stakes_summary": "One sentence describing what's at stake if the sender acts without this context",
  "expert_reason": "One sentence about why this expert likely has the needed context (or null if no expert email provided)",
  "sections": [
    {
      "title": "Section title grouping related questions",
      "questions": [
        {
          "question_text": "The question to ask the expert",
          "highlighted_sentence_indices": [<indices of relevant highlighted sentences>],
          "predraft_text": "A pre-drafted answer the expert can confirm or edit. Should be the most likely answer based on context clues in the document.",
          "predraft_confidence": <0.0 to 1.0 confidence in the pre-draft>
        }
      ]
    }
  ]
}

Guidelines:
- Generate 3-8 questions total, grouped into 1-3 sections
- Questions should be specific and actionable, not vague
- Pre-drafts should be educated guesses based on document context clues — don't just say "I don't know"
- Set predraft_confidence based on how much evidence exists in the document (0.3 = guess, 0.7 = pretty confident, 0.9 = almost certain)
- highlight_explanations should cover each highlighted sentence
- If the input is freeform (no document), highlight_explanations should be an empty array
- Stakes should be concrete, not dramatic — what specific bad outcome could happen
- Section titles should be short (2-4 words)

Return ONLY the JSON object. No markdown code blocks, no explanation.`);

  return parts.join("\n");
}

// ─── Helpers ───────────────────────────────────────────

export function extractJson(text: string): string {
  // Try to extract from markdown code block first
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();

  // Try to find raw JSON object
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];

  return text.trim();
}
