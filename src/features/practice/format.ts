// 練習の日付・時刻の表示整形（例: 7/20(日) 13:00-17:00）。簡潔・スマホ縦向け。
// Prisma の @db.Date / @db.Time(0) は UTC 基準の Date として渡るため UTC 成分で整形する
// （ローカルタイムゾーンで月日や時刻がずれないように）。

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

/** 例: 7/20(日) */
export function formatDate(value: Date | string): string {
  const d = toDate(value);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAYS[d.getUTCDay()]})`;
}

/** 例: 13:00 */
export function formatTime(value: Date | string): string {
  const d = toDate(value);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** 例: 13:00-17:00 */
export function formatTimeRange(
  start: Date | string,
  end: Date | string,
): string {
  return `${formatTime(start)}-${formatTime(end)}`;
}
