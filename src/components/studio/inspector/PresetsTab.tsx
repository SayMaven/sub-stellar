import React from 'react';
import { VISUAL_PRESETS } from '../../../engine/presets/presetRegistry';
import type { SubtitleStyle } from '../../../types';

interface PresetsTabProps {
  setStyle: (partial: Partial<SubtitleStyle>) => void;
}

export const PresetsTab: React.FC<PresetsTabProps> = React.memo(({ setStyle }) => (
  <div className="space-y-2">
    <div className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold mb-2">
      Thematic Visual Presets ({VISUAL_PRESETS.length})
    </div>
    {VISUAL_PRESETS.map((p) => (
      <button
        key={p.id}
        type="button"
        onClick={() => setStyle(p.style)}
        className="w-full p-2.5 rounded-lg border border-gatefold-line bg-gatefold-surface hover:border-gatefold-accent/50 text-left transition-colors flex flex-col gap-1.5"
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-gatefold-text text-xs">{p.name}</span>
          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-gatefold-surface-2 text-gatefold-text-3 border border-gatefold-line">
            {p.category}
          </span>
        </div>
        <p className="text-[10px] text-gatefold-text-3 line-clamp-1">{p.description}</p>
        <div className="flex items-center gap-2 pt-1 border-t border-gatefold-line/50">
          <div className="flex items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/40"
              style={{ background: p.style.wordActiveColor }}
              title="Active Sung Color"
            />
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/40"
              style={{ background: p.style.fillColor }}
              title="Text Fill Color"
            />
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/40"
              style={{ background: p.style.outerStrokeColor }}
              title="Outer Stroke Color"
            />
          </div>
          <span className="text-[9px] font-mono text-gatefold-accent uppercase">
            {p.style.particlePreset} • {p.style.wordAnimStyle}
          </span>
        </div>
      </button>
    ))}
  </div>
));
