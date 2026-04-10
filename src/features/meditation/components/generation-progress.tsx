import type { MeditationSession } from "@/features/meditation/model";

type GenerationProgressProps = {
  status?: MeditationSession["status"];
  errorMessage?: string;
};

const statusCopy = {
  draft: "正在准备参数...",
  generating_script: "正在生成冥想脚本...",
  script_ready: "脚本已经准备好。",
  generating_media: "正在合成旁白与画面...",
  ready: "播放资源已准备好。",
  partial_ready: "旁白已完成，正在使用柔雾背景。",
  failed: "生成过程中出现问题。",
} as const;

export function GenerationProgress({
  status = "generating_script",
  errorMessage = "",
}: GenerationProgressProps) {
  return (
    <section className="progress-card">
      <div className="pulse-dot" />
      <h1>{statusCopy[status]}</h1>
      <p className="muted-copy">
        {status === "failed" && errorMessage
          ? errorMessage
          : "请保持当前页面，系统会自动刷新最新状态。"}
      </p>
    </section>
  );
}
