import type { ExportProgress } from '../../services/tauriBridge';
import type { ParticlePresetType, SubtitleLine, WordAnimationStyle } from '../../types';

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function hexToRgbaString(hex: string, alpha: number): string {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hex;
}

export interface ExportJobOptions {
  outputPath: string;
  mode: 'mp4_burnin' | 'webm_alpha' | 'prores_alpha';
  encoder?: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  lines: SubtitleLine[];
  style: {
    fontFamily: string;
    fontSize: number;
    primaryColor: string;
    outlineColor: string;
    secondaryOutlineColor: string;
    outlineThickness: number;
    innerStrokeWidth?: number;
    fillGradientEnabled?: boolean;
    fillGradientEndColor?: string;
    glowColor?: string;
    glowBlur?: number;
    rubyFillColor?: string;
    rubyActiveColor?: string;
    translationFillColor?: string;
    rubySizeRatio: number;
    wordTransitionMs?: number;
    wordAnimStyle?: WordAnimationStyle;
    wordActiveColor?: string;
    verticalPosition?: 'bottom' | 'center' | 'top';
    xOffset?: number;
    yOffset?: number;
    particleEnabled?: boolean;
    particlePreset?: ParticlePresetType;
    particleBurstCount?: number;
    particleSpeed?: number;
    particleGravity?: 'up' | 'none' | 'down';
    particleSize?: number;
    particleLifetime?: number;
    particleColorMode?: 'lyric' | 'glow' | 'rainbow';
  };
  audioSourcePath?: string;
  onProgress?: (progress: ExportProgress) => void;
}

export interface OverlayBand {
  y: number;
  height: number;
}

export function computeSubtitleOverlayBand(options: ExportJobOptions): OverlayBand {
  const scale = options.height / 720;
  const baseFontSize = Math.round(options.style.fontSize * scale);
  const rubyFontSize = Math.round(baseFontSize * options.style.rubySizeRatio);
  const outerStroke = Math.max(0, Math.round(options.style.outlineThickness * scale));
  const innerStroke = Math.max(
    0,
    Math.round((options.style.innerStrokeWidth ?? options.style.outlineThickness * 0.4) * scale)
  );
  const glowBlur = Math.max(0, (options.style.glowBlur ?? 0) * scale);
  const scaledYOffset = Math.round((options.style.yOffset ?? 60) * scale);
  const vPos = options.style.verticalPosition ?? 'bottom';
  const baselineY =
    vPos === 'top'
      ? scaledYOffset + baseFontSize
      : vPos === 'center'
      ? Math.round((options.height + baseFontSize) / 2 + scaledYOffset)
      : options.height - scaledYOffset;

  const hasTranslation = options.lines.some(
    (l) => typeof l.translation === 'string' && l.translation.trim().length > 0
  );
  const transSize = Math.max(14, Math.round(baseFontSize * 0.45));
  const topParticlePad = options.style.particleEnabled ? Math.round(140 * scale) : 0;
  const bottomParticlePad = options.style.particleEnabled ? Math.round(90 * scale) : 0;
  const topPad =
    baseFontSize * 1.45 +
    rubyFontSize * 1.6 +
    outerStroke +
    innerStroke +
    glowBlur * 2 +
    44 * scale +
    topParticlePad;
  const bottomPad =
    (hasTranslation ? baseFontSize * 0.65 + transSize * 0.7 : baseFontSize * 0.35) +
    outerStroke +
    innerStroke +
    glowBlur * 2 +
    28 * scale +
    bottomParticlePad;

  const minY = Math.max(0, Math.floor(baselineY - topPad));
  const maxY = Math.min(options.height, Math.ceil(baselineY + bottomPad));
  const alignedY = minY & ~1;
  const rawHeight = Math.max(16, maxY - alignedY);
  const alignedHeight = Math.min(options.height - alignedY, (rawHeight + 1) & ~1);

  return {
    y: alignedY,
    height: Math.max(2, alignedHeight),
  };
}
