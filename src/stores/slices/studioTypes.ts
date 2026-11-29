import type {
  AspectRatio,
  CanvasResolutionPreset,
  ProjectStatus,
  RubyToken,
  StudioTab,
  SubtitleLine,
  SubtitleStyle,
  TrackMetadata,
} from '../../types';
import type { FuriganaEdit } from '../../engine/text/furiganaAlign';

export interface FuriganaActionResult {
  ok: boolean;
  message?: string;
}

export interface AutoFuriganaAllResult {
  total: number;
  processed: number;
  skipped: number;
  failed: number;
  timingReset: number;
  cancelled: boolean;
}

export interface StudioStoreState {
  activeTab: StudioTab;
  aspectRatio: AspectRatio;
  canvasResolution: CanvasResolutionPreset;
  zoom: number;
  sidebarCollapsed: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
  status: ProjectStatus;
  errorMessage: string | null;
  projectFilePath: string | null;
  hasUnsavedChanges: boolean;
  track: TrackMetadata;
  lines: SubtitleLine[];
  selectedLineId: string | null;
  style: SubtitleStyle;

  setActiveTab: (tab: StudioTab) => void;
  setProjectFilePath: (path: string | null) => void;
  setHasUnsavedChanges: (dirty: boolean) => void;
  markProjectSaved: (path?: string | null) => void;
  setAspectRatio: (aspect: AspectRatio) => void;
  setCanvasResolution: (res: CanvasResolutionPreset) => void;
  setZoom: (zoom: number) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  stepTime: (deltaSeconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  setSelectedLineId: (id: string | null) => void;
  setStyle: (partial: Partial<SubtitleStyle>) => void;
  setLines: (lines: SubtitleLine[]) => void;
  setTrack: (track: Partial<TrackMetadata>) => void;
  importLyrics: (lines: SubtitleLine[], trackMetadata?: Partial<TrackMetadata>) => void;
  addLine: (atTime?: number) => SubtitleLine;
  duplicateLine: (id: string) => SubtitleLine | null;
  deleteLine: (id: string) => void;
  updateLineText: (id: string, text: string) => void;
  updateLineTranslation: (id: string, translation: string) => void;
  updateLineTiming: (id: string, startTime: number, endTime: number) => void;
  shiftSingleLineTiming: (lineId: string, deltaSeconds: number) => void;
  shiftAllLinesTiming: (deltaSeconds: number) => void;
  replaceLinesFromOffsetScrub: (nextLines: SubtitleLine[]) => void;
  updateTokenTiming: (lineId: string, tokenIndex: number, startTime: number, endTime: number) => void;
  resetTokenTimingsEvenly: (lineId: string) => void;
  splitTokenIntoChars: (lineId: string, tokenIndex: number) => void;
  splitAllTokensIntoChars: (lineId: string) => void;
  mergeTokenWithNeighbor: (lineId: string, tokenIndex: number, direction: 'prev' | 'next') => void;
  toggleTokenAnimDisabled: (lineId: string, tokenIndex: number) => void;
  setAllTokensAnimDisabled: (lineId: string, disabled: boolean) => void;
  resolveOverlappingLines: () => number;
  setTokensForLine: (lineId: string, tokens: RubyToken[], serializedText?: string) => void;
  updateLinePlainText: (id: string, plain: string) => void;
  setLineReading: (id: string, reading: string) => FuriganaActionResult;
  editLineFurigana: (id: string, edit: FuriganaEdit) => void;
  autoFuriganaLine: (id: string) => Promise<FuriganaActionResult>;
  autoFuriganaAll: (options: {
    overwrite: boolean;
    onProgress?: (done: number, total: number) => void;
    signal?: { cancelled: boolean };
  }) => Promise<AutoFuriganaAllResult>;
  exportProjectJson: () => string;
  importProjectJson: (jsonString: string) => void;
  saveToLocalStorage: () => void;
  loadSampleTrack: () => void;
  loadLocalMedia: (file: File) => void;
  loadLocalMediaFromPath: (
    filePath: string,
    options?: { preserveTimelineState?: boolean }
  ) => Promise<void>;
  clearProject: () => void;
  setErrorMessage: (msg: string | null) => void;
}

export type StudioSet = (
  partial:
    | Partial<StudioStoreState>
    | ((state: StudioStoreState) => Partial<StudioStoreState>)
) => void;

export type StudioGet = () => StudioStoreState;
