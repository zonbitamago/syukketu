import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { upsertAttendance } from "@/server/attendance/repository";
import { listPracticeSummaries } from "./service";

// listPracticeSummaries（ホーム一覧の全体状況）の統合テスト（test-conventions §3）。
// 各練習の total と未回答数が buildSummary と一致し、退団者が除外されることを確認する。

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

describe("listPracticeSummaries（統合）", () => {
  it("練習が無ければ空配列", async () => {
    expect(await listPracticeSummaries()).toEqual([]);
  });

  it("練習ごとに出席/欠席/未定と未回答数を返し、退団者は除外する", async () => {
    const fl = await db.part.create({ data: { name: "フルート", sortOrder: 10 } });
    const m1 = await db.member.create({ data: { name: "花子", partId: fl.id } });
    const m2 = await db.member.create({ data: { name: "太郎", partId: fl.id } });
    await db.member.create({ data: { name: "元団員", partId: fl.id, active: false } });

    const p1 = await db.practice.create({
      data: {
        date: new Date("2026-08-01"),
        startTime: new Date("1970-01-01T19:00:00Z"),
        endTime: new Date("1970-01-01T21:00:00Z"),
        place: "A",
      },
    });
    const p2 = await db.practice.create({
      data: {
        date: new Date("2026-08-08"),
        startTime: new Date("1970-01-01T19:00:00Z"),
        endTime: new Date("1970-01-01T21:00:00Z"),
        place: "B",
      },
    });

    // p1: m1=attend, m2 未回答(undecided)。p2: 回答なし → 全員 undecided。
    await upsertAttendance({ practiceId: p1.id, memberId: m1.id, status: "attend" });

    const rows = await listPracticeSummaries();
    expect(rows.map((r) => r.practice.id)).toEqual([p1.id, p2.id]); // 日付昇順

    const r1 = rows.find((r) => r.practice.id === p1.id)!;
    expect(r1.total).toEqual({ attend: 1, absent: 0, undecided: 1 }); // 退団者は数えない
    expect(r1.unansweredCount).toBe(1);
    expect(r1.rosterCount).toBe(2);

    const r2 = rows.find((r) => r.practice.id === p2.id)!;
    expect(r2.total).toEqual({ attend: 0, absent: 0, undecided: 2 });
    expect(r2.unansweredCount).toBe(2);
  });
});
