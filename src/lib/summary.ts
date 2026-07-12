// 集計ロジック（component-backend §4 / domain-model §5）。
// 本アプリの価値の核＝集計の正しさはここに集約する（AGENTS.md §4）。
// DB・React に依存させない純関数（coding-standards §1）。画面側で数え直さない。

/// 出欠区分（business-data 2.1 / INV-2）。Prisma の enum AttendanceStatus と同値の文字列。
/// coding-standards §2「この3値を唯一の真とする」。文字列リテラルを散らさない。
export type AttendanceStatus = "attend" | "absent" | "undecided";

/// 集計に必要な最小の入力型。Prisma のモデル全体ではなく、集計に使う項目だけを受け取る
/// （テスト容易性のため。lib は永続化層に依存しない）。
export interface SummaryMember {
  id: string;
  partId: string;
  active: boolean; // 退団で false（INV-5）
}

export interface SummaryPart {
  id: string;
  name: string;
  sortOrder: number; // スコア順（表示・集計の並び）
}

export interface SummaryAttendance {
  memberId: string;
  status: AttendanceStatus;
}

/// パート別の人数内訳。
export interface PartSummary {
  partId: string;
  name: string;
  attend: number;
  absent: number;
  undecided: number;
}

export interface StatusCount {
  attend: number;
  absent: number;
  undecided: number;
}

export interface Summary {
  byPart: PartSummary[]; // sortOrder 昇順
  total: StatusCount; // byPart の合計と一致する（INV-4）
  unanswered: string[]; // 未回答（＝undecided ＋ 行なし）の在団メンバーID（F-14）
}

/**
 * ある練習の集計を組み立てる（AC-03/04）。
 *
 * 前提（呼び出し側の責務）:
 * - `attendances` はその練習の回答のみ。1メンバーにつき最大1件（INV-1）。
 * - `parts` は集計対象の在団メンバーが所属する全パートを含む（INV-3。1人1パートなので二重計上なし INV-4）。
 *
 * 挙動:
 * - 退団者（active=false）は集計・未回答一覧から除外（INV-5）。過去記録は保持するがここでは数えない。
 * - 回答行のない在団メンバーは undecided として計上（INV-2）。未回答一覧にも含む（F-14）。
 */
export function buildSummary(
  members: SummaryMember[],
  parts: SummaryPart[],
  attendances: SummaryAttendance[],
): Summary {
  // INV-5: 集計対象は在団メンバーのみ。
  const activeMembers = members.filter((m) => m.active);

  // メンバーID → 回答 status（INV-1 より 1メンバー1件。重複時は後勝ちだが本来起きない）。
  const statusByMember = new Map<string, AttendanceStatus>();
  for (const a of attendances) {
    statusByMember.set(a.memberId, a.status);
  }

  // 各在団メンバーの実効 status（行なし＝undecided、INV-2）。
  const effectiveStatus = (memberId: string): AttendanceStatus =>
    statusByMember.get(memberId) ?? "undecided";

  // パートごとに 0 件で初期化（メンバー0人のパートも 0 表示で破綻させない）。
  const byPartMap = new Map<string, PartSummary>();
  const sortedParts = [...parts].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const p of sortedParts) {
    byPartMap.set(p.id, {
      partId: p.id,
      name: p.name,
      attend: 0,
      absent: 0,
      undecided: 0,
    });
  }

  const total: StatusCount = { attend: 0, absent: 0, undecided: 0 };
  const unanswered: string[] = [];

  for (const m of activeMembers) {
    const status = effectiveStatus(m.id);

    // パート別。所属パートは parts に必ず含まれる前提（INV-3・呼び出し側責務）。
    // 欠けている＝データ不整合なので、黙って集計から落とさず明示的に失敗させる（サイレント失敗禁止）。
    const part = byPartMap.get(m.partId);
    if (!part) {
      throw new Error(
        `メンバー ${m.id} の所属パート ${m.partId} が parts に見つかりません（INV-3 違反）`,
      );
    }
    part[status] += 1;

    // 全体合計（在団メンバー基準。上で part 存在を保証済みなので byPart の合計と必ず一致 INV-4）。
    total[status] += 1;

    // 未回答一覧＝undecided（＝行なし含む）の在団メンバー（F-14）。members の順序で安定。
    if (status === "undecided") {
      unanswered.push(m.id);
    }
  }

  return {
    byPart: sortedParts.map((p) => byPartMap.get(p.id)!),
    total,
    unanswered,
  };
}
