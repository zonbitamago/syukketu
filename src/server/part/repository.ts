import { db } from "@/lib/db";

// パートマスタの永続化（component-backend §2）。Prisma アクセスをここに閉じる。
// パートは物理削除しない＝無効化は active=false（INV-3）。

/// パート一覧（sortOrder 昇順・F-13）。既定は在団中（active）のみ。
export function listParts(includeInactive = false) {
  return db.part.findMany({
    where: includeInactive ? undefined : { active: true },
    orderBy: { sortOrder: "asc" },
  });
}

/**
 * 集計用のパート取得。「active なパート」に加えて「集計対象メンバーが所属するパート」を必ず含める。
 * 無効化されたパートに在団メンバーが残っていても buildSummary が INV-3 で落ちないようにするため
 * （無効パートを黙って除外すると所属メンバーが集計から消え、byPart と total がズレる）。
 */
export function listPartsForSummary(memberPartIds: string[]) {
  return db.part.findMany({
    where: { OR: [{ active: true }, { id: { in: memberPartIds } }] },
    orderBy: { sortOrder: "asc" },
  });
}

/**
 * 既存パートの sortOrder 最大値（末尾追加の基準）。パートが 0 件なら null。
 * active に関わらず全パートを対象にする（無効パートも sortOrder を持つため、
 * active のみで数えると値が衝突して並びが壊れうる）。
 */
export async function getMaxSortOrder(): Promise<number | null> {
  const result = await db.part.aggregate({ _max: { sortOrder: true } });
  return result._max.sortOrder;
}

/// パートを新規作成（F-30）。sortOrder は呼び出し側（service）で確定済み。
export function createPart(params: { name: string; sortOrder: number }) {
  return db.part.create({ data: params });
}

/**
 * パートを更新（表示名の変更・無効化）。undefined のフィールドは Prisma が無視するため、
 * name のみ・active のみの部分更新ができる。無効化は active=false（物理削除しない・INV-3）。
 */
export function updatePart(id: string, fields: { name?: string; active?: boolean }) {
  return db.part.update({ where: { id }, data: fields });
}

/// パートを無効化（active=false）。物理削除せず履歴集計を壊さない（INV-3）。
export function deactivatePart(id: string) {
  return db.part.update({ where: { id }, data: { active: false } });
}

/**
 * スコア順の並べ替え（reorderParts）。渡された順に sortOrder を 10 刻みで振り直す。
 * 複数行更新を $transaction で一括にし、途中で失敗しても順序が中途半端に壊れない原子性を担保する。
 */
export function reorderParts(orderedIds: string[]) {
  return db.$transaction(
    orderedIds.map((id, index) =>
      db.part.update({ where: { id }, data: { sortOrder: (index + 1) * 10 } }),
    ),
  );
}
