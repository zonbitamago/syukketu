# container-overview.md — アーキテクチャ設計（構造・⑧）

⑦で確定した境界の「内側」を、デプロイ単位（Container）レベルで設計する。技術選定は ADR-001〜004 に記録。

## 1. Container 図

```mermaid
flowchart TB
  subgraph client["利用者のスマホ／PC（ブラウザ）"]
    browser["Web ブラウザ<br/>（レスポンシブ・スマホ縦表示）"]
  end

  subgraph vercel["Vercel（無料 Hobby）"]
    app["Next.js アプリ<br/>App Router / React Server Components<br/>・画面描画（SSR/RSC）<br/>・出欠/練習/メンバーの操作 API（Route Handlers / Server Actions）"]
  end

  subgraph neon["Neon（無料 Serverless Postgres）"]
    db[("Postgres<br/>メンバー・パート・練習・出欠回答")]
  end

  browser -->|HTTPS| app
  app -->|SQL（Prisma 経由）| db

  classDef sys fill:#2b6,stroke:#164,color:#fff;
  class app sys;
```

## 2. 各 Container の役割・技術

| Container | 役割 | 技術 | 根拠 |
| --- | --- | --- | --- |
| Next.js アプリ | 画面描画＋データ操作を1つに統合（フロント/バック一体） | Next.js（App Router）+ TypeScript + React | ADR-001 |
| ホスティング | 常時稼働・スリープなし・サーバー管理不要 | Vercel（無料 Hobby） | ADR-002 |
| データベース | 出欠等の永続化。アクセスで自動起動、手動復帰不要 | Neon（Serverless Postgres 無料） | ADR-002 |
| データアクセス | 型安全なスキーマ管理・マイグレーション | Prisma（ORM） | ADR-003 |

## 3. なぜ「フロント/バック一体」か（SPA分離しない）

- 外部連携がほぼなく（⑦）、API を独立公開する要件がない。
- 1つのデプロイ単位に収める方が **放置運用に強い**（管理対象が1つ）。
- Next.js の Server Actions / Route Handlers で画面とデータ操作を同居でき、AI実装もシンプル。

→ 詳細は ADR-001。

## 4. アクセス制御の方針（重要・要確認）

ログインなし方針（D-01）は「**団内メンバーの本人識別をしない**」という意味だが、公開URLのWebアプリは放置すると**世界中の誰でも書き込める**状態になり、いたずらのリスクがある。本人識別はしないまま、**団全体の最小ガード**だけ設ける。

- 採用（ADR-004）：**推測されにくい長いランダムURL**のみ。追加入力なし（手軽さ最優先）。URLは団内（LINE等）でのみ共有する運用でリスクを抑える。
- 残存リスク：URL漏洩時は誰でも閲覧・編集可能。被害が出たら団共有パスコード導入に切替（risk-register R-01）。

## 5. データ保全（N-04 対応）

- Neon はマネージドDBで、無料枠でも一定期間の **Point-in-Time Restore / 履歴** を持つ（喪失リスクは自前SQLiteより低い）。
- 追加で、月1回程度の手動エクスポート手順を運用メモとして残す（放置前提だが保険）。詳細な RPO は ⑨ で確定。

## 6. 後続への引き継ぎ

- ⑨へ：性能目標（応答1〜2秒台）、データ保全（RPO）、テスト戦略。Neon のコールドスタート（休止→復帰の初回遅延）を許容範囲として明記。
- ⑩へ：ドメインモデル（メンバー/パート/練習/出欠回答）、画面構成（Page/Feature/UI）、Server Actions のIF。
- ⑪へ：採用エージェント（Claude Code 主体）に応じた AGENTS.md/CLAUDE.md 配置。
