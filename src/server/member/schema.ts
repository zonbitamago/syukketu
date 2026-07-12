import { z } from "zod";

// 団員の入力バリデーション（component-backend §5 / security-rules §1）。
// 物理削除しない（INV-5）ため、退団は deactivate（active=false）で表現する。

const NAME_MAX = 50;

// 氏名は必須・上限あり。1人1パートなので partId も必須（D-05）。
const name = z.string().min(1, "氏名を入力してください").max(NAME_MAX);
const partId = z.string().min(1, "パートを選択してください");

// 一覧取得。既定は在団のみ、includeInactive で退団者も含む（api-contract listMembers）。
export const listMembersInput = z.object({
  includeInactive: z.boolean().optional(),
});
export type ListMembersInput = z.infer<typeof listMembersInput>;

// 追加（運営一括・各自追加 共通・F-31）。
export const createMemberInput = z.object({ name, partId });
export type CreateMemberInput = z.infer<typeof createMemberInput>;

// 編集（F-32）。id 必須、name/partId は変更したいものだけ渡す（任意）。
export const updateMemberInput = z.object({
  id: z.string().min(1),
  name: name.optional(),
  partId: partId.optional(),
});
export type UpdateMemberInput = z.infer<typeof updateMemberInput>;

// 退団などの対象指定は id（api-contract deactivateMember）。
export const memberRefInput = z.object({ id: z.string().min(1) });
export type MemberRefInput = z.infer<typeof memberRefInput>;
