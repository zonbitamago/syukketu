import { z } from "zod";

// 練習の入力バリデーション（component-backend §5 / security-rules §1）。
// 日付・時刻は文字列で受け（フォーム由来）、Date への変換は repository が担う。

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日付は YYYY-MM-DD 形式で入力してください");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "時刻は HH:MM 形式で入力してください");

const PLACE_MAX = 100;
const NOTE_MAX = 500;

// 練習の共通フィールド。開始≤終了を検証（api-contract createPractice「開始≤終了」）。
// "HH:MM" は辞書順＝時刻順なので文字列比較で判定できる。
const practiceFields = z
  .object({
    date: dateStr,
    startTime: timeStr,
    endTime: timeStr,
    place: z.string().min(1, "場所を入力してください").max(PLACE_MAX),
    note: z.string().max(NOTE_MAX).optional(),
  })
  .refine((v) => v.startTime <= v.endTime, {
    message: "開始時刻は終了時刻以前にしてください",
    path: ["endTime"],
  });

export const createPracticeInput = practiceFields;
export type CreatePracticeInput = z.infer<typeof createPracticeInput>;

// 更新は id ＋ 同じフィールド一式（F-21）。refine 付き object には extend できないため個別に定義。
export const updatePracticeInput = z
  .object({
    id: z.string().min(1),
    date: dateStr,
    startTime: timeStr,
    endTime: timeStr,
    place: z.string().min(1, "場所を入力してください").max(PLACE_MAX),
    note: z.string().max(NOTE_MAX).optional(),
  })
  .refine((v) => v.startTime <= v.endTime, {
    message: "開始時刻は終了時刻以前にしてください",
    path: ["endTime"],
  });
export type UpdatePracticeInput = z.infer<typeof updatePracticeInput>;

// 読み取り系（集計取得）は practiceId で参照する。
export const practiceIdInput = z.object({ practiceId: z.string().min(1) });

// CRUD 対象の指定は id（api-contract deletePractice）。
export const practiceRefInput = z.object({ id: z.string().min(1) });

export const listPracticesInput = z.object({
  from: dateStr.optional(),
  to: dateStr.optional(),
});
export type ListPracticesInput = z.infer<typeof listPracticesInput>;
