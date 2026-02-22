"use client";

import { LabelTag } from "@/components/label-tag";

interface FreeformInputProps {
  value: string;
  onChange: (value: string) => void;
}

export function FreeformInput({ value, onChange }: FreeformInputProps) {
  return (
    <div className="bg-card border border-border">
      <div className="px-6 py-4 border-b border-border">
        <LabelTag>Describe your confusion</LabelTag>
      </div>
      <div className="px-6 py-6">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="What are you confused about? Describe the situation, the document, the decision — whatever context you have..."
          className="w-full min-h-[200px] border-none bg-transparent font-sans text-[15px] text-foreground leading-relaxed resize-y outline-none p-0 placeholder:text-bridge-muted"
          autoFocus
        />
      </div>
    </div>
  );
}
