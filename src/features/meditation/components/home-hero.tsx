import Link from "next/link";

export function HomeHero() {
  return (
    <section className="hero-card">
      <p className="eyebrow">SerenityAI · 晨雾微光</p>
      <h1>为今晚生成一段只属于你的助眠冥想</h1>
      <p className="hero-copy">
        选择时长、声音和氛围，再补一句你的状态。应用会为你生成中文冥想脚本、独特画面和 AI 旁白。
      </p>
      <div className="hero-actions">
        <Link className="primary-button" href="/sessions/new">
          开始定制
        </Link>
        <a className="secondary-button" href="#presets">
          查看助眠预设
        </a>
      </div>
    </section>
  );
}

