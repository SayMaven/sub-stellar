import type { SubtitleLine, SubtitleStyle, TrackMetadata } from '../../types';

export const AUTOSAVE_STORAGE_KEY = 'substellar:project-autosave:v1';
export const AUTOSAVE_PATH_STORAGE_KEY = 'substellar:project-filepath:v1';

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontFamily: 'Segoe UI, Noto Sans JP, sans-serif',
  fontSize: 52,
  fillColor: '#ffffff',
  fillGradientEnabled: true,
  fillGradientEndColor: '#b8d0ff',
  outerStrokeColor: '#14161b',
  outerStrokeWidth: 8,
  innerStrokeColor: '#8fb4ff',
  innerStrokeWidth: 2,
  glowColor: '#5770b0',
  glowBlur: 12,
  rubyFillColor: '#8fb4ff',
  rubyActiveColor: '#5affb5',
  translationFillColor: '#bfc3ca',
  verticalPosition: 'bottom',
  xOffset: 0,
  yOffset: 60,
  rubyScale: 0.45,
  showSafeGuides: true,
  particlePreset: 'stardust',
  particleBurstCount: 15,
  particleEnabled: true,
  particleSpeed: 1.0,
  particleGravity: 'none',
  particleSize: 1.0,
  particleLifetime: 1.0,
  particleColorMode: 'lyric',
  wordTransitionMs: 140,
  wordAnimStyle: 'pop',
  wordActiveColor: '#7df9ff',
};

export const SAMPLE_SUBTITLES: SubtitleLine[] = [
  {
    id: 'line-1',
    startTime: 12.0,
    endTime: 16.5,
    text: 'もう{何|なに}もいらない',
    translation: 'I do not need anything anymore',
    tokens: [
      { text: 'もう', startTime: 12.0, endTime: 12.8 },
      { text: '何', ruby: 'なに', startTime: 12.8, endTime: 13.9 },
      { text: 'も', startTime: 13.9, endTime: 14.5 },
      { text: 'いらない', startTime: 14.5, endTime: 16.5 },
    ],
  },
  {
    id: 'line-2',
    startTime: 17.0,
    endTime: 21.8,
    text: 'あぁ{待|ま}ち{遠|とお}しいな',
    translation: 'Ah, I can hardly wait',
    tokens: [
      { text: 'あぁ', startTime: 17.0, endTime: 17.9 },
      { text: '待', ruby: 'ま', startTime: 17.9, endTime: 18.8 },
      { text: 'ち', startTime: 18.8, endTime: 19.4 },
      { text: '遠', ruby: 'とお', startTime: 19.4, endTime: 20.5 },
      { text: 'しいな', startTime: 20.5, endTime: 21.8 },
    ],
  },
  {
    id: 'line-3',
    startTime: 22.2,
    endTime: 27.0,
    text: '{星|ほし}{空|ぞら}の{下|した}で{歌|うた}おう',
    translation: 'Let us sing under the starry sky',
    tokens: [
      { text: '星', ruby: 'ほし', startTime: 22.2, endTime: 23.2 },
      { text: '空', ruby: 'ぞら', startTime: 23.2, endTime: 24.1 },
      { text: 'の', startTime: 24.1, endTime: 24.5 },
      { text: '下', ruby: 'した', startTime: 24.5, endTime: 25.4 },
      { text: 'で', startTime: 25.4, endTime: 25.8 },
      { text: '歌', ruby: 'うた', startTime: 25.8, endTime: 26.6 },
      { text: 'おう', startTime: 26.6, endTime: 27.0 },
    ],
  },
];

export const createEmptyTrack = (): TrackMetadata => ({
  id: '',
  title: 'Untitled Project',
  artist: 'Unknown Artist',
  duration: 0,
});
