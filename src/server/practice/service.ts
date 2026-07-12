import {
  buildSummary,
  type AttendanceStatus,
  type StatusCount,
  type Summary,
} from "@/lib/summary";
import * as attendanceRepo from "@/server/attendance/repository";
import * as memberRepo from "@/server/member/repository";
import * as partRepo from "@/server/part/repository";
import * as repo from "./repository";
import type { CreatePracticeInput, UpdatePracticeInput } from "./schema";

// 練習のユースケース（component-backend §2）。集計は集約をまたぐ読み取りなので、
// 各 Repository から材料を集めて lib/summary の純関数に渡す（画面で数え直さない・AGENTS §4）。

export function listPractices(range: { from?: string; to?: string } = {}) {
  return repo.listPractices(range);
}

export function createPractice(input: CreatePracticeInput) {
  return repo.createPractice(input);
}

export function updatePractice(input: UpdatePracticeInput) {
  const { id, ...fields } = input;
  return repo.updatePractice(id, fields);
}

export function deletePractice(id: string) {
  return repo.deletePractice(id);
}

/// 練習一覧（ホーム）で各練習の全体状況を見せる用（F-01＋F-12）。1行＝1練習の全体集計。
export interface PracticeSummaryRow {
  practice: Awaited<ReturnType<typeof repo.listPractices>>[number];
  total: StatusCount; // 出席/欠席/未定 の人数（在団メンバー基準）
  unansweredCount: number; // 未回答＝未定の在団メンバー数（F-14。D-03 より未定と同数）
  rosterCount: number; // 在団メンバー総数（分母表示に使える）
}

/**
 * 全練習の全体状況をまとめて算出する（ホーム一覧のバッジ表示用）。
 * 在団メンバー・パートは一度だけ取得し、回答は in 句でまとめて取得して N+1 を避ける。
 * 集計は練習ごとに buildSummary を通す（画面で数え直さない・唯一の真は lib/summary）。
 */
export async function listPracticeSummaries(
  range: { from?: string; to?: string } = {},
): Promise<PracticeSummaryRow[]> {
  const [practices, members] = await Promise.all([
    repo.listPractices(range),
    memberRepo.listActiveMembers(),
  ]);
  if (practices.length === 0) return [];

  const memberPartIds = [...new Set(members.map((m) => m.partId))];
  const parts = await partRepo.listPartsForSummary(memberPartIds);
  const attendances = await attendanceRepo.listAttendancesByPractices(
    practices.map((p) => p.id),
  );

  // practiceId → その練習の回答。
  const byPractice = new Map<string, typeof attendances>();
  for (const a of attendances) {
    const list = byPractice.get(a.practiceId);
    if (list) list.push(a);
    else byPractice.set(a.practiceId, [a]);
  }

  return practices.map((practice) => {
    const summary = buildSummary(members, parts, byPractice.get(practice.id) ?? []);
    return {
      practice,
      total: summary.total,
      unansweredCount: summary.unanswered.length,
      rosterCount: members.length,
    };
  });
}

/**
 * ある練習のパート別・全体集計と未回答一覧（F-10/12/14, AC-03/04）。
 * 練習が存在しなければ null（呼び出し側で NOT_FOUND に変換）。
 *
 * 集計対象は在団メンバー（INV-5 はクエリと純関数の二重で担保）。
 * parts は在団メンバーの所属パートを必ず含めて渡す（listPartsForSummary。INV-3 で落とさない）。
 */
export async function getPracticeSummary(practiceId: string): Promise<Summary | null> {
  const practice = await repo.findPracticeById(practiceId);
  if (!practice) return null;

  const [members, attendances] = await Promise.all([
    memberRepo.listActiveMembers(),
    attendanceRepo.listAttendancesByPractice(practiceId),
  ]);
  const memberPartIds = [...new Set(members.map((m) => m.partId))];
  const parts = await partRepo.listPartsForSummary(memberPartIds);

  return buildSummary(members, parts, attendances);
}

/// 個人別ビュー（F-11）の1パート分＝パート名と、そのパート所属の在団メンバーごとの出欠状態。
export interface PartMemberStatuses {
  partId: string;
  partName: string;
  members: { id: string; name: string; status: AttendanceStatus }[];
}

/**
 * ある練習の個人別ビュー用データ（F-11・component-frontend §2）。
 * パートごとに在団メンバーの氏名と出欠状態を並べる。集計と同じ材料を使い、
 * 状態決定（行なし＝undecided, INV-2）をここで一元化して画面で数え直さない。
 * 練習が存在しなければ null（呼び出し側で NOT_FOUND に変換）。
 *
 * getPracticeSummary との違い：氏名を並べるビューなのでメンバー0人のパートは出さない
 * （空パートを byPart に0件で残す集計とは方針が異なる）。
 */
export async function getPracticeMemberStatuses(
  practiceId: string,
): Promise<PartMemberStatuses[] | null> {
  const practice = await repo.findPracticeById(practiceId);
  if (!practice) return null;

  const [members, attendances] = await Promise.all([
    memberRepo.listActiveMembers(),
    attendanceRepo.listAttendancesByPractice(practiceId),
  ]);

  // メンバーID → 回答 status（INV-1 より 1メンバー1件）。行なしは undecided（INV-2）。
  const statusByMember = new Map<string, AttendanceStatus>();
  for (const a of attendances) {
    statusByMember.set(a.memberId, a.status);
  }

  // 在団メンバーの所属パートを必ず含める（listPartsForSummary。無効パート残存でも落とさない・INV-3）。
  const memberPartIds = [...new Set(members.map((m) => m.partId))];
  const parts = await partRepo.listPartsForSummary(memberPartIds); // sortOrder 昇順

  // パートID → 所属在団メンバー。氏名を並べるビューなので順序を安定させる（createdAt 昇順）。
  const sortedMembers = [...members].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
  const membersByPart = new Map<string, typeof members>();
  for (const m of sortedMembers) {
    const list = membersByPart.get(m.partId);
    if (list) list.push(m);
    else membersByPart.set(m.partId, [m]);
  }

  const result: PartMemberStatuses[] = [];
  for (const part of parts) {
    const partMembers = membersByPart.get(part.id);
    // メンバー0人のパートは個人別ビューには出さない。
    if (!partMembers || partMembers.length === 0) continue;
    result.push({
      partId: part.id,
      partName: part.name,
      members: partMembers.map((m) => ({
        id: m.id,
        name: m.name,
        status: statusByMember.get(m.id) ?? "undecided",
      })),
    });
  }

  return result;
}
