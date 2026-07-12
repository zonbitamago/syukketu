import type { ReactNode } from "react";

// 縦リストの1枚を表す汎用カード（§5 スマホ縦・横スクロール禁止）。
// ドメインを持たない純粋なレイアウト原子。

export function Card({
  children,
  as: Tag = "div",
  className,
}: {
  children: ReactNode;
  as?: "div" | "li" | "section" | "article";
  className?: string;
}) {
  return <Tag className={`card${className ? ` ${className}` : ""}`}>{children}</Tag>;
}
