import type { RubyToken, SubtitleLine } from '../../types';
import { tokenizeSubtitleText } from '../../engine/text/RubyLayout';

export function roundTime(t: number): number {
  return Math.round(t * 1000) / 1000;
}

export function shiftLineTiming(line: SubtitleLine, deltaSeconds: number): SubtitleLine {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds === 0) return line;
  const clampedDelta = Math.max(-line.startTime, deltaSeconds);
  if (Math.abs(clampedDelta) < 0.0005) return line;

  const nextStart = roundTime(Math.max(0, line.startTime + clampedDelta));
  const nextEnd = roundTime(Math.max(nextStart + 0.1, line.endTime + clampedDelta));
  const actualDelta = nextStart - line.startTime;

  const shiftedTokens: RubyToken[] = line.tokens.map((tok, i) => ({
    ...tok,
    startTime:
      i === 0 ? nextStart : roundTime(Math.max(nextStart, tok.startTime + actualDelta)),
    endTime:
      i === line.tokens.length - 1
        ? nextEnd
        : roundTime(Math.max(nextStart + 0.05, tok.endTime + actualDelta)),
  }));

  return {
    ...line,
    startTime: nextStart,
    endTime: nextEnd,
    tokens: shiftedTokens,
  };
}

export function shiftSubtitleLines(
  lines: SubtitleLine[],
  deltaSeconds: number
): SubtitleLine[] {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds === 0) return lines;
  return lines.map((line) => shiftLineTiming(line, deltaSeconds));
}

export function buildEvenTokens(text: string, startTime: number, endTime: number): RubyToken[] {
  if (!text || text.trim().length === 0) {
    return [];
  }
  const parsed = tokenizeSubtitleText(text);
  if (parsed.length === 0) {
    return [];
  }
  const count = parsed.length;
  const step = Math.max(0.05, endTime - startTime) / count;
  return parsed.map((pt, idx) => ({
    text: pt.base,
    ruby: pt.ruby,
    startTime: roundTime(startTime + idx * step),
    endTime: roundTime(idx === count - 1 ? endTime : startTime + (idx + 1) * step),
  }));
}

export interface RelabelResult {
  line: SubtitleLine;
  /** True when the token count changed so per-word timings were re-split evenly. */
  timingReset: boolean;
}

/**
 * Applies new markdown text to a line. Per-word timings (and mute flags) are kept when the
 * token count is unchanged, otherwise they are re-split evenly.
 */
export function relabelLine(line: SubtitleLine, text: string): RelabelResult {
  const parsed = tokenizeSubtitleText(text);
  if (parsed.length > 0 && parsed.length === line.tokens.length) {
    return {
      line: {
        ...line,
        text,
        tokens: parsed.map((pt, idx) => ({
          ...line.tokens[idx],
          text: pt.base,
          ruby: pt.ruby,
        })),
      },
      timingReset: false,
    };
  }
  return {
    line: { ...line, text, tokens: buildEvenTokens(text, line.startTime, line.endTime) },
    timingReset: line.tokens.length > 0 && parsed.length !== line.tokens.length,
  };
}

export function emitNotice(message: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('substellar:notice', { detail: { message } }));
  }
}
