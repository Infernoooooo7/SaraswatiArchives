"use client";

import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useWavesurfer } from "@wavesurfer/react";

import { Button } from "@/components/ui/button";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Waveform player (wavesurfer.js) for recordings; plain <audio> for very large files. */
export function AudioPlayer({
  url,
  caption,
  size,
}: {
  url: string;
  caption?: string | null;
  size?: number | null;
}) {
  if (size && size > 15 * 1024 * 1024) {
    return (
      <figure className="bg-card rounded-xl border p-4">
        <audio controls preload="metadata" src={url} className="w-full" />
        {caption ? <figcaption className="text-muted-foreground mt-2 text-sm">{caption}</figcaption> : null}
      </figure>
    );
  }
  return <WavePlayer url={url} caption={caption} />;
}

function WavePlayer({ url, caption }: { url: string; caption?: string | null }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  const { wavesurfer, isReady, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url,
    height: 56,
    barWidth: 2,
    barGap: 2,
    barRadius: 2,
    cursorWidth: 0,
    normalize: true,
    waveColor: "color-mix(in oklab, var(--muted-foreground) 45%, transparent)",
    progressColor: "var(--primary)",
  });

  if (wavesurfer && !failed) {
    wavesurfer.once("error", () => setFailed(true));
  }

  if (failed) {
    return (
      <figure className="bg-card rounded-xl border p-4">
        <audio controls preload="metadata" src={url} className="w-full" />
        {caption ? <figcaption className="text-muted-foreground mt-2 text-sm">{caption}</figcaption> : null}
      </figure>
    );
  }

  const duration = wavesurfer?.getDuration() ?? 0;

  return (
    <figure className="bg-card rounded-xl border p-4">
      <div className="flex items-center gap-4">
        <Button
          type="button"
          size="icon-lg"
          className="shrink-0 rounded-full"
          disabled={!isReady}
          onClick={() => void wavesurfer?.playPause()}
          aria-label={isPlaying ? "Pause recording" : "Play recording"}
        >
          {isPlaying ? <Pause className="size-5" /> : <Play className="size-5 translate-x-px" />}
        </Button>
        <div className="min-w-0 flex-1">
          <div ref={containerRef} className={isReady ? "" : "bg-muted h-14 animate-pulse rounded"} />
        </div>
        <span className="text-muted-foreground w-20 shrink-0 text-right text-xs tabular-nums">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>
      {caption ? <figcaption className="text-muted-foreground mt-3 text-sm">{caption}</figcaption> : null}
    </figure>
  );
}
