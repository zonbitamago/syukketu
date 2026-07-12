import * as repo from "./repository";
import type { UpsertAttendanceInput } from "./schema";

// 出欠のユースケース（component-backend §2 Service 層）。
// 検証済みの入力を受け取り、Repository を呼ぶ。不変条件は Service と DB制約の二重で守る。

/// 出欠を登録・変更する（F-02/03/04）。書き込みは repository の upsert 経由（INV-1）。
export function upsertAttendance(input: UpsertAttendanceInput) {
  return repo.upsertAttendance(input);
}

/// ある練習の回答一覧（個人別 F-11）。
export function getPracticeAttendances(practiceId: string) {
  return repo.listAttendancesByPractice(practiceId);
}

/// あるメンバーの全練習ぶんの回答（自分の出欠を一括入力する画面の初期表示・F-02）。
export function getMemberAttendances(memberId: string) {
  return repo.listAttendancesByMember(memberId);
}
