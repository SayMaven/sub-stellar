import React, { useState } from 'react';
import {
  Check,
  Copy,
  FolderOpen,
  HardDrive,
  History,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { tauriBridge, type CachedMediaItem } from '../../services/tauriBridge';
import type { YouTubeHistoryItem } from './YouTubeDrawer';

interface YouTubeCachePanelProps {
  cachedMedia: CachedMediaItem[];
  cacheDir: string | null;
  totalCacheBytes: number;
  isLoadingCache: boolean;
  activeTrackId: string;
  recentHistory: YouTubeHistoryItem[];
  onRefreshCache: () => void;
  onLoadCachedItem: (item: CachedMediaItem) => void;
  onDeleteCachedItem: (fileName: string) => void;
  onSelectHistoryItem: (item: YouTubeHistoryItem) => void;
  onClearHistory: () => void;
  formatSize: (bytes: number) => string;
  formatDuration: (seconds: number) => string;
}

export const YouTubeCachePanel: React.FC<YouTubeCachePanelProps> = React.memo(
  ({
    cachedMedia,
    cacheDir,
    totalCacheBytes,
    isLoadingCache,
    activeTrackId,
    recentHistory,
    onRefreshCache,
    onLoadCachedItem,
    onDeleteCachedItem,
    onSelectHistoryItem,
    onClearHistory,
    formatSize,
    formatDuration,
  }) => {
    const [copiedCacheDir, setCopiedCacheDir] = useState(false);

    return (
      <>
        {/* 1. Local Downloaded Media Cache Manager (with Thumbnail Previews & Real Video Titles) */}
        <div className="gatefold-card-strong p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-gatefold-accent shrink-0" />
              <div>
                <h3 className="text-xs font-semibold text-gatefold-text">
                  Downloaded Media Cache
                </h3>
                <p className="text-[10px] font-mono text-gatefold-text-3">
                  {cachedMedia.length} file{cachedMedia.length === 1 ? '' : 's'} •{' '}
                  {(totalCacheBytes / (1024 * 1024)).toFixed(1)} MB on disk
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {cacheDir && (
                <button
                  type="button"
                  onClick={() => void tauriBridge.revealInExplorer(cacheDir)}
                  title={`Open cache folder: ${cacheDir}`}
                  className="px-2 py-1 rounded bg-gatefold-surface hover:bg-gatefold-hover border border-gatefold-line text-[10px] font-medium text-gatefold-text-2 hover:text-gatefold-text transition-colors flex items-center gap-1"
                >
                  <FolderOpen className="w-3 h-3" />
                  <span>Open Folder</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRefreshCache}
                disabled={isLoadingCache}
                title="Refresh cached media files"
                className="p-1.5 rounded bg-gatefold-surface hover:bg-gatefold-hover border border-gatefold-line text-gatefold-text-3 hover:text-gatefold-text transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCache ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {cacheDir && (
            <div className="px-2.5 py-1.5 rounded-md bg-gatefold-surface/70 border border-gatefold-line flex items-center justify-between gap-2">
              <span
                title={cacheDir}
                className="text-[10px] font-mono text-gatefold-text-3 truncate"
              >
                {cacheDir}
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(cacheDir);
                  setCopiedCacheDir(true);
                  setTimeout(() => setCopiedCacheDir(false), 1500);
                }}
                title="Copy cache folder path"
                className="p-1 rounded hover:bg-gatefold-hover text-gatefold-text-3 hover:text-gatefold-text shrink-0 transition-colors"
              >
                {copiedCacheDir ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          )}

          {cachedMedia.length === 0 ? (
            <div className="p-4 rounded-lg bg-gatefold-surface/50 border border-dashed border-gatefold-line text-center space-y-1">
              <p className="text-xs text-gatefold-text-2 font-medium">
                No cached YouTube streams on disk yet
              </p>
              <p className="text-[11px] text-gatefold-text-3">
                Videos and audio tracks downloaded via yt-dlp will appear here with thumbnail previews and original titles.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {cachedMedia.map((item) => {
                const historyMatch = recentHistory.find((h) => h.id === item.video_id);
                const displayTitle =
                  item.title || historyMatch?.title || item.file_name;
                const displayChannel =
                  item.channel || historyMatch?.channel || `ID: ${item.video_id}`;
                const thumbUrl =
                  item.thumbnail_url ||
                  historyMatch?.thumbnail_url ||
                  `https://i.ytimg.com/vi/${item.video_id}/hqdefault.jpg`;
                const isCurrentlyLoaded = activeTrackId === item.video_id;

                return (
                  <div
                    key={item.file_name}
                    title={item.file_name}
                    className={`p-2.5 rounded-lg border flex items-center gap-3 transition-colors ${
                      isCurrentlyLoaded
                        ? 'bg-gatefold-accent/10 border-gatefold-accent/40'
                        : 'bg-gatefold-surface border-gatefold-line hover:border-gatefold-line-2'
                    }`}
                  >
                    {/* 16:9 Thumbnail Preview */}
                    <div
                      onClick={() => onLoadCachedItem(item)}
                      className="relative w-24 aspect-video rounded-md overflow-hidden bg-black border border-gatefold-line shrink-0 cursor-pointer group"
                    >
                      <img
                        src={thumbUrl}
                        alt={displayTitle}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Play className="w-4 h-4 text-white fill-white" />
                      </div>
                      <span className="absolute bottom-1 left-1 px-1 py-0.2 rounded bg-black/85 font-mono text-[9px] text-gatefold-accent font-semibold">
                        {item.format_label}
                      </span>
                    </div>

                    {/* Title, Channel & Size Info */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-semibold text-gatefold-text line-clamp-1 leading-snug">
                        {displayTitle}
                      </div>
                      <div className="text-[11px] text-gatefold-text-3 truncate">
                        {displayChannel}
                      </div>
                      <div className="text-[10px] font-mono text-gatefold-text-3 flex items-center gap-2">
                        <span>{formatSize(item.size_bytes)}</span>
                        <span>•</span>
                        <span className="truncate opacity-75">ID: {item.video_id}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadCachedItem(item)}
                        title="Load directly into Studio (0s wait)"
                        className="px-2.5 py-1.5 rounded bg-gatefold-accent text-gatefold-bg text-[11px] font-semibold hover:opacity-90 flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void tauriBridge.revealInExplorer(item.file_path)}
                        title="Reveal file in Windows Explorer"
                        className="p-1.5 rounded bg-gatefold-bg hover:bg-gatefold-hover border border-gatefold-line text-gatefold-text-2 hover:text-gatefold-text"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCachedItem(item.file_name)}
                        title="Delete cached file from disk"
                        className="p-1.5 rounded bg-gatefold-bg hover:bg-red-500/20 border border-gatefold-line hover:border-red-500/40 text-gatefold-text-3 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Recent Inspected Videos History */}
        {recentHistory.length > 0 && (
          <div className="gatefold-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-gatefold-text flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-gatefold-accent" />
                <span>Recent YouTube Lookups</span>
              </h4>
              <button
                type="button"
                onClick={onClearHistory}
                className="text-[10px] font-mono text-gatefold-text-3 hover:text-gatefold-text"
              >
                Clear
              </button>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {recentHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectHistoryItem(item)}
                  className="w-full p-2 rounded-lg bg-gatefold-surface hover:bg-gatefold-hover border border-gatefold-line text-left flex items-center gap-2.5 transition-colors"
                >
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    className="w-12 aspect-video rounded object-cover shrink-0 bg-black"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-gatefold-text truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-gatefold-text-3 font-mono truncate">
                      {item.channel} • {formatDuration(item.duration_seconds)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  }
);
