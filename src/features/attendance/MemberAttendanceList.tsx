import type { AttendanceStatus } from "@/lib/summary";
import { Card } from "@/ui/Card";
import { StatusBadge } from "@/ui/StatusBadge";

// 個人別の出欠（§2）。getPracticeMemberStatuses の戻り値そのままを受け取り、
// パートでグルーピングした「氏名＋StatusBadge」の縦リストで表示する。横スクロール禁止（§5）。

export interface MemberStatus {
  id: string;
  name: string;
  status: AttendanceStatus;
}

export interface PartMemberStatuses {
  partId: string;
  partName: string;
  members: MemberStatus[];
}

export function MemberAttendanceList({
  groups,
}: {
  groups: PartMemberStatuses[];
}) {
  return (
    <div className="member-list" aria-label="個人別の出欠">
      {groups.map((group) => (
        <Card as="section" key={group.partId}>
          <h3 className="member-list__part">{group.partName}</h3>
          <ul>
            {group.members.map((m) => (
              <li key={m.id} className="member-list__row row-between">
                <span className="member-list__name">{m.name}</span>
                <StatusBadge status={m.status} size="sm" />
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
