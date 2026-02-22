"use client";

import { useState, useCallback } from "react";
import { LabelTag } from "@/components/label-tag";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ContradictionItem, ResponseType } from "@/lib/db/types";

interface QuestionData {
  id: string;
  question_text: string;
  predraft_text: string | null;
  predraft_confidence: number | null;
  response_type: ResponseType | null;
  response_text: string | null;
  audio_file_url: string | null;
  contradictions: ContradictionItem[] | null;
}

interface SectionData {
  id: string;
  title: string | null;
  questions: QuestionData[];
}

export interface QuestionResponsePayload {
  responseType: ResponseType;
  responseText: string | null;
  audioFileUrl: string | null;
}

interface SectionCardProps {
  section: SectionData;
  mode: "sender" | "expert";
  onRespond?: (questionId: string, response: QuestionResponsePayload) => void;
  audioRecorderSlot?: (questionId: string) => React.ReactNode;
}

type ResponseMode = "confirm" | "edit" | "record" | null;

export function SectionCard({
  section,
  mode,
  onRespond,
  audioRecorderSlot,
}: SectionCardProps) {
  return (
    <div className="mb-6">
      <LabelTag className="mb-3 block">{section.title}</LabelTag>
      <div className="space-y-3">
        {section.questions.map((question) =>
          mode === "sender" ? (
            <SenderQuestion key={question.id} question={question} />
          ) : (
            <ExpertQuestion
              key={question.id}
              question={question}
              onRespond={onRespond}
              audioRecorderSlot={audioRecorderSlot}
            />
          )
        )}
      </div>
    </div>
  );
}

function SenderQuestion({ question }: { question: QuestionData }) {
  return (
    <div className="bg-card border border-border p-4">
      <p className="font-sans text-sm font-medium mb-2">
        {question.question_text}
      </p>
      {question.predraft_text && (
        <div className="bg-bridge-bg p-3 border-l-2 border-bridge-muted">
          <p className="font-sans text-xs text-bridge-muted mb-1">
            Pre-draft
            {question.predraft_confidence != null && (
              <span className="ml-2 font-mono">
                ({Math.round(question.predraft_confidence * 100)}% confidence)
              </span>
            )}
          </p>
          <p className="font-serif text-sm text-bridge-secondary italic">
            {question.predraft_text}
          </p>
        </div>
      )}
      {question.response_text && (
        <div className="mt-3 bg-bridge-green-light p-3 border-l-2 border-bridge-green">
          <p className="font-sans text-xs text-bridge-green mb-1">
            Expert response
            {question.response_type === "audio" && (
              <span className="ml-1">(transcribed from audio)</span>
            )}
          </p>
          <p className="font-sans text-sm">{question.response_text}</p>
        </div>
      )}
      {question.contradictions && question.contradictions.length > 0 && (
        <div className="mt-3 space-y-2">
          {question.contradictions.map((c, i) => (
            <div
              key={i}
              className="bg-bridge-danger-light p-3 border-l-2 border-bridge-danger"
            >
              <p className="font-sans text-xs text-bridge-danger mb-1 font-medium">
                Contradiction detected
              </p>
              <p className="font-sans text-xs text-bridge-secondary mb-1">
                <span className="font-medium">Document says:</span>{" "}
                {c.doc_excerpt}
              </p>
              <p className="font-sans text-xs text-bridge-secondary mb-1">
                <span className="font-medium">Expert says:</span>{" "}
                {c.expert_says}
              </p>
              <p className="font-sans text-xs text-bridge-muted">
                {c.explanation}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ExpertQuestion({
  question,
  onRespond,
  audioRecorderSlot,
}: {
  question: QuestionData;
  onRespond?: (questionId: string, response: QuestionResponsePayload) => void;
  audioRecorderSlot?: (questionId: string) => React.ReactNode;
}) {
  const [responseMode, setResponseMode] = useState<ResponseMode>(null);
  const [editText, setEditText] = useState(question.predraft_text ?? "");
  const [submitted, setSubmitted] = useState(false);

  const handleConfirm = useCallback(() => {
    setSubmitted(true);
    onRespond?.(question.id, {
      responseType: "confirmed",
      responseText: question.predraft_text,
      audioFileUrl: null,
    });
  }, [onRespond, question.id, question.predraft_text]);

  const handleSubmitEdit = useCallback(() => {
    if (!editText.trim()) return;
    setSubmitted(true);
    onRespond?.(question.id, {
      responseType: "typed",
      responseText: editText.trim(),
      audioFileUrl: null,
    });
  }, [onRespond, question.id, editText]);

  if (submitted) {
    return (
      <div className="bg-card border border-bridge-green p-4">
        <p className="font-sans text-sm font-medium mb-2">
          {question.question_text}
        </p>
        <div className="bg-bridge-green-light p-3 border-l-2 border-bridge-green">
          <p className="font-sans text-xs text-bridge-green mb-1">
            Response saved
          </p>
          <p className="font-sans text-sm">
            {responseMode === "confirm"
              ? question.predraft_text
              : editText.trim()}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border p-4">
      <p className="font-sans text-sm font-medium mb-3">
        {question.question_text}
      </p>

      {/* Pre-draft display */}
      {question.predraft_text && (
        <div className="bg-bridge-bg p-3 border-l-2 border-bridge-muted mb-3">
          <p className="font-sans text-xs text-bridge-muted mb-1">
            Suggested answer
            {question.predraft_confidence != null && (
              <span className="ml-2 font-mono">
                ({Math.round(question.predraft_confidence * 100)}% confidence)
              </span>
            )}
          </p>
          <p className="font-serif text-sm text-bridge-secondary italic">
            {question.predraft_text}
          </p>
        </div>
      )}

      {/* Response mode selector */}
      <div className="flex gap-2 mb-3">
        {question.predraft_text && (
          <Button
            variant={responseMode === "confirm" ? "default" : "outline"}
            size="sm"
            onClick={() => setResponseMode("confirm")}
          >
            Confirm
          </Button>
        )}
        <Button
          variant={responseMode === "edit" ? "default" : "outline"}
          size="sm"
          onClick={() => setResponseMode("edit")}
        >
          {question.predraft_text ? "Edit" : "Answer"}
        </Button>
        {audioRecorderSlot && (
          <Button
            variant={responseMode === "record" ? "default" : "outline"}
            size="sm"
            onClick={() => setResponseMode("record")}
          >
            Record
          </Button>
        )}
      </div>

      {/* Response mode content */}
      {responseMode === "confirm" && question.predraft_text && (
        <div className="animate-fade-in">
          <p className="font-sans text-xs text-bridge-secondary mb-2">
            Confirm this answer is correct:
          </p>
          <div className="bg-bridge-green-light p-3 border-l-2 border-bridge-green mb-3">
            <p className="font-serif text-sm italic">
              {question.predraft_text}
            </p>
          </div>
          <Button size="sm" onClick={handleConfirm}>
            Confirm answer
          </Button>
        </div>
      )}

      {responseMode === "edit" && (
        <div className="animate-fade-in">
          <Textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="Type your answer..."
            className="mb-3 min-h-[80px] text-sm"
          />
          <Button
            size="sm"
            onClick={handleSubmitEdit}
            disabled={!editText.trim()}
          >
            Save answer
          </Button>
        </div>
      )}

      {responseMode === "record" && audioRecorderSlot && (
        <div className="animate-fade-in">
          {audioRecorderSlot(question.id)}
        </div>
      )}
    </div>
  );
}
