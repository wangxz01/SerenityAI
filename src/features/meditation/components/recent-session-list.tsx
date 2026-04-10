"use client";

import Link from "next/link";

import { useSessionHistory } from "@/features/meditation/use-session-history";

const statusLabel = {
  ready: "可播放",
  partial_ready: "可播放（柔雾背景）",
  failed: "需要重试",
  draft: "草稿",
  generating_script: "生成脚本中",
  script_ready: "待确认",
  generating_media: "生成媒体中",
} as const;

export function RecentSessionList() {
  const { isLoading, sessions } = useSessionHistory();

  return (
    <section className="section-card">
      <div className="section-header">
        <h2>最近生成</h2>
        <p>保存在当前浏览器，可随时继续播放。</p>
      </div>
      {isLoading ? (
        <p className="muted-copy">正在读取本地记录...</p>
      ) : sessions.length ? (
        <div className="session-grid">
          {sessions.map((session) => (
            <Link className="session-card" href={`/sessions/${session.id}`} key={session.id}>
              <span className="session-status">{statusLabel[session.status]}</span>
              <strong>{session.scriptSummary || "还没有摘要"}</strong>
              <span>
                {session.durationMinutes} 分钟 · {session.voiceStyle}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted-copy">还没有本地记录，先生成今晚的第一段冥想。</p>
      )}
    </section>
  );
}

