import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { analyzeDocumentWorkflow } from "@/lib/workflows/analyze-document";
import { sendNotificationWorkflow } from "@/lib/workflows/send-notification";
import { processResponseWorkflow } from "@/lib/workflows/process-response";
import { transcribeAudioWorkflow } from "@/lib/workflows/transcribe-audio";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    analyzeDocumentWorkflow,
    sendNotificationWorkflow,
    processResponseWorkflow,
    transcribeAudioWorkflow,
  ],
});
