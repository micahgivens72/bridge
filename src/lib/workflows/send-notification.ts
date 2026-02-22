import { inngest } from "@/lib/inngest/client";
import { getBridgeWithDetails } from "@/lib/db/queries";
import { renderExpertNotification } from "@/lib/email/expert-notification";
import { Resend } from "resend";
import type { UrgencyLevel } from "@/lib/db/types";

export const sendNotificationWorkflow = inngest.createFunction(
  {
    id: "send-expert-notification",
    name: "Send Expert Notification",
    retries: 3,
  },
  { event: "bridge/expert.notification.requested" },
  async ({ event, step }) => {
    const { bridgeId } = event.data as { bridgeId: string };

    // Step 1: Load bridge data
    const bridge = await step.run("load-bridge", async () => {
      const b = await getBridgeWithDetails(bridgeId);
      if (!b) throw new Error(`Bridge ${bridgeId} not found`);
      if (!b.expert_email) throw new Error(`Bridge ${bridgeId} has no expert email`);
      return b;
    });

    // Step 2: Render and send email
    await step.run("send-email", async () => {
      const questionCount = bridge.sections.reduce(
        (sum, s) => sum + s.questions.length,
        0
      );

      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const respondUrl = `${appUrl}/respond/${bridge.expert_token}`;

      const html = await renderExpertNotification({
        confusionSummary:
          bridge.confusion_analysis?.summary ?? "Context needed",
        stakesSummary: bridge.stakes_summary ?? "Important context transfer",
        questionCount,
        urgencyLevel: (bridge.urgency_level as UrgencyLevel) ?? "none",
        urgencyDeadline: bridge.urgency_deadline,
        respondUrl,
      });

      const resend = new Resend(process.env.RESEND_API_KEY);

      await resend.emails.send({
        from: "Bridge <bridge@updates.getbridge.ai>",
        to: bridge.expert_email!,
        subject: `Someone needs your expertise — ${questionCount} ${questionCount === 1 ? "question" : "questions"} to review`,
        html,
      });
    });

    return { bridgeId, status: "notification_sent" };
  }
);
