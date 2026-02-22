import { inngest } from "@/lib/inngest/client";
import {
  getBridge,
  getQuestionsForBridge,
  updateQuestionContradictions,
} from "@/lib/db/queries";
import { detectContradictions } from "@/lib/ai/detect-contradictions";

export const processResponseWorkflow = inngest.createFunction(
  {
    id: "process-response",
    name: "Process Expert Response",
    retries: 2,
  },
  { event: "bridge/question.responded" },
  async ({ event, step }) => {
    const { questionId, bridgeId, responseType } = event.data as {
      questionId: string;
      bridgeId: string;
      responseType: string;
    };

    // Step 1: Load question and bridge data
    const { question, bridge } = await step.run("load-data", async () => {
      const b = await getBridge(bridgeId);
      if (!b) throw new Error(`Bridge ${bridgeId} not found`);

      const questions = await getQuestionsForBridge(bridgeId);
      const q = questions.find((q) => q.id === questionId);
      if (!q) throw new Error(`Question ${questionId} not found`);

      return { question: q, bridge: b };
    });

    // If audio response without transcript, trigger transcription and stop
    if (responseType === "audio" && !question.response_text) {
      await step.run("trigger-transcription", async () => {
        await inngest.send({
          name: "bridge/audio.uploaded",
          data: {
            questionId,
            bridgeId,
            audioFileUrl: question.audio_file_url,
          },
        });
      });
      return { questionId, status: "awaiting_transcription" };
    }

    // Step 2: Run contradiction detection (skip if freeform or no document)
    if (bridge.document_text && question.response_text) {
      const contradictions = await step.run(
        "detect-contradictions",
        async () => {
          return detectContradictions({
            documentText: bridge.document_text!,
            questionText: question.question_text,
            responseText: question.response_text!,
            predraftText: question.predraft_text,
          });
        }
      );

      // Step 3: Save contradictions
      if (contradictions.length > 0) {
        await step.run("save-contradictions", async () => {
          await updateQuestionContradictions(questionId, contradictions);
        });
      }

      return { questionId, status: "processed", contradictions: contradictions.length };
    }

    return { questionId, status: "processed", contradictions: 0 };
  }
);
