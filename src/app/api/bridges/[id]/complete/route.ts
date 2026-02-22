import { NextResponse } from "next/server";
import { z } from "zod";
import { getBridgeByToken, updateBridgeStatus } from "@/lib/db/queries";

const completeSchema = z.object({
  token: z.string().uuid(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const input = completeSchema.parse(body);

    const bridge = await getBridgeByToken(input.token);
    if (!bridge || bridge.id !== id) {
      return NextResponse.json(
        { error: "Invalid token" },
        { status: 403 }
      );
    }

    if (bridge.status !== "sent" && bridge.status !== "in_progress") {
      return NextResponse.json(
        { error: `Cannot complete bridge with status "${bridge.status}"` },
        { status: 409 }
      );
    }

    await updateBridgeStatus(id, "completed");

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Complete bridge error:", error);
    return NextResponse.json(
      { error: "Failed to complete bridge" },
      { status: 500 }
    );
  }
}
