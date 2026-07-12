import * as repo from "./repository";
import type { CreateMemberInput, UpdateMemberInput } from "./schema";

// 団員のユースケース（component-backend §2 Service 層）。
// 検証済みの入力を受け取り、Repository を呼ぶ。Prisma アクセスは repository に閉じる。

/// メンバー一覧（既定は在団のみ・INV-5）。
export function listMembers(includeInactive = false) {
  return repo.listMembers(includeInactive);
}

/// メンバー追加（F-31）。
export function createMember(input: CreateMemberInput) {
  return repo.createMember(input);
}

/// メンバー編集（F-32）。id を除いた変更フィールドだけを渡す（部分更新）。
export function updateMember(input: UpdateMemberInput) {
  const { id, ...fields } = input;
  return repo.updateMember(id, fields);
}

// 退団（F-33）。物理削除せず active=false（INV-5：過去記録を保持）。
export function deactivateMember(id: string) {
  return repo.deactivateMember(id);
}
