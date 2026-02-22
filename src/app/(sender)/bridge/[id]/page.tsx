"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { LabelTag } from "@/components/label-tag";
import { Flower } from "@/components/flower";
import { TypingIndicator } from "@/components/typing-indicator";
import { SectionCard } from "@/components/section-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import type { ContradictionItem, ResponseType } from "@/lib/db/types";

interface BridgeData {
  id: string;
  status: string;
  stakes_summary: string | null;
  expert_email: string | null;
  expert_token: string | null;
  urgency_level: string | null;
  confusion_analysis: {
    summary: string;
    highlights: { sentenceIndex: number; explanation: string }[];
  } | null;
  sections: {
    id: string;
    title: string | null;
    order_index: number;
    questions: {
      id: string;
      question_text: string;
      predraft_text: string | null;
      predraft_confidence: number | null;
      response_text: string | null;
      response_type: ResponseType | null;
      audio_file_url: string | null;
      contradictions: ContradictionItem[] | null;
    }[];
  }[];
}

export default function BridgeViewPage() {
  const params = useParams();
  const bridgeId = params.id as string;
  const [bridge, setBridge] = useState<BridgeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Send-to-expert state
  const [sendEmail, setSendEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // Fetch bridge data
  const fetchBridge = useCallback(async () => {
    try {
      const res = await fetch(`/api/bridges/${bridgeId}`);
      if (!res.ok) throw new Error("Bridge not found");
      const data = await res.json();
      setBridge(data);

      // Store for dev nav
      if (data.expert_token && typeof window !== "undefined") {
        const detail = { bridgeId, token: data.expert_token };
        sessionStorage.setItem("dev-last-bridge", JSON.stringify(detail));
        window.dispatchEvent(
          new CustomEvent("dev-bridge-created", { detail })
        );
      }

      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bridge");
      return null;
    } finally {
      setLoading(false);
    }
  }, [bridgeId]);

  // Initial fetch + polling during analysis
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    async function initialFetch() {
      const data = await fetchBridge();
      if (data?.status === "analyzing") {
        interval = setInterval(async () => {
          const updated = await fetchBridge();
          if (updated && updated.status !== "analyzing") {
            clearInterval(interval);
          }
        }, 3000);
      }
    }

    initialFetch();
    return () => clearInterval(interval);
  }, [fetchBridge]);

  // Supabase Realtime for live updates after analysis
  useEffect(() => {
    if (!bridge || bridge.status === "analyzing") return;

    const supabase = createClient();
    const channel = supabase
      .channel(`bridge-${bridgeId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bridges",
          filter: `id=eq.${bridgeId}`,
        },
        () => {
          fetchBridge();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "questions",
          filter: `bridge_id=eq.${bridgeId}`,
        },
        () => {
          fetchBridge();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bridgeId, bridge?.status, fetchBridge]);

  // Pre-fill email from bridge data
  useEffect(() => {
    if (bridge?.expert_email && !sendEmail) {
      setSendEmail(bridge.expert_email);
    }
  }, [bridge?.expert_email, sendEmail]);

  const sendToExpert = async (email: string) => {
    setSending(true);
    setSendError(null);

    try {
      const res = await fetch(`/api/bridges/${bridgeId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expertEmail: email }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to send");
      }

      await fetchBridge();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const handleSend = async () => {
    if (!sendEmail.trim()) return;
    await sendToExpert(sendEmail.trim());
  };

  const handleSkipSend = async () => {
    await sendToExpert("demo@demo.com");
  };

  if (loading) {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center">
          <Flower size={24} />
          <TypingIndicator className="mt-4" />
          <p className="font-sans text-sm text-bridge-secondary mt-3">
            Loading bridge...
          </p>
        </div>
      </div>
    );
  }

  if (error || !bridge) {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center">
          <p className="font-sans text-sm text-bridge-danger">
            {error || "Bridge not found"}
          </p>
        </div>
      </div>
    );
  }

  if (bridge.status === "analyzing") {
    return (
      <div className="min-h-screen relative">
        <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center">
          <Flower size={24} />
          <TypingIndicator className="mt-4" />
          <p className="font-sans text-sm text-bridge-secondary mt-3">
            Analyzing your document...
          </p>
          <p className="font-sans text-xs text-bridge-muted mt-1">
            This usually takes 15-30 seconds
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
              {bridge.status === "completed" || bridge.status === "delivered"
                ? "Responses received"
                : "Analysis ready"}
            </h1>
          </div>
          <Flower size={20} />
        </header>

        {/* Status */}
        <div className="mb-6">
          <StatusBadge status={bridge.status} />
          {bridge.expert_email &&
            bridge.status !== "questions_ready" && (
              <p className="font-sans text-xs text-bridge-muted mt-2">
                Expert: {bridge.expert_email}
              </p>
            )}
        </div>

        {/* Stakes */}
        {bridge.stakes_summary && (
          <div className="bg-bridge-accent-light border-l-[3px] border-bridge-accent p-4 mb-6">
            <LabelTag className="mb-1 block text-bridge-accent">
              Stakes
            </LabelTag>
            <p className="font-serif text-sm">{bridge.stakes_summary}</p>
          </div>
        )}

        {/* Confusion Summary */}
        {bridge.confusion_analysis && (
          <div className="bg-card border border-border p-5 mb-6">
            <LabelTag className="mb-2 block">Confusion analysis</LabelTag>
            <p className="font-sans text-sm text-bridge-secondary leading-relaxed">
              {bridge.confusion_analysis.summary}
            </p>
          </div>
        )}

        {/* Sections + Questions */}
        {bridge.sections.map((section) => (
          <SectionCard key={section.id} section={section} mode="sender" />
        ))}

        {/* Send to expert panel */}
        {bridge.status === "questions_ready" && (
          <div className="bg-card border border-border p-6 mt-8 animate-fade-in">
            <LabelTag className="mb-3 block">Send to expert</LabelTag>
            <p className="font-sans text-sm text-bridge-secondary mb-4">
              Review the questions above, then send them to your expert for
              answers.
            </p>
            <div className="flex gap-3">
              <Input
                type="email"
                placeholder="Expert's email address"
                value={sendEmail}
                onChange={(e) => setSendEmail(e.target.value)}
                className="flex-1"
              />
              <Button
                onClick={handleSend}
                disabled={sending || !sendEmail.trim()}
              >
                {sending ? "Sending..." : "Send"}
              </Button>
            </div>
            <button
              onClick={handleSkipSend}
              className="mt-3 font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors underline underline-offset-2"
              disabled={sending}
            >
              Skip — open expert view directly →
            </button>
            {sendError && (
              <p className="font-sans text-xs text-bridge-danger mt-2">
                {sendError}
              </p>
            )}
          </div>
        )}

        {/* Waiting for expert — show the respond link directly */}
        {(bridge.status === "sent" || bridge.status === "in_progress") && (
          <div className="py-8">
            <div className="text-center mb-6">
              <TypingIndicator className="inline-flex" />
              <p className="font-sans text-sm text-bridge-secondary mt-3">
                {bridge.status === "sent"
                  ? "Waiting for expert to open the link..."
                  : "Expert is responding..."}
              </p>
            </div>
            {bridge.expert_token && (
              <div className="bg-bridge-bg border border-border p-4">
                <LabelTag className="mb-2 block">Expert respond link</LabelTag>
                <div className="flex items-center gap-3">
                  <a
                    href={`/respond/${bridge.expert_token}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-bridge-accent underline underline-offset-2 break-all flex-1"
                  >
                    {typeof window !== "undefined" ? window.location.origin : ""}/respond/{bridge.expert_token}
                  </a>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      window.open(`/respond/${bridge.expert_token}`, "_blank")
                    }
                  >
                    Open →
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Completed */}
        {(bridge.status === "completed" || bridge.status === "delivered") && (
          <div className="text-center py-8">
            <p className="font-sans text-sm text-bridge-green font-medium">
              All responses received
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, { text: string; className: string }> = {
    analyzing: {
      text: "Analyzing",
      className: "bg-bridge-blue-light text-bridge-blue",
    },
    questions_ready: {
      text: "Questions ready",
      className: "bg-bridge-accent-light text-bridge-accent",
    },
    sent: {
      text: "Sent to expert",
      className: "bg-bridge-blue-light text-bridge-blue",
    },
    in_progress: {
      text: "Expert responding",
      className: "bg-bridge-accent-light text-bridge-accent",
    },
    completed: {
      text: "Complete",
      className: "bg-bridge-green-light text-bridge-green",
    },
    delivered: {
      text: "Delivered",
      className: "bg-bridge-green-light text-bridge-green",
    },
  };

  const label = labels[status] ?? {
    text: status,
    className: "bg-bridge-bg text-bridge-muted",
  };

  return (
    <span
      className={`inline-block px-3 py-1 font-mono text-[11px] uppercase tracking-wider ${label.className}`}
    >
      {label.text}
    </span>
  );
}
