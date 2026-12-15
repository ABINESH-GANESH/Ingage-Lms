import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Gauge,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  TranscriptCue,
  TranscriptStatus,
  fetchVideoTranscriptMeta,
  findActiveCueIndex,
  formatCueTime,
  getVideoCaptionsVttUrl,
  normalizeCuesClient,
} from '../../api/videoTranscriptApi';

export interface VideoWithTranscriptProps {
  videoId: string;
  videoUrl?: string;
  title?: string;
  courseTitle?: string;
  durationLabel?: string;
  youtubeId?: string | null;
  initialPositionSeconds?: number;
  externalVideoRef?: React.RefObject<HTMLVideoElement | null>;
  initialCues?: TranscriptCue[];
  transcriptStatus?: TranscriptStatus;
  transcriptError?: string;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onVideoEnded?: () => void;
  onPreventContextMenu?: (e: React.MouseEvent) => void;
  videoOverlay?: React.ReactNode;
  fallbackVisual?: React.ReactNode;
  belowVideo?: React.ReactNode;
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

type VideoQualityMode = 'auto' | '360p' | '480p' | '720p' | 'original';
type VideoQualityTier = '360p' | '480p' | '720p' | 'original';

const QUALITY_OPTIONS: Array<{ value: VideoQualityMode; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: '360p', label: '360p' },
  { value: '480p', label: '480p' },
  { value: '720p', label: '720p' },
  { value: 'original', label: 'Original' },
];

function detectNetworkQualityTier(): VideoQualityTier {
  if (typeof navigator === 'undefined') return '720p';
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return '720p';
  if (conn.saveData) return '360p';
  const eff = String(conn.effectiveType || '').toLowerCase();
  if (eff === 'slow-2g' || eff === '2g' || eff === '3g') return '360p';
  const downlink = Number(conn.downlink);
  if (Number.isFinite(downlink) && downlink > 0) {
    if (downlink < 1.8) return '360p';
    if (downlink < 4.5) return '480p';
  }
  return '720p';
}

