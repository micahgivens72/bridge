import { NextResponse } from "next/server";
import { z } from "zod";
import { getBridge, updateBridge } from "@/lib/db/queries";
import { sendEvent } from "@/lib/inngest/dev-runner";

const sendBridgeSchema = z.object({
  expertEmail: z.string().email(),
  expertName: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input = sendBridgeSchema.parse(body);

    const bridge = await getBridge(id);
    if (!bridge) {
      return NextResponse.json({ error: "Bridge not found" }, { status: 404 });
    }

    if (bridge.status !== "questions_ready") {
      return NextResponse.json(
        { error: `Cannot send bridge with status "${bridge.status}"` },
        { status: 409 }
      );
    }

    await updateBridge(id, {
      expert_email: input.expertEmail,
      expert_name: input.expertName ?? null,
      status: "sent",
    });

    await sendEvent({
      name: "bridge/expert.notification.requested",
      data: { bridgeId: id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Send bridge error:", error);
    return NextResponse.json(
      { error: "Failed to send bridge" },
      { status: 500 }
    );
  }
}
