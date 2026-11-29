import React from 'react';
import { StudioColorPicker } from '../../common/StudioColorPicker';
import type { SubtitleStyle } from '../../../types';

interface ColorsTabProps {
  style: SubtitleStyle;
  setStyle: (partial: Partial<SubtitleStyle>) => void;
}

export const ColorsTab: React.FC<ColorsTabProps> = React.memo(({ style, setStyle }) => (
  <div className="space-y-4">
    {/* Base Text Fill & Gradient */}
    <div className="space-y-2.5 pb-3 border-b border-gatefold-line">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
          Text Fill & Gradient
        </span>
        <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-gatefold-text-2">
          <input
            type="checkbox"
            checked={style.fillGradientEnabled}
            onChange={(e) => setStyle({ fillGradientEnabled: e.target.checked })}
            className="accent-gatefold-accent rounded"
          />
          <span>Gradient Fill</span>
        </label>
      </div>

      {/* Live Gradient / Fill Preview Swatch */}
      <div
        className="h-6 w-full rounded border border-gatefold-line flex items-center justify-center text-[10px] font-mono font-bold tracking-wider"
        style={{
          background: style.fillGradientEnabled
            ? `linear-gradient(180deg, ${style.fillColor}, ${style.fillGradientEndColor})`
            : style.fillColor,
          color: style.outerStrokeColor,
        }}
      >
        {style.fillGradientEnabled
          ? `${style.fillColor} → ${style.fillGradientEndColor}`
          : style.fillColor}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <StudioColorPicker
          label={style.fillGradientEnabled ? 'Top / Start Color' : 'Solid Fill Color'}
          value={style.fillColor}
          onChange={(val) => setStyle({ fillColor: val })}
        />
        {style.fillGradientEnabled && (
          <StudioColorPicker
            label="Bottom / End Color"
            value={style.fillGradientEndColor}
            onChange={(val) => setStyle({ fillGradientEndColor: val })}
          />
        )}
      </div>

      {/* Active Word Karaoke Highlight Color */}
      <div className="pt-1">
        <StudioColorPicker
          label="Active Sung Word Color (Karaoke Highlight)"
          value={style.wordActiveColor}
          onChange={(val) => setStyle({ wordActiveColor: val })}
        />
      </div>
    </div>

    {/* Stroke & Glow Colors */}
    <div className="space-y-2.5 pb-3 border-b border-gatefold-line">
      <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold block">
        Outline Stroke & Glow Colors
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <StudioColorPicker
          label="Inner Stroke Color"
          value={style.innerStrokeColor}
          onChange={(val) => setStyle({ innerStrokeColor: val })}
        />
        <StudioColorPicker
          label="Outer Stroke Color"
          value={style.outerStrokeColor}
          onChange={(val) => setStyle({ outerStrokeColor: val })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <StudioColorPicker
          label="Glow / Shadow Color"
          value={style.glowColor}
          onChange={(val) => setStyle({ glowColor: val })}
        />
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-[10px] text-gatefold-text-3">Glow Blur</label>
            <span className="font-mono text-[10px] text-gatefold-accent">
              {style.glowBlur}px
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            value={style.glowBlur}
            onChange={(e) => setStyle({ glowBlur: parseInt(e.target.value, 10) })}
            className="w-full h-1.5 mt-2 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
          />
        </div>
      </div>
    </div>

    {/* Furigana & Translation Colors */}
    <div className="space-y-2.5">
      <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold block">
        Furigana (Ruby) & Translation Colors
      </span>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <StudioColorPicker
          label="Ruby Fill Color"
          value={style.rubyFillColor}
          onChange={(val) => setStyle({ rubyFillColor: val })}
        />
        <StudioColorPicker
          label="Active Ruby Color"
          value={style.rubyActiveColor}
          onChange={(val) => setStyle({ rubyActiveColor: val })}
        />
      </div>

      <div>
        <StudioColorPicker
          label="Secondary Translation Color"
          value={style.translationFillColor}
          onChange={(val) => setStyle({ translationFillColor: val })}
        />
      </div>
    </div>
  </div>
));
