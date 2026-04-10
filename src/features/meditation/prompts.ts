import type { CreateSessionInput, MeditationSession } from "@/features/meditation/model";

const goalCopy = {
  fall_asleep: "帮助用户自然入睡",
  ease_tension: "缓解紧张与焦虑",
  body_relaxation: "放松身体并释放压力",
} as const;

const toneCopy = {
  soft: "柔和、轻声、像陪伴",
  grounding: "稳定、落地、让呼吸慢下来",
  airy: "轻盈、朦胧、像晨雾包裹",
} as const;

const paceCopy = {
  slow: "偏慢",
  very_slow: "非常慢",
} as const;

export function buildScriptPrompt(input: CreateSessionInput) {
  const freePrompt = input.freePrompt?.trim()
    ? `用户额外要求：${input.freePrompt.trim()}`
    : "用户没有补充额外自由描述。";

  return [
    "你是一位中文助眠冥想脚本创作者。",
    `请生成一段 ${input.durationMinutes} 分钟的中文引导冥想脚本。`,
    `目标：${goalCopy[input.goal]}。`,
    `语气：${toneCopy[input.tone]}。`,
    `配音风格：${input.voiceStyle}。`,
    `语速：${paceCopy[input.speakingPace]}。`,
    `视觉氛围关键词：${input.visualMood.join("、")}。`,
    freePrompt,
    "输出需要适合中文旁白朗读，分段自然，避免生硬说教。",
    "同时给出一个简短摘要、一个开场片段，以及 2-3 条适合生成场景图的视觉描述。",
  ].join("\n");
}

export function buildImagePrompt(session: MeditationSession) {
  return [
    "请生成一张适合中文助眠冥想播放页的场景图。",
    "风格要求：晨雾微光，暖灰、柔焦、低对比、轻雾、安静。",
    `场景关键词：${session.scenePrompts.join("；") || session.visualMood.join("、")}`,
    `情绪基调：${session.dominantMood || session.tone}`,
    "不要文字，不要 UI，不要高对比炫光。",
  ].join("\n");
}

