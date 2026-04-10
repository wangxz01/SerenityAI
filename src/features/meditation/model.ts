import { z } from "zod";

export const sessionStatusSchema = z.enum([
  "draft",
  "generating_script",
  "script_ready",
  "generating_media",
  "ready",
  "partial_ready",
  "failed",
]);

export const sessionGoalSchema = z.enum([
  "fall_asleep",
  "ease_tension",
  "body_relaxation",
]);

export const sessionToneSchema = z.enum(["soft", "grounding", "airy"]);

export const voiceStyleSchema = z.enum(["warm", "deep", "neutral"]);

export const speakingPaceSchema = z.enum(["slow", "very_slow"]);

export const retryableStepSchema = z.enum(["script", "image", "voice"]);

export const errorStageSchema = z.enum(["script", "image", "voice"]).nullable();

export const createSessionInputSchema = z.object({
  durationMinutes: z.number().int().min(5).max(30),
  goal: sessionGoalSchema,
  tone: sessionToneSchema,
  voiceStyle: voiceStyleSchema,
  speakingPace: speakingPaceSchema,
  visualMood: z.array(z.string().trim().min(1)).min(1).max(3),
  freePrompt: z.string().trim().max(300).optional(),
});

export const captionCueSchema = z.object({
  id: z.string(),
  text: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
});

export const meditationSessionSchema = createSessionInputSchema.extend({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  status: sessionStatusSchema,
  scriptText: z.string().default(""),
  scriptSummary: z.string().default(""),
  openingExcerpt: z.string().default(""),
  scenePrompts: z.array(z.string()).default([]),
  imageUrls: z.array(z.string()).default([]),
  audioUrl: z.string().default(""),
  captions: z.array(captionCueSchema).default([]),
  coverStyle: z.string().default(""),
  dominantMood: z.string().default(""),
  errorStage: errorStageSchema.default(null),
  errorMessage: z.string().default(""),
  retryableSteps: z.array(retryableStepSchema).default([]),
});

export type SessionStatus = z.infer<typeof sessionStatusSchema>;
export type SessionGoal = z.infer<typeof sessionGoalSchema>;
export type SessionTone = z.infer<typeof sessionToneSchema>;
export type VoiceStyle = z.infer<typeof voiceStyleSchema>;
export type SpeakingPace = z.infer<typeof speakingPaceSchema>;
export type RetryableStep = z.infer<typeof retryableStepSchema>;
export type ErrorStage = z.infer<typeof errorStageSchema>;
export type CreateSessionInput = z.infer<typeof createSessionInputSchema>;
export type CaptionCue = z.infer<typeof captionCueSchema>;
export type MeditationSession = z.infer<typeof meditationSessionSchema>;

export function createDraftSession(input: CreateSessionInput): MeditationSession {
  const now = new Date().toISOString();

  return meditationSessionSchema.parse({
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    status: "draft",
  });
}

