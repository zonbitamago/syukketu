import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { upsertAttendance } from "@/server/attendance/repository";
import { getPracticeSummary } from "./service";

// 練習サービスの統合テスト（test-conventions §3）。純関数 buildSummary は単体済みなので、
// ここでは「DB から材料を集めて集計へ配線する部分」が実データで正しいことを検証する。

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

// フルート2人・トランペット1人（退団者1人含む）＋練習1件を用意する。
async function fixture() {
  const fl = await db.part.create({ data: { name: "フルート", sortOrder: 10 } });
  const tp = await db.part.create({ data: { name: "トランペット", sortOrder: 20 } });
  const m1 = await db.member.create({ data: { name: "花子", partId: fl.id } });
  const m2 = await db.member.create({ data: { name: "太郎", partId: fl.id } });
  const m3 = await db.member.create({ data: { name: "次郎", partId: tp.id } });
  const retired = await db.member.create({
    data: { name: "元団員", partId: tp.id, active: false },
  });
  const practice = await db.practice.create({
    data: {
      date: new Date("2026-08-01"),
      startTime: new Date("1970-01-01T19:00:00Z"),
      endTime: new Date("1970-01-01T21:00:00Z"),
      place: "市民ホール",
    },
  });
  return { fl, tp, m1, m2, m3, retired, practice };
}

describe("getPracticeSummary（統合）", () => {
  it("存在しない練習は null を返す", async () => {
    expect(await getPracticeSummary("nonexistent")).toBeNull();
  });

  it("回答なしなら在団3人が全員 undecided（退団者は対象外・INV-5）", async () => {
    const { practice } = await fixture();
    const summary = await getPracticeSummary(practice.id);
    expect(summary).not.toBeNull();
    expect(summary!.total).toEqual({ attend: 0, absent: 0, undecided: 3 });
    expect(summary!.unanswered).toHaveLength(3);
    expect(summary!.byPart.map((p) => p.name)).toEqual(["フルート", "トランペット"]);
  });

  it("混在した回答でパート別と全体合計が一致し、退団者の回答は無視される", async () => {
    const { m1, m2, m3, retired, practice } = await fixture();
    await upsertAttendance({ practiceId: practice.id, memberId: m1.id, status: "attend" });
    await upsertAttendance({ practiceId: practice.id, memberId: m2.id, status: "absent" });
    // m3 は未回答 → undecided。退団者 retired が attend でも集計に入らない。
    await upsertAttendance({ practiceId: practice.id, memberId: retired.id, status: "attend" });

    const summary = (await getPracticeSummary(practice.id))!;

    expect(summary.total).toEqual({ attend: 1, absent: 1, undecided: 1 });

    const fl = summary.byPart.find((p) => p.name === "フルート")!;
    const tp = summary.byPart.find((p) => p.name === "トランペット")!;
    expect(fl).toMatchObject({ attend: 1, absent: 1, undecided: 0 });
    expect(tp).toMatchObject({ attend: 0, absent: 0, undecided: 1 });

    // byPart 合計 ＝ total（二重計上・漏れなし INV-4）。
    const sum = summary.byPart.reduce(
      (a, p) => ({
        attend: a.attend + p.attend,
        absent: a.absent + p.absent,
        undecided: a.undecided + p.undecided,
      }),
      { attend: 0, absent: 0, undecided: 0 },
    );
    expect(sum).toEqual(summary.total);

    // 未回答一覧は在団の m3 のみ（退団者は含まない）。
    expect(summary.unanswered).toEqual([m3.id]);
  });
});
