import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { listAttendancesByPractice, upsertAttendance } from "./repository";

// 出欠リポジトリの統合テスト（test-conventions §3: 本物の Prisma/Postgres で INV-1 を検証。モックしない）。
// 実行前提: docker compose up -d ＋ .env.test の syukketu_test にスキーマ適用済み
//           （npm run test:integration が migrate deploy まで面倒を見る）。

// 各テスト用のマスタ。テストごとに作り直す。
async function seedFixture() {
  const part = await db.part.create({
    data: { name: "テストパート", sortOrder: 1 },
  });
  const member = await db.member.create({
    data: { name: "テスト太郎", partId: part.id },
  });
  const practice = await db.practice.create({
    data: {
      date: new Date("2026-08-01"),
      startTime: new Date("1970-01-01T19:00:00Z"),
      endTime: new Date("1970-01-01T21:00:00Z"),
      place: "市民ホール",
    },
  });
  return { part, member, practice };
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

describe("attendance repository（統合）", () => {
  it("upsert は同一 practice×member で2回呼んでも1行のまま更新される（INV-1）", async () => {
    const { member, practice } = await seedFixture();

    await upsertAttendance({
      practiceId: practice.id,
      memberId: member.id,
      status: "undecided",
    });
    await upsertAttendance({
      practiceId: practice.id,
      memberId: member.id,
      status: "attend",
      comment: "行きます",
    });

    const rows = await listAttendancesByPractice(practice.id);
    expect(rows).toHaveLength(1); // 重複行を作らない＝複合ユニークが効いている
    expect(rows[0].status).toBe("attend");
    expect(rows[0].comment).toBe("行きます");
  });

  it("複合ユニーク制約が DB レベルで存在する（直接 create で重複させると失敗する）", async () => {
    const { member, practice } = await seedFixture();
    await db.attendance.create({
      data: { practiceId: practice.id, memberId: member.id, status: "attend" },
    });

    // upsert を経由しない直接 create での二重登録は DB 制約で弾かれる（INV-1 の二重ガード）。
    await expect(
      db.attendance.create({
        data: { practiceId: practice.id, memberId: member.id, status: "absent" },
      }),
    ).rejects.toThrow();
  });

  it("listAttendancesByPractice は対象練習の回答だけを返す", async () => {
    const { part, member, practice } = await seedFixture();
    const otherPractice = await db.practice.create({
      data: {
        date: new Date("2026-08-08"),
        startTime: new Date("1970-01-01T19:00:00Z"),
        endTime: new Date("1970-01-01T21:00:00Z"),
        place: "別会場",
      },
    });
    const member2 = await db.member.create({
      data: { name: "テスト花子", partId: part.id },
    });

    await upsertAttendance({ practiceId: practice.id, memberId: member.id, status: "attend" });
    await upsertAttendance({
      practiceId: otherPractice.id,
      memberId: member2.id,
      status: "absent",
    });

    const rows = await listAttendancesByPractice(practice.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].memberId).toBe(member.id);
  });
});
