import { useCallback, useEffect, useRef, useState } from 'react';
import { IconMaximize, IconPlay } from './PortalIcons';

type YTPlayerInstance = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
};

type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      videoId: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (!ytApiPromise) {
    ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        if (window.YT?.Player) resolve(window.YT);
        else reject(new Error('YouTube Player API unavailable.'));
      };

      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]',
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => {
          ytApiPromise = null;
          reject(new Error('Failed to load YouTube Player API.'));
        };
        document.head.appendChild(script);
      }
    });
  }
  return ytApiPromise;
}

function formatClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

type YouTubeCleanPlayerProps = {
  videoId: string;
  title: string;
};

export function YouTubeCleanPlayer({ videoId, title }: YouTubeCleanPlayerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);

  const [ready, setReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setHasStarted(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const mount = async () => {
      try {
        const YT = await loadYouTubeIframeApi();
        if (cancelled || !hostRef.current) return;

        hostRef.current.innerHTML = '';
        const targetEl = document.createElement('div');
        hostRef.current.appendChild(targetEl);

        const instance = new YT.Player(targetEl, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            controls: 0,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            playsinline: 1,
            fs: 0,
            disablekb: 1,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              playerRef.current = ev.target;
              setReady(true);
              const dur = ev.target.getDuration();
              if (dur > 0) setDuration(dur);
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const isPlaying = ev.data === 1;
              setPlaying(isPlaying);
              if (isPlaying) setHasStarted(true);
              const dur = ev.target.getDuration();
              if (dur > 0) setDuration(dur);
            },
          },
        });
        playerRef.current = instance;
      } catch {
        // Ignore API load failure
      }
    };

    void mount();

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [videoId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        setCurrentTime(p.getCurrentTime());
        const d = p.getDuration();
        if (d > 0) setDuration(d);
      } catch {
        // ignore
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (playing) {
      p.pauseVideo();
      setPlaying(false);
    } else {
      setHasStarted(true);
      p.playVideo();
      setPlaying(true);
    }
  }, [playing, ready]);

  const handleSeek = (nextSec: number) => {
    const p = playerRef.current;
    if (!p || !ready) return;
    const clamped = Math.max(0, duration > 0 ? Math.min(nextSec, duration) : nextSec);
    setCurrentTime(clamped);
    p.seekTo(clamped, true);
  };

  const skipBy = (deltaSec: number) => {
    const p = playerRef.current;
    if (!p || !ready) return;
    const base = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : currentTime;
    handleSeek(base + deltaSec);
  };

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    if (muted) {
      p.unMute();
      setMuted(false);
    } else {
      p.mute();
      setMuted(true);
    }
  };

  const cycleRate = () => {
    const p = playerRef.current;
    if (!p || !ready) return;
    const rates = [1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    p.setPlaybackRate(next);
    setRate(next);
  };

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen?.();
    }
  };

  return (
    <div ref={wrapperRef} className="yt-clean-player">
      <div className="yt-clean-stage" onClick={togglePlay}>
        <div ref={hostRef} className="yt-clean-iframe-host" />
        <div className="yt-clean-shield" aria-hidden="true" />
        {hasStarted && !playing && (
          <>
            <div className="yt-clean-mask-top" aria-hidden="true" />
            <div className="yt-clean-mask-bl" aria-hidden="true" />
            <div className="yt-clean-mask-br" aria-hidden="true" />
          </>
        )}
        {!hasStarted && (
          <div className="yt-clean-cover">
            <button
              type="button"
              className="yt-clean-big-play"
              disabled={!ready}
              aria-label={`Play ${title}`}
            >
              <IconPlay size={24} />
            </button>
            <strong>{title}</strong>
            <span>{ready ? 'Click to play lesson' : 'Loading player…'}</span>
          </div>
        )}
      </div>

      <div className="yt-clean-controls">
        <button
          type="button"
          className="yt-clean-btn"
          disabled={!ready}
          onClick={togglePlay}
          aria-label={playing ? 'Pause video' : 'Play video'}
        >
          {playing ? 'Pause' : 'Play'}
        </button>

        <button
          type="button"
          className="yt-clean-btn"
          disabled={!ready}
          onClick={() => skipBy(-10)}
          title="Rewind 10 seconds"
          aria-label="Rewind 10 seconds"
        >
          -10s
        </button>

        <button
          type="button"
          className="yt-clean-btn"
          disabled={!ready}
          onClick={() => skipBy(10)}
          title="Forward 10 seconds"
          aria-label="Forward 10 seconds"
        >
          +10s
        </button>

        <span className="yt-clean-time">
          {formatClock(currentTime)} / {formatClock(duration)}
        </span>

        <input
          type="range"
          className="yt-clean-seek"
          min={0}
          max={Math.max(1, Math.floor(duration))}
          value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(duration)))}
          disabled={!ready || duration <= 0}
          onChange={(e) => handleSeek(Number(e.target.value))}
          aria-label="Seek video"
        />

        <button
          type="button"
          className="yt-clean-btn"
          disabled={!ready}
          onClick={cycleRate}
          title="Playback speed"
        >
          {rate}x
        </button>

        <button
          type="button"
          className="yt-clean-btn"
          disabled={!ready}
          onClick={toggleMute}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>

        <button
          type="button"
          className="yt-clean-btn yt-clean-fs"
          onClick={toggleFullscreen}
          title="Fullscreen"
          aria-label="Toggle fullscreen"
        >
          <IconMaximize size={14} />
        </button>
      </div>
    </div>
  );
}
