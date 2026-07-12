import Link from "next/link";
import * as memberService from "@/server/member/service";
import * as partService from "@/server/part/service";
import * as practiceService from "@/server/practice/service";
import { BulkAttendance } from "@/features/attendance/BulkAttendance";

// 「自分の出欠をまとめて入力」（F-02 の一括版）。全練習を対象に、名前を選んで1画面で入力する。
// DB を直接読むため常に動的レンダリング。

export const dynamic = "force-dynamic";

export default async function MyAttendancePage() {
  const [practices, members, parts] = await Promise.all([
    practiceService.listPractices(), // すべての練習（日付昇順）
    memberService.listMembers(false), // 在団メンバー
    partService.listParts(true), // 無効パートも名前解決できるよう全件
  ]);

  const partName = new Map(parts.map((p) => [p.id, p.name]));
  // パートのスコア順（listParts の並び）でメンバーを並べ、選択UIのパートチップが
  // スコア順（F-13）で出るようにする。
  const partOrder = new Map(parts.map((p, i) => [p.id, i]));
  const pickable = members
    .slice()
    .sort(
      (a, b) =>
        (partOrder.get(a.partId) ?? Infinity) - (partOrder.get(b.partId) ?? Infinity),
    )
    .map((m) => ({
      id: m.id,
      name: m.name,
      partName: partName.get(m.partId),
    }));

  return (
    <>
      <header className="app-header row-between">
        <h1 className="app-header__title">自分の出欠</h1>
        <Link className="app-header__nav" href="/">
          ← 一覧
        </Link>
      </header>

      <main className="app-main">
        <BulkAttendance practices={practices} members={pickable} />
      </main>
    </>
  );
}
