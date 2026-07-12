"use client";

import { useEffect, useState, useTransition } from "react";
import { getMemberAttendances } from "@/server/attendance/actions";
import type { AttendanceStatus } from "@/lib/summary";
import { AttendanceInput } from "@/features/attendance/AttendanceInput";
import { SelfMemberPicker } from "@/features/member/SelfMemberPicker";
import { formatDate, formatTimeRange } from "@/features/practice/format";
import { EmptyState } from "@/ui/EmptyState";

// 「自分の出欠をまとめて入力」（F-02 の一括版）。名前を選ぶと（ログイン代替・§4、
// 練習詳細と同じ localStorage キーで自分を記憶）、全練習を縦に並べて1画面で入力できる。
// 各行は AttendanceInput を再利用し、その場で即保存（楽観更新・失敗ロールバック）。

const STORAGE_KEY = "syukketu:selfMemberId"; // MemberPicker と共有（同じ「自分」を使う）

export interface BulkPractice {
  id: string;
  date: Date | string;
  startTime: Date | string;
  endTime: Date | string;
  place: string;
}

export interface BulkMember {
  id: string;
  name: string;
  partName?: string;
}

export function BulkAttendance({
  practices,
  members,
}: {
  practices: BulkPractice[];
  members: BulkMember[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [statusByPractice, setStatusByPractice] = useState<Record<string, AttendanceStatus> | null>(
    null,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();

  // 選んだメンバーの現在の回答をまとめて読み込む。
  function loadStatuses(memberId: string) {
    setStatusByPractice(null);
    setLoadError(null);
    startLoading(async () => {
      const result = await getMemberAttendances({ memberId });
      if (result.ok) {
        const map: Record<string, AttendanceStatus> = {};
        for (const a of result.data) map[a.practiceId] = a.status;
        setStatusByPractice(map);
      } else {
        setLoadError(result.error.message ?? "読み込めませんでした。時間をおいて再度お試しください。");
      }
    });
  }

  // 初回に localStorage から自分を復元。
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && members.some((m) => m.id === saved)) {
      setSelectedId(saved);
      loadStatuses(saved);
    }
    setHydrated(true);
    // members は初回のみ参照すればよい（選択肢の集合）。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelect(id: string | null) {
    setSelectedId(id);
    if (id) {
      window.localStorage.setItem(STORAGE_KEY, id);
      loadStatuses(id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
      setStatusByPractice(null);
    }
  }

  const selected = members.find((m) => m.id === selectedId) ?? null;

  return (
    <div className="bulk-attendance">
      <SelfMemberPicker
        members={members}
        value={selectedId}
        onSelect={handleSelect}
      />

      {!hydrated ? null : !selected ? (
        <p className="text-muted bulk-attendance__hint">
          名前を選ぶと、全ての練習の出欠をまとめて入力できます。
        </p>
      ) : practices.length === 0 ? (
        <EmptyState title="まだ練習がありません" description="練習が登録されると、ここにまとめて表示されます。" />
      ) : loadError ? (
        <p className="attendance-input__error" role="alert">
          {loadError}
        </p>
      ) : isLoading || statusByPractice === null ? (
        <p className="text-muted bulk-attendance__hint">読み込み中…</p>
      ) : (
        <ul className="bulk-attendance__list">
          {practices.map((p) => (
            <li key={`${p.id}:${selected.id}`} className="bulk-attendance__row">
              <AttendanceInput
                practiceId={p.id}
                memberId={selected.id}
                initialStatus={statusByPractice[p.id] ?? "undecided"}
                label={
                  <>
                    {formatDate(p.date)}{" "}
                    <span className="practice-card__time">
                      {formatTimeRange(p.startTime, p.endTime)}
                    </span>
                    <span className="bulk-attendance__place">{p.place}</span>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
