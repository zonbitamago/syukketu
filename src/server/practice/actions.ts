"use server";

import { revalidatePath } from "next/cache";
import { err, ok, unexpected, type ActionResult } from "@/lib/result";
import type { Summary } from "@/lib/summary";
import {
  createPracticeInput,
  listPracticesInput,
  practiceIdInput,
  practiceRefInput,
  updatePracticeInput,
} from "./schema";
import * as service from "./service";
import type { PartMemberStatuses } from "./service";

// 練習の Server Action（入口）。zod 検証 → Result 返却 → 副作用後に該当画面を revalidate。
// api-contract practice / エラー方針 §2 に準拠。

type Practice = Awaited<ReturnType<typeof service.createPractice>>;

// zod のフィールドエラーを VALIDATION エラーに変換する共通処理。
function validationError(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  return err({
    code: "VALIDATION" as const,
    message: "入力内容を確認してください。",
    fields: error.flatten().fieldErrors as Record<string, string[]>,
  });
}

/// 練習一覧（F-01・日付昇順）。
export async function listPractices(raw: unknown = {}): Promise<ActionResult<Practice[]>> {
  const parsed = listPracticesInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    return ok(await service.listPractices(parsed.data));
  } catch (e) {
    return unexpected("listPractices", e);
  }
}

/// 練習のパート別・全体集計＋未回答一覧（F-10/12/14）。
export async function getPracticeSummary(raw: unknown): Promise<ActionResult<Summary>> {
  const parsed = practiceIdInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const summary = await service.getPracticeSummary(parsed.data.practiceId);
    if (!summary) return err({ code: "NOT_FOUND", message: "練習が見つかりません。" });
    return ok(summary);
  } catch (e) {
    return unexpected("getPracticeSummary", e);
  }
}

/// 練習の個人別ビュー（F-11・パートごとに氏名＋出欠状態）。読み取りのみ＝revalidate 不要。
export async function getPracticeMemberStatuses(
  raw: unknown,
): Promise<ActionResult<PartMemberStatuses[]>> {
  const parsed = practiceIdInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const statuses = await service.getPracticeMemberStatuses(parsed.data.practiceId);
    if (!statuses) return err({ code: "NOT_FOUND", message: "練習が見つかりません。" });
    return ok(statuses);
  } catch (e) {
    return unexpected("getPracticeMemberStatuses", e);
  }
}

/// 練習を登録（F-20・開始≤終了は schema で検証済み）。
export async function createPractice(raw: unknown): Promise<ActionResult<Practice>> {
  const parsed = createPracticeInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const practice = await service.createPractice(parsed.data);
    revalidatePath("/"); // 練習一覧（ホーム）
    revalidatePath("/manage/practices");
    return ok(practice);
  } catch (e) {
    return unexpected("createPractice", e);
  }
}

/// 練習を編集（F-21）。
export async function updatePractice(raw: unknown): Promise<ActionResult<Practice>> {
  const parsed = updatePracticeInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const practice = await service.updatePractice(parsed.data);
    revalidatePath("/"); // 練習一覧（ホーム）
    revalidatePath("/manage/practices");
    revalidatePath(`/practice/${parsed.data.id}`); // 練習詳細（単数形ルート）
    return ok(practice);
  } catch (e) {
    return unexpected("updatePractice", e);
  }
}

/// 練習を削除（F-21・関連出欠もカスケード削除）。
export async function deletePractice(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = practiceRefInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await service.deletePractice(parsed.data.id);
    revalidatePath("/"); // 練習一覧（ホーム）
    revalidatePath("/manage/practices");
    return ok({ id: parsed.data.id });
  } catch (e) {
    return unexpected("deletePractice", e);
  }
}
