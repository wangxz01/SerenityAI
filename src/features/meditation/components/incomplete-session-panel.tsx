import type { MeditationSession } from "@/features/meditation/model";

type IncompleteSessionPanelProps = {
  session: MeditationSession;
  isRetrying?: boolean;
  onRetry: () => void;
};

export function IncompleteSessionPanel({
  session,
  isRetrying = false,
  onRetry,
}: IncompleteSessionPanelProps) {
  return (
    <section className="preview-card">
      <p className="eyebrow">旁白暂未完成</p>
      <h1>这段冥想已经生成好文本内容了</h1>
      <p>{session.scriptSummary}</p>
      <div className="tag-row">
        {session.scenePrompts.map((prompt) => (
          <span className="tag" key={prompt}>
            {prompt}
          </span>
        ))}
      </div>
      <button className="primary-button" disabled={isRetrying} onClick={onRetry} type="button">
        {isRetrying ? "正在重试旁白..." : "重试旁白生成"}
      </button>
    </section>
  );
}

