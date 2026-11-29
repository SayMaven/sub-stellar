import { create } from 'zustand';
import type {
  AspectRatio,
  CanvasResolutionPreset,
  StudioTab,
  SubtitleLine,
  SubtitleStyle,
  TrackMetadata,
  RubyToken,
} from '../types';
import { tokenizeSubtitleText } from '../engine/text/RubyLayout';
import { clearCachedProjectHandle } from '../services/mediaCache';
import {
  AUTOSAVE_STORAGE_KEY,
  AUTOSAVE_PATH_STORAGE_KEY,
  DEFAULT_SUBTITLE_STYLE,
  SAMPLE_SUBTITLES,
  createEmptyTrack,
} from './slices/studioDefaults';
import {
  roundTime,
  shiftLineTiming,
  shiftSubtitleLines,
  buildEvenTokens,
} from './slices/timingHelpers';
import type {
  FuriganaActionResult,
  AutoFuriganaAllResult,
  StudioStoreState,
} from './slices/studioTypes';
import { createFuriganaActions } from './slices/furiganaActions';
import { createProjectActions } from './slices/projectActions';

export {
  AUTOSAVE_STORAGE_KEY,
  AUTOSAVE_PATH_STORAGE_KEY,
  DEFAULT_SUBTITLE_STYLE,
  SAMPLE_SUBTITLES,
  shiftLineTiming,
  shiftSubtitleLines,
};
export type { FuriganaActionResult, AutoFuriganaAllResult };

const getInitialSidebarCollapsed = (): boolean => {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('substellar_sidebar_collapsed');
      if (stored !== null) return stored === 'true';
    }
  } catch {}
  return true;
};