function buildCloudinaryQualityUrl(rawUrl: string | undefined, tier: VideoQualityTier): string | undefined {
  if (!rawUrl || tier === 'original') return rawUrl;
  try {
    const u = new URL(rawUrl, typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
    if (!u.hostname.toLowerCase().includes('cloudinary.com')) return rawUrl;
    if (!u.pathname.includes('/video/upload/')) return rawUrl;

    const transform =
      tier === '360p'
        ? 'q_auto:low,h_360,c_limit'
        : tier === '480p'
        ? 'q_auto:eco,h_480,c_limit'
        : 'q_auto:good,h_720,c_limit';

    const [prefix, rest] = u.pathname.split('/video/upload/');
    u.pathname = `${prefix}/video/upload/${transform}/${rest}`;
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function isCrossOriginUrl(targetUrl: string): boolean {
  if (!targetUrl || typeof window === 'undefined') return false;
  try {
    const parsed = new URL(targetUrl, window.location.origin);
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

function renderHighlightedText(text: string, query: string) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return text;

  const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));

  return parts.map((part, i) =>
    part.toLowerCase() === cleanQuery.toLowerCase() ? (
      <mark key={i} className="bg-lime-200/80 text-[#172B4D] rounded px-0.5 font-semibold">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export const VideoWithTranscript: React.FC<VideoWithTranscriptProps> = ({
  videoId,
  videoUrl,
  title = 'Lesson Video',
  courseTitle,
  durationLabel,
  youtubeId,
  initialPositionSeconds = 0,
  externalVideoRef,
  initialCues,
  transcriptStatus: initialStatus,
  transcriptError: initialTranscriptError,
  onTimeUpdate,
  onVideoEnded,
  onPreventContextMenu,
  videoOverlay,
  fallbackVisual,
  belowVideo,
}) => {
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoRef = externalVideoRef || internalVideoRef;
  const youtubeIframeRef = useRef<HTMLIFrameElement | null>(null);
  const youtubeDurationRef = useRef<number>(0);
  const youtubeEndedSentRef = useRef<boolean>(false);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  const onVideoEndedRef = useRef(onVideoEnded);
  onTimeUpdateRef.current = onTimeUpdate;
  onVideoEndedRef.current = onVideoEnded;

  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const cueItemRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const [cues, setCues] = useState<TranscriptCue[]>(() =>
    initialCues ? normalizeCuesClient(initialCues) : []
  );
  const [status, setStatus] = useState<TranscriptStatus>(
    initialStatus || (initialCues && initialCues.length > 0 ? 'completed' : 'pending')
  );
  const [statusError, setStatusError] = useState<string>(initialTranscriptError || '');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<number>(initialPositionSeconds || 0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [qualityMode, setQualityMode] = useState<VideoQualityMode>('auto');
  const [autoTier, setAutoTier] = useState<VideoQualityTier>(() => detectNetworkQualityTier());
  const [videoLoadError, setVideoLoadError] = useState<boolean>(false);
  const [retryNonce, setRetryNonce] = useState<number>(0);
  const pendingResumeRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);
  const bufferingTimerRef = useRef<number | null>(null);

  const activeQualityTier: VideoQualityTier = qualityMode === 'auto' ? autoTier : qualityMode;
  const effectiveVideoUrl = useMemo(() => {
    const base = buildCloudinaryQualityUrl(videoUrl, activeQualityTier);
    if (!base || retryNonce === 0) return base;
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}_r=${retryNonce}`;
  }, [videoUrl, activeQualityTier, retryNonce]);

  // React to live network changes while in Auto mode
  useEffect(() => {
    if (qualityMode !== 'auto' || typeof navigator === 'undefined') return;
    const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    if (!conn || typeof conn.addEventListener !== 'function') return;

    const handleConnChange = () => {
      const nextTier = detectNetworkQualityTier();
      setAutoTier((prev) => {
        if (prev === nextTier) return prev;
        if (videoRef.current) {
          pendingResumeRef.current = {
            time: videoRef.current.currentTime || 0,
            shouldPlay: !videoRef.current.paused,
          };
        }
        return nextTier;
      });
    };
    conn.addEventListener('change', handleConnChange);
    return () => conn.removeEventListener('change', handleConnChange);
  }, [qualityMode, videoRef]);

  const handleQualitySelect = (nextMode: VideoQualityMode) => {
    setVideoLoadError(false);
    if (videoRef.current) {
      pendingResumeRef.current = {
        time: videoRef.current.currentTime || currentTime || 0,
        shouldPlay: !videoRef.current.paused,
      };
    }
    setQualityMode(nextMode);
    if (nextMode === 'auto') {
      setAutoTier(detectNetworkQualityTier());
    }
  };

  const handleVideoMediaError = () => {
    clearBufferingTimer();
    if (activeQualityTier !== 'original') {
      // Transformed quality timed out or failed — fall back to original immediately
      if (videoRef.current) {
        pendingResumeRef.current = {
          time: videoRef.current.currentTime || currentTime || 0,
          shouldPlay: true,
        };
      }
      setQualityMode('original');
      return;
    }
    setVideoLoadError(true);
  };

  const clearBufferingTimer = useCallback(() => {
    if (bufferingTimerRef.current !== null) {
      window.clearTimeout(bufferingTimerRef.current);
      bufferingTimerRef.current = null;
    }
  }, []);

  const handleVideoWaiting = useCallback(() => {
    if (qualityMode !== 'auto' || autoTier === '360p') return;
    clearBufferingTimer();
    bufferingTimerRef.current = window.setTimeout(() => {
      // Auto-downgrade quality if buffering stalls for > 2.5s on slow internet
      setAutoTier((prev) => {
        const nextTier: VideoQualityTier =
          prev === 'original' || prev === '720p' ? '480p' : '360p';
        if (nextTier !== prev && videoRef.current) {
          pendingResumeRef.current = {
            time: videoRef.current.currentTime || 0,
            shouldPlay: true,
          };
        }
        return nextTier;
      });
    }, 2500);
  }, [qualityMode, autoTier, clearBufferingTimer, videoRef]);

  useEffect(() => () => clearBufferingTimer(), [clearBufferingTimer]);

  const loadTranscript = useCallback(
    async (signal?: AbortSignal, silent = false) => {
      if (!videoId) {
        setCues(initialCues ? normalizeCuesClient(initialCues) : []);
        setLoading(false);
        return;
      }

      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const meta = await fetchVideoTranscriptMeta(videoId, signal);
        setCues(meta.transcript);
        setStatus(meta.transcriptStatus);
        setStatusError(meta.transcriptError || '');
      } catch (err: any) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        if (!silent) {
          setError(err?.response?.data?.message || 'Unable to load transcript.');
          if (initialCues && initialCues.length > 0) {
            setCues(normalizeCuesClient(initialCues));
          }
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [videoId, initialCues]
  );

  useEffect(() => {
    const controller = new AbortController();
    setCurrentTime(initialPositionSeconds || 0);
    setSearchQuery('');
    cueItemRefs.current = {};
    youtubeDurationRef.current = 0;
    youtubeEndedSentRef.current = false;
    loadTranscript(controller.signal, false);
    return () => controller.abort();
  }, [loadTranscript, initialPositionSeconds]);

  // Poll cleanly while backend speech-to-text processing is running
  useEffect(() => {
    if (status !== 'processing' || !videoId) return;
    const poll = window.setInterval(() => {
      void loadTranscript(undefined, true);
    }, 4500);
    return () => window.clearInterval(poll);
  }, [status, videoId, loadTranscript]);

  // Keep HTML5 <video> playbackRate synced
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
    if (youtubeId && youtubeIframeRef.current?.contentWindow) {
      try {
        youtubeIframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'setPlaybackRate', args: [playbackRate] }),
          '*'
        );
      } catch {
        // ignore
      }
    }
  }, [playbackRate, youtubeId, videoRef]);

  // Listen to YouTube IFrame API postMessage updates so playback time, seek, and transcript sync work cleanly
  useEffect(() => {
    if (!youtubeId) return;

    const handleYtMessage = (event: MessageEvent) => {
      if (
        typeof event.origin === 'string' &&
        !event.origin.includes('youtube.com') &&
        !event.origin.includes('youtube-nocookie.com')
      ) {
        return;
      }
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;
      if (data.event === 'infoDelivery' && data.info) {
        if (typeof data.info.duration === 'number' && data.info.duration > 0) {
          youtubeDurationRef.current = data.info.duration;
        }
        if (typeof data.info.currentTime === 'number') {
          const t = data.info.currentTime;
          const dur = youtubeDurationRef.current || 0;
          setCurrentTime(t);
          onTimeUpdateRef.current?.(t, dur);
        }
        if (data.info.playerState === 0 && !youtubeEndedSentRef.current) {
          youtubeEndedSentRef.current = true;
          onVideoEndedRef.current?.();
        }
      }
    };

    window.addEventListener('message', handleYtMessage);
    const pollId = window.setInterval(() => {
      try {
        youtubeIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
          '*'
        );
      } catch {
        // ignore
      }
    }, 500);

    return () => {
      window.removeEventListener('message', handleYtMessage);
      window.clearInterval(pollId);
    };
  }, [youtubeId]);

  // Preserve original cue index when filtering so active highlight stays exact
  const filteredCues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cues
      .map((cue, originalIndex) => ({ cue, originalIndex }))
      .filter(({ cue }) => {
        if (!q) return true;
        return cue.text.toLowerCase().includes(q) || formatCueTime(cue.start).includes(q);
      });
  }, [cues, searchQuery]);

  // Binary search for active cue based on current playback position
  const activeCueIndex = useMemo(
    () => findActiveCueIndex(cues, currentTime),
    [cues, currentTime]
  );

  // Continuously scroll up inside the transcript container whenever the active timeline segment changes
  useEffect(() => {
    if (activeCueIndex < 0) return;
    const container = transcriptContainerRef.current;
    const item = cueItemRefs.current[activeCueIndex];
    if (!container || !item) return;

    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const offsetTop = itemRect.top - containerRect.top + container.scrollTop;
    // Keep the active line in the upper-third of the transcript panel (like Google Cloud Skills Boost)
    const targetTop = Math.max(0, offsetTop - container.clientHeight * 0.28);

    if (Math.abs(container.scrollTop - targetTop) < 4) return;

    container.scrollTo({
      top: targetTop,
      behavior: 'smooth',
    });
  }, [activeCueIndex]);

  const handleLoadedMetadata = () => {
    clearBufferingTimer();
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
      const dur = videoRef.current.duration || 0;
      let nextPos = videoRef.current.currentTime || 0;

      if (pendingResumeRef.current) {
        const { time, shouldPlay } = pendingResumeRef.current;
        pendingResumeRef.current = null;
        if (time > 0 && (dur === 0 || time < dur)) {
          videoRef.current.currentTime = time;
          nextPos = time;
          setCurrentTime(time);
        }
        if (shouldPlay) {
          videoRef.current.play().catch(() => {});
        }
      } else if (initialPositionSeconds > 3 && (dur === 0 || initialPositionSeconds < dur - 5)) {
        videoRef.current.currentTime = initialPositionSeconds;
        nextPos = initialPositionSeconds;
        setCurrentTime(initialPositionSeconds);
      }
      onTimeUpdate?.(nextPos, dur);
    }
  };

  const syncPlaybackTime = () => {
    if (!videoRef.current) return;
    const t = videoRef.current.currentTime || 0;
    const dur = videoRef.current.duration || 0;
    setCurrentTime(t);
    onTimeUpdate?.(t, dur);
  };

  const handleCueClick = (startSec: number) => {
    setCurrentTime(startSec);
    if (youtubeId && youtubeIframeRef.current?.contentWindow) {
      try {
        youtubeIframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'seekTo', args: [startSec, true] }),
          '*'
        );
        youtubeIframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      } catch {
        // ignore
      }
      return;
    }
    if (videoRef.current) {
      videoRef.current.currentTime = startSec;
      videoRef.current.play().catch(() => {});
    }
  };

  const captionsUrl = videoId ? getVideoCaptionsVttUrl(videoId) : '';
  const needsCrossOrigin = Boolean(videoUrl && isCrossOriginUrl(videoUrl));
  const ytStartParam =
    initialPositionSeconds > 3 ? `&start=${Math.floor(initialPositionSeconds)}` : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-2">
      {/* Left Section: Video Player + Lesson & Course Information + Speed Controls */}
      <div className="lg:col-span-7 space-y-3.5">
        <div className="rounded-2xl overflow-hidden border border-[#172B4D]/12 bg-white shadow-xs">
          {/* Lesson & Course Header Bar */}
          <div className="px-4 py-3 bg-[#F5F7FA] border-b border-[#172B4D]/10 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              {courseTitle && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#143B7D] uppercase tracking-wider mb-0.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#8DB600] shrink-0" />
                  <span className="truncate">{courseTitle}</span>
                </div>
              )}
              <h1 className="text-sm sm:text-base font-bold text-[#172B4D] truncate leading-snug">
                {title}
              </h1>
            </div>

            {durationLabel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#172B4D]/12 text-[11px] font-semibold text-slate-600 shrink-0">
                <Clock className="w-3 h-3 text-[#8DB600]" />
                {durationLabel}
              </span>
            )}
          </div>

          {videoUrl ? (
            <div
              className="aspect-video relative bg-black protected-video-player select-none overflow-hidden"
              onContextMenu={onPreventContextMenu}
            >
              {youtubeId ? (
                <iframe
                  ref={youtubeIframeRef}
                  src={`https://www.youtube.com/embed/${youtubeId}?rel=0&enablejsapi=1${ytStartParam}`}
                  onLoad={() => {
                    try {
                      youtubeIframeRef.current?.contentWindow?.postMessage(
                        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
                        '*'
                      );
                    } catch {
                      // ignore
                    }
                  }}
                  title={title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    src={effectiveVideoUrl || videoUrl}
                    crossOrigin={needsCrossOrigin ? 'anonymous' : undefined}
                    controls
                    controlsList="nodownload noremoteplayback"
                    disablePictureInPicture
                    disableRemotePlayback
                    onContextMenu={onPreventContextMenu}
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={syncPlaybackTime}
                    onSeeked={syncPlaybackTime}
                    onPause={() => {
                      clearBufferingTimer();
                      syncPlaybackTime();
                    }}
                    onPlay={() => {
                      clearBufferingTimer();
                      syncPlaybackTime();
                    }}
                    onPlaying={clearBufferingTimer}
                    onCanPlay={clearBufferingTimer}
                    onWaiting={handleVideoWaiting}
                    onError={handleVideoMediaError}
                    onEnded={onVideoEnded}
                    className="w-full h-full object-contain select-none"
                  >
                    {captionsUrl && cues.length > 0 && (
                      <track
                        kind="subtitles"
                        src={captionsUrl}
                        srcLang="en"
                        label="English"
                        default
                      />
                    )}
                  </video>
                  {videoLoadError && (
                    <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center text-white z-20">
                      <AlertCircle className="w-8 h-8 text-amber-400 mb-2" />
                      <p className="text-sm font-semibold mb-1">Video connection timed out</p>
                      <p className="text-xs text-slate-300 mb-4 max-w-xs">
                        Your network connection to the video server timed out. Click below to retry.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoLoadError(false);
                          setRetryNonce((n) => n + 1);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8CC63F] hover:bg-[#7BB332] text-[#071E3E] text-xs font-bold cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry Video</span>
                      </button>
                    </div>
                  )}
                  {videoOverlay}
                </>
              )}
            </div>
          ) : (
            fallbackVisual
          )}

          {/* Playback Speed & Timestamp Controls Footer */}
          {videoUrl && (
            <div className="px-4 py-2 bg-white border-t border-[#172B4D]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-1.5 text-slate-500 font-medium tabular-nums">
                <span>Position:</span>
                <span className="font-mono font-semibold text-[#172B4D]">
                  {formatCueTime(currentTime)}
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {!youtubeId && (
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-0.5">
                      <Wifi className="w-3.5 h-3.5 text-[#143B7D]" />
                      Quality
                    </span>
                    {QUALITY_OPTIONS.map((opt) => {
                      const isActive = qualityMode === opt.value;
                      const label =
                        opt.value === 'auto' && isActive
                          ? `Auto (${autoTier})`
                          : opt.label;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleQualitySelect(opt.value)}
                          title={
                            opt.value === 'auto'
                              ? 'Automatically lowers quality on slow internet'
                              : `Switch video to ${opt.label}`
                          }
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#004A77] text-white'
                              : 'bg-[#F5F7FA] text-[#172B4D]/80 hover:bg-slate-200'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 mr-0.5">
                    <Gauge className="w-3.5 h-3.5 text-[#143B7D]" />
                    Speed
                  </span>
                  {PLAYBACK_SPEEDS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackRate(spd)}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        playbackRate === spd
                          ? 'bg-[#172B4D] text-white'
                          : 'bg-[#F5F7FA] text-[#172B4D]/80 hover:bg-slate-200'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {belowVideo}
      </div>

      {/* Right Section (Stacks Below on Mobile/Tablet): Transcript Panel */}
      <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-[#172B4D]">Transcript</h2>
            {status === 'processing' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#143B7D] text-[10px] font-semibold border border-blue-200">
                <Loader2 className="w-3 h-3 animate-spin" />
                Generating Transcript...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-lime-50 text-[#5B7A00] text-[10px] font-semibold border border-lime-200">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] animate-pulse" />
                Synced Timeline
              </span>
            )}
          </div>
          <span className="text-xs text-slate-500 font-mono shrink-0">
            {searchQuery.trim()
              ? `${filteredCues.length} / ${cues.length}`
              : `${cues.length} ${cues.length === 1 ? 'segment' : 'segments'}`}
          </span>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search spoken words or timestamps..."
            aria-label="Search video transcript"
            className="w-full pl-8 pr-12 py-1.5 rounded-xl border border-[#172B4D]/14 bg-white text-xs text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:border-[#143B7D] focus:ring-2 focus:ring-[#143B7D]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1.5 text-[11px] text-slate-400 hover:text-[#172B4D] font-semibold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Independently Scrollable Transcript List Container */}
        <div
          ref={transcriptContainerRef}
          className="divide-y divide-slate-100 text-sm max-h-[360px] sm:max-h-[420px] lg:max-h-[calc(100vh-230px)] min-h-[260px] overflow-y-auto rounded-2xl border border-[#172B4D]/12 bg-white shadow-xs custom-scrollbar pb-14"
        >
          {loading ? (
            <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-[#143B7D]" />
              <span>Loading transcript...</span>
            </div>
          ) : error ? (
            <div className="p-6 text-center space-y-2.5">
              <div className="flex items-center justify-center gap-1.5 text-xs text-rose-600 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => loadTranscript()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-[#172B4D] hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Retry
              </button>
            </div>
          ) : status === 'processing' && cues.length === 0 ? (
            <div className="p-8 text-center space-y-2 text-xs text-slate-600">
              <Sparkles className="w-5 h-5 text-[#8DB600] mx-auto animate-pulse" />
              <div className="font-semibold text-[#172B4D]">
                Generating interactive transcript...
              </div>
              <p className="text-slate-500">
                Speech-to-text processing is running in the background. It will appear here automatically.
              </p>
            </div>
          ) : status === 'failed' && cues.length === 0 ? (
            <div className="p-6 text-center space-y-2 text-xs text-slate-500">
              <AlertCircle className="w-5 h-5 text-amber-500 mx-auto" />
              <div className="font-semibold text-[#172B4D]">Transcript unavailable</div>
              <p>{statusError || 'Automatic transcript generation could not complete for this video.'}</p>
            </div>
          ) : cues.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No transcript available for this video lesson yet.
            </div>
          ) : filteredCues.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No spoken lines matching "{searchQuery}"
            </div>
          ) : (
            filteredCues.map(({ cue, originalIndex }) => {
              const isCurrent = originalIndex === activeCueIndex;
              return (
                <button
                  key={cue.id || `${originalIndex}-${cue.start}`}
                  type="button"
                  ref={(el) => {
                    cueItemRefs.current[originalIndex] = el;
                  }}
                  onClick={() => handleCueClick(cue.start)}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`w-full text-left flex items-start gap-3 py-3 px-3.5 transition-colors cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#143B7D]/40 ${
                    isCurrent
                      ? 'border-l-4 border-[#143B7D] bg-[#EEF4FF]/90'
                      : 'border-l-4 border-transparent hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 mt-0.5 px-2 py-0.5 rounded-md transition-colors ${
                      isCurrent
                        ? 'bg-[#143B7D] text-white font-semibold shadow-2xs'
                        : 'text-[#143B7D] bg-blue-50/80 group-hover:bg-blue-100'
                    }`}
                  >
                    {formatCueTime(cue.start)}
                  </span>
                  <span
                    className={`text-sm leading-relaxed break-words ${
                      isCurrent ? 'text-[#172B4D] font-semibold' : 'text-slate-600 font-normal'
                    }`}
                  >
                    {renderHighlightedText(cue.text, searchQuery)}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoWithTranscript;
