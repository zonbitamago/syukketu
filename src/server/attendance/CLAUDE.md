# src/server/attendance — 機能別補足（出欠）

出欠回答（Attendance）の集約。本アプリの価値の核＝集計の正しさがここに集中する。

## 不変条件（domain-model INV）
- INV-1：(practiceId, memberId) で一意。書き込みは必ず **upsert**。個別 insert/update を直書きしない。
- INV-2：status は `attend / absent / undecided` のみ。未回答（行なし）は集計上 undecided 扱い。
- INV-4：パート別集計＝所属 active メンバーの status 別合計。1人1パートなので二重計上なし。
- INV-5：退団者（Member.active=false）は集計・未回答一覧から除外。過去記録は保持。

## 実装の要点
- 集計は自前で数えず `src/lib/summary.ts` の `buildSummary(members, parts, attendances)` を使う。
- 出欠変更UIは楽観的更新→サーバー保存失敗時はロールバック（サイレント失敗禁止）。
- 締め切りチェックは入れない（D-04：いつでも変更可）。

## テスト（必須ケース）
`docs/design/conventions/test-conventions.md` §2 を参照。全員未回答／混在／退団者除外／0人パート／未回答一覧 を最低限カバー。
