"use client";

import { useState, useCallback } from "react";
import { Flower } from "@/components/flower";
import { LabelTag } from "@/components/label-tag";
import { Button } from "@/components/ui/button";
import {
  SectionCard,
  type QuestionResponsePayload,
} from "@/components/section-card";
import { AudioRecorder } from "@/components/audio-recorder";
import type { ContradictionItem, ResponseType } from "@/lib/db/types";

interface BridgeData {
  id: string;
  token: string;
  status: string;
  confusionSummary: string | null;
  stakesSummary: string | null;
  expertReason: string | null;
  urgencyLevel: string | null;
  urgencyDeadline: string | null;
  documentType: string | null;
  sections: {
    id: string;
    title: string | null;
    questions: {
      id: string;
      question_text: string;
      predraft_text: string | null;
      predraft_confidence: number | null;
      response_type: ResponseType | null;
      response_text: string | null;
      audio_file_url: string | null;
      contradictions: ContradictionItem[] | null;
    }[];
  }[];
}

interface ExpertResponseFormProps {
  bridge: BridgeData;
}

export function ExpertResponseForm({ bridge }: ExpertResponseFormProps) {
  const [responses, setResponses] = useState<
    Map<string, QuestionResponsePayload>
  >(new Map());
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalQuestions = bridge.sections.reduce(
    (sum, s) => sum + s.questions.length,
    0
  );
  const answeredCount = responses.size;

  const handleRespond = useCallback(
    (questionId: string, response: QuestionResponsePayload) => {
      setResponses((prev) => {
        const next = new Map(prev);
        next.set(questionId, response);
        return next;
      });
    },
    []
  );

  const handleAudioComplete = useCallback(
    (questionId: string, audioFileUrl: string) => {
      setResponses((prev) => {
        const next = new Map(prev);
        next.set(questionId, {
          responseType: "audio",
          responseText: null,
          audioFileUrl,
        });
        return next;
      });
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    if (responses.size === 0) return;
    setSubmitting(true);
    setError(null);

    try {
      // Submit each response
      for (const [questionId, response] of responses) {
        const res = await fetch(`/api/questions/${questionId}/respond`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: bridge.token,
            responseType: response.responseType,
            responseText: response.responseText,
            audioFileUrl: response.audioFileUrl,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? `Failed to save response for question`);
        }
      }

      // Mark bridge as completed
      await fetch(`/api/bridges/${bridge.id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: bridge.token }),
      });

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }, [responses, bridge.token, bridge.id]);

  if (submitted) {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center animate-fade-in">
          <Flower size={24} />
          <h1 className="font-serif text-[26px] font-normal mt-4">
            Responses submitted
          </h1>
          <p className="font-sans text-sm text-bridge-secondary mt-2 max-w-md text-center">
            Thank you for your expertise. Your responses have been sent and will
            help resolve the confusion.
          </p>
        </div>
      </div>
    );
  }

  if (bridge.status === "completed" || bridge.status === "delivered") {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center">
          <Flower size={24} />
          <h1 className="font-serif text-[26px] font-normal mt-4">
            Already completed
          </h1>
          <p className="font-sans text-sm text-bridge-secondary mt-2">
            Responses for this bridge have already been submitted.
          </p>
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
            <LabelTag className="mb-1.5 block">Bridge</LabelTag>
            <h1 className="font-serif text-[30px] font-normal tracking-[-0.02em]">
              Your expertise is needed
            </h1>
          </div>
          <Flower size={20} />
        </header>

        {/* Context */}
        {bridge.expertReason && (
          <p className="font-sans text-sm text-bridge-secondary mb-6">
            {bridge.expertReason}
          </p>
        )}

        {/* Urgency */}
        {bridge.urgencyLevel && bridge.urgencyLevel !== "none" && (
          <div className="mb-6">
            <LabelTag
              className="mb-1 block"
              color={
                bridge.urgencyLevel === "now"
                  ? "var(--bridge-danger)"
                  : "var(--bridge-accent)"
              }
            >
              {bridge.urgencyLevel === "now"
                ? "Urgent"
                : bridge.urgencyLevel === "today"
                  ? "Needed today"
                  : "Needed tomorrow"}
            </LabelTag>
            {bridge.urgencyDeadline && (
              <p className="font-mono text-xs text-bridge-muted">
                Deadline: {new Date(bridge.urgencyDeadline).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {/* Stakes */}
        {bridge.stakesSummary && (
          <div className="bg-bridge-accent-light border-l-[3px] border-bridge-accent p-4 mb-6">
            <LabelTag className="mb-1 block text-bridge-accent">
              Stakes
            </LabelTag>
            <p className="font-serif text-sm">{bridge.stakesSummary}</p>
          </div>
        )}

        {/* Confusion summary */}
        {bridge.confusionSummary && (
          <div className="bg-card border border-border p-5 mb-6">
            <LabelTag className="mb-2 block">What they need help with</LabelTag>
            <p className="font-sans text-sm text-bridge-secondary leading-relaxed">
              {bridge.confusionSummary}
            </p>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-bridge-bg p-4 mb-8">
          <p className="font-sans text-xs text-bridge-secondary leading-relaxed">
            Review each question below. You can <strong>confirm</strong> the
            suggested answer, <strong>edit</strong> it, or{" "}
            <strong>record</strong> an audio response. You don&apos;t need to
            answer everything — submit what you can.
          </p>
        </div>

        {/* Sections + Questions */}
        {bridge.sections.map((section) => (
          <SectionCard
            key={section.id}
            section={section}
            mode="expert"
            onRespond={handleRespond}
            audioRecorderSlot={(questionId) => (
              <AudioRecorder
                bridgeId={bridge.id}
                onRecordingComplete={(url) =>
                  handleAudioComplete(questionId, url)
                }
              />
            )}
          />
        ))}

        {/* Submit */}
        <div className="sticky bottom-0 bg-bridge-bg/95 backdrop-blur-sm border-t border-border p-4 -mx-10 px-10 mt-8">
          <div className="flex items-center justify-between">
            <p className="font-sans text-xs text-bridge-muted">
              {answeredCount} of {totalQuestions}{" "}
              {totalQuestions === 1 ? "question" : "questions"} answered
            </p>
            <Button
              onClick={handleSubmit}
              disabled={submitting || answeredCount === 0}
            >
              {submitting
                ? "Submitting..."
                : answeredCount < totalQuestions
                  ? "Submit what I have"
                  : "Submit all responses"}
            </Button>
          </div>
          {error && (
            <p className="font-sans text-xs text-bridge-danger mt-2">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
