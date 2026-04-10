import { openDB } from "idb";

import type { MeditationSession } from "@/features/meditation/model";

export type MeditationSessionSummary = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: MeditationSession["status"];
  durationMinutes: number;
  goal: MeditationSession["goal"];
  tone: MeditationSession["tone"];
  voiceStyle: MeditationSession["voiceStyle"];
  scriptSummary: string;
  coverStyle: string;
};

const DB_NAME = "serenity-history";
const STORE_NAME = "recent-sessions";
const MAX_RECENT_SESSIONS = 10;

const memoryStore = new Map<string, MeditationSessionSummary>();

function hasIndexedDb() {
  return typeof indexedDB !== "undefined";
}

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    },
  });
}

function sortSessions(sessions: MeditationSessionSummary[]) {
  return [...sessions].sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt),
  );
}

export function toSessionSummary(session: MeditationSession): MeditationSessionSummary {
  return {
    id: session.id,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    status: session.status,
    durationMinutes: session.durationMinutes,
    goal: session.goal,
    tone: session.tone,
    voiceStyle: session.voiceStyle,
    scriptSummary: session.scriptSummary,
    coverStyle: session.coverStyle,
  };
}

export async function listRecentSessions() {
  if (!hasIndexedDb()) {
    return sortSessions(Array.from(memoryStore.values()));
  }

  const db = await getDb();
  return sortSessions(await db.getAll(STORE_NAME));
}

export async function saveRecentSession(session: MeditationSessionSummary) {
  if (!hasIndexedDb()) {
    memoryStore.set(session.id, session);
    const ordered = sortSessions(Array.from(memoryStore.values()));
    for (const stale of ordered.slice(MAX_RECENT_SESSIONS)) {
      memoryStore.delete(stale.id);
    }
    return;
  }

  const db = await getDb();
  const tx = db.transaction(STORE_NAME, "readwrite");
  await tx.store.put(session);

  const ordered = sortSessions(await tx.store.getAll());
  for (const stale of ordered.slice(MAX_RECENT_SESSIONS)) {
    await tx.store.delete(stale.id);
  }

  await tx.done;
}

export function resetHistoryStoreForTests() {
  memoryStore.clear();
}

