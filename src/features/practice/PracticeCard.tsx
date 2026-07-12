import Link from "next/link";
import { Card } from "@/ui/Card";
import { formatDate, formatTimeRange } from "./format";

// 練習一覧の1枚（§1）。日時・場所を縦に見せ、タップで詳細へ。横スクロール禁止（§5）。
// 全体の出欠状況（出席/欠席/未定の人数）と未回答の強調を添え、一覧でサッと把握できるようにする（F-01＋F-12/14）。

export interface PracticeCardData {
  id: string;
  date: Date | string;
  startTime: Date | string;
  endTime: Date | string;
  place: string;
  note?: string | null;
}

export interface PracticeCardSummary {
  attend: number;
  absent: number;
  undecided: number;
  unansweredCount: number; // 未回答＝未定の在団メンバー数（催促の材料・F-14）
}

export function PracticeCard({
  practice,
  summary,
}: {
  practice: PracticeCardData;
  summary?: PracticeCardSummary;
}) {
  return (
    <Card as="li" className="practice-card">
      <Link className="practice-card__link" href={`/practice/${practice.id}`}>
        <div className="practice-card__date">
          {formatDate(practice.date)}{" "}
          <span className="practice-card__time">
            {formatTimeRange(practice.startTime, practice.endTime)}
          </span>
        </div>
        <div className="practice-card__place">{practice.place}</div>
        {practice.note ? (
          <p className="practice-card__note text-muted">{practice.note}</p>
        ) : null}

        {summary ? (
          <div className="practice-card__summary">
            <span className="count-badge count-badge--attend">
              出席 {summary.attend}
            </span>
            <span className="count-badge count-badge--absent">
              欠席 {summary.absent}
            </span>
            <span className="count-badge count-badge--undecided">
              未定 {summary.undecided}
            </span>
          </div>
        ) : null}
        {summary && summary.unansweredCount > 0 ? (
          <p className="practice-card__unanswered">
            ⚠ 未回答 {summary.unansweredCount}人
          </p>
        ) : null}
      </Link>
    </Card>
  );
}
