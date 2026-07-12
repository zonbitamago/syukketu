"use server";

import { revalidatePath } from "next/cache";
import { err, ok, unexpected, type ActionResult } from "@/lib/result";
import {
  createPartInput,
  listPartsInput,
  reorderPartsInput,
  updatePartInput,
} from "./schema";
import * as service from "./service";

// パートの Server Action（入口）。zod 検証 → Result 返却 → 副作用後にパート管理画面を revalidate。
// api-contract part / エラー方針 §2 に準拠（サイレント失敗を作らない）。

type Part = Awaited<ReturnType<typeof service.createPart>>;

const MANAGE_PARTS_PATH = "/manage/parts";

// zod のフィールドエラーを VALIDATION エラーに変換する共通処理。
function validationError(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  return err({
    code: "VALIDATION" as const,
    message: "入力内容を確認してください。",
    fields: error.flatten().fieldErrors as Record<string, string[]>,
  });
}

/// パート一覧（sortOrder 昇順・F-13）。既定は在団のみ。
export async function listParts(raw: unknown = {}): Promise<ActionResult<Part[]>> {
  const parsed = listPartsInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    return ok(await service.listParts(parsed.data.includeInactive));
  } catch (e) {
    return unexpected("listParts", e);
  }
}

/// パートを登録（F-30・sortOrder 省略時は末尾）。
export async function createPart(raw: unknown): Promise<ActionResult<Part>> {
  const parsed = createPartInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const part = await service.createPart(parsed.data);
    revalidatePath(MANAGE_PARTS_PATH);
    return ok(part);
  } catch (e) {
    return unexpected("createPart", e);
  }
}

/// パートを更新（表示名変更・無効化）。無効化は active=false（物理削除しない・INV-3）。
export async function updatePart(raw: unknown): Promise<ActionResult<Part>> {
  const parsed = updatePartInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const part = await service.updatePart(parsed.data);
    revalidatePath(MANAGE_PARTS_PATH);
    return ok(part);
  } catch (e) {
    return unexpected("updatePart", e);
  }
}

/// パートのスコア順を並べ替え（渡された順に sortOrder を振り直す）。
export async function reorderParts(raw: unknown): Promise<ActionResult<{ ok: true }>> {
  const parsed = reorderPartsInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await service.reorderParts(parsed.data.orderedIds);
    revalidatePath(MANAGE_PARTS_PATH);
    return ok({ ok: true });
  } catch (e) {
    return unexpected("reorderParts", e);
  }
}
