import { describe, expect, it } from "vitest";
import {
  buildSummary,
  type SummaryAttendance,
  type SummaryMember,
  type SummaryPart,
} from "./summary";

// テスト規約 §2 の必須ケースを網羅する（集計＝本アプリの価値の核）。
// テスト名は「条件 → 期待」を日本語で（test-conventions §4）。

// 共通のマスタ。sortOrder はあえて宣言順とズラし、並びが sortOrder で決まることも確認する。
const parts: SummaryPart[] = [
  { id: "tp", name: "トランペット", sortOrder: 20 },
  { id: "fl", name: "フルート", sortOrder: 10 },
  { id: "perc", name: "パーカッション", sortOrder: 30 }, // メンバー0人パート
];

const members: SummaryMember[] = [
  { id: "m1", partId: "fl", active: true },
  { id: "m2", partId: "fl", active: true },
  { id: "m3", partId: "tp", active: true },
  { id: "m4", partId: "tp", active: false }, // 退団者（INV-5 で除外）
];

describe("buildSummary", () => {
  it("byPart は sortOrder 昇順で、メンバー0人パートも0件で並ぶ", () => {
    const summary = buildSummary(members, parts, []);
    expect(summary.byPart.map((p) => p.partId)).toEqual(["fl", "tp", "perc"]);
    expect(summary.byPart[2]).toEqual({
      partId: "perc",
      name: "パーカッション",
      attend: 0,
      absent: 0,
      undecided: 0,
    });
  });

  // テーブルドリブン：入力（回答）→ 期待（total / 各パート / 未回答）を1行ずつ検証。
  const cases: {
    name: string;
    attendances: SummaryAttendance[];
    total: { attend: number; absent: number; undecided: number };
    byPart: Record<string, { attend: number; absent: number; undecided: number }>;
    unanswered: string[];
  }[] = [
    {
      name: "全員未回答（行なし）→ 在団3人が全員 undecided に計上（INV-2）",
      attendances: [],
      total: { attend: 0, absent: 0, undecided: 3 },
      byPart: {
        fl: { attend: 0, absent: 0, undecided: 2 },
        tp: { attend: 0, absent: 0, undecided: 1 },
        perc: { attend: 0, absent: 0, undecided: 0 },
      },
      unanswered: ["m1", "m2", "m3"],
    },
    {
      name: "出席/欠席/未定が混在 → パート別合計と全体合計が一致（INV-4）",
      attendances: [
        { memberId: "m1", status: "attend" },
        { memberId: "m2", status: "absent" },
        // m3 は行なし → undecided
      ],
      total: { attend: 1, absent: 1, undecided: 1 },
      byPart: {
        fl: { attend: 1, absent: 1, undecided: 0 },
        tp: { attend: 0, absent: 0, undecided: 1 },
        perc: { attend: 0, absent: 0, undecided: 0 },
      },
      unanswered: ["m3"],
    },
    {
      name: "退団者の回答は除外される（INV-5）",
      attendances: [
        { memberId: "m3", status: "attend" },
        { memberId: "m4", status: "attend" }, // 退団者 → 集計に入らない
      ],
      total: { attend: 1, absent: 0, undecided: 2 },
      byPart: {
        fl: { attend: 0, absent: 0, undecided: 2 },
        tp: { attend: 1, absent: 0, undecided: 0 },
        perc: { attend: 0, absent: 0, undecided: 0 },
      },
      unanswered: ["m1", "m2"], // m4 は退団者なので未回答一覧にも出ない
    },
    {
      name: "未回答一覧＝undecided ＋ 行なし の在団メンバー（F-14）",
      attendances: [
        { memberId: "m1", status: "attend" },
        { memberId: "m2", status: "undecided" }, // 明示的 undecided も未回答扱い
        // m3 は行なし → undecided
      ],
      total: { attend: 1, absent: 0, undecided: 2 },
      byPart: {
        fl: { attend: 1, absent: 0, undecided: 1 },
        tp: { attend: 0, absent: 0, undecided: 1 },
        perc: { attend: 0, absent: 0, undecided: 0 },
      },
      unanswered: ["m2", "m3"],
    },
  ];

  it.each(cases)("$name", ({ attendances, total, byPart, unanswered }) => {
    const summary = buildSummary(members, parts, attendances);

    expect(summary.total).toEqual(total);
    expect(summary.unanswered).toEqual(unanswered);

    // パート別が期待どおり、かつ byPart の合計＝total（二重計上なし・漏れなし INV-4）。
    const sum = { attend: 0, absent: 0, undecided: 0 };
    for (const p of summary.byPart) {
      expect({ attend: p.attend, absent: p.absent, undecided: p.undecided }).toEqual(
        byPart[p.partId],
      );
      sum.attend += p.attend;
      sum.absent += p.absent;
      sum.undecided += p.undecided;
    }
    expect(sum).toEqual(total);
  });

  it("所属パートが parts に無いメンバーがいたら明示的に失敗する（INV-3・サイレント失敗禁止）", () => {
    const orphan: SummaryMember[] = [{ id: "x", partId: "unknown", active: true }];
    expect(() => buildSummary(orphan, parts, [])).toThrow(/INV-3/);
  });
});