export const useStudioStore = create<StudioStoreState>((rawSet, get) => {
  const set = (
    partial:
      | Partial<StudioStoreState>
      | ((state: StudioStoreState) => Partial<StudioStoreState>)
  ) => {
    rawSet((state) => {
      const next = typeof partial === 'function' ? partial(state) : partial;
      const touchesProjectData =
        'lines' in next ||
        'style' in next ||
        'track' in next ||
        'aspectRatio' in next ||
        'canvasResolution' in next;
      if (touchesProjectData && !('hasUnsavedChanges' in next)) {
        return { ...next, hasUnsavedChanges: true };
      }
      return next;
    });
  };

  return {
    activeTab: 'studio',
    aspectRatio: '16:9',
    canvasResolution: '1080p',
    zoom: 100,
    sidebarCollapsed: getInitialSidebarCollapsed(),
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    isMuted: false,
    isLooping: false,
    status: 'idle',
    errorMessage: null,
    projectFilePath: null,
    hasUnsavedChanges: false,
    track: createEmptyTrack(),
    lines: [],
    selectedLineId: null,
    style: DEFAULT_SUBTITLE_STYLE,

    setActiveTab: (tab: StudioTab) => set({ activeTab: tab }),
    setHasUnsavedChanges: (dirty: boolean) => set({ hasUnsavedChanges: dirty }),
    markProjectSaved: (path?: string | null) => {
      if (path !== undefined) {
        get().setProjectFilePath(path);
      }
      set({ hasUnsavedChanges: false });
    },
    setProjectFilePath: (path: string | null) => {
    set({ projectFilePath: path });
    try {
      if (typeof localStorage !== 'undefined') {
        if (path && path.trim().length > 0) {
          localStorage.setItem(AUTOSAVE_PATH_STORAGE_KEY, path.trim());
        } else {
          localStorage.removeItem(AUTOSAVE_PATH_STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage errors
    }
    if (!path) {
      void clearCachedProjectHandle();
    }
  },
  setAspectRatio: (aspect: AspectRatio) => set({ aspectRatio: aspect }),
  setCanvasResolution: (res: CanvasResolutionPreset) => set({ canvasResolution: res }),
  setZoom: (zoom: number) => set({ zoom: Math.min(200, Math.max(50, zoom)) }),
  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      try {
        localStorage.setItem('substellar_sidebar_collapsed', String(next));
      } catch {}
      return { sidebarCollapsed: next };
    }),
  setSidebarCollapsed: (collapsed: boolean) => {
    try {
      localStorage.setItem('substellar_sidebar_collapsed', String(collapsed));
    } catch {}
    set({ sidebarCollapsed: collapsed });
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  seek: (time: number) => {
    const { duration } = get();
    const clamped = Math.max(0, Math.min(duration, time));
    set({ currentTime: clamped });
  },

  stepTime: (deltaSeconds: number) => {
    const { currentTime, duration } = get();
    const next = Math.max(0, Math.min(duration, currentTime + deltaSeconds));
    set({ currentTime: next });
  },

  setVolume: (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    set({ volume: clamped, isMuted: clamped === 0 });
  },

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  toggleLoop: () => set((state) => ({ isLooping: !state.isLooping })),
  setSelectedLineId: (id: string | null) => set({ selectedLineId: id }),

  setStyle: (partial: Partial<SubtitleStyle>) =>
    set((state) => ({ style: { ...state.style, ...partial } })),

  setLines: (lines: SubtitleLine[]) =>
    set({
      lines,
      selectedLineId: lines[0]?.id || null,
      status: lines.length > 0 ? 'ready' : 'idle',
    }),

  setTrack: (trackData: Partial<TrackMetadata>) =>
    set((state) => ({
      track: { ...state.track, ...trackData },
      duration: trackData.duration ?? state.duration,
    })),

  importLyrics: (lines: SubtitleLine[], trackMetadata?: Partial<TrackMetadata>) => {
    const { track, duration } = get();
    const updatedTrack = trackMetadata ? { ...track, ...trackMetadata } : track;
    const normalizedLines = lines.map((l) => {
      if (l.tokens.length <= 1 && tokenizeSubtitleText(l.text).length > 1) {
        return {
          ...l,
          tokens: buildEvenTokens(l.text, l.startTime, l.endTime),
        };
      }
      return l;
    });
    const newDuration =
      trackMetadata?.duration ??
      (normalizedLines.length > 0
        ? Math.max(duration, normalizedLines[normalizedLines.length - 1].endTime + 2.0)
        : duration);

    set({
      lines: normalizedLines,
      track: updatedTrack,
      duration: newDuration,
      selectedLineId: normalizedLines[0]?.id || null,
      currentTime: normalizedLines[0]?.startTime ?? 0,
      status: 'ready',
      errorMessage: null,
    });
  },

  addLine: (atTime?: number) => {
    const { lines, currentTime, duration } = get();
    const start = roundTime(Math.max(0, atTime ?? currentTime));
    const end = roundTime(Math.max(start + 0.5, Math.min(duration || 180, start + 3.0)));
    const newId = `line-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newLine: SubtitleLine = {
      id: newId,
      startTime: start,
      endTime: end,
      text: '',
      translation: '',
      tokens: [],
    };
    const nextLines = [...lines, newLine].sort((a, b) => a.startTime - b.startTime);
    set({
      lines: nextLines,
      selectedLineId: newId,
      status: 'ready',
    });
    return newLine;
  },

  duplicateLine: (id: string) => {
    const { lines, duration } = get();
    const source = lines.find((l) => l.id === id);
    if (!source) return null;
    const len = Math.max(0.5, source.endTime - source.startTime);
    const newStart = roundTime(source.endTime + 0.1);
    const newEnd = roundTime(Math.min(Math.max(duration, newStart + len), newStart + len));
    const delta = newStart - source.startTime;
    const newId = `line-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const cloned: SubtitleLine = {
      ...source,
      id: newId,
      startTime: newStart,
      endTime: newEnd,
      tokens: source.tokens.map((t) => ({
        ...t,
        startTime: roundTime(t.startTime + delta),
        endTime: roundTime(t.endTime + delta),
      })),
    };
    const nextLines = [...lines, cloned].sort((a, b) => a.startTime - b.startTime);
    set({
      lines: nextLines,
      selectedLineId: newId,
      status: 'ready',
    });
    return cloned;
  },

  deleteLine: (id: string) => {
    const { lines, selectedLineId } = get();
    const idx = lines.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const nextLines = lines.filter((l) => l.id !== id);
    let nextSelected = selectedLineId;
    if (selectedLineId === id) {
      nextSelected = nextLines[Math.min(idx, nextLines.length - 1)]?.id ?? null;
    }
    set({
      lines: nextLines,
      selectedLineId: nextSelected,
      status: nextLines.length > 0 ? 'ready' : 'idle',
    });
  },

  updateLineText: (id: string, text: string) => {
    const { lines } = get();
    const parsedTokens = tokenizeSubtitleText(text);

    const updated = lines.map((l) => {
      if (l.id !== id) return l;

      // Preserve existing per-token timing ratios when token count matches
      if (l.tokens.length === parsedTokens.length && parsedTokens.length > 0) {
        return {
          ...l,
          text,
          tokens: parsedTokens.map((pt, idx) => ({
            text: pt.base,
            ruby: pt.ruby,
            startTime: l.tokens[idx].startTime,
            endTime: l.tokens[idx].endTime,
          })),
        };
      }

      return {
        ...l,
        text,
        tokens: buildEvenTokens(text, l.startTime, l.endTime),
      };
    });

    set({ lines: updated });
  },

  updateLineTranslation: (id: string, translation: string) => {
    const { lines } = get();
    set({
      lines: lines.map((l) => (l.id === id ? { ...l, translation } : l)),
    });
  },

  updateLineTiming: (id: string, startTime: number, endTime: number) => {
    const { lines } = get();
    const safeStart = roundTime(Math.max(0, startTime));
    const safeEnd = roundTime(Math.max(safeStart + 0.1, endTime));

    const updated = lines.map((l) => {
      if (l.id !== id) return l;
      const oldSpan = Math.max(0.05, l.endTime - l.startTime);
      const newSpan = Math.max(0.05, safeEnd - safeStart);

      const scaledTokens: RubyToken[] = l.tokens.map((tok, i) => {
        const relStart = (tok.startTime - l.startTime) / oldSpan;
        const relEnd = (tok.endTime - l.startTime) / oldSpan;
        return {
          ...tok,
          startTime: i === 0 ? safeStart : roundTime(safeStart + relStart * newSpan),
          endTime:
            i === l.tokens.length - 1 ? safeEnd : roundTime(safeStart + relEnd * newSpan),
        };
      });

      return {
        ...l,
        startTime: safeStart,
        endTime: safeEnd,
        tokens: scaledTokens,
      };
    });
    set({ lines: updated });
  },

  shiftSingleLineTiming: (lineId: string, deltaSeconds: number) => {
    const { lines } = get();
    set({
      lines: lines.map((l) => (l.id === lineId ? shiftLineTiming(l, deltaSeconds) : l)),
    });
  },

  shiftAllLinesTiming: (deltaSeconds: number) => {
    const { lines } = get();
    set({
      lines: shiftSubtitleLines(lines, deltaSeconds),
    });
  },

  replaceLinesFromOffsetScrub: (nextLines: SubtitleLine[]) => {
    set({ lines: nextLines });
  },

  updateTokenTiming: (lineId: string, tokenIndex: number, startTime: number, endTime: number) => {
    const { lines } = get();
    const updated = lines.map((l) => {
      if (l.id !== lineId) return l;
      if (tokenIndex < 0 || tokenIndex >= l.tokens.length) return l;

      const tokens = l.tokens.map((t) => ({ ...t }));
      const minDur = 0.05;

      const minStart = tokenIndex === 0 ? l.startTime : tokens[tokenIndex - 1].startTime + minDur;
      const maxEnd =
        tokenIndex === tokens.length - 1 ? l.endTime : tokens[tokenIndex + 1].endTime - minDur;

      const clampedStart = roundTime(
        Math.max(minStart, Math.min(startTime, maxEnd - minDur))
      );
      const clampedEnd = roundTime(
        Math.max(clampedStart + minDur, Math.min(endTime, maxEnd))
      );

      tokens[tokenIndex].startTime = clampedStart;
      tokens[tokenIndex].endTime = clampedEnd;

      // Keep contiguous boundaries with neighboring tokens so there are no gaps/overlaps
      if (tokenIndex > 0) {
        tokens[tokenIndex - 1].endTime = clampedStart;
      }
      if (tokenIndex < tokens.length - 1) {
        tokens[tokenIndex + 1].startTime = clampedEnd;
      }

      const newLineStart = tokens[0].startTime;
      const newLineEnd = tokens[tokens.length - 1].endTime;

      return {
        ...l,
        startTime: newLineStart,
        endTime: newLineEnd,
        tokens,
      };
    });

    set({ lines: updated });
  },

  resetTokenTimingsEvenly: (lineId: string) => {
    const { lines } = get();
    set({
      lines: lines.map((l) =>
        l.id === lineId
          ? { ...l, tokens: buildEvenTokens(l.text, l.startTime, l.endTime) }
          : l
      ),
    });
  },

  splitTokenIntoChars: (lineId: string, tokenIndex: number) => {
    const { lines } = get();
    set({
      lines: lines.map((l) => {
        if (l.id !== lineId) return l;
        if (tokenIndex < 0 || tokenIndex >= l.tokens.length) return l;

        const target = l.tokens[tokenIndex];
        const chars = Array.from(target.text).filter((ch) => ch.trim().length > 0);
        if (chars.length <= 1) return l;

        const span = Math.max(0.05 * chars.length, target.endTime - target.startTime);
        const step = span / chars.length;
        const rubyChars = target.ruby ? Array.from(target.ruby) : [];
        const splitRubyEvenly = rubyChars.length === chars.length;

        const replacement: RubyToken[] = chars.map((ch, idx) => ({
          text: ch,
          ruby: splitRubyEvenly ? rubyChars[idx] : idx === 0 ? target.ruby : undefined,
          startTime: idx === 0 ? target.startTime : roundTime(target.startTime + idx * step),
          endTime:
            idx === chars.length - 1
              ? target.endTime
              : roundTime(target.startTime + (idx + 1) * step),
          disableAnim: target.disableAnim,
        }));

        const nextTokens = [
          ...l.tokens.slice(0, tokenIndex),
          ...replacement,
          ...l.tokens.slice(tokenIndex + 1),
        ];

        return {
          ...l,
          tokens: nextTokens,
        };
      }),
    });
  },

  splitAllTokensIntoChars: (lineId: string) => {
    const { lines } = get();
    set({
      lines: lines.map((l) => {
        if (l.id !== lineId) return l;
        const nextTokens: RubyToken[] = [];

        for (const tok of l.tokens) {
          const chars = Array.from(tok.text).filter((ch) => ch.trim().length > 0);
          if (chars.length <= 1) {
            nextTokens.push({ ...tok });
            continue;
          }
          const span = Math.max(0.05 * chars.length, tok.endTime - tok.startTime);
          const step = span / chars.length;
          const rubyChars = tok.ruby ? Array.from(tok.ruby) : [];
          const splitRubyEvenly = rubyChars.length === chars.length;

          chars.forEach((ch, idx) => {
            nextTokens.push({
              text: ch,
              ruby: splitRubyEvenly ? rubyChars[idx] : idx === 0 ? tok.ruby : undefined,
              startTime: idx === 0 ? tok.startTime : roundTime(tok.startTime + idx * step),
              endTime:
                idx === chars.length - 1
                  ? tok.endTime
                  : roundTime(tok.startTime + (idx + 1) * step),
              disableAnim: tok.disableAnim,
            });
          });
        }

        return {
          ...l,
          tokens: nextTokens,
        };
      }),
    });
  },

  mergeTokenWithNeighbor: (lineId: string, tokenIndex: number, direction: 'prev' | 'next') => {
    const { lines } = get();
    set({
      lines: lines.map((l) => {
        if (l.id !== lineId) return l;
        const firstIdx = direction === 'prev' ? tokenIndex - 1 : tokenIndex;
        const secondIdx = direction === 'prev' ? tokenIndex : tokenIndex + 1;
        if (firstIdx < 0 || secondIdx >= l.tokens.length) return l;

        const first = l.tokens[firstIdx];
        const second = l.tokens[secondIdx];

        const bothLatinWords =
          /^[a-zA-Z0-9]+$/.test(first.text) && /^[a-zA-Z0-9]+$/.test(second.text);
        const joinedText = bothLatinWords && l.text.includes(`${first.text} ${second.text}`)
          ? `${first.text} ${second.text}`
          : `${first.text}${second.text}`;
        const joinedRuby =
          first.ruby || second.ruby ? `${first.ruby || ''}${second.ruby || ''}` : undefined;

        const merged: RubyToken = {
          text: joinedText,
          ruby: joinedRuby,
          startTime: first.startTime,
          endTime: second.endTime,
          disableAnim: Boolean(first.disableAnim && second.disableAnim),
        };

        const nextTokens = [
          ...l.tokens.slice(0, firstIdx),
          merged,
          ...l.tokens.slice(secondIdx + 1),
        ];

        return {
          ...l,
          tokens: nextTokens,
        };
      }),
    });
  },

  toggleTokenAnimDisabled: (lineId: string, tokenIndex: number) => {
    const { lines } = get();
    set({
      lines: lines.map((l) => {
        if (l.id !== lineId) return l;
        if (tokenIndex < 0 || tokenIndex >= l.tokens.length) return l;
        const nextTokens = l.tokens.map((t, idx) =>
          idx === tokenIndex ? { ...t, disableAnim: !t.disableAnim } : t
        );
        return { ...l, tokens: nextTokens };
      }),
    });
  },

  setAllTokensAnimDisabled: (lineId: string, disabled: boolean) => {
    const { lines } = get();
    set({
      lines: lines.map((l) =>
        l.id === lineId
          ? {
              ...l,
              tokens: l.tokens.map((t) => ({ ...t, disableAnim: disabled })),
            }
          : l
      ),
    });
  },

  resolveOverlappingLines: () => {
    const { lines } = get();
    if (lines.length <= 1) return 0;

    const sorted = [...lines].sort((a, b) => a.startTime - b.startTime);
    let fixedCount = 0;

    const resolved = sorted.map((line, idx) => {
      const next = sorted[idx + 1];
      if (!next) return line;
      if (line.endTime <= next.startTime) return line;

      fixedCount++;
      const clampedEnd = roundTime(Math.max(line.startTime + 0.15, next.startTime - 0.02));
      const oldSpan = Math.max(0.05, line.endTime - line.startTime);
      const newSpan = Math.max(0.05, clampedEnd - line.startTime);

      const scaledTokens: RubyToken[] = line.tokens.map((tok, i) => {
        const relStart = (tok.startTime - line.startTime) / oldSpan;
        const relEnd = (tok.endTime - line.startTime) / oldSpan;
        return {
          ...tok,
          startTime: i === 0 ? line.startTime : roundTime(line.startTime + relStart * newSpan),
          endTime:
            i === line.tokens.length - 1
              ? clampedEnd
              : roundTime(line.startTime + relEnd * newSpan),
        };
      });

      return {
        ...line,
        endTime: clampedEnd,
        tokens: scaledTokens,
      };
    });

    if (fixedCount > 0) {
      set({ lines: resolved });
    }
    return fixedCount;
  },

  ...createFuriganaActions(set, get),
  ...createProjectActions(set, get),

  setErrorMessage: (msg: string | null) => {
    set({
      errorMessage: msg,
      status: msg ? 'error' : get().lines.length > 0 ? 'ready' : 'idle',
    });
  },
  };
});
