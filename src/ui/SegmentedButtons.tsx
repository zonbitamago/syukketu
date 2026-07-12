"use client";

import type { ReactNode } from "react";

// 排他選択のセグメントボタン群（§3）。大きいタップ領域・横並びだが横スクロールは出さない。
// 出欠3ボタンの土台に使う。ドメインを持たず、選択肢と選択値だけを受け取る。

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** 選択時に付与する装飾クラス（例: 出欠色）。UI 原子側はドメインを知らない。 */
  activeClassName?: string;
}

export function SegmentedButtons<T extends string>({
  options,
  value,
  onChange,
  disabled,
  ariaLabel,
}: {
  options: SegmentOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            className={`segmented__btn${selected ? " segmented__btn--active" : ""}${
              selected && opt.activeClassName ? ` ${opt.activeClassName}` : ""
            }`}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
