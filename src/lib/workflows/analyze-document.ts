import { inngest } from "@/lib/inngest/client";
import { analyzeDocument } from "@/lib/ai/analyze-document";
import {
  getBridge,
  updateBridgeAnalysis,
  createSections,
  createQuestions,
} from "@/lib/db/queries";
import type { SectionInsert, QuestionInsert, HighlightedRange, SentenceRow } from "@/lib/db/types";

export const analyzeDocumentWorkflow = inngest.createFunction(
  {
    id: "analyze-document",
    name: "Analyze Document",
    retries: 2,
  },
  { event: "bridge/document.submitted" },
  async ({ event, step }) => {
    const { bridgeId } = event.data as { bridgeId: string };

    // Step 1: Load the bridge data
    const bridge = await step.run("load-bridge", async () => {
      const b = await getBridge(bridgeId);
      if (!b) throw new Error(`Bridge ${bridgeId} not found`);
      return b;
    });

    // Step 2: Run the AI analysis
    const analysis = await step.run("analyze-with-ai", async () => {
      return analyzeDocument({
        documentText: bridge.document_text,
        sentences: bridge.document_sentences as SentenceRow[] | null,
        highlightedRanges: bridge.highlighted_ranges as HighlightedRange[] | null,
        freeformText: bridge.freeform_text,
        documentType: bridge.document_type as "paste" | "pdf" | "docx" | "freeform",
        expertEmail: bridge.expert_email,
      });
    });

    // Step 3: Save sections and questions to the database
    await step.run("save-results", async () => {
      // Update bridge with analysis results
      await updateBridgeAnalysis(bridgeId, {
        confusion_analysis: {
          summary: analysis.confusion_summary,
          highlights: analysis.highlight_explanations,
        },
        stakes_summary: analysis.stakes_summary,
        expert_reason: analysis.expert_reason,
        status: "questions_ready",
      });

      // Create sections
      const sectionInserts: SectionInsert[] = analysis.sections.map(
        (section, i) => ({
          bridge_id: bridgeId,
          order_index: i,
          title: section.title,
        })
      );

      const savedSections = await createSections(sectionInserts);

      // Create questions for each section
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
    });

    return { bridgeId, status: "questions_ready" };
  }
);
