import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Type,
  Clock,
  Sparkles,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  Trash2,
  RotateCcw,
  Crosshair,
  Palette,
  Scissors,
  Merge,
  Ban,
} from 'lucide-react';
import { useStudioStore, shiftLineTiming } from '../../stores/useStudioStore';
import { FuriganaEditor } from '../furigana/FuriganaEditor';
import { ColorsTab } from './inspector/ColorsTab';
import { ParticlesTab } from './inspector/ParticlesTab';
import { PresetsTab } from './inspector/PresetsTab';
import { TypographyStyleTab } from './inspector/TypographyStyleTab';
import {
  discoverSystemFonts,
  loadFontFromFile,
  getLoadedCustomFonts,
  getCuratedFontsWithStatus,
  type FontOption,
} from '../../engine/text/fontLoader';
import type { SubtitleLine } from '../../types';

interface SubtitleInspectorProps {
  width?: number;
}

const SubtitleInspectorBody: React.FC = React.memo(() => {
  const [tab, setTab] = useState<'text' | 'colors' | 'style' | 'particles' | 'presets'>('text');
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number>(0);
  const [systemFonts, setSystemFonts] = useState<FontOption[]>([]);
  const [customFonts, setCustomFonts] = useState<FontOption[]>(() => getLoadedCustomFonts());
  const [fontLoadSuccess, setFontLoadSuccess] = useState<string | null>(null);
  const [lineOffsetScrubMs, setLineOffsetScrubMs] = useState<number>(0);
  const lineScrubSnapshotRef = useRef<SubtitleLine[] | null>(null);

  const curatedFontsWithStatus = useMemo(
    () => getCuratedFontsWithStatus(systemFonts),
    [systemFonts]
  );

  const lines = useStudioStore((s) => s.lines);
  const selectedLineId = useStudioStore((s) => s.selectedLineId);
  const setSelectedLineId = useStudioStore((s) => s.setSelectedLineId);
  const addLine = useStudioStore((s) => s.addLine);
  const duplicateLine = useStudioStore((s) => s.duplicateLine);
  const deleteLine = useStudioStore((s) => s.deleteLine);
  const updateLineTranslation = useStudioStore((s) => s.updateLineTranslation);
  const updateLineTiming = useStudioStore((s) => s.updateLineTiming);
  const shiftSingleLineTiming = useStudioStore((s) => s.shiftSingleLineTiming);
  const replaceLinesFromOffsetScrub = useStudioStore((s) => s.replaceLinesFromOffsetScrub);
  const updateTokenTiming = useStudioStore((s) => s.updateTokenTiming);
  const resetTokenTimingsEvenly = useStudioStore((s) => s.resetTokenTimingsEvenly);
  const splitTokenIntoChars = useStudioStore((s) => s.splitTokenIntoChars);
  const splitAllTokensIntoChars = useStudioStore((s) => s.splitAllTokensIntoChars);
  const mergeTokenWithNeighbor = useStudioStore((s) => s.mergeTokenWithNeighbor);
  const toggleTokenAnimDisabled = useStudioStore((s) => s.toggleTokenAnimDisabled);
  const setAllTokensAnimDisabled = useStudioStore((s) => s.setAllTokensAnimDisabled);
  const style = useStudioStore((s) => s.style);
  const setStyle = useStudioStore((s) => s.setStyle);
  const seek = useStudioStore((s) => s.seek);
  const setActiveTab = useStudioStore((s) => s.setActiveTab);

  // Only re-render when the active token index changes, not at 60 FPS!
  const playingTokenIdx = useStudioStore((s) => {
    const line = s.lines.find((l) => l.id === s.selectedLineId) || s.lines[0];
    if (!line || !line.tokens) return -1;
    return line.tokens.findIndex(
      (t) => s.currentTime >= t.startTime && s.currentTime < t.endTime
    );
  });

  const activeIndex = lines.findIndex((l) => l.id === selectedLineId);
  const activeLine = lines[activeIndex] || lines[0];

  useEffect(() => {
    setSelectedTokenIdx(0);
  }, [activeLine?.id]);

  useEffect(() => {
    let cancelled = false;
    discoverSystemFonts().then((fonts) => {
      if (!cancelled) setSystemFonts(fonts);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFontFile = async (file: File) => {
    try {
      const option = await loadFontFromFile(file);
      setCustomFonts(getLoadedCustomFonts());
      setStyle({ fontFamily: option.family });
      setFontLoadSuccess(`Loaded: ${file.name}`);
      setTimeout(() => setFontLoadSuccess(null), 3000);
    } catch (err) {
      console.error('Failed to load font file:', err);
    }
  };

  const handlePrevLine = () => {
    if (activeIndex > 0) {
      const prev = lines[activeIndex - 1];
      setSelectedLineId(prev.id);
      seek(prev.startTime);
    }
  };

  const handleNextLine = () => {
    if (activeIndex < lines.length - 1) {
      const next = lines[activeIndex + 1];
      setSelectedLineId(next.id);
      seek(next.startTime);
    }
  };

  if (!activeLine) {
    return (
      <>
        <div className="h-10 px-3 border-b border-gatefold-line flex items-center text-gatefold-text-3 font-medium">
          Subtitle Inspector
        </div>
        <div className="flex-1 p-4 flex flex-col gap-3 text-gatefold-text-3">
          <p className="text-gatefold-text-2 font-medium">No subtitle line selected</p>
          <p>Create a new subtitle line or search synced lyrics to start editing.</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => addLine()}
              className="px-2.5 py-1.5 rounded bg-gatefold-accent text-gatefold-bg font-semibold flex items-center gap-1 hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Line</span>
            </button>
            <button
              onClick={() => setActiveTab('lyrics')}
              className="px-2.5 py-1.5 rounded border border-gatefold-line hover:border-gatefold-accent/50 text-gatefold-text hover:text-gatefold-accent"
            >
              Search Lyrics
            </button>
          </div>
        </div>
      </>
    );
  }

  const safeTokenIdx = Math.min(
    Math.max(0, selectedTokenIdx),
    Math.max(0, activeLine.tokens.length - 1)
  );
  const activeToken = activeLine.tokens[safeTokenIdx];

  const handleTokenDurationDelta = (deltaSec: number) => {
    if (!activeToken) return;
    const newEnd = Math.max(activeToken.startTime + 0.05, activeToken.endTime + deltaSec);
    updateTokenTiming(activeLine.id, safeTokenIdx, activeToken.startTime, newEnd);
  };

  const handleSnapTokenEndToPlayhead = () => {
    if (!activeToken) return;
    const nowTime = useStudioStore.getState().currentTime;
    if (nowTime > activeToken.startTime + 0.05 && nowTime <= activeLine.endTime) {
      updateTokenTiming(activeLine.id, safeTokenIdx, activeToken.startTime, nowTime);
      if (safeTokenIdx < activeLine.tokens.length - 1) {
        setSelectedTokenIdx(safeTokenIdx + 1);
      }
    }
  };

  const allTokensDisabled =
    activeLine.tokens.length > 0 && activeLine.tokens.every((t) => Boolean(t.disableAnim));
  const activeTokenCharCount = activeToken
    ? Array.from(activeToken.text).filter((c) => c.trim().length > 0).length
    : 0;

  return (
    <>
      {/* Inspector Tabs */}
      <div className="h-10 px-1.5 border-b border-gatefold-line flex items-center justify-between bg-gatefold-panel">
        <div className="flex gap-0.5 w-full justify-between">
          <button
            onClick={() => setTab('text')}
            className={`px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
              tab === 'text'
                ? 'bg-gatefold-accent/20 text-gatefold-accent border border-gatefold-accent/40 font-semibold'
                : 'text-gatefold-text-3 hover:text-gatefold-text'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Line</span>
          </button>
          <button
            onClick={() => setTab('colors')}
            className={`px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
              tab === 'colors'
                ? 'bg-gatefold-accent/20 text-gatefold-accent border border-gatefold-accent/40 font-semibold'
                : 'text-gatefold-text-3 hover:text-gatefold-text'
            }`}
          >
            <Palette className="w-3 h-3" />
            <span>Colors</span>
          </button>
          <button
            onClick={() => setTab('style')}
            className={`px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
              tab === 'style'
                ? 'bg-gatefold-accent/20 text-gatefold-accent border border-gatefold-accent/40 font-semibold'
                : 'text-gatefold-text-3 hover:text-gatefold-text'
            }`}
          >
            <Type className="w-3 h-3" />
            <span>Style</span>
          </button>
          <button
            onClick={() => setTab('particles')}
            className={`px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
              tab === 'particles'
                ? 'bg-gatefold-accent/20 text-gatefold-accent border border-gatefold-accent/40 font-semibold'
                : 'text-gatefold-text-3 hover:text-gatefold-text'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>FX</span>
          </button>
          <button
            onClick={() => setTab('presets')}
            className={`px-2 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
              tab === 'presets'
                ? 'bg-gatefold-accent/20 text-gatefold-accent border border-gatefold-accent/40 font-semibold'
                : 'text-gatefold-text-3 hover:text-gatefold-text'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>Presets</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {tab === 'text' && (
          <>
            {/* Line Navigation & CRUD Actions */}
            <div className="flex items-center justify-between pb-2 border-b border-gatefold-line">
              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevLine}
                  disabled={activeIndex <= 0}
                  className="p-1 rounded hover:bg-gatefold-hover disabled:opacity-30"
                  title="Previous Line"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-gatefold-text-2 text-[11px]">
                  Line {activeIndex + 1}/{lines.length}
                </span>
                <button
                  onClick={handleNextLine}
                  disabled={activeIndex >= lines.length - 1}
                  className="p-1 rounded hover:bg-gatefold-hover disabled:opacity-30"
                  title="Next Line"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => addLine()}
                  className="p-1 rounded bg-gatefold-accent/15 text-gatefold-accent hover:bg-gatefold-accent/25 border border-gatefold-accent/30"
                  title="Add New Line at Playhead (Ctrl+N)"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => duplicateLine(activeLine.id)}
                  className="p-1 rounded hover:bg-gatefold-hover text-gatefold-text-2 hover:text-gatefold-text border border-gatefold-line"
                  title="Duplicate Line"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteLine(activeLine.id)}
                  className="p-1 rounded hover:bg-red-500/20 text-gatefold-text-3 hover:text-red-400 border border-gatefold-line"
                  title="Delete Line (Delete)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Timing Inputs */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
                Line Timing (Seconds)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-gatefold-text-3 block">Start Time</label>
                  <input
                    type="number"
                    step={0.05}
                    value={activeLine.startTime}
                    onChange={(e) =>
                      updateLineTiming(
                        activeLine.id,
                        parseFloat(e.target.value) || 0,
                        activeLine.endTime
                      )
                    }
                    className="w-full px-2 py-1 bg-gatefold-surface border border-gatefold-line rounded font-mono text-xs focus:border-gatefold-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gatefold-text-3 block">End Time</label>
                  <input
                    type="number"
                    step={0.05}
                    value={activeLine.endTime}
                    onChange={(e) =>
                      updateLineTiming(
                        activeLine.id,
                        activeLine.startTime,
                        parseFloat(e.target.value) || 0
                      )
                    }
                    className="w-full px-2 py-1 bg-gatefold-surface border border-gatefold-line rounded font-mono text-xs focus:border-gatefold-accent focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-between items-center text-[11px] text-gatefold-text-3 pt-1">
                <span>Duration: {(activeLine.endTime - activeLine.startTime).toFixed(2)}s</span>
                <span className="text-[10px] font-mono text-gatefold-text-3">
                  Line Offset
                </span>
              </div>

              {/* Per-Line Offset Controls (Shifts only this active line & its word tokens) */}
              <div className="p-2 rounded-lg bg-gatefold-surface/70 border border-gatefold-line space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-gatefold-text-2 font-semibold">Line Sync Shift</span>
                  <span
                    className={`px-1.5 py-0.5 rounded ${
                      lineOffsetScrubMs !== 0
                        ? 'bg-gatefold-accent/20 text-gatefold-accent font-semibold'
                        : 'text-gatefold-text-3'
                    }`}
                  >
                    {lineOffsetScrubMs > 0 ? `+${lineOffsetScrubMs}` : lineOffsetScrubMs} ms
                  </span>
                </div>
                <input
                  type="range"
                  min={-2000}
                  max={2000}
                  step={10}
                  value={lineOffsetScrubMs}
                  onPointerDown={() => {
                    lineScrubSnapshotRef.current = useStudioStore.getState().lines;
                    setLineOffsetScrubMs(0);
                  }}
                  onChange={(e) => {
                    const ms = parseInt(e.target.value, 10) || 0;
                    setLineOffsetScrubMs(ms);
                    const snap = lineScrubSnapshotRef.current;
                    if (snap && activeLine) {
                      replaceLinesFromOffsetScrub(
                        snap.map((l) =>
                          l.id === activeLine.id ? shiftLineTiming(l, ms / 1000) : l
                        )
                      );
                    }
                  }}
                  onPointerUp={() => {
                    lineScrubSnapshotRef.current = null;
                    setLineOffsetScrubMs(0);
                  }}
                  onPointerCancel={() => {
                    lineScrubSnapshotRef.current = null;
                    setLineOffsetScrubMs(0);
                  }}
                  className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent cursor-pointer"
                  title="Drag to shift this line earlier (left) or later (right)"
                />
                <div className="grid grid-cols-6 gap-1">
                  {[-250, -100, -50, 50, 100, 250].map((ms) => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => shiftSingleLineTiming(activeLine.id, ms / 1000)}
                      className="px-1 py-1 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover border border-gatefold-line/70 text-[10px] font-mono text-gatefold-text-2 hover:text-gatefold-accent transition-colors"
                      title={`Shift this line ${ms > 0 ? `+${ms}` : ms} ms`}
                    >
                      {ms > 0 ? `+${ms}` : ms}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Subtitle Text, Reading (Furigana) & Raw Syntax */}
            <FuriganaEditor line={activeLine} />

            {/* Secondary Translation (Editable!) */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
                Secondary Translation
              </span>
              <input
                type="text"
                placeholder="Enter English / Indonesian translation..."
                value={activeLine.translation || ''}
                onChange={(e) => updateLineTranslation(activeLine.id, e.target.value)}
                className="w-full px-2.5 py-1.5 bg-gatefold-surface border border-gatefold-line rounded text-gatefold-text text-xs focus:border-gatefold-accent focus:outline-none"
              />
            </div>

            {/* Per-Word Vocal Timing & Syllable Editor */}
            <div className="space-y-2 pt-2 border-t border-gatefold-line">
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
                  Per-Word Vocal Timing ({activeLine.tokens.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => splitAllTokensIntoChars(activeLine.id)}
                    title="Split all multi-character words in this line into individual characters"
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gatefold-surface hover:bg-gatefold-hover border border-gatefold-line text-gatefold-text-2 hover:text-gatefold-accent flex items-center gap-1"
                  >
                    <Scissors className="w-2.5 h-2.5" />
                    <span>All Chars</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllTokensAnimDisabled(activeLine.id, !allTokensDisabled)}
                    title={
                      allTokensDisabled
                        ? 'Re-enable vocal animation on all words in this line'
                        : 'Disable vocal animation on all words in this line'
                    }
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                      allTokensDisabled
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-gatefold-surface hover:bg-gatefold-hover border-gatefold-line text-gatefold-text-3 hover:text-gatefold-text'
                    }`}
                  >
                    <Ban className="w-2.5 h-2.5" />
                    <span>{allTokensDisabled ? 'All Muted' : 'Mute Line'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTokenTimingsEvenly(activeLine.id)}
                    title="Reset to smart auto-detected words and equal timing across line"
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gatefold-surface hover:bg-gatefold-hover border border-gatefold-line text-gatefold-text-3 hover:text-gatefold-accent flex items-center gap-1"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Auto Split</span>
                  </button>
                </div>
              </div>

              {/* Selectable Word Badges */}
              {activeLine.tokens.length === 0 ? (
                <div className="p-2.5 rounded bg-gatefold-surface border border-gatefold-line text-[11px] text-gatefold-text-3">
                  Type subtitle lyrics above to split words and configure per-word vocal timing.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {activeLine.tokens.map((tok, i) => {
                    const isSel = i === safeTokenIdx;
                    const isPlayingNow = i === playingTokenIdx && !tok.disableAnim;
                    const dur = Math.max(0.05, tok.endTime - tok.startTime);
                    const isMuted = Boolean(tok.disableAnim);
                    return (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setSelectedTokenIdx(i)}
                        title={
                          isMuted
                            ? `"${tok.text}" — Vocal animation disabled (static)`
                            : `"${tok.text}" (${dur.toFixed(2)}s)`
                        }
                        className={`px-2 py-1 rounded border flex flex-col items-center transition-colors relative ${
                          isSel
                            ? 'bg-gatefold-accent/20 border-gatefold-accent text-gatefold-accent'
                            : isPlayingNow
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : isMuted
                            ? 'bg-gatefold-surface/40 border-dashed border-gatefold-line text-gatefold-text-3 opacity-60'
                            : 'bg-gatefold-surface border-gatefold-line text-gatefold-text hover:border-gatefold-line-2'
                        }`}
                      >
                        {tok.ruby && (
                          <span className="text-[9px] font-bold text-gatefold-accent font-mono leading-none">
                            {tok.ruby}
                          </span>
                        )}
                        <span
                          className={`text-xs font-medium leading-tight ${
                            isMuted ? 'line-through decoration-amber-400/70' : ''
                          }`}
                        >
                          {tok.text}
                        </span>
                        <span className="text-[9px] font-mono text-gatefold-text-3 mt-0.5">
                          {isMuted ? 'OFF' : `${dur.toFixed(2)}s`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Word Timing & Split/Merge/Mute Controls */}
              {activeToken && (
                <div className="p-2.5 rounded-lg bg-gatefold-surface border border-gatefold-line space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-gatefold-text truncate">
                      Word #{safeTokenIdx + 1}: "{activeToken.text}"
                    </span>
                    <span className="font-mono text-[10px] text-gatefold-accent shrink-0">
                      {(activeToken.endTime - activeToken.startTime).toFixed(2)}s
                    </span>
                  </div>

                  {/* Word Area Split / Merge / Mute Action Bar */}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      disabled={activeTokenCharCount <= 1}
                      onClick={() => splitTokenIntoChars(activeLine.id, safeTokenIdx)}
                      title="Split this word into individual characters"
                      className="py-1 px-2 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover border border-gatefold-line text-[11px] font-medium text-gatefold-text flex items-center justify-center gap-1 disabled:opacity-35 disabled:pointer-events-none"
                    >
                      <Scissors className="w-3 h-3 text-gatefold-accent" />
                      <span>Split to Chars ({activeTokenCharCount})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleTokenAnimDisabled(activeLine.id, safeTokenIdx)}
                      title="Enable or disable vocal highlight/bounce animation for this word area"
                      className={`py-1 px-2 rounded border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                        activeToken.disableAnim
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      <Ban className="w-3 h-3" />
                      <span>{activeToken.disableAnim ? 'Anim: OFF (Static)' : 'Anim: ON (Active)'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={safeTokenIdx <= 0}
                      onClick={() => {
                        mergeTokenWithNeighbor(activeLine.id, safeTokenIdx, 'prev');
                        setSelectedTokenIdx(Math.max(0, safeTokenIdx - 1));
                      }}
                      title="Merge this word/char with the previous word on the left"
                      className="py-1 px-2 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover border border-gatefold-line text-[11px] font-medium text-gatefold-text flex items-center justify-center gap-1 disabled:opacity-35 disabled:pointer-events-none"
                    >
                      <Merge className="w-3 h-3 text-gatefold-accent rotate-180" />
                      <span>← Merge Left</span>
                    </button>

                    <button
                      type="button"
                      disabled={safeTokenIdx >= activeLine.tokens.length - 1}
                      onClick={() => {
                        mergeTokenWithNeighbor(activeLine.id, safeTokenIdx, 'next');
                      }}
                      title="Merge this word/char with the next word on the right"
                      className="py-1 px-2 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover border border-gatefold-line text-[11px] font-medium text-gatefold-text flex items-center justify-center gap-1 disabled:opacity-35 disabled:pointer-events-none"
                    >
                      <Merge className="w-3 h-3 text-gatefold-accent" />
                      <span>Merge Right →</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-gatefold-text-3 block">
                        Word Start (s)
                      </label>
                      <input
                        type="number"
                        step={0.05}
                        value={activeToken.startTime}
                        onChange={(e) =>
                          updateTokenTiming(
                            activeLine.id,
                            safeTokenIdx,
                            parseFloat(e.target.value) || 0,
                            activeToken.endTime
                          )
                        }
                        className="w-full px-2 py-1 bg-gatefold-bg border border-gatefold-line rounded font-mono text-xs focus:border-gatefold-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gatefold-text-3 block">
                        Word End (s)
                      </label>
                      <input
                        type="number"
                        step={0.05}
                        value={activeToken.endTime}
                        onChange={(e) =>
                          updateTokenTiming(
                            activeLine.id,
                            safeTokenIdx,
                            activeToken.startTime,
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="w-full px-2 py-1 bg-gatefold-bg border border-gatefold-line rounded font-mono text-xs focus:border-gatefold-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Duration Slider + Quick Step + Playhead Sync */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-gatefold-text-3">
                      <span>Vocal Hold Duration</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleTokenDurationDelta(-0.05)}
                          className="px-1.5 py-0.5 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover text-gatefold-text"
                        >
                          -0.05s
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTokenDurationDelta(0.05)}
                          className="px-1.5 py-0.5 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover text-gatefold-text"
                        >
                          +0.05s
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={Math.max(0.5, activeLine.endTime - activeToken.startTime)}
                      step={0.05}
                      value={Math.max(0.05, activeToken.endTime - activeToken.startTime)}
                      onChange={(e) => {
                        const dur = parseFloat(e.target.value) || 0.1;
                        updateTokenTiming(
                          activeLine.id,
                          safeTokenIdx,
                          activeToken.startTime,
                          activeToken.startTime + dur
                        );
                      }}
                      className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
                    />
                    <button
                      type="button"
                      onClick={handleSnapTokenEndToPlayhead}
                      className="w-full py-1 px-2 rounded bg-gatefold-accent/15 hover:bg-gatefold-accent/25 border border-gatefold-accent/30 text-gatefold-accent font-medium text-[11px] flex items-center justify-center gap-1.5"
                      title="Set this word's end time to the current playhead and advance to the next word"
                    >
                      <Crosshair className="w-3 h-3" />
                      <span>Set Word End to Current Playhead</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'colors' && <ColorsTab style={style} setStyle={setStyle} />}

        {tab === 'style' && (
          <TypographyStyleTab
            style={style}
            setStyle={setStyle}
            curatedFonts={curatedFontsWithStatus}
            customFonts={customFonts}
            systemFonts={systemFonts}
            fontLoadSuccess={fontLoadSuccess}
            onImportFontFile={handleFontFile}
          />
        )}

        {tab === 'particles' && <ParticlesTab style={style} setStyle={setStyle} />}

        {tab === 'presets' && <PresetsTab setStyle={setStyle} />}
      </div>
    </>
  );
});

export const SubtitleInspector: React.FC<SubtitleInspectorProps> = React.memo(({ width = 320 }) => (
  <aside
    style={{ width }}
    className="shrink-0 border-l border-gatefold-line bg-gatefold-panel-strong flex flex-col h-full text-xs select-none"
  >
    <SubtitleInspectorBody />
  </aside>
));
