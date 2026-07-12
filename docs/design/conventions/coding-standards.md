# coding-standards.md — コーディング規約（機械で拾えない部分のみ）

Formatter/Linter（Prettier/ESLint）で機械的に拾える整形・未使用等は CI に任せ、ここには**判断が要る規約**だけを書く。

## 1. 構造
- バックエンドは集約単位（practice/member/part/attendance）で `src/server/{機能}/` にまとめる（component-backend §2）。
- フロントは Page / Feature / UI の3階層（component-frontend §3）。UI原子はドメイン知識を持たせない。
- 集計など純粋ロジックは `src/lib/` に純関数で置き、DB・Reactに依存させない（テスト容易性）。

## 2. 命名・区分値
- 出欠区分は enum `attend / absent / undecided` を唯一の真とする（business-data 2.1）。文字列リテラルを散らさない。
- パートは `id`（コード）と `name`（表示名）を分離。表示順は `sortOrder`。

## 3. データ整合
- Attendance の書き込みは必ず upsert（practiceId×memberId、INV-1）。個別 insert/update を直書きしない。
- Part / Member は物理削除せず `active=false`（INV-3/5）。履歴集計を壊さない。
- 集計は `src/lib/summary.ts` の純関数経由。画面側で個別に数え直さない（定義の二重化を防ぐ）。

## 4. 設計判断の尊重
- ADR に反する変更をしない（例：認証追加、DB変更、外部API化）。必要ならまず ADR を追加提案する。
- 新規ライブラリの追加は最小限。追加時は理由と代替案を PR に書く。

## 5. コメント
- 「なぜそうするか（不変条件・業務ルール）」を書く。何をしているかの逐語コメントは避ける。
