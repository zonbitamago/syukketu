import type { AttendanceStatus } from "@/lib/summary";

// 出欠区分を色バッジで一目化する UI 原子（§3・ドメインロジックは持たない）。
// 色は globals.css の CSS 変数（--color-attend 等）に委ねる。

const LABEL: Record<AttendanceStatus, string> = {
  attend: "出席",
  absent: "欠席",
  undecided: "未定",
};

export function StatusBadge({
  status,
  size = "md",
}: {
  status: AttendanceStatus;
  size?: "sm" | "md";
}) {
  return (
    <span className={`status-badge status-badge--${status} status-badge--${size}`}>
      {LABEL[status]}
    </span>
  );
}
