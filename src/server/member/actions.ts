"use server";

import { revalidatePath } from "next/cache";
import { err, ok, unexpected, type ActionResult } from "@/lib/result";
import {
  createMemberInput,
  listMembersInput,
  memberRefInput,
  updateMemberInput,
} from "./schema";
import * as service from "./service";

// 団員の Server Action（入口）。zod 検証 → Result 返却 → 副作用後に運営の名簿画面を revalidate。
// api-contract member / エラー方針 §2 / security-rules §1,4 に準拠（サイレント失敗を作らない）。

type Member = Awaited<ReturnType<typeof service.createMember>>;

// zod のフィールドエラーを VALIDATION エラーに変換する共通処理。
function validationError(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  return err({
    code: "VALIDATION" as const,
    message: "入力内容を確認してください。",
    fields: error.flatten().fieldErrors as Record<string, string[]>,
  });
}

/// メンバー一覧（既定は在団のみ・includeInactive で退団者も含む）。
export async function listMembers(raw: unknown = {}): Promise<ActionResult<Member[]>> {
  const parsed = listMembersInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    return ok(await service.listMembers(parsed.data.includeInactive));
  } catch (e) {
    return unexpected("listMembers", e);
  }
}

/// メンバーを追加（運営一括・各自追加 共通・F-31）。
export async function createMember(raw: unknown): Promise<ActionResult<Member>> {
  const parsed = createMemberInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const member = await service.createMember(parsed.data);
    revalidatePath("/manage/members");
    return ok(member);
  } catch (e) {
    return unexpected("createMember", e);
  }
}

/// メンバーを編集（F-32）。name/partId のうち渡されたものだけ更新。
export async function updateMember(raw: unknown): Promise<ActionResult<Member>> {
  const parsed = updateMemberInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const member = await service.updateMember(parsed.data);
    revalidatePath("/manage/members");
    return ok(member);
  } catch (e) {
    return unexpected("updateMember", e);
  }
}

/// 退団（F-33）。物理削除せず active=false にして過去記録を保持（INV-5）。
export async function deactivateMember(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = memberRefInput.safeParse(raw);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await service.deactivateMember(parsed.data.id);
    revalidatePath("/manage/members");
    return ok({ id: parsed.data.id });
  } catch (e) {
    return unexpected("deactivateMember", e);
  }
}
