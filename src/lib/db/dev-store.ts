/**
 * In-memory database for local development.
 * Used when NEXT_PUBLIC_SUPABASE_URL is a placeholder.
 * Data resets on server restart.
 */

import type {
  Bridge,
  BridgeInsert,
  Section,
  SectionInsert,
  Question,
  QuestionInsert,
  ContradictionItem,
} from "./types";

// ─── Storage ──────────────────────────────────────────
// Attached to `global` so data survives hot reloads and is shared
// across all Next.js module instances in the same process.

type DevGlobal = typeof globalThis & {
  __devBridges?: Map<string, Bridge>;
  __devSections?: Map<string, Section>;
  __devQuestions?: Map<string, Question>;
};

const g = global as DevGlobal;

const bridges: Map<string, Bridge> =
  g.__devBridges ?? (g.__devBridges = new Map());
const sections: Map<string, Section> =
  g.__devSections ?? (g.__devSections = new Map());

const questions: Map<string, Question> =
  g.__devQuestions ?? (g.__devQuestions = new Map());

function uuid(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

// ─── Bridges ──────────────────────────────────────────

export function createBridge(data: BridgeInsert): Bridge {
  const bridge: Bridge = {
    ...data,
    id: data.id ?? uuid(),
    expert_token: uuid(),
    created_at: now(),
    updated_at: now(),
  };
  bridges.set(bridge.id, bridge);
  return bridge;
}

export function getBridge(id: string): Bridge | null {
  return bridges.get(id) ?? null;
}

export function getBridgeByToken(token: string): Bridge | null {
  for (const bridge of bridges.values()) {
    if (bridge.expert_token === token) return bridge;
  }
  return null;
}

export function updateBridge(id: string, data: Partial<Bridge>): Bridge {
  const existing = bridges.get(id);
  if (!existing) throw new Error(`Bridge ${id} not found`);
  const updated = { ...existing, ...data, updated_at: now() };
  bridges.set(id, updated);
  return updated;
}

export function updateBridgeStatus(
  id: string,
  status: Bridge["status"]
): Bridge {
  return updateBridge(id, { status });
}

// ─── Sections ─────────────────────────────────────────

export function createSections(inserts: SectionInsert[]): Section[] {
  const result: Section[] = [];
  for (const data of inserts) {
    const section: Section = {
      ...data,
      id: data.id ?? uuid(),
      created_at: now(),
    };
    sections.set(section.id, section);
    result.push(section);
  }
  return result.sort((a, b) => a.order_index - b.order_index);
}

export function getSectionsForBridge(bridgeId: string): Section[] {
  return [...sections.values()]
    .filter((s) => s.bridge_id === bridgeId)
    .sort((a, b) => a.order_index - b.order_index);
}

// ─── Questions ────────────────────────────────────────

export function createQuestions(inserts: QuestionInsert[]): Question[] {
  const result: Question[] = [];
  for (const data of inserts) {
    const question: Question = {
      ...data,
      id: data.id ?? uuid(),
      created_at: now(),
      updated_at: now(),
    };
    questions.set(question.id, question);
    result.push(question);
  }
  return result.sort((a, b) => a.order_index - b.order_index);
}

export function getQuestionsForBridge(bridgeId: string): Question[] {
  return [...questions.values()]
    .filter((q) => q.bridge_id === bridgeId)
    .sort((a, b) => a.order_index - b.order_index);
}

export function getQuestionsForSection(sectionId: string): Question[] {
  return [...questions.values()]
    .filter((q) => q.section_id === sectionId)
    .sort((a, b) => a.order_index - b.order_index);
}

export function updateQuestionResponse(
  questionId: string,
  data: {
    response_type: Question["response_type"];
    response_text: string | null;
    audio_file_url?: string | null;
  }
): Question {
  const existing = questions.get(questionId);
  if (!existing) throw new Error(`Question ${questionId} not found`);
  const updated = { ...existing, ...data, updated_at: now() };
  questions.set(questionId, updated);
  return updated;
}

export function updateQuestionContradictions(
  questionId: string,
  contradictions: ContradictionItem[]
): Question {
  const existing = questions.get(questionId);
  if (!existing) throw new Error(`Question ${questionId} not found`);
  const updated = { ...existing, contradictions, updated_at: now() };
  questions.set(questionId, updated);
  return updated;
}

// ─── Composite ────────────────────────────────────────

export interface BridgeWithDetails extends Bridge {
  sections: (Section & { questions: Question[] })[];
}

export function getBridgeWithDetails(
  bridgeId: string
): BridgeWithDetails | null {
  const bridge = getBridge(bridgeId);
  if (!bridge) return null;

  const bridgeSections = getSectionsForBridge(bridgeId);
  const bridgeQuestions = getQuestionsForBridge(bridgeId);

  const sectionsWithQuestions = bridgeSections.map((section) => ({
    ...section,
    questions: bridgeQuestions.filter((q) => q.section_id === section.id),
  }));

  return { ...bridge, sections: sectionsWithQuestions };
}

export function getBridgeByTokenWithDetails(
  token: string
): BridgeWithDetails | null {
  const bridge = getBridgeByToken(token);
  if (!bridge) return null;

  const bridgeSections = getSectionsForBridge(bridge.id);
  const bridgeQuestions = getQuestionsForBridge(bridge.id);

  const sectionsWithQuestions = bridgeSections.map((section) => ({
    ...section,
    questions: bridgeQuestions.filter((q) => q.section_id === section.id),
  }));

  return { ...bridge, sections: sectionsWithQuestions };
}
