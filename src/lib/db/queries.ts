import type {
  Bridge,
  BridgeInsert,
  Section,
  SectionInsert,
  Question,
  QuestionInsert,
  ConfusionAnalysis,
  ContradictionItem,
  FlagItem,
} from "./types";
import * as devStore from "./dev-store";

// ─── Dev mode detection ───────────────────────────────

const isDevMode =
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder");

function getServiceClient() {
  if (isDevMode) return null;
  const { createServiceClient } = require("@/lib/supabase/server");
  return createServiceClient();
}

// ─── Bridges ───────────────────────────────────────────

export async function createBridge(data: BridgeInsert): Promise<Bridge> {
  if (isDevMode) return devStore.createBridge(data);

  const supabase = getServiceClient();
  const { data: bridge, error } = await supabase
    .from("bridges")
    .insert(data)
    .select()
    .single();

  if (error) throw new Error(`Failed to create bridge: ${error.message}`);
  return bridge;
}

export async function getBridge(id: string): Promise<Bridge | null> {
  if (isDevMode) return devStore.getBridge(id);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("bridges")
    .select()
    .eq("id", id)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to get bridge: ${error.message}`);
  }
  return data;
}

export async function getBridgeByToken(token: string): Promise<Bridge | null> {
  if (isDevMode) return devStore.getBridgeByToken(token);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("bridges")
    .select()
    .eq("expert_token", token)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to get bridge by token: ${error.message}`);
  }
  return data;
}

export async function updateBridge(
  id: string,
  data: Partial<Bridge>
): Promise<Bridge> {
  if (isDevMode) return devStore.updateBridge(id, data);

  const supabase = getServiceClient();
  const { data: bridge, error } = await supabase
    .from("bridges")
    .update(data)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update bridge: ${error.message}`);
  return bridge;
}

export async function updateBridgeAnalysis(
  id: string,
  analysis: {
    confusion_analysis: ConfusionAnalysis;
    stakes_summary: string;
    expert_reason: string | null;
    status: "questions_ready";
  }
): Promise<Bridge> {
  return updateBridge(id, analysis);
}

export async function updateBridgeStatus(
  id: string,
  status: Bridge["status"]
): Promise<Bridge> {
  return updateBridge(id, { status });
}

export async function updateBridgeSynthesis(
  id: string,
  data: {
    synthesized_package: unknown;
    flags: FlagItem[];
    status: "completed";
  }
): Promise<Bridge> {
  return updateBridge(id, data);
}

// ─── Sections ──────────────────────────────────────────

export async function createSections(
  sections: SectionInsert[]
): Promise<Section[]> {
  if (isDevMode) return devStore.createSections(sections);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("sections")
    .insert(sections)
    .select()
    .order("order_index");

  if (error) throw new Error(`Failed to create sections: ${error.message}`);
  return data;
}

export async function getSectionsForBridge(
  bridgeId: string
): Promise<Section[]> {
  if (isDevMode) return devStore.getSectionsForBridge(bridgeId);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("sections")
    .select()
    .eq("bridge_id", bridgeId)
    .order("order_index");

  if (error) throw new Error(`Failed to get sections: ${error.message}`);
  return data;
}

// ─── Questions ─────────────────────────────────────────

export async function createQuestions(
  questions: QuestionInsert[]
): Promise<Question[]> {
  if (isDevMode) return devStore.createQuestions(questions);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("questions")
    .insert(questions)
    .select()
    .order("order_index");

  if (error) throw new Error(`Failed to create questions: ${error.message}`);
  return data;
}

export async function getQuestionsForBridge(
  bridgeId: string
): Promise<Question[]> {
  if (isDevMode) return devStore.getQuestionsForBridge(bridgeId);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("questions")
    .select()
    .eq("bridge_id", bridgeId)
    .order("order_index");

  if (error) throw new Error(`Failed to get questions: ${error.message}`);
  return data;
}

export async function getQuestionsForSection(
  sectionId: string
): Promise<Question[]> {
  if (isDevMode) return devStore.getQuestionsForSection(sectionId);

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("questions")
    .select()
    .eq("section_id", sectionId)
    .order("order_index");

  if (error) throw new Error(`Failed to get questions: ${error.message}`);
  return data;
}

export async function updateQuestionResponse(
  questionId: string,
  data: {
    response_type: Question["response_type"];
    response_text: string | null;
    audio_file_url?: string | null;
  }
): Promise<Question> {
  if (isDevMode) return devStore.updateQuestionResponse(questionId, data);

  const supabase = getServiceClient();
  const { data: question, error } = await supabase
    .from("questions")
    .update(data)
    .eq("id", questionId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update question: ${error.message}`);
  return question;
}

export async function updateQuestionContradictions(
  questionId: string,
  contradictions: ContradictionItem[]
): Promise<Question> {
  if (isDevMode)
    return devStore.updateQuestionContradictions(questionId, contradictions);

  const supabase = getServiceClient();
  const { data: question, error } = await supabase
    .from("questions")
    .update({ contradictions })
    .eq("id", questionId)
    .select()
    .single();

  if (error)
    throw new Error(`Failed to update contradictions: ${error.message}`);
  return question;
}

// ─── Full bridge with sections and questions ───────────

export interface BridgeWithDetails extends Bridge {
  sections: (Section & { questions: Question[] })[];
}

export async function getBridgeWithDetails(
  bridgeId: string
): Promise<BridgeWithDetails | null> {
  if (isDevMode) return devStore.getBridgeWithDetails(bridgeId);

  const bridge = await getBridge(bridgeId);
  if (!bridge) return null;

  const sections = await getSectionsForBridge(bridgeId);
  const questions = await getQuestionsForBridge(bridgeId);

  const sectionsWithQuestions = sections.map((section) => ({
    ...section,
    questions: questions.filter((q) => q.section_id === section.id),
  }));

  return { ...bridge, sections: sectionsWithQuestions };
}

export async function getBridgeByTokenWithDetails(
  token: string
): Promise<BridgeWithDetails | null> {
  if (isDevMode) return devStore.getBridgeByTokenWithDetails(token);

  const bridge = await getBridgeByToken(token);
  if (!bridge) return null;

  const sections = await getSectionsForBridge(bridge.id);
  const questions = await getQuestionsForBridge(bridge.id);

  const sectionsWithQuestions = sections.map((section) => ({
    ...section,
    questions: questions.filter((q) => q.section_id === section.id),
  }));

  return { ...bridge, sections: sectionsWithQuestions };
}
