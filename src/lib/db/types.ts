// Database types matching supabase-schema.sql
// Manually defined since we're not using Supabase CLI codegen yet

export type BridgeStatus =
  | "analyzing"
  | "questions_ready"
  | "sent"
  | "in_progress"
  | "completed"
  | "delivered";

export type DocumentType = "paste" | "pdf" | "docx" | "freeform";

export type UrgencyLevel = "now" | "today" | "tomorrow" | "none";

export type ResponseType = "confirmed" | "typed" | "audio";

export type ChatRole = "user" | "assistant";

export interface SentenceRow {
  index: number;
  text: string;
  start: number;
  end: number;
}

export interface HighlightedRange {
  sentenceIndex: number;
  text: string;
}

export interface ConfusionAnalysis {
  summary: string;
  highlights: {
    sentenceIndex: number;
    explanation: string;
  }[];
}

export interface ContradictionItem {
  doc_excerpt: string;
  expert_says: string;
  explanation: string;
}

export interface FlagItem {
  type: "contradiction" | "uncertainty" | "missing" | "important";
  text: string;
}

export interface Bridge {
  id: string;
  sender_id: string;
  status: BridgeStatus;
  document_text: string | null;
  document_file_url: string | null;
  document_type: DocumentType | null;
  document_sentences: SentenceRow[] | null;
  highlighted_ranges: HighlightedRange[] | null;
  freeform_text: string | null;
  confusion_analysis: ConfusionAnalysis | null;
  expert_email: string | null;
  expert_token: string | null;
  expert_name: string | null;
  urgency_level: UrgencyLevel | null;
  urgency_deadline: string | null;
  stakes_summary: string | null;
  expert_reason: string | null;
  synthesized_package: unknown | null;
  flags: FlagItem[] | null;
  created_at: string;
  updated_at: string;
}

export interface Section {
  id: string;
  bridge_id: string;
  order_index: number;
  title: string | null;
  created_at: string;
}

export interface Question {
  id: string;
  section_id: string;
  bridge_id: string;
  order_index: number;
  question_text: string;
  highlighted_sentence_indices: number[] | null;
  predraft_text: string | null;
  predraft_confidence: number | null;
  response_type: ResponseType | null;
  response_text: string | null;
  audio_file_url: string | null;
  contradictions: ContradictionItem[] | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  bridge_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

// Insert types (omit auto-generated fields)
export type BridgeInsert = Omit<Bridge, "id" | "created_at" | "updated_at"> & {
  id?: string;
};

export type SectionInsert = Omit<Section, "id" | "created_at"> & {
  id?: string;
};

export type QuestionInsert = Omit<Question, "id" | "created_at" | "updated_at"> & {
  id?: string;
};
