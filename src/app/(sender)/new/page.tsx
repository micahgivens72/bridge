"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DocumentInput } from "@/components/document-input";
import { HighlightEditor } from "@/components/highlight-editor";
import { FreeformInput } from "@/components/freeform-input";
import { LabelTag } from "@/components/label-tag";
import { Flower } from "@/components/flower";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Sentence } from "@/lib/docs/sentences";

type InputMode = "document" | "freeform" | null;
type Urgency = "now" | "today" | "tomorrow" | "none";

const MOCK_ANNOTATIONS = [
  "This might be unclear — what does this actually refer to?",
  "You may not have the context behind this decision.",
  "This assumes knowledge you might not have.",
  "The reasoning here could use more explanation.",
  "This contradicts something mentioned earlier.",
  "There's likely more to this than what's written.",
];

function getMockAnnotation(index: number): string {
  return MOCK_ANNOTATIONS[index % MOCK_ANNOTATIONS.length];
}

export default function NewBridgePage() {
  const router = useRouter();
  const [mode, setMode] = useState<InputMode>(null);
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [highlightedIndexes, setHighlightedIndexes] = useState<Set<number>>(
    new Set()
  );
  const [annotations, setAnnotations] = useState<Map<number, string>>(
    new Map()
  );
  const [freeformText, setFreeformText] = useState("");
  const [expertEmail, setExpertEmail] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("today");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleDocumentLoaded = useCallback(
    (data: {
      text: string;
      sentences: Sentence[];
      fileType: "paste" | "pdf" | "docx";
      fileName?: string;
    }) => {
      setDocumentText(data.text);
      setSentences(data.sentences);
      setFileName(data.fileName ?? null);
    },
    []
  );

  const handleToggleHighlight = useCallback((index: number) => {
    setHighlightedIndexes((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
    setAnnotations((prev) => {
      const next = new Map(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.set(index, getMockAnnotation(index));
      }
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setMode(null);
    setDocumentText(null);
    setSentences([]);
    setFileName(null);
    setHighlightedIndexes(new Set());
    setAnnotations(new Map());
    setFreeformText("");
    setSent(false);
  }, []);

  const hasContent =
    (mode === "document" && highlightedIndexes.size > 0) ||
    (mode === "freeform" && freeformText.trim().length >= 20);

  const handleSend = useCallback(async () => {
    setSending(true);
    try {
      // Build highlighted ranges from selected sentence indexes
      const highlightedRanges =
        mode === "document"
          ? Array.from(highlightedIndexes).map((i) => ({
              sentenceIndex: i,
              text: sentences[i]?.text ?? "",
            }))
          : null;

      const res = await fetch("/api/bridges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: mode === "document" ? documentText : null,
          documentType: mode === "freeform" ? "freeform" : "paste",
          documentSentences: mode === "document" ? sentences : null,
          highlightedRanges,
          freeformText: mode === "freeform" ? freeformText : null,
          expertEmail: expertEmail || null,
          urgencyLevel: urgency,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create bridge");
      }

      const { bridgeId } = await res.json();
      setSending(false);
      setSent(true);

      // Navigate to the bridge view after a brief delay so user sees the confirmation
      setTimeout(() => {
        router.push(`/bridge/${bridgeId}`);
      }, 2000);
    } catch (error) {
      console.error("Send error:", error);
      setSending(false);
    }
  }, [mode, documentText, sentences, highlightedIndexes, freeformText, expertEmail, urgency, router]);

  if (sent) {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
          <div className="max-w-md w-full text-center animate-slide-up">
            <Flower size={24} />
            <h2 className="font-serif text-[28px] font-normal tracking-[-0.02em] mt-4">
              Bridge sent
            </h2>
            <p className="font-sans text-sm text-bridge-secondary mt-3 leading-relaxed">
              We&apos;ll notify you when {expertEmail || "the expert"} responds.
              <br />
              They can answer at their own pace.
            </p>
            <Button
              onClick={handleReset}
              variant="outline"
              className="mt-8 px-7 py-[11px] h-auto text-xs font-semibold uppercase tracking-[0.05em] border-[1.5px] border-foreground rounded-none hover:bg-foreground hover:text-background transition-colors"
            >
              Start another Bridge
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
      <div className="relative z-10 min-h-screen p-10 max-w-3xl mx-auto">
        {/* Header */}
        <header className="mb-9 flex items-center justify-between">
          <div>
            <LabelTag className="mb-1.5 block">New Bridge</LabelTag>
            <h1 className="font-serif text-[30px] font-normal tracking-[-0.02em]">
              What do you need context on?
            </h1>
          </div>
          <Flower size={20} />
        </header>

        {/* Mode Selector */}
        {!mode && <ModeSelector onSelect={setMode} />}

        {/* Document Flow */}
        {mode === "document" && sentences.length === 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <LabelTag>Upload or paste</LabelTag>
              <button
                onClick={handleReset}
                className="font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors"
              >
                ← change mode
              </button>
            </div>
            <DocumentInput onDocumentLoaded={handleDocumentLoaded} />
          </div>
        )}

        {mode === "document" && sentences.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              {fileName && (
                <span className="font-mono text-[11px] text-bridge-muted">
                  {fileName}
                </span>
              )}
              <button
                onClick={() => {
                  setSentences([]);
                  setDocumentText(null);
                  setFileName(null);
                  setHighlightedIndexes(new Set());
                  setAnnotations(new Map());
                }}
                className="font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors ml-auto"
              >
                ← upload different file
              </button>
            </div>
            <HighlightEditor
              sentences={sentences}
              highlightedIndexes={highlightedIndexes}
              onToggleHighlight={handleToggleHighlight}
              annotations={annotations}
            />
          </div>
        )}

        {/* Freeform Flow */}
        {mode === "freeform" && (
          <div>
            <div className="flex items-center justify-end mb-4">
              <button
                onClick={handleReset}
                className="font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors"
              >
                ← change mode
              </button>
            </div>
            <FreeformInput value={freeformText} onChange={setFreeformText} />
          </div>
        )}

        {/* Send Panel */}
        {hasContent && (
          <SendPanel
            expertEmail={expertEmail}
            onEmailChange={setExpertEmail}
            urgency={urgency}
            onUrgencyChange={setUrgency}
            sending={sending}
            onSend={handleSend}
          />
        )}
      </div>
    </div>
  );
}

function ModeSelector({
  onSelect,
}: {
  onSelect: (mode: "document" | "freeform") => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <button
        onClick={() => onSelect("document")}
        className="bg-card border border-border p-6 text-left hover:border-bridge-accent transition-colors"
      >
        <LabelTag className="mb-3 block">Upload a document</LabelTag>
        <p className="font-serif text-lg">
          I have a doc, email, or file
        </p>
        <p className="font-sans text-xs text-bridge-muted mt-2">
          PDF, DOCX, or paste text
        </p>
      </button>
      <button
        onClick={() => onSelect("freeform")}
        className="bg-card border border-border p-6 text-left hover:border-bridge-accent transition-colors"
      >
        <LabelTag className="mb-3 block">Describe it</LabelTag>
        <p className="font-serif text-lg">
          I&apos;ll explain what confuses me
        </p>
        <p className="font-sans text-xs text-bridge-muted mt-2">
          No document needed
        </p>
      </button>
    </div>
  );
}

function SendPanel({
  expertEmail,
  onEmailChange,
  urgency,
  onUrgencyChange,
  sending,
  onSend,
}: {
  expertEmail: string;
  onEmailChange: (email: string) => void;
  urgency: Urgency;
  onUrgencyChange: (urgency: Urgency) => void;
  sending: boolean;
  onSend: () => void;
}) {
  const urgencyOptions: { value: Urgency; label: string }[] = [
    { value: "now", label: "Now" },
    { value: "today", label: "Today" },
    { value: "tomorrow", label: "Tomorrow" },
    { value: "none", label: "No rush" },
  ];

  return (
    <div className="mt-8 bg-card border border-border p-6 animate-slide-up">
      <LabelTag className="mb-5 block">Send to expert</LabelTag>

      <div className="space-y-5">
        {/* Expert email */}
        <div>
          <label className="font-sans text-xs text-bridge-secondary block mb-1.5">
            Who has the context you need?
          </label>
          <Input
            type="email"
            placeholder="expert@company.com"
            value={expertEmail}
            onChange={(e) => onEmailChange(e.target.value)}
            className="rounded-none"
          />
        </div>

        {/* Urgency selector */}
        <div>
          <label className="font-sans text-xs text-bridge-secondary block mb-1.5">
            How urgent?
          </label>
          <div className="flex gap-2">
            {urgencyOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onUrgencyChange(option.value)}
                className={cn(
                  "px-4 py-2 font-mono text-[11px] uppercase tracking-wider border transition-colors",
                  urgency === option.value
                    ? "bg-bridge-accent text-white border-bridge-accent"
                    : "bg-transparent text-bridge-secondary border-bridge-border hover:border-bridge-muted"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Send button */}
        <Button
          onClick={onSend}
          disabled={!expertEmail || sending}
          className="w-full rounded-none px-7 py-[11px] h-auto text-xs font-semibold uppercase tracking-[0.05em]"
        >
          {sending ? "Analyzing & sending..." : "Send Bridge"}
        </Button>
      </div>
    </div>
  );
}
