import { NextResponse } from "next/server";
import { getBridgeWithDetails } from "@/lib/db/queries";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const bridge = await getBridgeWithDetails(id);

    if (!bridge) {
      return NextResponse.json(
        { error: "Bridge not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(bridge);
  } catch (error) {
    console.error("Get bridge error:", error);
    return NextResponse.json(
      { error: "Failed to load bridge" },
      { status: 500 }
    );
  }
}
