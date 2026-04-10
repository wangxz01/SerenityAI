import { HomeHero } from "@/features/meditation/components/home-hero";
import { RecentSessionList } from "@/features/meditation/components/recent-session-list";

const presets = [
  {
    title: "10 分钟柔雾入睡",
    copy: "用最轻的引导，把注意力慢慢带回呼吸。",
  },
  {
    title: "身体扫描放松",
    copy: "从额头到脚尖，一段低刺激的逐段放松。",
  },
  {
    title: "焦虑降噪夜航",
    copy: "适合睡前脑海停不下来的时候。",
  },
];

export default function HomePage() {
  return (
    <main className="home-main page-shell">
      <HomeHero />
      <section className="section-card" id="presets">
        <div className="section-header">
          <h2>今晚先从这里开始</h2>
          <p>如果你不想从零填写，可以先参考这些助眠方向。</p>
        </div>
        <div className="preset-grid">
          {presets.map((preset) => (
            <article className="preset-card" key={preset.title}>
              <strong>{preset.title}</strong>
              <p>{preset.copy}</p>
            </article>
          ))}
        </div>
      </section>
      <RecentSessionList />
    </main>
  );
}
