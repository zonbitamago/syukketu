import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { upsertAttendance } from "@/server/attendance/repository";
import { getPracticeMemberStatuses } from "./service";

// 個人別ビュー（F-11）の統合テスト。DB から材料を集めて「パート別グルーピング＋状態決定」へ
// 配線する部分を実データで検証する（状態決定＝行なし undecided は service に一元化）。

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

describe("getPracticeMemberStatuses（統合）", () => {
  it("存在しない練習は null を返す", async () => {
    expect(await getPracticeMemberStatuses("nonexistent")).toBeNull();
  });

  it("在団メンバーがパート別（sortOrder 昇順）にグルーピングされ、回答済みは status・未回答は undecided", async () => {
    const { fl, tp, m1, m2, m3, practice } = await fixture();
    await upsertAttendance({ practiceId: practice.id, memberId: m1.id, status: "attend" });
    await upsertAttendance({ practiceId: practice.id, memberId: m2.id, status: "absent" });
    // m3 は未回答 → 行なしなので undecided（INV-2）。

    const result = (await getPracticeMemberStatuses(practice.id))!;

    // パートは sortOrder 昇順（フルート→トランペット）。空パートなし。
    expect(result.map((p) => p.partName)).toEqual(["フルート", "トランペット"]);
    expect(result.map((p) => p.partId)).toEqual([fl.id, tp.id]);

    const flPart = result.find((p) => p.partId === fl.id)!;
    const tpPart = result.find((p) => p.partId === tp.id)!;

    // フルート：花子=attend, 太郎=absent。
    expect(flPart.members).toEqual([
      { id: m1.id, name: "花子", status: "attend" },
      { id: m2.id, name: "太郎", status: "absent" },
    ]);
    // トランペット：次郎は回答行なし → undecided。退団者は含まない。
    expect(tpPart.members).toEqual([{ id: m3.id, name: "次郎", status: "undecided" }]);
  });

  it("退団者（active=false）は個人別ビューに現れない", async () => {
    const { tp, m3, retired, practice } = await fixture();
    // 退団者が回答していても現れない（INV-5）。
    await upsertAttendance({ practiceId: practice.id, memberId: retired.id, status: "attend" });

    const result = (await getPracticeMemberStatuses(practice.id))!;

    const tpPart = result.find((p) => p.partId === tp.id)!;
    const ids = tpPart.members.map((m) => m.id);
    expect(ids).toEqual([m3.id]);
    expect(ids).not.toContain(retired.id);
  });
});
