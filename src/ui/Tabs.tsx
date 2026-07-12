"use client";

import { useId, useState, type ReactNode } from "react";

// タブ切替の UI 原子（§3）。ドメインを持たず、ラベルと中身だけを受け取る。
// 練習詳細の「パート別 / 個人別 / 未回答」切替に使う（§2）。横スクロールを出さない。

export interface TabItem {
  key: string;
  label: string;
  content: ReactNode;
}

export function Tabs({
  items,
  initialKey,
}: {
  items: TabItem[];
  initialKey?: string;
}) {
  const baseId = useId();
  const [active, setActive] = useState(initialKey ?? items[0]?.key);

  return (
    <div className="tabs">
      <div className="tabs__list" role="tablist">
        {items.map((item) => {
          const selected = item.key === active;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.key}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.key}`}
              className={`tabs__tab${selected ? " tabs__tab--active" : ""}`}
              onClick={() => setActive(item.key)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.key}
          role="tabpanel"
          id={`${baseId}-panel-${item.key}`}
          aria-labelledby={`${baseId}-tab-${item.key}`}
          hidden={item.key !== active}
          className="tabs__panel"
        >
          {item.key === active ? item.content : null}
        </div>
      ))}
    </div>
  );
}
