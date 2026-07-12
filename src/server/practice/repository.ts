import { db } from "@/lib/db";

// 練習の永続化（component-backend §2）。日付・時刻文字列 ⇄ Date の変換をここに閉じる。

// "2026-08-01" → その日の 00:00 UTC（@db.Date は時刻を無視）。
function toDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}
// "19:00" → 1970-01-01 の該当時刻（@db.Time は日付を無視）。
function toTime(time: string): Date {
  return new Date(`1970-01-01T${time}:00.000Z`);
}

interface PracticeFields {
  date: string;
  startTime: string;
  endTime: string;
  place: string;
  note?: string;
}

function toData(f: PracticeFields) {
  return {
    date: toDate(f.date),
    startTime: toTime(f.startTime),
    endTime: toTime(f.endTime),
    place: f.place,
    note: f.note,
  };
}

/// 練習一覧（日付昇順・F-01）。from/to で期間を絞れる。
export function listPractices(range: { from?: string; to?: string } = {}) {
  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (range.from) dateFilter.gte = toDate(range.from);
  if (range.to) dateFilter.lte = toDate(range.to);
  const hasFilter = range.from || range.to;
  return db.practice.findMany({
    where: hasFilter ? { date: dateFilter } : undefined,
    orderBy: { date: "asc" },
  });
}

export function findPracticeById(id: string) {
  return db.practice.findUnique({ where: { id } });
}

export function createPractice(fields: PracticeFields) {
  return db.practice.create({ data: toData(fields) });
}

export function updatePractice(id: string, fields: PracticeFields) {
  return db.practice.update({ where: { id }, data: toData(fields) });
}

// 関連する Attendance は DB のカスケードで一緒に削除される（F-21・schema の onDelete: Cascade）。
export function deletePractice(id: string) {
  return db.practice.delete({ where: { id } });
}
