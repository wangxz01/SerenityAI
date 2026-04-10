"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createSession } from "@/features/meditation/api-client";
import type { CreateSessionInput } from "@/features/meditation/model";

const initialState: CreateSessionInput = {
  durationMinutes: 10,
  goal: "fall_asleep",
  tone: "soft",
  voiceStyle: "warm",
  speakingPace: "slow",
  visualMood: ["晨雾", "微光"],
  freePrompt: "",
};

export function SessionWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<CreateSessionInput>(initialState);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function updateForm(patch: Partial<CreateSessionInput>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function updateVisualMood(value: string) {
    updateForm({
      visualMood: value
        .split(/[，,、]/u)
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 3),
    });
  }

  function submit() {
    startTransition(async () => {
      try {
        const created = await createSession(form);
        router.push(`/sessions/${created.id}/preview`);
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : "创建失败");
      }
    });
  }

  return (
    <section className="wizard-shell">
      <header className="wizard-header">
        <p className="eyebrow">创建你的睡前 session</p>
        <h1>3 步完成一段新的助眠冥想</h1>
        <p className="muted-copy">先选参数，再补一句你的状态。脚本生成后你还可以先看摘要再确认。</p>
      </header>

      <div className="wizard-steps">
        <span className={step === 1 ? "step-pill active" : "step-pill"}>1. 基础参数</span>
        <span className={step === 2 ? "step-pill active" : "step-pill"}>2. 声音与氛围</span>
        <span className={step === 3 ? "step-pill active" : "step-pill"}>3. 补充描述</span>
      </div>

      {step === 1 ? (
        <div className="wizard-panel">
          <label>
            时长
            <select
              value={form.durationMinutes}
              onChange={(event) =>
                updateForm({ durationMinutes: Number(event.target.value) })
              }
            >
              {[5, 10, 15, 20, 30].map((value) => (
                <option key={value} value={value}>
                  {value} 分钟
                </option>
              ))}
            </select>
          </label>
          <label>
            目标
            <select
              value={form.goal}
              onChange={(event) =>
                updateForm({ goal: event.target.value as CreateSessionInput["goal"] })
              }
            >
              <option value="fall_asleep">自然入睡</option>
              <option value="ease_tension">缓解紧张</option>
              <option value="body_relaxation">身体放松</option>
            </select>
          </label>
          <label>
            语气
            <select
              value={form.tone}
              onChange={(event) =>
                updateForm({ tone: event.target.value as CreateSessionInput["tone"] })
              }
            >
              <option value="soft">柔和</option>
              <option value="grounding">稳定</option>
              <option value="airy">轻盈</option>
            </select>
          </label>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="wizard-panel">
          <label>
            音色
            <select
              value={form.voiceStyle}
              onChange={(event) =>
                updateForm({
                  voiceStyle: event.target.value as CreateSessionInput["voiceStyle"],
                })
              }
            >
              <option value="warm">温暖</option>
              <option value="deep">低沉</option>
              <option value="neutral">中性</option>
            </select>
          </label>
          <label>
            语速
            <select
              value={form.speakingPace}
              onChange={(event) =>
                updateForm({
                  speakingPace: event.target.value as CreateSessionInput["speakingPace"],
                })
              }
            >
              <option value="slow">偏慢</option>
              <option value="very_slow">非常慢</option>
            </select>
          </label>
          <label>
            视觉关键词
            <input
              className="text-input"
              value={form.visualMood.join("、")}
              onChange={(event) => updateVisualMood(event.target.value)}
              placeholder="例如：晨雾、微光、暖灰"
            />
          </label>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="wizard-panel">
          <label>
            自由描述
            <textarea
              className="text-area"
              value={form.freePrompt ?? ""}
              onChange={(event) => updateForm({ freePrompt: event.target.value })}
              placeholder="例如：帮我做一段 10 分钟、像晨雾一样包裹感很强的睡前冥想。"
              rows={6}
            />
          </label>
          <div className="helper-card">
            <strong>示例</strong>
            <p>像快天亮前的柔雾一样安静，让我慢慢把注意力放回呼吸。</p>
          </div>
        </div>
      ) : null}

      {error ? <p className="error-copy">{error}</p> : null}

      <footer className="wizard-footer">
        <button
          className="secondary-button"
          disabled={step === 1 || isPending}
          onClick={() => setStep((current) => Math.max(1, current - 1))}
          type="button"
        >
          上一步
        </button>
        {step < 3 ? (
          <button
            className="primary-button"
            disabled={isPending}
            onClick={() => setStep((current) => Math.min(3, current + 1))}
            type="button"
          >
            下一步
          </button>
        ) : (
          <button className="primary-button" disabled={isPending} onClick={submit} type="button">
            {isPending ? "正在创建..." : "生成脚本"}
          </button>
        )}
      </footer>
    </section>
  );
}

