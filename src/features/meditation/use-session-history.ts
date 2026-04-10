"use client";

import { useEffect, useState } from "react";

import {
  listRecentSessions,
  type MeditationSessionSummary,
} from "@/features/meditation/history-db";

export function useSessionHistory() {
  const [sessions, setSessions] = useState<MeditationSessionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function refreshHistory() {
    const history = await listRecentSessions();
    setSessions(history);
    setIsLoading(false);
    return history;
  }

  useEffect(() => {
    let mounted = true;

    void listRecentSessions().then((history) => {
      if (!mounted) {
        return;
      }

      setSessions(history);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return {
    isLoading,
    sessions,
    refreshHistory,
  };
}
