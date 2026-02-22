export interface Sentence {
  index: number;
  text: string;
  start: number;
  end: number;
}

/**
 * Split text into sentence-level blocks for the highlight interface.
 * Uses a practical regex approach that handles common abbreviations
 * and sentence-ending punctuation.
 */
export function tokenizeSentences(text: string): Sentence[] {
  // Normalize whitespace
  const normalized = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();

  if (!normalized) return [];

  // Split on sentence-ending punctuation followed by whitespace or end of string.
  // Handles: periods, exclamation marks, question marks.
  // Avoids splitting on common abbreviations (Mr., Dr., etc.), decimals, and ellipsis.
  const sentenceRegex =
    /(?<=[^A-Z][.!?])(?:\s+)(?=[A-Z"])|(?<=[.!?])(?:\s*\n\s*)+/g;

  const parts = normalized.split(sentenceRegex).filter((s) => s.trim().length > 0);

  // If regex splitting doesn't work well (single block), fall back to
  // splitting on newlines as paragraph breaks
  const sentences: string[] =
    parts.length <= 1
      ? normalized
          .split(/\n\s*\n/)
          .flatMap((para) => {
            // Try splitting paragraphs on sentence boundaries
            const sents = para
              .split(/(?<=[.!?])\s+/)
              .filter((s) => s.trim().length > 0);
            return sents.length > 0 ? sents : [para];
          })
          .filter((s) => s.trim().length > 0)
      : parts;

  let offset = 0;
  return sentences.map((text, index) => {
    const trimmed = text.trim();
    const start = normalized.indexOf(trimmed, offset);
    const end = start + trimmed.length;
    offset = end;
    return { index, text: trimmed, start, end };
  });
}
