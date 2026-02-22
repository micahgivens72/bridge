import { NextResponse } from "next/server";
import { z } from "zod";
import { createBridge } from "@/lib/db/queries";
import { sendEvent } from "@/lib/inngest/dev-runner";
import { calculateDeadline } from "@/lib/urgency";
import type { HighlightedRange, SentenceRow, UrgencyLevel } from "@/lib/db/types";

const createBridgeSchema = z.object({
  documentText: z.string().nullable(),
  documentType: z.enum(["paste", "pdf", "docx", "freeform"]),
  documentSentences: z
    .array(
      z.object({
        index: z.number(),
        text: z.string(),
        start: z.number(),
        end: z.number(),
      })
    )
    .nullable(),
  highlightedRanges: z
    .array(
      z.object({
        sentenceIndex: z.number(),
        text: z.string(),
      })
    )
    .nullable(),
  freeformText: z.string().nullable(),
  expertEmail: z.string().email().nullable(),
  urgencyLevel: z.enum(["now", "today", "tomorrow", "none"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = createBridgeSchema.parse(body);

    // Demo mode — no auth required
    const senderId = "00000000-0000-0000-0000-000000000000";

    // Calculate urgency deadline
    const urgencyDeadline = calculateDeadline(input.urgencyLevel as UrgencyLevel);

    // Create the bridge in the database
    const bridge = await createBridge({
      sender_id: senderId,
      status: "analyzing",
      document_text: input.documentText,
      document_file_url: null,
      document_type: input.documentType,
      document_sentences: input.documentSentences as SentenceRow[] | null,
      highlighted_ranges: input.highlightedRanges as HighlightedRange[] | null,
      freeform_text: input.freeformText,
      confusion_analysis: null,
      expert_email: input.expertEmail,
      expert_token: null,
      expert_name: null,
      urgency_level: input.urgencyLevel,
      urgency_deadline: urgencyDeadline,
      stakes_summary: null,
      expert_reason: null,
      synthesized_package: null,
      flags: null,
    });

    // Trigger the AI analysis workflow
    await sendEvent({
      name: "bridge/document.submitted",
      data: { bridgeId: bridge.id },
    });

    return NextResponse.json({ bridgeId: bridge.id }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Create bridge error:", error);
    return NextResponse.json(
      { error: "Failed to create bridge" },
      { status: 500 }
    );
  }
}

