import React, { useEffect, useRef } from 'react';
import { RELEASES, ReleaseItem } from '../data/catalog';

interface SeamlessAudioEngineProps {
  activeRelease: ReleaseItem | null;
  isPlaying: boolean;
  startMode: 'highlight' | 'intro';
  cueNonce: number;
}

/**
 * Zero-Pause Seamless Crossfade Audio Engine.
 * - Pre-mounts hidden YouTube embeds (enablejsapi=1) for all playable releases
 *   so swiping to another album switches IMMEDIATELY with ZERO reload gap.
 * - Uses official YouTube IFrame postMessage commands to smoothly crossfade
 *   volume out on the previous track and in on the newly selected track.
 */
export const SeamlessAudioEngine: React.FC<SeamlessAudioEngineProps> = ({
  activeRelease,
  isPlaying,
  startMode,
  cueNonce,
}) => {
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});
  const prevIdRef = useRef<string | null>(null);
  const fadeTimersRef = useRef<number[]>([]);

  const playable = RELEASES.filter((r) => Boolean(r.youtubeId));

  const sendCmd = (id: string, func: string, args: unknown[] = []) => {
    const win = iframeRefs.current[id]?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  };

  useEffect(() => {
    // Clear any in-flight fade steps
    fadeTimersRef.current.forEach((t) => window.clearTimeout(t));
    fadeTimersRef.current = [];

    const activeId = activeRelease?.id ?? null;
    const prevId = prevIdRef.current;

    if (!activeRelease || !activeRelease.youtubeId || !isPlaying) {
      // Smooth fade-out pause on all playing frames
      playable.forEach((r) => {
        sendCmd(r.id, 'setVolume', [0]);
        sendCmd(r.id, 'pauseVideo');
      });
      return;
    }

    const targetSec = startMode === 'highlight' ? activeRelease.highlightStartSec : 0;

    // Fade down previous track smoothly (360ms crossfade) while instantly starting the new track!
    if (prevId && prevId !== activeId) {
      [75, 45, 20, 0].forEach((vol, idx) => {
        const timer = window.setTimeout(() => {
          sendCmd(prevId, 'setVolume', [vol]);
          if (vol === 0) sendCmd(prevId, 'pauseVideo');
        }, idx * 90);
        fadeTimersRef.current.push(timer);
      });
    }

    // Start new track at its highlight cue immediately and fade UP smoothly
    sendCmd(activeRelease.id, 'seekTo', [targetSec, true]);
    sendCmd(activeRelease.id, 'setVolume', [20]);
    sendCmd(activeRelease.id, 'playVideo');

    [45, 75, 100].forEach((vol, idx) => {
      const timer = window.setTimeout(() => {
        sendCmd(activeRelease.id, 'setVolume', [vol]);
      }, (idx + 1) * 90);
      fadeTimersRef.current.push(timer);
    });

    prevIdRef.current = activeId;
  }, [activeRelease?.id, isPlaying, startMode, cueNonce]);

  useEffect(() => {
    return () => {
      fadeTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        width: '1px',
        height: '1px',
        opacity: 0.001,
        pointerEvents: 'none',
        bottom: 0,
        left: 0,
        overflow: 'hidden',
        zIndex: -1,
      }}
    >
      {playable.map((rel) => (
        <iframe
          key={rel.id}
          ref={(el) => {
            iframeRefs.current[rel.id] = el;
          }}
          title={`${rel.title} prebuffered audio`}
          src={`https://www.youtube-nocookie.com/embed/${rel.youtubeId}?enablejsapi=1&playsinline=1&rel=0&modestbranding=1&start=${rel.highlightStartSec}`}
          allow="autoplay; encrypted-media"
          style={{ width: '1px', height: '1px', border: 0 }}
        />
      ))}
    </div>
  );
};
