import type { MorphToken } from '../engine/text/furiganaAlign';

export interface RawKuromojiToken {
  surface_form: string;
  reading?: string;
}

/**
 * Normalizes raw Kuromoji tokenizer output into MorphToken[], preserving any
 * whitespace or non-morphemic gaps skipped by the tokenizer so concatenation
 * of `surface` always equals the original line. Mirrors `analyze_lines_native` in Rust.
 */
export function normalizeKuromojiTokens(
  line: string,
  rawTokens: ReadonlyArray<RawKuromojiToken>
): MorphToken[] {
  if (line.trim().length === 0) return [];
  const lineTokens: MorphToken[] = [];
  let cursor = 0;

  for (const t of rawTokens) {
    const surface = t.surface_form;
    if (!surface) continue;
    const reading = t.reading && t.reading !== '*' ? t.reading : undefined;
    const pos = line.indexOf(surface, cursor);
    if (pos !== -1) {
      if (pos > cursor) {
        lineTokens.push({ surface: line.slice(cursor, pos), reading: undefined });
      }
      lineTokens.push({ surface, reading });
      cursor = pos + surface.length;
    } else {
      lineTokens.push({ surface, reading });
    }
  }

  if (cursor < line.length) {
    lineTokens.push({ surface: line.slice(cursor), reading: undefined });
  }
  return lineTokens;
}
