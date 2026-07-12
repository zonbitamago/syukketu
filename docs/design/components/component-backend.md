# component-backend.md — バックエンド構造（⑩.2）

Next.js（App Router）一体構成における、サーバー側のレイヤーとモジュール構成。入力：ADR-001/003, domain-model.md。

## 1. レイヤー構造（軽量レイヤード）

規模が小さいため Clean Architecture ほど厚くせず、3層の軽量レイヤードにする。

```text
Server Action / Route Handler（入口：バリデーション・呼び出し）
        ↓
Service（ユースケース：出欠upsert・集計・練習CRUD・メンバー/パート管理）
        ↓
Repository（Prisma 経由の永続化）
        ↓
Prisma / Neon Postgres
```

- ドメインの不変条件（INV-1〜5）は Service 層と DB制約の二重で守る。
- 集計（読み取り）は Service の query として分離し、単体テストしやすくする（quality-coverage §2）。

## 2. 機能単位（Vertical Slice）のモジュール構成

集約境界（practice / member / part）に合わせ、機能ごとにまとめる。

```text
src/
├─ server/
│   ├─ practice/      # 練習CRUD、練習別の集計・未回答者
│   │   ├─ actions.ts     # Server Actions（入口）
│   │   ├─ service.ts     # ユースケース
│   │   ├─ repository.ts  # Prisma アクセス
│   │   └─ schema.ts      # 入力バリデーション（zod）
│   ├─ member/        # メンバー登録/編集/退団、自己追加
│   ├─ part/          # パートマスタ登録/並べ替え/無効化
│   └─ attendance/    # 出欠 upsert、個人別取得
│       └─ ...
├─ lib/
│   ├─ db.ts          # PrismaClient シングルトン
│   └─ summary.ts     # 集計ロジック（純関数・単体テスト対象）
└─ ...
```

## 3. 主なユースケース（Service）

| 機能 | ユースケース | 対応要件 |
| --- | --- | --- |
| 出欠 | `upsertAttendance(practiceId, memberId, status, comment?)` | F-02/03/04, INV-1 |
| 集計 | `getPracticeSummary(practiceId)` → パート別 出席/欠席/未定 ＋ 全体計 | F-10/12, AC-03 |
| 個人別 | `getPracticeAttendances(practiceId)` → メンバー×status | F-11 |
| 未回答者 | `getUnansweredMembers(practiceId)` | F-14 |
| 練習 | `createPractice / updatePractice / deletePractice` | F-20/21 |
| 練習一覧 | `listPractices()`（日付順） | F-01 |
| メンバー | `createMember / updateMember / deactivateMember` | F-31/32/33 |
| パート | `createPart / updatePart / reorderParts / deactivatePart` | F-30 |

## 4. 集計ロジックの純関数化（テスト容易性）

`lib/summary.ts` に「回答リスト＋メンバー・パート → 集計結果」の純関数を置く。DBに依存せず単体テストできる（INV-4/5、AC-03/04 を集中的に検証）。

```text
buildSummary(members, parts, attendances) => {
  byPart: [{ partId, name, attend, absent, undecided }],
  total: { attend, absent, undecided },
  unanswered: [memberId...]
}
```

## 5. バリデーション方針

- 入口（actions.ts）で **zod** により型・区分値・必須を検証（security-rules と連動）。
- status は enum に限定（INV-2）。日付・時間の妥当性（開始≤終了）を検証。

## 6. 引き継ぎ

- ⑩.3：Server Actions の各シグネチャ（入力/出力/エラー）を api-contract に記述。
- ⑪：1ユースケース＝1ファイル＋1テスト、集約単位の機能別CLAUDE.md。
