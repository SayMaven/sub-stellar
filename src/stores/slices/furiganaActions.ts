import type { RubyToken, SubtitleLine } from '../../types';
import {
  alignReading,
  applyFuriganaEdit,
  applyPlainEdit,
  containsKanji,
  hasFurigana,
  markdownToSegments,
  segmentsFromMorphTokens,
  segmentsToMarkdown,
  segmentsToPlain,
  stripRuby,
  type FuriganaEdit,
  type FuriganaSegment,
} from '../../engine/text/furiganaAlign';
import { furiganaService } from '../../services/furiganaService';
import { emitNotice, relabelLine } from './timingHelpers';
import type { AutoFuriganaAllResult, StudioGet, StudioSet, StudioStoreState } from './studioTypes';

type FuriganaActionKeys =
  | 'setTokensForLine'
  | 'updateLinePlainText'
  | 'setLineReading'
  | 'editLineFurigana'
  | 'autoFuriganaLine'
  | 'autoFuriganaAll';

export function createFuriganaActions(
  set: StudioSet,
  get: StudioGet
): Pick<StudioStoreState, FuriganaActionKeys> {
  return {
    setTokensForLine: (lineId: string, tokens: RubyToken[], serializedText?: string) => {
      const { lines } = get();
      set({
        lines: lines.map((l) => {
          if (l.id !== lineId) return l;
          const startTime = tokens[0]?.startTime ?? l.startTime;
          const endTime = tokens[tokens.length - 1]?.endTime ?? l.endTime;
          return {
            ...l,
            text: serializedText ?? l.text,
            startTime,
            endTime,
            tokens,
          };
        }),
      });
    },

    updateLinePlainText: (id: string, plain: string) => {
      // Power users typing {Kanji|Ruby} directly keep the raw-syntax behavior.
      if (/\{[^|{}]+\|[^|{}]+\}/.test(plain)) {
        get().updateLineText(id, plain);
        return;
      }
      set({
        lines: get().lines.map((l) => {
          if (l.id !== id) return l;
          const segments = applyPlainEdit(markdownToSegments(l.text), plain);
          return relabelLine(l, segmentsToMarkdown(segments)).line;
        }),
      });
    },

    setLineReading: (id: string, reading: string) => {
      const line = get().lines.find((l) => l.id === id);
      if (!line) return { ok: false, message: 'Baris tidak ditemukan.' };

      const plain = stripRuby(line.text);
      let segments: FuriganaSegment[];
      if (reading.trim().length === 0) {
        segments = markdownToSegments(plain);
      } else {
        const aligned = alignReading(plain, reading, markdownToSegments(line.text));
        if (!aligned.ok) return { ok: false, message: aligned.error.message };
        segments = aligned.segments;
      }

      const relabeled = relabelLine(line, segmentsToMarkdown(segments));
      if (relabeled.line.text === line.text) return { ok: true };
      set({ lines: get().lines.map((l) => (l.id === id ? relabeled.line : l)) });
      if (relabeled.timingReset) {
        emitNotice('Timing kata direset karena segmentasi berubah.');
      }
      return { ok: true };
    },

    editLineFurigana: (id: string, edit: FuriganaEdit) => {
      const line = get().lines.find((l) => l.id === id);
      if (!line) return;
      const current = markdownToSegments(line.text);
      const next = applyFuriganaEdit(current, edit);
      if (next === current) return;
      const relabeled = relabelLine(line, segmentsToMarkdown(next));
      set({ lines: get().lines.map((l) => (l.id === id ? relabeled.line : l)) });
      if (relabeled.timingReset) {
        emitNotice('Timing kata direset karena segmentasi berubah.');
      }
    },

    autoFuriganaLine: async (id: string) => {
      const line = get().lines.find((l) => l.id === id);
      if (!line) return { ok: false, message: 'Baris tidak ditemukan.' };
      const plain = stripRuby(line.text);
      if (!containsKanji(plain)) {
        return { ok: true, message: 'Tidak ada kanji di baris ini.' };
      }
      try {
        const [tokens] = await furiganaService.analyze([plain]);
        const segments = segmentsFromMorphTokens(tokens ?? []);
        if (segmentsToPlain(segments) !== plain) {
          return { ok: false, message: 'Hasil analisis tidak cocok dengan teks asli.' };
        }
        // The line may have been edited while the worker was busy.
        const latest = get().lines.find((l) => l.id === id);
        if (!latest || latest.text !== line.text) {
          return { ok: false, message: 'Baris berubah saat dianalisis, coba lagi.' };
        }
        const relabeled = relabelLine(latest, segmentsToMarkdown(segments));
        set({ lines: get().lines.map((l) => (l.id === id ? relabeled.line : l)) });
        if (relabeled.timingReset) {
          emitNotice('Timing kata direset karena segmentasi berubah.');
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : String(err) };
      }
    },

    autoFuriganaAll: async ({ overwrite, onProgress, signal }) => {
      const snapshot = get().lines;
      const targets = snapshot
        .map((line) => ({ line, plain: stripRuby(line.text) }))
        .filter(({ line, plain }) => containsKanji(plain) && (overwrite || !hasFurigana(line.text)));

      const result: AutoFuriganaAllResult = {
        total: snapshot.length,
        processed: 0,
        skipped: snapshot.length - targets.length,
        failed: 0,
        timingReset: 0,
        cancelled: false,
      };
      if (targets.length === 0) return result;

      const analyzed = await furiganaService.analyzeAll(
        targets.map((t) => t.plain),
        { onProgress, signal }
      );

      const updates = new Map<string, { original: string; next: SubtitleLine }>();
      targets.forEach((target, k) => {
        const tokens = analyzed[k];
        if (!tokens) return;
        const segments = segmentsFromMorphTokens(tokens);
        if (segmentsToPlain(segments) !== target.plain) {
          result.failed++;
          return;
        }
        const relabeled = relabelLine(target.line, segmentsToMarkdown(segments));
        if (relabeled.timingReset) result.timingReset++;
        updates.set(target.line.id, { original: target.line.text, next: relabeled.line });
      });

      // Never overwrite a line the user edited while the analysis was running.
      set({
        lines: get().lines.map((l) => {
          const update = updates.get(l.id);
          if (!update) return l;
          if (l.text !== update.original) {
            result.failed++;
            return l;
          }
          result.processed++;
          return update.next;
        }),
      });
      result.cancelled = Boolean(signal?.cancelled);
      return result;
    },
  };
}
