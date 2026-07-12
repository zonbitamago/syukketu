import * as repo from "./repository";
import type { CreatePartInput, UpdatePartInput } from "./schema";

// パートのユースケース（component-backend §2 Service 層）。
// 検証済みの入力を受け取り、Repository を呼ぶ。Prisma には直接触れない。

const SORT_STEP = 10; // sortOrder の刻み幅（末尾追加・並べ替えで共通）

/// パート一覧（sortOrder 昇順・F-13）。既定は在団（active）のみ。
export function listParts(includeInactive = false) {
  return repo.listParts(includeInactive);
}

/**
 * パートを新規作成（F-30）。sortOrder 未指定なら「既存最大 + 10」で末尾に追加する。
 * 末尾配置ルールは業務判断なのでここ（Service）に置く（Repository は永続化のみ）。
 */
export async function createPart(input: CreatePartInput) {
  const sortOrder = input.sortOrder ?? (await nextTailSortOrder());
  return repo.createPart({ name: input.name, sortOrder });
}

// 既存最大 + 10（パートが 0 件なら 10 から開始）。
async function nextTailSortOrder(): Promise<number> {
  const max = await repo.getMaxSortOrder();
  return (max ?? 0) + SORT_STEP;
}

/// パートを更新（表示名の変更・無効化）。無効化は active=false（物理削除しない・INV-3）。
export function updatePart(input: UpdatePartInput) {
  const { id, ...fields } = input;
  return repo.updatePart(id, fields);
}

/// スコア順の並べ替え。渡された順に sortOrder を振り直す（原子性は repository の $transaction で担保）。
export function reorderParts(orderedIds: string[]) {
  return repo.reorderParts(orderedIds);
}
