import { describe, expect, it } from "vitest";
import { createPracticeInput } from "./schema";

// 入力バリデーションの単体テスト（DB不要）。開始≤終了・形式チェックの要点だけ押さえる。

const base = {
  date: "2026-08-01",
  startTime: "19:00",
  endTime: "21:00",
  place: "市民ホール",
};

describe("createPracticeInput", () => {
  it("正常な入力は通る", () => {
    expect(createPracticeInput.safeParse(base).success).toBe(true);
  });

  it("開始＝終了は許容する（境界）", () => {
    expect(createPracticeInput.safeParse({ ...base, endTime: "19:00" }).success).toBe(true);
  });

  it("開始が終了より後なら endTime にエラー", () => {
    const r = createPracticeInput.safeParse({ ...base, startTime: "21:00", endTime: "19:00" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.flatten().fieldErrors.endTime).toBeTruthy();
    }
  });

  it("時刻・日付の形式不正を弾く", () => {
    expect(createPracticeInput.safeParse({ ...base, startTime: "9時" }).success).toBe(false);
    expect(createPracticeInput.safeParse({ ...base, date: "2026/08/01" }).success).toBe(false);
  });

  it("場所が空なら弾く", () => {
    expect(createPracticeInput.safeParse({ ...base, place: "" }).success).toBe(false);
  });
});
