"use client";

import { useEffect, useState } from "react";
import type { AttendanceStatus } from "@/lib/summary";
import { AttendanceInput } from "@/features/attendance/AttendanceInput";
import { SelfMemberPicker } from "@/features/member/SelfMemberPicker";

// 「自分は誰か」を選ぶ（ログインの代替・§4）。選んだ memberId を localStorage に保存し
// 次回自動選択する。選択後は本人の出欠入力（AttendanceInput）を表示する。

const STORAGE_KEY = "syukketu:selfMemberId";

export interface PickableMember {
  id: string;
  name: string;
  partName?: string;
}

export function MemberPicker({
  practiceId,
  members,
  statusByMember,
}: {
  practiceId: string;
  members: PickableMember[];
  /** 練習ごとの現在の回答。未回答なら "undecided" 扱い。 */
  statusByMember: Record<string, AttendanceStatus>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // 初回に localStorage から復元（在団メンバーに残っている場合のみ）。
  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && members.some((m) => m.id === saved)) {
      setSelectedId(saved);
    }
    setHydrated(true);
  }, [members]);

  function handleSelect(id: string | null) {
    setSelectedId(id);
    if (id) {
      window.localStorage.setItem(STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  const selected = members.find((m) => m.id === selectedId) ?? null;

  return (
    <div className="member-picker">
      <SelfMemberPicker
        members={members}
        value={selectedId}
        onSelect={handleSelect}
      />

      {hydrated && selected ? (
        <AttendanceInput
          key={selected.id}
          practiceId={practiceId}
          memberId={selected.id}
          initialStatus={statusByMember[selected.id] ?? "undecided"}
        />
      ) : null}
    </div>
  );
}
