"use client";

import { useCallback } from "react";
import { LabelTag } from "@/components/label-tag";
import type { Sentence } from "@/lib/docs/sentences";

interface HighlightEditorProps {
  sentences: Sentence[];
  highlightedIndexes: Set<number>;
  onToggleHighlight: (index: number) => void;
  annotations?: Map<number, string>;
}

export function HighlightEditor({
  sentences,
  highlightedIndexes,
  onToggleHighlight,
  annotations,
}: HighlightEditorProps) {
  return (
    <div className="bg-card border border-border">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <LabelTag>Document</LabelTag>
        <span className="font-sans text-[11px] text-bridge-muted">
          {highlightedIndexes.size === 0
            ? "Click sentences that confuse you"
            : `${highlightedIndexes.size} sentence${highlightedIndexes.size === 1 ? "" : "s"} highlighted`}
        </span>
      </div>
      <div className="px-6 py-6">
        {sentences.map((sentence) => (
          <SentenceBlock
            key={sentence.index}
            sentence={sentence}
            isHighlighted={highlightedIndexes.has(sentence.index)}
            annotation={annotations?.get(sentence.index)}
            onToggle={onToggleHighlight}
          />
        ))}
      </div>
    </div>
  );
}

interface SentenceBlockProps {
  sentence: Sentence;
  isHighlighted: boolean;
  annotation?: string;
  onToggle: (index: number) => void;
}

function SentenceBlock({
  sentence,
  isHighlighted,
  annotation,
  onToggle,
}: SentenceBlockProps) {
  const handleClick = useCallback(() => {
    onToggle(sentence.index);
  }, [onToggle, sentence.index]);

  return (
    <div className="mb-0.5">
      <button
        type="button"
        onClick={handleClick}
        className={`w-full text-left font-sans text-[15px] leading-relaxed py-1.5 px-3 cursor-pointer transition-all duration-200 ${
          isHighlighted
            ? "bg-bridge-accent-light border-l-[3px] border-l-bridge-accent"
            : "bg-transparent border-l-[3px] border-l-transparent hover:bg-bridge-accent-light/50"
        }`}
      >
        {sentence.text}
      </button>
      {isHighlighted && annotation && (
        <div className="pl-6 py-1.5 animate-slide-up">
          <p className="font-serif italic text-[13px] text-bridge-secondary leading-relaxed">
            {annotation}
          </p>
        </div>
      )}
    </div>
  );
}
