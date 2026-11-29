import React, { useRef, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw, Upload } from 'lucide-react';
import { StudioFontPicker } from '../StudioFontPicker';
import type { FontOption } from '../../../engine/text/fontLoader';
import type { SubtitleStyle, WordAnimationStyle } from '../../../types';

interface TypographyStyleTabProps {
  style: SubtitleStyle;
  setStyle: (partial: Partial<SubtitleStyle>) => void;
  curatedFonts: FontOption[];
  customFonts: FontOption[];
  systemFonts: FontOption[];
  fontLoadSuccess: string | null;
  onImportFontFile: (file: File) => Promise<void>;
}

const WORD_ANIM_OPTIONS: { id: WordAnimationStyle; label: string; desc: string }[] = [
  { id: 'pop', label: 'Pop Bounce', desc: 'Bouncy scale punch' },
  { id: 'smooth-sweep', label: 'Karaoke Flow', desc: 'Smooth zero-bounce flow' },
  { id: 'sweep', label: 'Karaoke Sweep', desc: 'Horizontal wipe' },
  { id: 'float', label: 'Vocal Float', desc: 'Airy floating wave' },
  { id: 'glow-pulse', label: 'Glow Pulse', desc: 'Neon bloom pulse' },
  { id: 'slide', label: 'Slide-in', desc: 'Directional slide' },
  { id: 'staccato', label: 'Staccato Jump', desc: 'Crisp rhythmic jump' },
  { id: 'zoom-strike', label: 'Zoom Strike', desc: 'Sudden punch impact' },
  { id: 'wave', label: 'Ripple Wave', desc: 'Vertical sinusoidal wave' },
];

