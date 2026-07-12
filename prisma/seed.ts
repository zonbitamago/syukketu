import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// パートマスタの初期投入（business-data 2.2 の一般的な吹奏楽編成）。
// ★実際の採用パートは団の編成に依存する業務判断（business-data 2.2 は「推測で確定しない」）。
//   アプリ上で登録・編集できる（F-30）ため、ここはあくまで初期便宜。運用側で調整する前提。
// sortOrder はスコア順（一般的なスコア上→下）。集計・一覧の並びに使う。
const PARTS: { name: string; sortOrder: number }[] = [
  { name: "フルート", sortOrder: 10 },
  { name: "オーボエ", sortOrder: 20 },
  { name: "クラリネット", sortOrder: 30 },
  { name: "ファゴット", sortOrder: 40 },
  { name: "サックス", sortOrder: 50 },
  { name: "トランペット", sortOrder: 60 },
  { name: "ホルン", sortOrder: 70 },
  { name: "トロンボーン", sortOrder: 80 },
  { name: "ユーフォニアム", sortOrder: 90 },
  { name: "チューバ", sortOrder: 100 },
  { name: "パーカッション", sortOrder: 110 },
  { name: "コントラバス", sortOrder: 120 },
];

async function main() {
  // 既にパートがあれば投入しない（再実行しても重複させない）。
  const existing = await db.part.count();
  if (existing > 0) {
    console.log(`パートが既に ${existing} 件あるため seed をスキップしました。`);
    return;
  }

  await db.part.createMany({ data: PARTS });
  console.log(`パートを ${PARTS.length} 件投入しました。`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
