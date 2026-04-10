import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { MeditationSession } from "@/features/meditation/model";
import { meditationSessionSchema } from "@/features/meditation/model";
import { getEnv } from "@/server/env";

function getBaseDir() {
  const env = getEnv();

  return env.SERENITY_DATA_DIR
    ? path.resolve(env.SERENITY_DATA_DIR)
    : path.join(process.cwd(), ".data");
}

function getSessionsDir() {
  return path.join(getBaseDir(), "sessions");
}

function getSessionFile(id: string) {
  return path.join(getSessionsDir(), `${id}.json`);
}

export async function ensureSessionStore() {
  await mkdir(getSessionsDir(), { recursive: true });
}

export async function saveSession(session: MeditationSession) {
  await ensureSessionStore();
  await writeFile(getSessionFile(session.id), JSON.stringify(session, null, 2), "utf8");
  return session;
}

export async function getSession(id: string) {
  const raw = await readFile(getSessionFile(id), "utf8");
  return meditationSessionSchema.parse(JSON.parse(raw));
}

export async function patchSession(id: string, patch: Partial<MeditationSession>) {
  const current = await getSession(id);
  const next = meditationSessionSchema.parse({
    ...current,
    ...patch,
  });

  await saveSession(next);
  return next;
}
