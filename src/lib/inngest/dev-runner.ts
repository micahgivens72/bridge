/**
 * Dev workflow runner — executes workflow logic directly without Inngest.
 * Used when Inngest dev server isn't running.
 */

import { analyzeDocument } from "@/lib/ai/analyze-document";
import { detectContradictions } from "@/lib/ai/detect-contradictions";
import {
  getBridge,
  updateBridgeAnalysis,
  createSections,
  createQuestions,
  getQuestionsForBridge,
  updateQuestionContradictions,
} from "@/lib/db/queries";
import type {
  SectionInsert,
  QuestionInsert,
  HighlightedRange,
  SentenceRow,
} from "@/lib/db/types";

const isDevMode =
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder");

/**
 * Send an event — in dev mode, runs the workflow inline.
 * In production, delegates to Inngest.
 */
export async function sendEvent(event: { name: string; data: Record<string, unknown> }) {
  if (!isDevMode) {
    // Use real Inngest
    const { inngest } = await import("@/lib/inngest/client");
    await inngest.send(event);
    return;
  }

  // Dev mode: run workflows directly (fire-and-forget)
  console.log(`[dev] Event: ${event.name}`, event.data);

  switch (event.name) {
    case "bridge/document.submitted":
      runAnalyzeDocument(event.data.bridgeId as string).catch((err) =>
        console.error("[dev] analyze-document failed:", err)
      );
      break;

    case "bridge/expert.notification.requested":
      runSendNotification(event.data.bridgeId as string).catch((err) =>
        console.error("[dev] send-notification failed:", err)
      );
      break;

    case "bridge/question.responded":
      runProcessResponse(
        event.data.questionId as string,
        event.data.bridgeId as string,
        event.data.responseType as string
      ).catch((err) =>
        console.error("[dev] process-response failed:", err)
      );
      break;

    default:
      console.log(`[dev] Unhandled event: ${event.name}`);
  }
}

// ─── Workflow implementations ─────────────────────────

async function runAnalyzeDocument(bridgeId: string) {
  console.log(`[dev] Running analysis for bridge ${bridgeId}...`);

  const bridge = await getBridge(bridgeId);
  if (!bridge) throw new Error(`Bridge ${bridgeId} not found`);

  const analysis = await analyzeDocument({
    documentText: bridge.document_text,
    sentences: bridge.document_sentences as SentenceRow[] | null,
    highlightedRanges: bridge.highlighted_ranges as HighlightedRange[] | null,
    freeformText: bridge.freeform_text,
    documentType: bridge.document_type as "paste" | "pdf" | "docx" | "freeform",
    expertEmail: bridge.expert_email,
  });

  await updateBridgeAnalysis(bridgeId, {
    confusion_analysis: {
      summary: analysis.confusion_summary,
      highlights: analysis.highlight_explanations,
    },
    stakes_summary: analysis.stakes_summary,
    expert_reason: analysis.expert_reason,
    status: "questions_ready",
  });

  const sectionInserts: SectionInsert[] = analysis.sections.map(
    (section, i) => ({
      bridge_id: bridgeId,
      order_index: i,
      title: section.title,
    })
  );

  const savedSections = await createSections(sectionInserts);

  let globalQuestionIndex = 0;
  const questionInserts: QuestionInsert[] = [];

  for (let i = 0; i < analysis.sections.length; i++) {
    const section = analysis.sections[i];
    const savedSection = savedSections[i];

    for (const question of section.questions) {
      questionInserts.push({
        section_id: savedSection.id,
        bridge_id: bridgeId,
        order_index: globalQuestionIndex++,
        question_text: question.question_text,
        highlighted_sentence_indices: question.highlighted_sentence_indices,
        predraft_text: question.predraft_text,
        predraft_confidence: question.predraft_confidence,
        response_type: null,
        response_text: null,
        audio_file_url: null,
        contradictions: null,
      });
    }
  }

  await createQuestions(questionInserts);
  console.log(`[dev] Analysis complete for bridge ${bridgeId}`);
}

async function runSendNotification(bridgeId: string) {
  const bridge = await getBridge(bridgeId);
  if (!bridge) throw new Error(`Bridge ${bridgeId} not found`);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const respondUrl = `${appUrl}/respond/${bridge.expert_token}`;

  console.log(`\n${"=".repeat(60)}`);
  console.log(`[dev] EXPERT NOTIFICATION`);
  console.log(`To: ${bridge.expert_email}`);
  console.log(`Respond URL: ${respondUrl}`);
  console.log(`${"=".repeat(60)}\n`);
}

async function runProcessResponse(
  questionId: string,
  bridgeId: string,
  responseType: string
) {
  const bridge = await getBridge(bridgeId);
  if (!bridge) return;

  const questions = await getQuestionsForBridge(bridgeId);
  const question = questions.find((q) => q.id === questionId);
  if (!question || !question.response_text || !bridge.document_text) return;

  // Skip contradiction detection for audio without transcript
  if (responseType === "audio" && !question.response_text) return;

  console.log(`[dev] Running contradiction detection for question ${questionId}...`);

  const contradictions = await detectContradictions({
    documentText: bridge.document_text,
    questionText: question.question_text,
    responseText: question.response_text,
    predraftText: question.predraft_text,
  });

  if (contradictions.length > 0) {
    await updateQuestionContradictions(questionId, contradictions);
    console.log(`[dev] Found ${contradictions.length} contradiction(s)`);
  } else {
    console.log(`[dev] No contradictions found`);
  }
}
