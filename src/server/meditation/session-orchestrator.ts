import { estimateCaptions } from "@/features/meditation/captions";
import { createDraftSession, type CreateSessionInput } from "@/features/meditation/model";
import {
  markImageFallback,
  markReady,
  markScriptFailure,
  markScriptReady,
  markVoiceFailure,
  startMediaGeneration,
  startScriptGeneration as toGeneratingScript,
} from "@/features/meditation/state-machine";
import {
  ensureSessionStore,
  getSession,
  patchSession,
  saveSession,
} from "@/server/meditation/file-session-store";
import { createGlmClient } from "@/server/glm/client";

export async function startScriptGeneration(input: CreateSessionInput) {
  await ensureSessionStore();
  const draft = createDraftSession(input);
  const generating = toGeneratingScript(draft);

  await saveSession(generating);

  try {
    const generated = await createGlmClient().generateScript(input);

    return await saveSession(
      markScriptReady(generating, {
        scriptText: generated.scriptText,
        scriptSummary: generated.scriptSummary,
        openingExcerpt: generated.openingExcerpt,
        scenePrompts: generated.scenePrompts,
        dominantMood: generated.dominantMood,
        coverStyle: generated.coverStyle,
      }),
    );
  } catch (error) {
    return saveSession(
      markScriptFailure(
        generating,
        error instanceof Error ? error.message : "脚本生成失败。",
      ),
    );
  }
}

export async function processMediaGeneration(id: string) {
  const session = await getSession(id);
  const client = createGlmClient();
  const generating = await saveSession(startMediaGeneration(session));

  const [imagesResult, voiceResult] = await Promise.allSettled([
    client.generateImages(generating),
    client.generateVoice(generating),
  ]);

  if (voiceResult.status === "rejected") {
    return saveSession(
      markVoiceFailure(
        generating,
        voiceResult.reason instanceof Error
          ? voiceResult.reason.message
          : "旁白生成失败，请稍后重试。",
        imagesResult.status === "fulfilled" ? imagesResult.value : [],
      ),
    );
  }

  const captions = estimateCaptions(
    generating.scriptText,
    generating.durationMinutes * 60,
  );

  if (imagesResult.status === "rejected") {
    return saveSession(
      markImageFallback(generating, {
        audioUrl: voiceResult.value.audioUrl,
        captions,
        errorMessage:
          imagesResult.reason instanceof Error
            ? imagesResult.reason.message
            : "视觉生成失败，已切换到柔雾背景。",
      }),
    );
  }

  return saveSession(
    markReady(generating, {
      audioUrl: voiceResult.value.audioUrl,
      imageUrls: imagesResult.value,
      captions,
    }),
  );
}

export async function confirmMediaGeneration(id: string) {
  const session = await getSession(id);

  if (session.status !== "script_ready") {
    throw new Error("当前 session 还不能开始媒体生成。");
  }

  const generating = await patchSession(id, startMediaGeneration(session));

  void processMediaGeneration(id);

  return generating;
}

export async function retrySessionStep(id: string, step: "script" | "image" | "voice") {
  const session = await getSession(id);

  if (!session.retryableSteps.includes(step)) {
    throw new Error("当前步骤不可重试。");
  }

  if (step === "script") {
    return startScriptGeneration({
      durationMinutes: session.durationMinutes,
      goal: session.goal,
      tone: session.tone,
      voiceStyle: session.voiceStyle,
      speakingPace: session.speakingPace,
      visualMood: session.visualMood,
      freePrompt: session.freePrompt,
    });
  }

  if (step === "image") {
    const client = createGlmClient();

    try {
      const imageUrls = await client.generateImages(session);
      return saveSession(
        markReady(session, {
          audioUrl: session.audioUrl,
          imageUrls,
          captions: session.captions,
        }),
      );
    } catch (error) {
      return saveSession(
        markImageFallback(session, {
          audioUrl: session.audioUrl,
          captions: session.captions,
          errorMessage:
            error instanceof Error ? error.message : "视觉重试失败。",
        }),
      );
    }
  }

  const client = createGlmClient();

  try {
    const voice = await client.generateVoice(session);

    const captions = session.captions.length
      ? session.captions
      : estimateCaptions(session.scriptText, session.durationMinutes * 60);

    if (session.imageUrls.length) {
      return saveSession(
        markReady(session, {
          audioUrl: voice.audioUrl,
          imageUrls: session.imageUrls,
          captions,
        }),
      );
    }

    return saveSession(
      markImageFallback(session, {
        audioUrl: voice.audioUrl,
        captions,
        errorMessage: session.errorMessage || "视觉未就绪，已使用柔雾背景。",
      }),
    );
  } catch (error) {
    return saveSession(
      markVoiceFailure(
        session,
        error instanceof Error ? error.message : "旁白重试失败。",
      ),
    );
  }
}
