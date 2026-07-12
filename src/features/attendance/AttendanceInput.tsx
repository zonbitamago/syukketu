"use client";

import { type ReactNode, useOptimistic, useState, useTransition } from "react";
import { upsertAttendance } from "@/server/attendance/actions";
import type { AttendanceStatus } from "@/lib/summary";
import { SegmentedButtons, type SegmentOption } from "@/ui/SegmentedButtons";

// 自分の出欠3ボタン（§3）。useOptimistic で即時に色が変わり、
// upsertAttendance 失敗時は表示をロールバックし「保存できませんでした」を明示する
// （サイレント失敗禁止・security-rules §4）。3タップ以内で完了。

const OPTIONS: SegmentOption<AttendanceStatus>[] = [
  { value: "attend", label: "出席", activeClassName: "segmented__btn--attend" },
  { value: "absent", label: "欠席", activeClassName: "segmented__btn--absent" },
  {
    value: "undecided",
    label: "未定",
    activeClassName: "segmented__btn--undecided",
  },
];

export function AttendanceInput({
  practiceId,
  memberId,
  initialStatus,
  label = "あなたの出欠",
}: {
  practiceId: string;
  memberId: string;
  initialStatus: AttendanceStatus;
  /** 見出し。一括画面では練習の日付・場所を渡して行の見出しにする。 */
  label?: ReactNode;
}) {
  const [committed, setCommitted] = useState<AttendanceStatus>(initialStatus);
  const [optimistic, setOptimistic] = useOptimistic(committed);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(next: AttendanceStatus) {
    if (next === optimistic) return;
    setError(null);
    startTransition(async () => {
      // 楽観的更新：即時に色を変える。
      setOptimistic(next);
      const result = await upsertAttendance({
        practiceId,
        memberId,
        status: next,
      });
      if (result.ok) {
        // 確定。以後 optimistic は committed に追従する。
        setCommitted(next);
      } else {
        // ロールバック：committed に戻し、失敗を明示（握り潰さない）。
        setError(
          result.error.message ?? "保存できませんでした。時間をおいて再度お試しください。",
        );
      }
    });
  }

  return (
    <div className="attendance-input">
      <div className="attendance-input__label">{label}</div>
      <SegmentedButtons
        options={OPTIONS}
        value={optimistic}
        onChange={handleChange}
        disabled={isPending}
        ariaLabel="あなたの出欠を選ぶ"
      />
      {error ? (
        <p className="attendance-input__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
