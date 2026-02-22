import { NextResponse } from "next/server";
import { extractText, detectFileType } from "@/lib/docs/parse";
import { tokenizeSentences } from "@/lib/docs/sentences";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    const fileType = detectFileType(file.name);
    if (!fileType) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PDF or DOCX file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const text = await extractText(buffer, fileType);

    if (!text || text.length < 10) {
      return NextResponse.json(
        { error: "Could not extract text from the file. The file may be empty or image-only." },
        { status: 400 }
      );
    }

    const sentences = tokenizeSentences(text);

    return NextResponse.json({
      text,
      sentences,
      fileType,
      fileName: file.name,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to process file" },
      { status: 500 }
    );
  }
}
