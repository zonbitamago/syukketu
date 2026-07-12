import type { Summary } from "@/lib/summary";
import { Card } from "@/ui/Card";
import { StatusBadge } from "@/ui/StatusBadge";

// パート別集計（§2 の核）。1パート=1カードの縦リストで、各カードに出/欠/未のバッジ。
// 最下部に全体合計。多列テーブルを使わず横スクロールを出さない（§5）。
// 集計は lib/summary が唯一の真。ここでは数え直さず表示に徹する。

function CountRow({
  attend,
  absent,
  undecided,
}: {
  attend: number;
  absent: number;
  undecided: number;
}) {
  return (
    <div className="part-summary__counts">
      <span className="part-summary__count">
        <StatusBadge status="attend" size="sm" />
        <b>{attend}</b>
      </span>
      <span className="part-summary__count">
        <StatusBadge status="absent" size="sm" />
        <b>{absent}</b>
      </span>
      <span className="part-summary__count">
        <StatusBadge status="undecided" size="sm" />
        <b>{undecided}</b>
      </span>
    </div>
  );
}

export function PartSummaryList({ summary }: { summary: Summary }) {
  const { byPart, total } = summary;

  return (
    <ul className="part-summary" aria-label="パート別の参加人数">
      {byPart.map((p) => (
        <li key={p.partId}>
          <Card>
            <div className="row-between">
              <span className="part-summary__name">{p.name}</span>
              <span className="part-summary__total text-muted">
                参加 {p.attend} 人
              </span>
            </div>
            <CountRow
              attend={p.attend}
              absent={p.absent}
              undecided={p.undecided}
            />
          </Card>
        </li>
      ))}

      <li>
        <Card className="part-summary__grand">
          <div className="row-between">
            <span className="part-summary__name">全体合計</span>
            <span className="part-summary__total">
              参加 {total.attend} 人
            </span>
          </div>
          <CountRow
            attend={total.attend}
            absent={total.absent}
            undecided={total.undecided}
          />
        </Card>
      </li>
    </ul>
  );
}
