import type { MeditationSession } from "@/features/meditation/model";

type ScriptPreviewCardProps = {
  session: MeditationSession;
  isMutating?: boolean;
  onConfirm: () => void;
  onRegenerate: () => void;
  onBack: () => void;
};

export function ScriptPreviewCard({
  session,
  isMutating = false,
  onConfirm,
  onRegenerate,
  onBack,
}: ScriptPreviewCardProps) {
  return (
    <section className="preview-card">
      <p className="eyebrow">脚本已生成</p>
      <h1>{session.scriptSummary}</h1>
      <div className="preview-metadata">
        <span>{session.durationMinutes} 分钟</span>
        <span>{session.voiceStyle}</span>
        <span>{session.tone}</span>
      </div>
      <blockquote>{session.openingExcerpt}</blockquote>
      <div className="tag-row">
        {session.scenePrompts.map((prompt) => (
          <span className="tag" key={prompt}>
            {prompt}
          </span>
        ))}
      </div>
      <details className="script-details">
        <summary>查看完整脚本</summary>
        <p>{session.scriptText}</p>
      </details>
      <div className="hero-actions">
        <button className="primary-button" disabled={isMutating} onClick={onConfirm} type="button">
          {isMutating ? "正在生成媒体..." : "确认并生成成品"}
        </button>
        <button className="secondary-button" disabled={isMutating} onClick={onRegenerate} type="button">
          重新生成脚本
        </button>
        <button className="secondary-button" disabled={isMutating} onClick={onBack} type="button">
          返回修改参数
        </button>
      </div>
    </section>
  );
}

