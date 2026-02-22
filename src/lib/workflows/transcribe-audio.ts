import { inngest } from "@/lib/inngest/client";
import { updateQuestionResponse } from "@/lib/db/queries";
import { createServiceClient } from "@/lib/supabase/server";
import OpenAI from "openai";

export const transcribeAudioWorkflow = inngest.createFunction(
  {
    id: "transcribe-audio",
    name: "Transcribe Audio",
    retries: 2,
  },
  { event: "bridge/audio.uploaded" },
  async ({ event, step }) => {
    const { questionId, bridgeId, audioFileUrl } = event.data as {
      questionId: string;
      bridgeId: string;
      audioFileUrl: string;
    };

    // Step 1: Download audio from Supabase Storage
    const audioBuffer = await step.run("download-audio", async () => {
      const supabase = createServiceClient();
      const { data, error } = await supabase.storage
        .from("audio")
        .download(audioFileUrl);

      if (error) throw new Error(`Failed to download audio: ${error.message}`);

      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer).toString("base64");
    });

    // Step 2: Transcribe with Whisper
    const transcript = await step.run("transcribe", async () => {
      const openai = new OpenAI();
      const buffer = Buffer.from(audioBuffer, "base64");
      const ext = audioFileUrl.endsWith(".m4a") ? "m4a" : "webm";
      const file = new File([buffer], `recording.${ext}`, {
        type: ext === "m4a" ? "audio/mp4" : "audio/webm",
      });

      const response = await openai.audio.transcriptions.create({
        model: "whisper-1",
        file,
        response_format: "text",
      });

      return response as unknown as string;
    });

    // Step 3: Save transcript and trigger contradiction detection
    await step.run("save-transcript", async () => {
      await updateQuestionResponse(questionId, {
        response_type: "audio",
        response_text: transcript,
        audio_file_url: audioFileUrl,
      });
    });

    // Trigger contradiction detection now that we have text
    await inngest.send({
      name: "bridge/question.responded",
      data: {
        questionId,
        bridgeId,
        responseType: "audio",
      },
    });

    return { questionId, status: "transcribed" };
  }
);
