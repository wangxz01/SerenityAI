import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SerenityAI",
  description: "定制你的助眠冥想",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html data-scroll-behavior="smooth" lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
