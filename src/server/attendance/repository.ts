import { db } from "@/lib/db";
import type { AttendanceStatus } from "@/lib/summary";

// 出欠回答の永続化（component-backend §2 Repository 層）。Prisma アクセスをここに閉じる。

/**
 * 出欠を upsert する（INV-1: practiceId×memberId で一意）。
 * 個別 insert/update を直書きせず必ず upsert する（coding-standards §3）。締め切りなし（D-04）。
 */
export function upsertAttendance(params: {
  practiceId: string;
  memberId: string;
  status: AttendanceStatus;
  comment?: string;
}) {
  const { practiceId, memberId, status, comment } = params;
  return db.attendance.upsert({
    where: { practiceId_memberId: { practiceId, memberId } },
    create: { practiceId, memberId, status, comment },
    update: { status, comment },
  });
}

/// ある練習の全回答（個人別表示 F-11・集計の材料）。
export function listAttendancesByPractice(practiceId: string) {
  return db.attendance.findMany({ where: { practiceId } });
}

/// 複数練習の全回答（練習一覧の全体状況をまとめて集計する用・N+1 回避）。
/// 空配列を渡すと Prisma の `in: []` が「該当なし」となり空を返す（DB エラーにならない）。
export function listAttendancesByPractices(practiceIds: string[]) {
  return db.attendance.findMany({ where: { practiceId: { in: practiceIds } } });
}

/// あるメンバーの全練習ぶんの回答（自分の出欠を一括入力する画面の材料・F-02）。
export function listAttendancesByMember(memberId: string) {
  return db.attendance.findMany({ where: { memberId } });
}
