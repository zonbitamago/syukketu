import { z } from "zod";
import type { AttendanceStatus } from "@/lib/summary";

// 出欠区分の zod スキーマ（INV-2 / business-data 2.1）。
// 値は summary.ts の AttendanceStatus 型・Prisma の enum と同一（coding-standards §2「唯一の真」）。
// satisfies で、3値がズレたら型エラーになるようにして二重管理の食い違いを防ぐ。
export const attendanceStatusSchema = z.enum(["attend", "absent", "undecided"]);

// 型の整合チェック（実行時コードは生まない）。
const _statusCheck = null as unknown as z.infer<typeof attendanceStatusSchema> satisfies AttendanceStatus;

export const COMMENT_MAX = 200; // コメントの長さ上限（security-rules §1）

// upsertAttendance の入力（api-contract attendance）。
export const upsertAttendanceInput = z.object({
  practiceId: z.string().min(1),
  memberId: z.string().min(1),
  status: attendanceStatusSchema,
  comment: z.string().max(COMMENT_MAX).optional(),
});

export type UpsertAttendanceInput = z.infer<typeof upsertAttendanceInput>;

// 自分の出欠を一括入力する画面用：対象メンバーの回答をまとめて取得する。
export const memberIdInput = z.object({ memberId: z.string().min(1) });
