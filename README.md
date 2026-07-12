# 出欠くん

吹奏楽団 練習出欠管理アプリ。**スマホで横スクロールせず縦に**、パート別の参加人数と個人別の出欠を一目で見せることを核とする。設計は `docs/`（要件は `docs/requirements/`、設計は `docs/design/`）を参照。

## 技術スタック

Next.js（App Router, TypeScript）一体構成 / Prisma / Postgres。本番は Vercel + Neon（ADR-002）。ローカル開発は Docker Compose の Postgres を使う。

## セットアップ（ローカル開発）

前提: Node.js、Docker Desktop。

```bash
# 1. 依存インストール
npm install

# 2. 環境変数（ローカル既定でそのまま動く）
cp .env.example .env   # 中身はローカル Docker の接続先。Neon を使う場合はここを差し替える

# 3. ローカル DB（開発用 syukketu / テスト用 syukketu_test）を起動
docker compose up -d

# 4. スキーマ適用 ＋ パートマスタ投入
npm run db:migrate     # prisma migrate dev
npm run db:seed        # 一般的な吹奏楽パートを投入（★実編成に合わせ調整。F-30 でアプリ上でも編集可）

# 5. 開発サーバ
npm run dev
```

停止は `docker compose down`（データも消すなら `-v`）。

## テスト

```bash
npm run test:unit         # 集計などの純関数（DB不要・高速）
npm run test:integration  # 実 Postgres での統合テスト（テスト用DBに migrate deploy してから実行）
npm test                  # 全部
npm run typecheck         # tsc --noEmit
```

- 集計純関数 `src/lib/summary.ts` はテスト規約 §2 の必須ケースを網羅（本アプリ価値の核）。
- 統合テストは `syukketu_test` DB を使い Prisma をモックしない（本物のユニーク制約 INV-1 を検証、test-conventions §3）。

## 運用上の注意（セキュリティ）

- 個人ログインはしない（手軽さ最優先・ADR-004）。団外からの遮断は **推測されにくい URL** のみに依存する。
- **アプリの URL を SNS 等の公開の場に貼らない**。共有は LINE 等の団内チャネルに限る（security-rules §2 / risk-register R-01）。
- URL 漏洩による被害が出た場合は、団共有パスコード導入への切り替えを検討する（risk-register R-01）。

## 実装状況（2026-07-12 時点）

- ✅ ドメインスキーマ（Prisma）・集計純関数（`lib/summary`）
- ✅ Server 層 全集約: attendance（出欠 upsert）/ practice（CRUD・集計・個人別 F-11）/ member（CRUD・退団）/ part（CRUD・並べ替え）
- ✅ フロント: ホーム（練習一覧＋各練習の全体状況バッジ・未回答強調 F-01a）/ 自分の出欠 一括入力（`/my`・全練習を1画面・即保存 F-02a）/ 練習詳細（出欠入力＋パート別/個人別/未回答タブ）/ 管理3ページ。スマホ縦・横スクロール禁止（`overflow-x:hidden` + 最大幅480px）、出欠は色バッジ、出欠ボタンは `useOptimistic` で即時反映＋失敗ロールバック
- ✅ 検証: typecheck / `next build` / 単体・統合テスト（実DB）30件、実アプリで集計描画とホーム一覧を確認済み
- 🔜 E2E（Playwright 主要動線）、コンポーネントのスナップショット、実機でのスマホ表示レビュー（人間判断）

デモデータ投入: `npx tsx scripts/demo-seed.ts`（開発DB向け・使い捨て）
