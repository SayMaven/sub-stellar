import type {
  SubStellarProjectFile,
  SubtitleLine,
  SubtitleStyle,
  TrackMetadata,
} from '../../types';
import { tokenizeSubtitleText } from '../../engine/text/RubyLayout';
import {
  cacheActiveMediaFile,
  clearCachedMediaFile,
  clearCachedProjectHandle,
} from '../../services/mediaCache';
import { tauriBridge } from '../../services/tauriBridge';
import {
  AUTOSAVE_PATH_STORAGE_KEY,
  AUTOSAVE_STORAGE_KEY,
  createEmptyTrack,
  DEFAULT_SUBTITLE_STYLE,
  SAMPLE_SUBTITLES,
} from './studioDefaults';
import { buildEvenTokens } from './timingHelpers';
import type { StudioGet, StudioSet, StudioStoreState } from './studioTypes';

type ProjectActionKeys =
  | 'exportProjectJson'
  | 'importProjectJson'
  | 'saveToLocalStorage'
  | 'loadSampleTrack'
  | 'loadLocalMedia'
  | 'loadLocalMediaFromPath'
  | 'clearProject';

function revokeMediaBlobUrls(track: TrackMetadata): void {
  if (typeof URL.revokeObjectURL !== 'function') return;
  if (track.videoUrl?.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(track.videoUrl);
    } catch {
      // Ignore
    }
  }
  if (track.audioUrl?.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(track.audioUrl);
    } catch {
      // Ignore
    }
  }
}

