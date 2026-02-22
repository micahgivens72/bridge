"use client";

import { useState, useRef, useCallback } from "react";
import { LabelTag } from "@/components/label-tag";
import type { Sentence } from "@/lib/docs/sentences";

interface DocumentInputProps {
  onDocumentLoaded: (data: {
    text: string;
    sentences: Sentence[];
    fileType: "paste" | "pdf" | "docx";
    fileName?: string;
  }) => void;
}

export function DocumentInput({ onDocumentLoaded }: DocumentInputProps) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setLoading(true);
      setError(null);

      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Failed to process file");
          setLoading(false);
          return;
        }

        onDocumentLoaded({
          text: data.text,
          sentences: data.sentences,
          fileType: data.fileType,
          fileName: data.fileName,
        });
      } catch {
        setError("Failed to upload file. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [onDocumentLoaded]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const handlePasteSubmit = useCallback(() => {
    if (pasteText.trim().length < 20) {
      setError("Please paste more text (at least a few sentences).");
      return;
    }

    // Tokenize on the client side for pasted text
    // We'll import the tokenizer dynamically
    import("@/lib/docs/sentences").then(({ tokenizeSentences }) => {
      const sentences = tokenizeSentences(pasteText.trim());
      onDocumentLoaded({
        text: pasteText.trim(),
        sentences,
        fileType: "paste",
      });
    });
  }, [pasteText, onDocumentLoaded]);

  if (pasteMode) {
    return (
      <div className="bg-card border border-border p-6">
        <div className="flex items-center justify-between mb-3">
          <LabelTag>Paste text</LabelTag>
          <button
            onClick={() => setPasteMode(false)}
            className="font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors"
          >
            ← back
          </button>
        </div>
        <textarea
          value={pasteText}
          onChange={(e) => {
            setPasteText(e.target.value);
            setError(null);
          }}
          placeholder="Paste the document text here..."
          className="w-full min-h-[200px] border-none border-b-2 border-b-bridge-border focus:border-b-primary bg-transparent font-sans text-[15px] text-foreground leading-relaxed resize-vertical outline-none p-2"
          autoFocus
        />
        {error && (
          <p className="text-xs text-destructive mt-2">{error}</p>
        )}
        <button
          onClick={handlePasteSubmit}
          disabled={pasteText.trim().length < 20}
          className="mt-4 px-7 py-[11px] font-sans text-xs font-semibold uppercase tracking-[0.05em] bg-primary text-primary-foreground disabled:bg-bridge-faint disabled:text-bridge-muted transition-colors"
        >
          Load document
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`border-2 border-dashed p-12 text-center transition-colors cursor-pointer ${
        dragging
          ? "border-primary bg-bridge-accent-light"
          : "border-bridge-border bg-card hover:border-bridge-muted"
      }`}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) processFile(file);
        }}
      />

      {loading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-sans text-sm text-bridge-secondary">
            Reading document...
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="flex gap-2">
            {["pdf", "docx"].map((ext) => (
              <span
                key={ext}
                className="px-2 py-0.5 font-mono text-[10px] text-bridge-muted border border-bridge-border"
              >
                .{ext}
              </span>
            ))}
          </div>
          <p className="font-sans text-sm text-bridge-secondary leading-relaxed">
            Drop a file here, or{" "}
            <span className="text-foreground font-medium">click to browse</span>
          </p>
          <div className="flex items-center gap-3 mt-2">
            <span className="h-px w-8 bg-bridge-border" />
            <span className="font-sans text-[10px] text-bridge-muted uppercase tracking-widest">
              or
            </span>
            <span className="h-px w-8 bg-bridge-border" />
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setPasteMode(true);
            }}
            className="font-sans text-sm text-primary font-medium hover:underline"
          >
            Paste text directly
          </button>
        </div>
      )}

      {error && (
        <p className="text-xs text-destructive mt-4">{error}</p>
      )}
    </div>
  );
}
