import { notFound } from "next/navigation";
import {
  getBridgeByTokenWithDetails,
  updateBridgeStatus,
} from "@/lib/db/queries";
import { ExpertResponseForm } from "./expert-response-form";

export default async function ExpertRespondPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const bridge = await getBridgeByTokenWithDetails(token);
  if (!bridge) return notFound();

  // Transition from "sent" to "in_progress" on first visit
  if (bridge.status === "sent") {
    await updateBridgeStatus(bridge.id, "in_progress");
  }

  // Serialize for client component
  const bridgeData = {
    id: bridge.id,
    token: bridge.expert_token!,
    status: bridge.status,
    confusionSummary: bridge.confusion_analysis?.summary ?? null,
    stakesSummary: bridge.stakes_summary,
    expertReason: bridge.expert_reason,
    urgencyLevel: bridge.urgency_level,
    urgencyDeadline: bridge.urgency_deadline,
    documentType: bridge.document_type,
    sections: bridge.sections.map((s) => ({
      id: s.id,
      title: s.title,
      questions: s.questions.map((q) => ({
        id: q.id,
        question_text: q.question_text,
        predraft_text: q.predraft_text,
        predraft_confidence: q.predraft_confidence,
        response_type: q.response_type,
        response_text: q.response_text,
        audio_file_url: q.audio_file_url,
        contradictions: q.contradictions,
      })),
    })),
  };

  return <ExpertResponseForm bridge={bridgeData} />;
}