function clearAutosavePath(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTOSAVE_PATH_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function createProjectActions(
  set: StudioSet,
  get: StudioGet
): Pick<StudioStoreState, ProjectActionKeys> {
  return {
    exportProjectJson: () => {
      const state = get();
      const payload: SubStellarProjectFile = {
        version: '0.9.2',
        savedAt: new Date().toISOString(),
        aspectRatio: state.aspectRatio,
        canvasResolution: state.canvasResolution,
        track: state.track,
        style: state.style,
        lines: state.lines,
      };
      return JSON.stringify(payload, null, 2);
    },

    importProjectJson: (jsonString: string) => {
      const parsed = JSON.parse(jsonString) as Partial<SubStellarProjectFile>;
      if (!parsed || !Array.isArray(parsed.lines)) {
        throw new Error('Invalid SubStellar project file: missing subtitle lines array.');
      }
      const nextLines: SubtitleLine[] = parsed.lines.map((l, idx) => {
        const startTime = typeof l.startTime === 'number' ? l.startTime : idx * 4;
        const endTime = typeof l.endTime === 'number' ? l.endTime : startTime + 3;
        const text = typeof l.text === 'string' ? l.text : '';
        const tokens =
          Array.isArray(l.tokens) &&
          (l.tokens.length > 1 ||
            (l.tokens.length === 1 && tokenizeSubtitleText(text).length <= 1))
            ? l.tokens
            : buildEvenTokens(text, startTime, endTime);
        return {
          id: l.id || `line-${idx + 1}`,
          startTime,
          endTime,
          text,
          translation: l.translation || '',
          tokens,
        };
      });

      const nextStyle: SubtitleStyle = {
        ...DEFAULT_SUBTITLE_STYLE,
        ...(parsed.style || {}),
      };

      const nextTrack: TrackMetadata = {
        id: parsed.track?.id || `proj-${Date.now()}`,
        title: parsed.track?.title || 'Imported Project',
        artist: parsed.track?.artist || 'Unknown Artist',
        duration:
          parsed.track?.duration ||
          (nextLines.length > 0 ? nextLines[nextLines.length - 1].endTime + 2 : 180),
        bpm: parsed.track?.bpm,
        coverUrl: parsed.track?.coverUrl,
        audioUrl: parsed.track?.audioUrl,
        videoUrl: parsed.track?.videoUrl,
        mediaFilePath: parsed.track?.mediaFilePath,
      };

      const hasMedia = Boolean(nextTrack.videoUrl || nextTrack.audioUrl || nextTrack.mediaFilePath);

      set({
        aspectRatio: parsed.aspectRatio || '16:9',
        canvasResolution: parsed.canvasResolution || '1080p',
        track: nextTrack,
        duration: nextTrack.duration,
        style: nextStyle,
        lines: nextLines,
        selectedLineId: nextLines[0]?.id || null,
        currentTime: nextLines[0]?.startTime ?? 0,
        status: nextLines.length > 0 || hasMedia ? 'ready' : 'idle',
        errorMessage: null,
        hasUnsavedChanges: false,
      });
    },

    saveToLocalStorage: () => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(AUTOSAVE_STORAGE_KEY, get().exportProjectJson());
          const currentPath = get().projectFilePath;
          if (currentPath && currentPath.trim().length > 0) {
            localStorage.setItem(AUTOSAVE_PATH_STORAGE_KEY, currentPath.trim());
          }
        }
      } catch {
        // Ignore quota errors
      }
    },

    loadSampleTrack: () => {
      void clearCachedMediaFile();
      void clearCachedProjectHandle();
      clearAutosavePath();
      set({
        status: 'ready',
        errorMessage: null,
        projectFilePath: null,
        track: {
          id: 'sample-track-1',
          title: 'Stellar Night Flight',
          artist: 'Luna feat. Hatsune Miku',
          duration: 185.0,
          bpm: 134,
          coverUrl: '',
        },
        lines: SAMPLE_SUBTITLES,
        currentTime: 13.2,
        selectedLineId: 'line-1',
        style: DEFAULT_SUBTITLE_STYLE,
        hasUnsavedChanges: false,
      });
    },

    loadLocalMedia: (file: File) => {
      clearAutosavePath();
      set({ projectFilePath: null });
      revokeMediaBlobUrls(get().track);

      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm|mkv|mov)$/i.test(file.name);
      const url = URL.createObjectURL(file);
      const nativePath = (file as File & { path?: string }).path;

      // Only cache in IndexedDB when no native file path is available (and capped at 50 MB)
      if (!nativePath) {
        void cacheActiveMediaFile(file, isVideo);
      }

      if (typeof document !== 'undefined') {
        const media = document.createElement(isVideo ? 'video' : 'audio');
        media.src = url;
        media.preload = 'metadata';

        const cleanupProbe = () => {
          media.onloadedmetadata = null;
          media.onerror = null;
          media.removeAttribute('src');
          media.load();
        };

        const applyFile = (duration: number) => {
          clearAutosavePath();
          set({
            projectFilePath: null,
            track: {
              id: `local-${Date.now()}`,
              title: file.name.replace(/\.[^/.]+$/, ''),
              artist: 'Local Media',
              duration,
              videoUrl: isVideo ? url : undefined,
              audioUrl: !isVideo ? url : undefined,
              mediaFilePath: nativePath,
            },
            duration,
            currentTime: 0,
            status: 'ready',
            errorMessage: null,
          });
        };

        media.onloadedmetadata = () => {
          const duration = media.duration && !isNaN(media.duration) ? media.duration : 180;
          cleanupProbe();
          applyFile(duration);
        };

        media.onerror = () => {
          cleanupProbe();
          applyFile(180);
        };
      }
    },

    loadLocalMediaFromPath: async (
      filePath: string,
      options?: { preserveTimelineState?: boolean }
    ) => {
      const preserve = Boolean(options?.preserveTimelineState);
      if (!preserve) {
        clearAutosavePath();
        set({ projectFilePath: null });
      }
      revokeMediaBlobUrls(get().track);

      const isVideo = /\.(mp4|webm|mkv|mov)$/i.test(filePath);
      const playableUrl = await tauriBridge.toPlayableUrl(filePath);
      const filename = filePath.split(/[/\\]/).pop() || 'Local Media';
      const title = filename.replace(/\.[^/.]+$/, '');

      const applyResolvedMedia = (resolvedUrl: string, detectedDuration: number) => {
        const current = get();
        if (!preserve) {
          clearAutosavePath();
        }
        set({
          projectFilePath: preserve ? current.projectFilePath : null,
          track: {
            ...(preserve ? current.track : {}),
            id: preserve && current.track.id ? current.track.id : `local-${Date.now()}`,
            title: preserve && current.track.title ? current.track.title : title,
            artist: preserve && current.track.artist ? current.track.artist : 'Local Media',
            duration: detectedDuration,
            videoUrl: isVideo ? resolvedUrl : undefined,
            audioUrl: !isVideo ? resolvedUrl : undefined,
            mediaFilePath: filePath,
          },
          duration: detectedDuration,
          currentTime: preserve ? current.currentTime : 0,
          status: 'ready',
          errorMessage: null,
        });
      };

      if (typeof document !== 'undefined') {
        const media = document.createElement(isVideo ? 'video' : 'audio');
        media.src = playableUrl;
        media.preload = 'metadata';

        const cleanupProbe = () => {
          media.onloadedmetadata = null;
          media.onerror = null;
          media.removeAttribute('src');
          media.load();
        };

        media.onloadedmetadata = () => {
          const detectedDuration =
            media.duration && !isNaN(media.duration)
              ? media.duration
              : get().track.duration || 180;
          cleanupProbe();
          applyResolvedMedia(playableUrl, detectedDuration);
        };

        media.onerror = async () => {
          cleanupProbe();
          // If asset:// URL failed to load (e.g., special characters, drive scope, or WebView2 asset quirk),
          // fall back to reading raw binary bytes from Rust into a Blob URL!
          if (tauriBridge.isAvailable()) {
            try {
              const blobUrl = await tauriBridge.readMediaBlobUrl(filePath);
              const fallbackMedia = document.createElement(isVideo ? 'video' : 'audio');
              fallbackMedia.src = blobUrl;
              fallbackMedia.preload = 'metadata';
              const cleanupFallback = () => {
                fallbackMedia.onloadedmetadata = null;
                fallbackMedia.onerror = null;
                fallbackMedia.removeAttribute('src');
                fallbackMedia.load();
              };
              fallbackMedia.onloadedmetadata = () => {
                const detectedDuration =
                  fallbackMedia.duration && !isNaN(fallbackMedia.duration)
                    ? fallbackMedia.duration
                    : get().track.duration || 180;
                cleanupFallback();
                applyResolvedMedia(blobUrl, detectedDuration);
              };
              fallbackMedia.onerror = () => {
                cleanupFallback();
                applyResolvedMedia(blobUrl, get().track.duration || 180);
              };
              return;
            } catch {
              // Fall through if file no longer exists on disk
            }
          }
          applyResolvedMedia(playableUrl, get().track.duration || 180);
        };
      }
    },

    clearProject: () => {
      revokeMediaBlobUrls(get().track);
      void clearCachedMediaFile();
      void clearCachedProjectHandle();
      clearAutosavePath();
      set({
        status: 'idle',
        errorMessage: null,
        projectFilePath: null,
        track: createEmptyTrack(),
        lines: [],
        duration: 0,
        currentTime: 0,
        selectedLineId: null,
        isPlaying: false,
        hasUnsavedChanges: false,
      });
    },
  };
}
