import { db } from "@/lib/db";

// 団員の読み取り（component-backend §2）。CRUD は別途 member 集約で実装予定。

/// 在団メンバー（active=true）のみ。集計・未回答一覧の対象（INV-5）。
export function listActiveMembers() {
  return db.member.findMany({ where: { active: true } });
}

/// メンバー一覧。既定は在団のみ、includeInactive で退団者も含む（api-contract listMembers）。
export function listMembers(includeInactive = false) {
  return db.member.findMany({
    where: includeInactive ? undefined : { active: true },
    orderBy: { createdAt: "asc" },
  });
}

/// メンバー追加（F-31）。active は既定 true（新規は在団）。
export function createMember(fields: { name: string; partId: string }) {
  return db.member.create({ data: fields });
}

/// メンバー編集（F-32）。未指定（undefined）のフィールドは Prisma が更新対象から外す＝部分更新。
export function updateMember(id: string, fields: { name?: string; partId?: string }) {
  return db.member.update({ where: { id }, data: fields });
}

// 退団（F-33）。物理削除せず active=false に更新して過去の出欠記録を保持する（INV-5）。
export function deactivateMember(id: string) {
  return db.member.update({ where: { id }, data: { active: false } });
}
