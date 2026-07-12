import Link from "next/link";
import { notFound } from "next/navigation";
import * as practiceService from "@/server/practice/service";
import type { AttendanceStatus } from "@/lib/summary";
import { PartSummaryList } from "@/features/attendance/PartSummaryList";
import {
  MemberAttendanceList,
  type PartMemberStatuses,
} from "@/features/attendance/MemberAttendanceList";
import { UnansweredList } from "@/features/attendance/UnansweredList";
import {
  MemberPicker,
  type PickableMember,
} from "@/features/member/MemberPicker";
import { formatDate, formatTimeRange } from "@/features/practice/format";
import { Tabs } from "@/ui/Tabs";

// 練習詳細（§2）。ヘッダ＋自分の出欠入力＋タブ（パート別/個人別/未回答）。
// サーバー状態は RSC で取得（§4）。集計は lib/summary が唯一の真、画面では数え直さない。

// MemberPicker 用に「氏名＋パート名」候補と、練習ごとの現在の回答を平坦化する。
function toPickable(groups: PartMemberStatuses[]): {
  members: PickableMember[];
  statusByMember: Record<string, AttendanceStatus>;
} {
  const members: PickableMember[] = [];
  const statusByMember: Record<string, AttendanceStatus> = {};
  for (const group of groups) {
    for (const m of group.members) {
      members.push({ id: m.id, name: m.name, partName: group.partName });
      statusByMember[m.id] = m.status;
    }
  }
  return { members, statusByMember };
}

export default async function PracticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [summary, groups, practices] = await Promise.all([
    practiceService.getPracticeSummary(id),
    practiceService.getPracticeMemberStatuses(id),
    practiceService.listPractices(),
  ]);

  // いずれかが null＝練習なし（NOT_FOUND）。
  if (!summary || !groups) notFound();

  const practice = practices.find((p) => p.id === id);
  if (!practice) notFound();

  const { members, statusByMember } = toPickable(groups);

  return (
    <>
      <header className="app-header">
        <div className="row-between">
          <Link className="app-header__back" href="/">
            ← 一覧
          </Link>
          <Link className="app-header__nav" href={`/manage/practices?id=${id}`}>
            編集
          </Link>
        </div>
        <h1 className="app-header__title">
          {formatDate(practice.date)}{" "}
          {formatTimeRange(practice.startTime, practice.endTime)}
        </h1>
        <p className="text-muted">{practice.place}</p>
        {practice.note ? <p className="practice-detail__note">{practice.note}</p> : null}
      </header>

      <main className="app-main stack">
        <section className="card">
          <MemberPicker
            practiceId={id}
            members={members}
            statusByMember={statusByMember}
          />
        </section>

        <Tabs
          initialKey="byPart"
          items={[
            {
              key: "byPart",
              label: "パート別",
              content: <PartSummaryList summary={summary} />,
            },
            {
              key: "byMember",
              label: "個人別",
              content: <MemberAttendanceList groups={groups} />,
            },
            {
              key: "unanswered",
              label: "未回答",
              content: <UnansweredList groups={groups} />,
            },
          ]}
        />
      </main>
    </>
  );
}
