"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchSession } from "@/features/meditation/api-client";
import type { MeditationSession } from "@/features/meditation/model";

type UseSessionStatusOptions = {
  mode?: "preview" | "playback";
  intervalMs?: number;
};

function shouldStopPolling(
  session: MeditationSession | null,
  mode: "preview" | "playback",
) {
  if (!session) {
    return false;
  }

  if (mode === "preview") {
    return ["script_ready", "ready", "partial_ready", "failed"].includes(
      session.status,
    );
  }

  return ["ready", "partial_ready", "failed"].includes(session.status);
}

export function useSessionStatus(
  id: string,
  options: UseSessionStatusOptions = {},
) {
  const { intervalMs = 2500, mode = "playback" } = options;
  const [session, setSession] = useState<MeditationSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshNow = useCallback(async () => {
    try {
      const nextSession = await fetchSession(id);
      setSession(nextSession);
      setError("");
      return nextSession;
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "加载失败");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function poll() {
      const nextSession = await refreshNow();

      if (cancelled || shouldStopPolling(nextSession, mode)) {
        return;
      }

      timer = window.setTimeout(poll, intervalMs);
    }

    void poll();

    return () => {
      cancelled = true;
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [id, intervalMs, mode, refreshNow]);

  return {
    session,
    isLoading,
    error,
    refreshNow,
  };
}
