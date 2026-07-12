import { z } from "zod";

// パートの入力バリデーション（component-backend §5 / security-rules §1）。
// name は表示名（例: フルート）、sortOrder はスコア順の並び（coding-standards §2）。

export const NAME_MAX = 30; // パート表示名の上限（security-rules §1）

// 一覧取得。既定は在団（active）のみ、includeInactive で無効パートも含む（F-13）。
export const listPartsInput = z.object({
  includeInactive: z.boolean().optional(),
});
export type ListPartsInput = z.infer<typeof listPartsInput>;

// 新規作成（F-30）。sortOrder 省略時は「既存最大 + 10 で末尾」を service が補完する。
export const createPartInput = z.object({
  name: z.string().min(1, "パート名を入力してください").max(NAME_MAX),
  sortOrder: z.number().int().optional(),
});
export type CreatePartInput = z.infer<typeof createPartInput>;

// 更新。name / active はいずれも任意（無効化は active=false・物理削除しない・INV-3）。
export const updatePartInput = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "パート名を入力してください").max(NAME_MAX).optional(),
  active: z.boolean().optional(),
});
export type UpdatePartInput = z.infer<typeof updatePartInput>;

// スコア順の並べ替え（api-contract reorderParts）。渡された順に sortOrder を振り直す。
export const reorderPartsInput = z.object({
  orderedIds: z.array(z.string().min(1)).min(1, "並べ替え対象がありません"),
});
export type ReorderPartsInput = z.infer<typeof reorderPartsInput>;
