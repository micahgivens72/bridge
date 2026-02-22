import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getBridgeByToken,
  getQuestionsForBridge,
  updateQuestionResponse,
} from "@/lib/db/queries";
import { sendEvent } from "@/lib/inngest/dev-runner";

const respondSchema = z.object({
  token: z.string().uuid(),
  responseType: z.enum(["confirmed", "typed", "audio"]),
  responseText: z.string().nullable().optional(),
  audioFileUrl: z.string().nullable().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: questionId } = await params;
    const body = await request.json();
    const input = respondSchema.parse(body);

    // Validate token and check question belongs to bridge
    const bridge = await getBridgeByToken(input.token);
    if (!bridge) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 403 }
      );
    }

    const questions = await getQuestionsForBridge(bridge.id);
    const question = questions.find((q) => q.id === questionId);
    if (!question) {
      return NextResponse.json(
        { error: "Question not found for this bridge" },
        { status: 404 }
      );
    }

    // Save the response
    const updated = await updateQuestionResponse(questionId, {
      response_type: input.responseType,
      response_text: input.responseText ?? null,
      audio_file_url: input.audioFileUrl ?? null,
    });

    // Trigger background processing (transcription + contradiction detection)
    await sendEvent({
      name: "bridge/question.responded",
      data: {
        questionId,
        bridgeId: bridge.id,
        responseType: input.responseType,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Question respond error:", error);
    return NextResponse.json(
      { error: "Failed to save response" },
      { status: 500 }
    );
  }
}
