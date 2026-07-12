import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { createPart, deactivatePart, listParts, reorderParts, updatePart } from "./repository";

// パートリポジトリの統合テスト（test-conventions §3: 本物の Prisma/Postgres で INV-3 を検証。モックしない）。
// 実行前提: docker compose up -d ＋ .env.test の syukketu_test にスキーマ適用済み
//           （npm run test:integration が migrate deploy まで面倒を見る）。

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

describe("part repository（統合）", () => {
  it("createPart は sortOrder 省略時、末尾（既存最大 + 10）に付く", async () => {
    // service 側で「最大 + 10」を確定してから createPart を呼ぶ想定を、repository の getMaxSortOrder で再現する。
    await createPart({ name: "フルート", sortOrder: 10 });
    await createPart({ name: "クラリネット", sortOrder: 30 });

    const { getMaxSortOrder } = await import("./repository");
    const max = await getMaxSortOrder();
    expect(max).toBe(30);

    const created = await createPart({ name: "サックス", sortOrder: (max ?? 0) + 10 });
    expect(created.sortOrder).toBe(40); // 既存最大 30 + 10 = 末尾

    const parts = await listParts();
    expect(parts.map((p) => p.name)).toEqual(["フルート", "クラリネット", "サックス"]);
  });

  it("パートが 0 件のとき getMaxSortOrder は null（末尾追加は 10 から開始できる）", async () => {
    const { getMaxSortOrder } = await import("./repository");
    expect(await getMaxSortOrder()).toBeNull();
  });

  it("updatePart で active=false にしても物理削除されず、includeInactive:true の list に残る", async () => {
    const part = await createPart({ name: "オーボエ", sortOrder: 10 });

    await updatePart(part.id, { active: false });

    // 既定（active のみ）の一覧からは消える。
    const activeOnly = await listParts();
    expect(activeOnly.map((p) => p.id)).not.toContain(part.id);

    // includeInactive で無効パートも取得でき、行自体は残っている（物理削除していない・INV-3）。
    const all = await listParts(true);
    const found = all.find((p) => p.id === part.id);
    expect(found).toBeDefined();
    expect(found?.active).toBe(false);
  });

  it("updatePart は name のみ / active のみの部分更新ができる", async () => {
    const part = await createPart({ name: "旧名", sortOrder: 10 });

    const renamed = await updatePart(part.id, { name: "新名" });
    expect(renamed.name).toBe("新名");
    expect(renamed.active).toBe(true); // active は据え置き

    const deactivated = await updatePart(part.id, { active: false });
    expect(deactivated.name).toBe("新名"); // name は据え置き
    expect(deactivated.active).toBe(false);
  });

  it("deactivatePart は物理削除せず active=false にする（INV-3）", async () => {
    const part = await createPart({ name: "ホルン", sortOrder: 10 });

    await deactivatePart(part.id);

    const all = await listParts(true);
    const found = all.find((p) => p.id === part.id);
    expect(found?.active).toBe(false);
  });

  it("reorderParts で orderedIds の順に sortOrder が振り直され、listParts の並びが変わる", async () => {
    const flute = await createPart({ name: "フルート", sortOrder: 10 });
    const clarinet = await createPart({ name: "クラリネット", sortOrder: 20 });
    const sax = await createPart({ name: "サックス", sortOrder: 30 });

    // 逆順に並べ替える。
    await reorderParts([sax.id, clarinet.id, flute.id]);

    const parts = await listParts();
    expect(parts.map((p) => p.name)).toEqual(["サックス", "クラリネット", "フルート"]);
    expect(parts.map((p) => p.sortOrder)).toEqual([10, 20, 30]); // 10 刻みで振り直し
  });

  it("reorderParts は $transaction。存在しない id を含むと全体が失敗し、順序は元のまま", async () => {
    const flute = await createPart({ name: "フルート", sortOrder: 10 });
    const clarinet = await createPart({ name: "クラリネット", sortOrder: 20 });

    // 途中に存在しない id を混ぜると transaction 全体が失敗する（原子性）。
    await expect(reorderParts([clarinet.id, "nonexistent", flute.id])).rejects.toThrow();

    // 失敗しても sortOrder は書き換わっていない（中途半端に壊れない）。
    const parts = await listParts();
    expect(parts.map((p) => p.name)).toEqual(["フルート", "クラリネット"]);
    expect(parts.map((p) => p.sortOrder)).toEqual([10, 20]);
  });
});
