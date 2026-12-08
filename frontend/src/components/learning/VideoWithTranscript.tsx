import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, Search } from 'lucide-react';
import {
  TranscriptCue,
  fetchVideoTranscript,
  findActiveCueIndex,
  formatCueTime,
  getVideoCaptionsVttUrl,
  normalizeCuesClient,
} from '../../api/videoTranscriptApi';

export interface VideoWithTranscriptProps {
  videoId: string;
  videoUrl?: string;
  title?: string;
  youtubeId?: string | null;
  initialPositionSeconds?: number;
  externalVideoRef?: React.RefObject<HTMLVideoElement | null>;
  initialCues?: TranscriptCue[];
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onVideoEnded?: () => void;
  onPreventContextMenu?: (e: React.MouseEvent) => void;
  videoOverlay?: React.ReactNode;
  fallbackVisual?: React.ReactNode;
  belowVideo?: React.ReactNode;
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

export const VideoWithTranscript: React.FC<VideoWithTranscriptProps> = ({
  videoId,
  videoUrl,
  title = 'Lesson Video',
  youtubeId,
  initialPositionSeconds = 0,
  externalVideoRef,
  initialCues,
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
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<number>(0);

  const loadTranscript = useCallback(
    async (signal?: AbortSignal) => {
      if (!videoId) {
        setCues(initialCues ? normalizeCuesClient(initialCues) : []);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const fetched = await fetchVideoTranscript(videoId, signal);
        setCues(fetched);
      } catch (err: any) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setError(err?.response?.data?.message || 'Unable to load transcript.');
        if (initialCues && initialCues.length > 0) {
          setCues(normalizeCuesClient(initialCues));
        }
      } finally {
        setLoading(false);
      }
    },
    [videoId, initialCues]
  );

  useEffect(() => {
    const controller = new AbortController();
    setCurrentTime(0);
    setSearchQuery('');
    cueItemRefs.current = {};
    youtubeDurationRef.current = 0;
    youtubeEndedSentRef.current = false;
    loadTranscript(controller.signal);
    return () => controller.abort();
  }, [loadTranscript]);

  // Listen to YouTube IFrame API postMessage updates so watch % and transcript cues work on YouTube lessons too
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
    }, 1000);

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

  // Scroll only inside the transcript container so the outer page never jumps
  useEffect(() => {
    if (activeCueIndex < 0) return;
    const container = transcriptContainerRef.current;
    const item = cueItemRefs.current[activeCueIndex];
    if (!container || !item) return;

    const containerRect = container.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const isAbove = itemRect.top < containerRect.top + 8;
    const isBelow = itemRect.bottom > containerRect.bottom - 8;

    if (isAbove || isBelow) {
      const offsetTop = itemRect.top - containerRect.top + container.scrollTop;
      const targetTop = offsetTop - container.clientHeight / 2 + item.clientHeight / 2;
      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  }, [activeCueIndex]);

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration || 0;
      let nextPos = videoRef.current.currentTime || 0;
      if (initialPositionSeconds > 3 && (dur === 0 || initialPositionSeconds < dur - 5)) {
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-2">
      {/* Left Column: Video or Fallback Slide */}
      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl overflow-hidden border border-[#E0E2E5] bg-white shadow-xs">
          {videoUrl ? (
            <div
              className="aspect-video relative bg-black protected-video-player select-none overflow-hidden"
              onContextMenu={onPreventContextMenu}
            >
              {youtubeId ? (
                <iframe
                  ref={youtubeIframeRef}
                  src={`https://www.youtube.com/embed/${youtubeId}?rel=0&enablejsapi=1`}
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
                    src={videoUrl}
                    crossOrigin={needsCrossOrigin ? 'anonymous' : undefined}
                    controls
                    controlsList="nodownload noplaybackrate noremoteplayback"
                    disablePictureInPicture
                    disableRemotePlayback
                    onContextMenu={onPreventContextMenu}
                    onLoadedMetadata={handleLoadedMetadata}
                    onTimeUpdate={syncPlaybackTime}
                    onSeeked={syncPlaybackTime}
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
                  {videoOverlay}
                </>
              )}
            </div>
          ) : (
            fallbackVisual
          )}
        </div>

        {belowVideo}
      </div>

      {/* Right Column (or Below on Mobile): Synced Transcript Panel */}
      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-medium text-[#1F1F1F]">Transcript</h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Synced Timeline
            </span>
          </div>
          <span className="text-xs text-[#5F6368] font-mono shrink-0">
            {cues.length} {cues.length === 1 ? 'cue' : 'cues'}
          </span>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#5F6368] absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search spoken voice transcripts..."
            className="w-full pl-8 pr-12 py-1.5 rounded-xl border border-[#E0E2E5] bg-white text-xs text-[#1F1F1F] placeholder:text-[#5F6368] focus:outline-none focus:border-[#1A73E8]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1.5 text-[11px] text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {/* Scrollable Transcript List Container */}
        <div
          ref={transcriptContainerRef}
          className="divide-y divide-[#F1F3F4] text-sm max-h-[360px] sm:max-h-[460px] lg:max-h-[500px] overflow-y-auto rounded-xl border border-[#E0E2E5]/80 bg-white shadow-xs"
        >
          {loading ? (
            <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-[#5F6368]">
              <Loader2 className="w-5 h-5 animate-spin text-[#1A73E8]" />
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
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-[#1F1F1F] hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Retry
              </button>
            </div>
          ) : cues.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5F6368]">
              No transcript cues available for this video yet.
            </div>
          ) : filteredCues.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5F6368]">
              No spoken lines matching "{searchQuery}"
            </div>
          ) : (
            filteredCues.map(({ cue, originalIndex }) => {
              const isCurrent = originalIndex === activeCueIndex;
              return (
                <button
                  key={`${originalIndex}-${cue.start}`}
                  type="button"
                  ref={(el) => {
                    cueItemRefs.current[originalIndex] = el;
                  }}
                  onClick={() => handleCueClick(cue.start)}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`w-full text-left flex items-start gap-3.5 py-3 px-3 transition-colors cursor-pointer group ${
                    isCurrent
                      ? 'border-l-4 border-[#1A73E8] bg-blue-50/90'
                      : 'border-l-4 border-transparent hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`text-xs tabular-nums shrink-0 pt-0.5 font-medium px-1.5 py-0.5 rounded transition-colors ${
                      isCurrent
                        ? 'bg-[#1A73E8] text-white font-semibold shadow-xs'
                        : 'text-[#1A73E8] bg-blue-50 group-hover:bg-blue-100'
                    }`}
                  >
                    {formatCueTime(cue.start)}
                  </span>
                  <span
                    className={`text-sm leading-relaxed break-words ${
                      isCurrent ? 'text-[#1F1F1F] font-bold' : 'text-[#3C4043] font-normal'
                    }`}
                  >
                    {cue.text}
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
