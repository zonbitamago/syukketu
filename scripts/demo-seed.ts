// 動作確認用のデモデータ投入（開発DB向け・使い捨て）。本番では使わない。
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  // パートは seed 済み前提。無ければ最小限だけ作る。
  let parts = await db.part.findMany({ orderBy: { sortOrder: "asc" } });
  if (parts.length === 0) {
    await db.part.createMany({
      data: [
        { name: "フルート", sortOrder: 10 },
        { name: "クラリネット", sortOrder: 30 },
        { name: "トランペット", sortOrder: 60 },
      ],
    });
    parts = await db.part.findMany({ orderBy: { sortOrder: "asc" } });
  }
  const fl = parts.find((p) => p.name === "フルート") ?? parts[0];
  const cl = parts.find((p) => p.name === "クラリネット") ?? parts[1] ?? parts[0];
  const tp = parts.find((p) => p.name === "トランペット") ?? parts[2] ?? parts[0];

  // メンバー（同名パートに複数、退団者も1人）。
  const mkMember = (name: string, partId: string, active = true) =>
    db.member.create({ data: { name, partId, active } });
  const [f1, f2, f3, c1, c2, t1] = await Promise.all([
    mkMember("田中 花子", fl.id),
    mkMember("鈴木 太郎", fl.id),
    mkMember("佐藤 みき", fl.id),
    mkMember("高橋 純", cl.id),
    mkMember("伊藤 剛", cl.id),
    mkMember("山本 蓮", tp.id),
  ]);
  await mkMember("退団 済", tp.id, false);

  // 練習を2件。
  const practice = await db.practice.create({
    data: {
      date: new Date("2026-07-20"),
      startTime: new Date("1970-01-01T13:00:00Z"),
      endTime: new Date("1970-01-01T17:00:00Z"),
      place: "市民会館 大ホール",
      note: "本番前の通し練習",
    },
  });
  await db.practice.create({
    data: {
      date: new Date("2026-07-27"),
      startTime: new Date("1970-01-01T18:30:00Z"),
      endTime: new Date("1970-01-01T21:00:00Z"),
      place: "第2練習室",
    },
  });

  // 出欠（混在。一部未回答のまま）。
  const upsert = (memberId: string, status: "attend" | "absent" | "undecided") =>
    db.attendance.upsert({
      where: { practiceId_memberId: { practiceId: practice.id, memberId } },
      create: { practiceId: practice.id, memberId, status },
      update: { status },
    });
  await Promise.all([
    upsert(f1.id, "attend"),
    upsert(f2.id, "attend"),
    upsert(f3.id, "absent"),
    upsert(c1.id, "attend"),
    upsert(c2.id, "undecided"),
    // t1（山本）は未回答のまま → undecided 扱い
  ]);

  console.log(`demo data ready. practice1 id = ${practice.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
