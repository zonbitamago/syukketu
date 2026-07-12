# api-contract — インターフェース設計（⑩.3）

## 0. このアプリのインターフェース範囲

Next.js 一体構成（ADR-001）で、外部システム連携がない（⑦）ため、以下は **対象外**：

- REST API（独立公開）… なし。フロント↔バックは Server Actions で直結。
- バッチIF（ファイル連携）… なし（会計等の外部連携なし）。将来のCSVエクスポートは任意機能。
- メッセージング（キュー）… なし（非同期処理不要）。
- 認証連携（SSO/OIDC）… なし（ログインなし D-01, ADR-004）。

よって本サブステップの成果物は **Server Actions の内部インターフェース契約** となる。

## 1. Server Actions の契約

共通方針：入力は zod で検証。戻り値は `{ ok: true, data } | { ok: false, error }`。副作用後は `revalidatePath` で該当画面を再描画。

### attendance
| Action | 入力 | 出力 | 備考 |
| --- | --- | --- | --- |
| `upsertAttendance` | `{ practiceId, memberId, status: 'attend'\|'absent'\|'undecided', comment?: string }` | 更新後の該当回答 | INV-1（複合ユニーク upsert）。締め切りなし。revalidate: 練習詳細＋ホーム |
| `getMemberAttendances` | `{ memberId }` | 回答[]（そのメンバーの全練習ぶん） | 自分の出欠 一括入力画面 `/my` の初期表示（F-02a・D-16）。読み取りのみ |

### practice
| Action | 入力 | 出力 | 備考 |
| --- | --- | --- | --- |
| `listPractices` | `{ from?, to? }` | 練習[]（日付昇順） | F-01 |
| `listPracticeSummaries` | `{ from?, to? }` | `{ practice, total, unansweredCount, rosterCount }[]` | ホーム一覧の全体状況（F-01a・D-15）。集計は buildSummary 再利用、回答はまとめ取得で N+1 回避 |
| `getPracticeSummary` | `{ practiceId }` | `{ byPart[], total, unanswered[] }` | F-10/12/14 |
| `getPracticeAttendances` | `{ practiceId }` | メンバー×status[] | F-11 |
| `createPractice` | `{ date, startTime, endTime, place, note? }` | 作成された練習 | 開始≤終了を検証 |
| `updatePractice` | `{ id, ...同上 }` | 更新後 | F-21 |
| `deletePractice` | `{ id }` | ok | 関連 Attendance も削除（カスケード） |

### member
| Action | 入力 | 出力 | 備考 |
| --- | --- | --- | --- |
| `listMembers` | `{ includeInactive?: boolean }` | メンバー[] | 既定は在団のみ |
| `createMember` | `{ name, partId }` | 作成されたメンバー | 運営一括・各自追加 共通（F-31） |
| `updateMember` | `{ id, name?, partId? }` | 更新後 | F-32 |
| `deactivateMember` | `{ id }` | ok | 退団＝active false（F-33, INV-5） |

### part
| Action | 入力 | 出力 | 備考 |
| --- | --- | --- | --- |
| `listParts` | `{ includeInactive?: boolean }` | パート[]（sortOrder順） | F-13 |
| `createPart` | `{ name, sortOrder? }` | 作成パート | F-30 |
| `updatePart` | `{ id, name?, active? }` | 更新後 | 無効化は active false（物理削除しない） |
| `reorderParts` | `{ orderedIds: string[] }` | ok | スコア順の並べ替え |

## 2. エラー方針

- バリデーションエラー：`{ ok:false, error:{ code:'VALIDATION', fields } }`。画面でフィールド脇に表示。
- 想定外エラー：ログに残し、画面には「時間をおいて再度お試しください」。サイレント失敗にしない（security-rules）。

## 3. 将来拡張（今回スコープ外・メモ）

- CSVエクスポート（出欠一覧）… 運営の手元控え用。F-16/自動通知とは別。必要になれば Route Handler で追加。
