# AGENTS.md — AIへの行動ルール

吹奏楽団 練習出欠管理アプリ（出欠くん）。AIエージェントはこのファイルを常に参照して実装する。

## 0. まず読むもの
- 何を作るか：`docs/requirements/`（intent / requirements / acceptance / business-data / decisions）
- どう作るか：`docs/design/`（architecture / quality / components / api-contract / conventions / adr）
- 設計判断（技術）：`docs/design/adr/`、業務判断：`docs/requirements/decisions.md`

## 1. メタルール
1. 過信防止 — 不明点は推測で確定せず質問する。
2. 網羅性優先 — 1案でなく選択肢とトレードオフを出す。
3. 構造化出力 — 成果物の形式に沿う。
4. 理由の明示 — 提案に根拠と代替案を添える。
5. 「やらない」も提案 — Won't 判定も出す。
6. 業務と技術の翻訳 — 技術用語に業務語訳を添える。

## 2. このプロジェクトの核（外さない）
- 価値：**パート別の参加人数**と**個人別の出欠**を、**スマホで横スクロールせず縦に**一目で見せる（N-01b）。単なる出欠ツールではなく、伝助の見にくさを解消する乗り換え先。
- 手軽さ最優先：ログインなし（名前を選ぶだけ D-01）、権限区別なし（D-02）、締め切りなし（D-04）。
- 出欠は3区分：`attend / absent / undecided`（初期＝undecided）。
- 1人1パート（D-05）。パート・メンバーは物理削除せず active=false。

## 3. 技術スタック（ADR準拠・勝手に変えない）
- Next.js（App Router, TypeScript）一体構成（ADR-001）
- ホスティング Vercel / DB Neon Postgres（ADR-002）
- Prisma（ADR-003）
- 認証なし＋推測困難URL（ADR-004）
- 変更したい場合はまず ADR を追加提案する（既存ADRに反する実装をしない）。

## 4. 実装の約束（機械で拾えない判断）
- 集計は `src/lib/summary.ts` の純関数に集約（画面で数え直さない）。
- 出欠書き込みは upsert（practiceId×memberId, INV-1）。
- 入口で zod バリデーション。サイレント失敗を作らない（保存失敗はユーザーに明示＋楽観更新をロールバック）。
- 1ユースケース＝1ファイル＋1テスト、1コンポーネント＝1責務。
- 新規ライブラリ追加は最小限、理由を添える。
- 詳細：`docs/design/conventions/`（coding / test / security）。

## 5. 迷ったら
推測で進めず、選択肢を添えて確認する。特に「認証を足す」「区分値を増やす」「締め切りを付ける」等は決定（decisions.md）に反するので勝手にやらない。
