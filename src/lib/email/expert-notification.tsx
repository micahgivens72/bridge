import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
} from "@react-email/components";
import { render } from "@react-email/components";
import type { UrgencyLevel } from "@/lib/db/types";

interface ExpertNotificationEmailProps {
  confusionSummary: string;
  stakesSummary: string;
  questionCount: number;
  urgencyLevel: UrgencyLevel;
  urgencyDeadline: string | null;
  respondUrl: string;
}

const urgencyLabels: Record<UrgencyLevel, string> = {
  now: "Urgent — response needed within 2 hours",
  today: "Needed today — response needed within 8 hours",
  tomorrow: "Needed tomorrow — response needed within 24 hours",
  none: "No rush — respond when you can",
};

export function ExpertNotificationEmail({
  confusionSummary,
  stakesSummary,
  questionCount,
  urgencyLevel,
  urgencyDeadline,
  respondUrl,
}: ExpertNotificationEmailProps) {
  return (
    <Html>
      <Head />
      <Body style={body}>
        <Container style={container}>
          <Text style={logo}>Bridge</Text>

          <Text style={heading}>Someone needs your expertise</Text>

          <Text style={paragraph}>
            A colleague is confused about something you likely have context on.
            Bridge has analyzed their confusion and prepared {questionCount}{" "}
            {questionCount === 1 ? "question" : "questions"} with suggested
            answers for you to review.
          </Text>

          <Section style={summaryBox}>
            <Text style={summaryLabel}>What they need help with</Text>
            <Text style={summaryText}>{confusionSummary}</Text>
          </Section>

          <Section style={stakesBox}>
            <Text style={summaryLabel}>Stakes</Text>
            <Text style={summaryText}>{stakesSummary}</Text>
          </Section>

          <Text style={urgencyText}>{urgencyLabels[urgencyLevel]}</Text>
          {urgencyDeadline && (
            <Text style={deadlineText}>
              Deadline: {new Date(urgencyDeadline).toLocaleString()}
            </Text>
          )}

          <Section style={ctaSection}>
            <Button style={ctaButton} href={respondUrl}>
              Review & respond
            </Button>
          </Section>

          <Text style={footerNote}>
            Most questions have pre-drafted answers — you may only need to
            confirm or make small edits. You can submit partial responses at any
            time.
          </Text>

          <Hr style={divider} />

          <Text style={footer}>
            This is an automated message from Bridge. You received this because
            someone identified you as having expertise they need. No account is
            required to respond.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderExpertNotification(
  props: ExpertNotificationEmailProps
): Promise<string> {
  return render(<ExpertNotificationEmail {...props} />);
}

// ─── Styles ───────────────────────────────────────────

const body = {
  backgroundColor: "#F5F3EF",
  fontFamily:
    "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  margin: "0",
  padding: "0",
};

const container = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #E5E1DB",
  borderRadius: "2px",
  margin: "40px auto",
  maxWidth: "560px",
  padding: "40px",
};

const logo = {
  color: "#C17832",
  fontFamily: "'Georgia', serif",
  fontSize: "14px",
  fontWeight: "500" as const,
  letterSpacing: "0.08em",
  margin: "0 0 24px 0",
  textTransform: "uppercase" as const,
};

const heading = {
  color: "#1A1A1A",
  fontFamily: "'Georgia', serif",
  fontSize: "24px",
  fontWeight: "400" as const,
  lineHeight: "1.3",
  margin: "0 0 16px 0",
};

const paragraph = {
  color: "#555555",
  fontSize: "14px",
  lineHeight: "1.6",
  margin: "0 0 24px 0",
};

const summaryBox = {
  backgroundColor: "#F5F3EF",
  borderLeft: "3px solid #C17832",
  margin: "0 0 16px 0",
  padding: "16px",
};

const stakesBox = {
  backgroundColor: "#F5F3EF",
  borderLeft: "3px solid #B8463E",
  margin: "0 0 16px 0",
  padding: "16px",
};

const summaryLabel = {
  color: "#888888",
  fontSize: "10px",
  fontWeight: "600" as const,
  letterSpacing: "0.08em",
  margin: "0 0 8px 0",
  textTransform: "uppercase" as const,
};

const summaryText = {
  color: "#1A1A1A",
  fontFamily: "'Georgia', serif",
  fontSize: "14px",
  fontStyle: "italic" as const,
  lineHeight: "1.5",
  margin: "0",
};

const urgencyText = {
  color: "#1A1A1A",
  fontSize: "13px",
  fontWeight: "600" as const,
  margin: "0 0 4px 0",
};

const deadlineText = {
  color: "#888888",
  fontFamily: "monospace",
  fontSize: "12px",
  margin: "0 0 24px 0",
};

const ctaSection = {
  margin: "24px 0",
  textAlign: "center" as const,
};

const ctaButton = {
  backgroundColor: "#C17832",
  borderRadius: "2px",
  color: "#FFFFFF",
  display: "inline-block",
  fontSize: "14px",
  fontWeight: "600" as const,
  lineHeight: "1",
  padding: "14px 32px",
  textDecoration: "none",
};

const footerNote = {
  color: "#888888",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0 0 24px 0",
};

const divider = {
  borderColor: "#E5E1DB",
  margin: "0 0 16px 0",
};

const footer = {
  color: "#AAAAAA",
  fontSize: "11px",
  lineHeight: "1.5",
  margin: "0",
};
