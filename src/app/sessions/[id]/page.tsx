"use client";

import { useEffect, useState } from "react";

import { retrySession } from "@/features/meditation/api-client";
import { saveRecentSession, toSessionSummary } from "@/features/meditation/history-db";
import { AmbientBackground } from "@/features/meditation/components/ambient-background";
import { GenerationProgress } from "@/features/meditation/components/generation-progress";
import { IncompleteSessionPanel } from "@/features/meditation/components/incomplete-session-panel";
import { PlayerShell } from "@/features/meditation/components/player-shell";
import type { MeditationSession } from "@/features/meditation/model";
import { canEnterPlayer } from "@/features/meditation/state-machine";
import { useSessionStatus } from "@/features/meditation/use-session-status";

type SessionScreenProps = {
  session: MeditationSession | null;
  isLoading?: boolean;
  isRetrying?: boolean;
  onRetry: () => void;
};

export function SessionScreen({
  session,
  isLoading = false,
  isRetrying = false,
  onRetry,
}: SessionScreenProps) {
  if (isLoading || !session || ["draft", "generating_script", "script_ready", "generating_media"].includes(session.status)) {
    return (
      <GenerationProgress
        errorMessage={session?.errorMessage}
        status={session?.status ?? "generating_media"}
      />
    );
  }

  if (canEnterPlayer(session)) {
    return (
      <section className="player-page">
        <AmbientBackground imageUrl={session.imageUrls[0]} />
        <PlayerShell session={session} />
      </section>
    );
  }

  if (session.status === "failed" && session.errorStage === "voice") {
    return <IncompleteSessionPanel isRetrying={isRetrying} onRetry={onRetry} session={session} />;
  }

  return <GenerationProgress errorMessage={session.errorMessage} status={session.status} />;
}

export default function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    void params.then((value) => setId(value.id));
  }, [params]);

  const { session, isLoading, refreshNow } = useSessionStatus(id, { mode: "playback" });

  useEffect(() => {
    if (session && canEnterPlayer(session)) {
      void saveRecentSession(toSessionSummary(session));
    }
  }, [session]);

  return (
    <main className="page-shell">
      {id ? (
        <SessionScreen
          isLoading={isLoading}
          isRetrying={isRetrying}
          onRetry={() => {
            setIsRetrying(true);
            void retrySession(id, "voice").finally(() => {
              void refreshNow();
              setIsRetrying(false);
            });
          }}
          session={session}
        />
      ) : null}
    </main>
  );
}
