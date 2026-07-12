import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// アプリ全体の器。スマホ縦を基本に、PC でも中央寄せ最大幅で1カラムを保つ（§5）。
// 横スクロールを生まない（overflow-x は globals.css で封じている）。

export const metadata: Metadata = {
  title: "出欠くん",
  description: "吹奏楽団の出欠をスマホで一目に。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
