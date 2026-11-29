import React from 'react';
import {
  Eye,
  EyeOff,
  Flame,
  Flower2,
  Heart,
  Music,
  Orbit,
  Sparkles,
  Star,
} from 'lucide-react';
import type { ParticlePresetType, SubtitleStyle } from '../../../types';

interface ParticlesTabProps {
  style: SubtitleStyle;
  setStyle: (partial: Partial<SubtitleStyle>) => void;
}

const PARTICLE_PRESET_OPTIONS: {
  id: ParticlePresetType;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'stardust', label: 'Stardust', icon: Star },
  { id: 'sparkle', label: 'Sparkle', icon: Sparkles },
  { id: 'cosmic', label: 'Cosmic', icon: Orbit },
  { id: 'sakura', label: 'Sakura', icon: Flower2 },
  { id: 'notes', label: 'Notes', icon: Music },
  { id: 'firefly', label: 'Firefly', icon: Flame },
  { id: 'heart', label: 'Heart', icon: Heart },
];

export const ParticlesTab: React.FC<ParticlesTabProps> = React.memo(({ style, setStyle }) => (
  <div className="space-y-4">
    {/* Master Toggle */}
    <div className="flex items-center justify-between pb-2 border-b border-gatefold-line">
      <div>
        <span className="font-semibold text-gatefold-text block">Particle Engine</span>
        <span className="text-[10px] text-gatefold-text-3">Zero-GC ParticleContainer</span>
      </div>
      <button
        type="button"
        onClick={() => setStyle({ particleEnabled: !style.particleEnabled })}
        className={`p-1.5 rounded transition-colors ${
          style.particleEnabled
            ? 'bg-gatefold-accent/20 text-gatefold-accent'
            : 'text-gatefold-text-3 hover:bg-gatefold-hover'
        }`}
        title={style.particleEnabled ? 'Disable Particles' : 'Enable Particles'}
      >
        {style.particleEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      </button>
    </div>

    {/* Particle Preset Selector - 7 Procedural Shapes */}
    <div className="space-y-2">
      <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold">
        Stellar Particle Preset (7 Procedural Shapes)
      </span>
      <div className="grid grid-cols-4 gap-1.5">
        {PARTICLE_PRESET_OPTIONS.map((preset) => {
          const Icon = preset.icon;
          const isSel = style.particlePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setStyle({ particlePreset: preset.id })}
              className={`py-2 px-1 text-center rounded border transition-colors flex flex-col items-center gap-1 ${
                isSel
                  ? 'border-gatefold-accent bg-gatefold-accent/15 text-gatefold-accent font-semibold'
                  : 'border-gatefold-line bg-gatefold-surface text-gatefold-text-3 hover:text-gatefold-text'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="text-[10px] capitalize">{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>

    {/* Syllable Burst Count Slider */}
    <div className="space-y-2 pt-2 border-t border-gatefold-line">
      <div className="flex justify-between items-center">
        <span className="font-semibold text-gatefold-text">Syllable Burst Count</span>
        <span className="font-mono text-gatefold-text-3">
          {style.particleBurstCount} particles
        </span>
      </div>
      <input
        type="range"
        min={5}
        max={50}
        step={5}
        value={style.particleBurstCount}
        onChange={(e) => setStyle({ particleBurstCount: parseInt(e.target.value, 10) })}
        className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
      />
      <p className="text-[10px] text-gatefold-text-3">
        Particles spawned dynamically on each lyric syllable transition.
      </p>
    </div>

    {/* Advanced Physics Controls */}
    <div className="space-y-3 pt-2 border-t border-gatefold-line">
      <span className="text-[10px] uppercase font-mono text-gatefold-text-3 font-semibold block">
        Advanced Particle Physics & Controls
      </span>

      {/* Speed Multiplier */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-gatefold-text text-[11px]">Velocity / Speed</span>
          <span className="font-mono text-gatefold-accent text-[10px]">
            {(style.particleSpeed ?? 1.0).toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.2}
          max={3.0}
          step={0.1}
          value={style.particleSpeed ?? 1.0}
          onChange={(e) => setStyle({ particleSpeed: parseFloat(e.target.value) })}
          className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
        />
      </div>

      {/* Gravity Direction */}
      <div className="space-y-1">
        <span className="text-gatefold-text text-[11px] block">Gravity / Drift</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'none', label: 'Zero-G / Radial' },
              { id: 'down', label: 'Downward Fall' },
              { id: 'up', label: 'Rising Sparks' },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setStyle({ particleGravity: g.id })}
              className={`py-1 px-1.5 rounded border text-[10px] transition-colors ${
                (style.particleGravity || 'none') === g.id
                  ? 'border-gatefold-accent bg-gatefold-accent/20 text-gatefold-accent font-semibold'
                  : 'border-gatefold-line bg-gatefold-surface text-gatefold-text-3 hover:text-gatefold-text'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size Multiplier */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-gatefold-text text-[11px]">Particle Scale / Size</span>
          <span className="font-mono text-gatefold-accent text-[10px]">
            {(style.particleSize ?? 1.0).toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={3.0}
          step={0.1}
          value={style.particleSize ?? 1.0}
          onChange={(e) => setStyle({ particleSize: parseFloat(e.target.value) })}
          className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
        />
      </div>

      {/* Lifetime Multiplier */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-gatefold-text text-[11px]">Lifetime Duration</span>
          <span className="font-mono text-gatefold-accent text-[10px]">
            {(style.particleLifetime ?? 1.0).toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={2.5}
          step={0.1}
          value={style.particleLifetime ?? 1.0}
          onChange={(e) => setStyle({ particleLifetime: parseFloat(e.target.value) })}
          className="w-full h-1.5 bg-gatefold-surface-2 rounded-lg accent-gatefold-accent"
        />
      </div>

      {/* Color Mode */}
      <div className="space-y-1">
        <span className="text-gatefold-text text-[11px] block">Particle Color Source</span>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'lyric', label: 'Active Word' },
              { id: 'glow', label: 'Neon Glow' },
              { id: 'rainbow', label: 'Dynamic Prism' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setStyle({ particleColorMode: m.id })}
              className={`py-1 px-1.5 rounded border text-[10px] transition-colors ${
                (style.particleColorMode || 'lyric') === m.id
                  ? 'border-gatefold-accent bg-gatefold-accent/20 text-gatefold-accent font-semibold'
                  : 'border-gatefold-line bg-gatefold-surface text-gatefold-text-3 hover:text-gatefold-text'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    {/* Manual Test Burst Button */}
    <div className="pt-2 border-t border-gatefold-line">
      <button
        type="button"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('substellar:trigger-burst'));
        }}
        disabled={!style.particleEnabled}
        className="w-full py-2 px-3 rounded-lg bg-gatefold-accent/20 border border-gatefold-accent/40 text-gatefold-accent hover:bg-gatefold-accent/30 font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
      >
        <Flame className="w-4 h-4" />
        <span>Test Particle Burst</span>
      </button>
    </div>
  </div>
));