export const TypographyStyleTab: React.FC<TypographyStyleTabProps> = React.memo(
  ({
    style,
    setStyle,
    curatedFonts,
    customFonts,
    systemFonts,
    fontLoadSuccess,
    onImportFontFile,
  }) => {
    const [isDraggingFont, setIsDraggingFont] = useState(false);
    const fontFileInputRef = useRef<HTMLInputElement>(null);

    return (
      <>
        {/* Word-to-Word Vocal Animation */}
        <div className="space-y-2.5 pb-3 border-b border-gatefold-line">
          <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold block">
            Word-to-Word Vocal Animation
          </span>

          <div className="grid grid-cols-3 gap-1.5">
            {WORD_ANIM_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStyle({ wordAnimStyle: item.id })}
                title={item.desc}
                className={`py-1.5 px-2 rounded border text-left transition-colors ${
                  style.wordAnimStyle === item.id
                    ? 'border-gatefold-accent bg-gatefold-accent/15 text-gatefold-accent font-semibold'
                    : 'border-gatefold-line bg-gatefold-surface text-gatefold-text-3 hover:text-gatefold-text'
                }`}
              >
                <div className="text-[11px] leading-tight">{item.label}</div>
                <div className="text-[9px] text-gatefold-text-3 font-mono truncate">{item.desc}</div>
              </button>
            ))}
          </div>

          <div className="space-y-1 pt-1">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Word Transition Duration</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={10}
                  value={style.wordTransitionMs}
                  onChange={(e) =>
                    setStyle({
                      wordTransitionMs: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-accent focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">ms</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              step={10}
              value={Math.min(1000, style.wordTransitionMs)}
              onChange={(e) => setStyle({ wordTransitionMs: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
            <p className="text-[10px] text-gatefold-text-3">
              Controls how fast the highlight and motion animate when moving from one sung word to the next.
            </p>
          </div>
        </div>

        {/* Typography & Font Family */}
        <div className="space-y-2.5 pb-3 border-b border-gatefold-line">
          <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold block">
            Typography & Font Family
          </span>

          <div className="space-y-1">
            <label className="text-[10px] text-gatefold-text-3 block">Font Family</label>
            <StudioFontPicker
              value={style.fontFamily}
              onChange={(family) => setStyle({ fontFamily: family })}
              curatedFonts={curatedFonts}
              customFonts={customFonts}
              systemFonts={systemFonts}
              onImportFontFile={onImportFontFile}
            />
          </div>

          {/* Drag-and-drop / Upload custom font box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFont(true);
            }}
            onDragLeave={() => setIsDraggingFont(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFont(false);
              const file = e.dataTransfer.files[0];
              if (file) void onImportFontFile(file);
            }}
            onClick={() => fontFileInputRef.current?.click()}
            className={`p-2.5 rounded-lg border border-dashed cursor-pointer text-center transition-colors ${
              isDraggingFont
                ? 'border-gatefold-accent bg-gatefold-accent/10 text-gatefold-accent'
                : 'border-gatefold-line bg-gatefold-surface/50 hover:bg-gatefold-surface hover:border-gatefold-line-2 text-gatefold-text-3'
            }`}
          >
            <input
              ref={fontFileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onImportFontFile(file);
                e.target.value = '';
              }}
            />
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-gatefold-text-2">
              <Upload className="w-3.5 h-3.5 text-gatefold-accent shrink-0" />
              <span>Import Font (.ttf, .otf, .woff2)</span>
            </div>
            <p className="text-[10px] text-gatefold-text-3 mt-0.5">
              Drag & drop font file here or click to browse
            </p>
            {fontLoadSuccess && (
              <div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-emerald-400 font-mono">
                <Check className="w-3 h-3" />
                <span>{fontLoadSuccess}</span>
              </div>
            )}
          </div>

          {/* Font Size */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Font Size</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={8}
                  max={500}
                  value={style.fontSize}
                  onChange={(e) =>
                    setStyle({ fontSize: Math.max(8, parseInt(e.target.value, 10) || 24) })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">px</span>
              </div>
            </div>
            <input
              type="range"
              min={14}
              max={160}
              value={Math.min(160, style.fontSize)}
              onChange={(e) => setStyle({ fontSize: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>

          {/* Ruby Scale */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Furigana Scale</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={Math.round(style.rubyScale * 100)}
                  onChange={(e) =>
                    setStyle({
                      rubyScale: Math.max(10, parseInt(e.target.value, 10) || 45) / 100,
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">%</span>
              </div>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={Math.min(100, Math.round(style.rubyScale * 100))}
              onChange={(e) => setStyle({ rubyScale: parseInt(e.target.value, 10) / 100 })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>

          {/* Outer Stroke */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Outer Stroke (Dark)</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={style.outerStrokeWidth}
                  onChange={(e) =>
                    setStyle({
                      outerStrokeWidth: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">px</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={Math.min(40, style.outerStrokeWidth)}
              onChange={(e) => setStyle({ outerStrokeWidth: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>

          {/* Inner Glow Stroke */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Inner Glow Width</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={style.innerStrokeWidth}
                  onChange={(e) =>
                    setStyle({
                      innerStrokeWidth: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">px</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={Math.min(24, style.innerStrokeWidth)}
              onChange={(e) => setStyle({ innerStrokeWidth: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>

          {/* Safe Guides Toggle */}
          <div className="pt-2 border-t border-gatefold-line flex items-center justify-between">
            <span className="font-semibold text-gatefold-text">Title & Action Safe Guides</span>
            <button
              type="button"
              onClick={() => setStyle({ showSafeGuides: !style.showSafeGuides })}
              className={`p-1.5 rounded transition-colors ${
                style.showSafeGuides
                  ? 'bg-gatefold-accent/20 text-gatefold-accent'
                  : 'text-gatefold-text-3 hover:bg-gatefold-hover'
              }`}
            >
              {style.showSafeGuides ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Subtitle Position & Alignment */}
        <div className="space-y-2.5 pb-3 border-b border-gatefold-line">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
              Position & Alignment
            </span>
            <button
              type="button"
              onClick={() =>
                setStyle({
                  verticalPosition: 'bottom',
                  xOffset: 0,
                  yOffset: 60,
                })
              }
              title="Reset subtitle position to default bottom-center (0, 60)"
              className="text-[10px] font-mono text-gatefold-text-3 hover:text-gatefold-accent flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Pos</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'bottom', label: 'Bottom' },
                { id: 'center', label: 'Center' },
                { id: 'top', label: 'Top' },
              ] as const
            ).map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => setStyle({ verticalPosition: pos.id })}
                className={`py-1 px-2 rounded border text-[11px] font-medium transition-colors ${
                  style.verticalPosition === pos.id
                    ? 'border-gatefold-accent bg-gatefold-accent/15 text-gatefold-accent'
                    : 'border-gatefold-line bg-gatefold-surface text-gatefold-text-3 hover:text-gatefold-text'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>

          {/* X-Position Offset */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">X-Position Offset</span>
              <div className="flex items-center gap-1">
                {(style.xOffset ?? 0) !== 0 && (
                  <button
                    type="button"
                    onClick={() => setStyle({ xOffset: 0 })}
                    className="px-1.5 py-0.5 rounded bg-gatefold-surface-2 hover:bg-gatefold-hover text-[10px] font-mono text-gatefold-text-3"
                    title="Center horizontally (X = 0)"
                  >
                    0
                  </button>
                )}
                <input
                  type="number"
                  step={5}
                  value={style.xOffset ?? 0}
                  onChange={(e) =>
                    setStyle({
                      xOffset: parseInt(e.target.value, 10) || 0,
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">px</span>
              </div>
            </div>
            <input
              type="range"
              min={-640}
              max={640}
              step={2}
              value={Math.max(-640, Math.min(640, style.xOffset ?? 0))}
              onChange={(e) => setStyle({ xOffset: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>

          {/* Y-Position Offset */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gatefold-text">Y-Position Offset</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={5}
                  value={style.yOffset}
                  onChange={(e) =>
                    setStyle({
                      yOffset: parseInt(e.target.value, 10) || 0,
                    })
                  }
                  className="w-16 px-1.5 py-0.5 text-right bg-gatefold-surface border border-gatefold-line rounded font-mono text-[11px] text-gatefold-text focus:border-gatefold-accent focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gatefold-text-3">px</span>
              </div>
            </div>
            <input
              type="range"
              min={-120}
              max={600}
              step={2}
              value={Math.max(-120, Math.min(600, style.yOffset))}
              onChange={(e) => setStyle({ yOffset: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
            />
          </div>
        </div>
      </>
    );
  }
);
