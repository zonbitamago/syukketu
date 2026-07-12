import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  listAttendancesByMember,
  listAttendancesByPractices,
  upsertAttendance,
} from "./repository";

// 一括入力・一覧集計で使うバッチ取得の統合テスト（test-conventions §3）。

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

async function fixture() {
  const part = await db.part.create({ data: { name: "P", sortOrder: 1 } });
  const member = await db.member.create({ data: { name: "本人", partId: part.id } });
  const other = await db.member.create({ data: { name: "他人", partId: part.id } });
  const mk = (place: string) =>
    db.practice.create({
      data: {
        date: new Date("2026-08-01"),
        startTime: new Date("1970-01-01T19:00:00Z"),
        endTime: new Date("1970-01-01T21:00:00Z"),
        place,
      },
    });
  const p1 = await mk("1");
  const p2 = await mk("2");
  return { member, other, p1, p2 };
}

describe("attendance バッチ取得（統合）", () => {
  it("listAttendancesByMember は対象メンバーの回答だけを全練習ぶん返す", async () => {
    const { member, other, p1, p2 } = await fixture();
    await upsertAttendance({ practiceId: p1.id, memberId: member.id, status: "attend" });
    await upsertAttendance({ practiceId: p2.id, memberId: member.id, status: "absent" });
    await upsertAttendance({ practiceId: p1.id, memberId: other.id, status: "attend" });

    const rows = await listAttendancesByMember(member.id);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.memberId === member.id)).toBe(true);
    expect(new Set(rows.map((r) => r.practiceId))).toEqual(new Set([p1.id, p2.id]));
  });

  it("listAttendancesByPractices は空配列を渡すと空を返す（in:[] で該当なし）", async () => {
    expect(await listAttendancesByPractices([])).toEqual([]);
  });

  it("listAttendancesByPractices は指定した練習群の回答をまとめて返す", async () => {
    const { member, other, p1, p2 } = await fixture();
    await upsertAttendance({ practiceId: p1.id, memberId: member.id, status: "attend" });
    await upsertAttendance({ practiceId: p2.id, memberId: other.id, status: "absent" });

    const rows = await listAttendancesByPractices([p1.id, p2.id]);
    expect(rows).toHaveLength(2);
  });
});
