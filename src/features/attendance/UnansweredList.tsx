import { Card } from "@/ui/Card";
import { EmptyState } from "@/ui/EmptyState";
import type { PartMemberStatuses } from "./MemberAttendanceList";

// 未回答者一覧（F-14）。status === "undecided"（行なし含む）の在団メンバーを
// パート別にまとめて縦リスト表示。全員回答済みなら達成を明示する。

export function UnansweredList({ groups }: { groups: PartMemberStatuses[] }) {
  const undecidedGroups = groups
    .map((group) => ({
      ...group,
      members: group.members.filter((m) => m.status === "undecided"),
    }))
    .filter((group) => group.members.length > 0);

  const totalUnanswered = undecidedGroups.reduce(
    (sum, g) => sum + g.members.length,
    0,
  );

  if (totalUnanswered === 0) {
    return (
      <EmptyState
        title="全員が回答済みです"
        description="未回答の在団メンバーはいません。"
      />
    );
  }

  return (
    <div className="unanswered" aria-label="未回答者一覧">
      <p className="text-muted unanswered__count">未回答 {totalUnanswered} 人</p>
      {undecidedGroups.map((group) => (
        <Card as="section" key={group.partId}>
          <h3 className="member-list__part">{group.partName}</h3>
          <ul>
            {group.members.map((m) => (
              <li key={m.id} className="member-list__row">
                {m.name}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
