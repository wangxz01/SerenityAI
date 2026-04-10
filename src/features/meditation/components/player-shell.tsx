"use client";

import { useMemo, useState } from "react";

import type { MeditationSession } from "@/features/meditation/model";

type PlayerShellProps = {
  session: MeditationSession;
};

export function PlayerShell({ session }: PlayerShellProps) {
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  const activeCueId = useMemo(
    () =>
      session.captions.find(
        (cue) => currentTimeMs >= cue.startMs && currentTimeMs < cue.endMs,
      )?.id,
    [currentTimeMs, session.captions],
  );

  return (
    <section className="player-shell">
      <div className="player-meta">
        <p className="eyebrow">正在播放</p>
        <h1>{session.scriptSummary}</h1>
      </div>
      <audio
        controls
        onTimeUpdate={(event) =>
          setCurrentTimeMs(Math.floor(event.currentTarget.currentTime * 1000))
        }
        src={session.audioUrl}
      />
      <div className="caption-list">
        {session.captions.map((cue) => (
          <p
            className={cue.id === activeCueId ? "caption-line active" : "caption-line"}
            key={cue.id}
          >
            {cue.text}
          </p>
        ))}
      </div>
    </section>
  );
}

