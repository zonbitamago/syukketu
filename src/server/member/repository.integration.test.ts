import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  createMember,
  deactivateMember,
  listMembers,
  updateMember,
} from "./repository";

// 団員リポジトリの統合テスト（test-conventions §3: 本物の Prisma/Postgres で検証。モックしない）。
// 実行前提: docker compose up -d ＋ .env.test の syukketu_test にスキーマ適用済み
//           （npm run test:integration が migrate deploy まで面倒を見る）。

// テストごとに作り直すマスタ。Member は Part への FK を持つ（1人1パート・D-05）。
async function seedPart() {
  return db.part.create({ data: { name: "テストパート", sortOrder: 1 } });
}

// 外部キーの依存順に全削除してクリーンな状態から始める。
async function resetDb() {
  await db.attendance.deleteMany();
  await db.member.deleteMany();
  await db.practice.deleteMany();
  await db.part.deleteMany();
}

beforeEach(resetDb);
afterAll(async () => {
  await resetDb();
  await db.$disconnect();
});

describe("member repository（統合）", () => {
  it("createMember したメンバーは listMembers（既定・在団のみ）に出る", async () => {
    const part = await seedPart();

    const created = await createMember({ name: "テスト太郎", partId: part.id });
    expect(created.active).toBe(true); // 新規は在団（@default(true)）

    const rows = await listMembers();
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(created.id);
    expect(rows[0].name).toBe("テスト太郎");
    expect(rows[0].partId).toBe(part.id);
  });

  it("deactivateMember 後は既定一覧から消えるが includeInactive では残る（物理削除しない・INV-5）", async () => {
    const part = await seedPart();
    const member = await createMember({ name: "退団予定", partId: part.id });

    const deactivated = await deactivateMember(member.id);
    expect(deactivated.active).toBe(false); // active=false の update（削除ではない）

    // 既定（在団のみ）には出ない。
    const activeOnly = await listMembers();
    expect(activeOnly).toHaveLength(0);

    // includeInactive:true では過去記録として残る（レコード自体は保持）。
    const all = await listMembers(true);
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(member.id);
    expect(all[0].active).toBe(false);
  });

  it("updateMember で name / partId を変更できる（F-32・部分更新）", async () => {
    const part1 = await seedPart();
    const part2 = await db.part.create({ data: { name: "別パート", sortOrder: 2 } });
    const member = await createMember({ name: "変更前", partId: part1.id });

    // name のみ変更（partId は未指定＝据え置き）。
    const renamed = await updateMember(member.id, { name: "変更後" });
    expect(renamed.name).toBe("変更後");
    expect(renamed.partId).toBe(part1.id); // 未指定フィールドは変わらない

    // partId のみ変更（name は据え置き）。
    const moved = await updateMember(member.id, { partId: part2.id });
    expect(moved.name).toBe("変更後");
    expect(moved.partId).toBe(part2.id);
  });
});
