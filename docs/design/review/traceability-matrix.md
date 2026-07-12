# traceability-matrix.md — 追跡可能性マトリクス（⑫）

要件 ↔ 設計 ↔ テストの対応を可視化し、漏れ・過剰を点検する。

## 1. 機能要件のトレース

| 要件 | 設計（成果物） | テスト |
| --- | --- | --- |
| F-01 練習一覧 | component-frontend §1（ホーム）/ api-contract `listPractices` | 統合・E2E |
| F-02/03 出欠入力・変更 | attendance `upsertAttendance` / AttendanceInput（楽観更新） | 統合・E2E |
| F-04 コメント | Attendance.comment / api-contract | 統合（任意） |
| F-10/12 パート別・全体集計 | domain-model §5 / lib/summary / PartSummaryList | 単体（厚め）・統合 |
| F-11 個人別 | getPracticeAttendances / MemberAttendanceList | 単体・コンポーネント |
| F-13 スコア順 | Part.sortOrder / listParts | 単体 |
| F-14 未回答者 | getUnansweredMembers / UnansweredList | 単体（必須ケース） |
| F-20/21 練習CRUD | practice actions / PracticeForm | 統合 |
| F-30 パート管理 | part actions / PartManager | 統合 |
| F-31/32/33 メンバー管理・退団 | member actions / MemberForm | 統合（active除外） |
| N-01/N-01b スマホ縦表示 | component-frontend §2/§5 | 実機・コンポーネント |
| N-02 性能 | ADR-002 / non-functional §1 / index（domain §6） | 想定データ体感 |
| N-04 データ保全 | ADR-002 / non-functional §3 | 復元手順の確認 |

## 2. 受け入れ条件（acceptance）のカバー

| AC | カバー状況 |
| --- | --- |
| AC-01/02 入力・変更 | ✓ 統合＋E2E |
| AC-03 パート別人数 | ✓ 単体（summary）＋統合 |
| AC-04 個人別・未回答識別 | ✓ 単体＋コンポーネント |
| AC-05 練習CRUD | ✓ 統合 |
| AC-06 メンバー/パート整備 | ✓ 統合 |
| 非機能（§2） | 一部★（RPO/RTO）は⑫合意で確定 |

## 3. Won't（やらない）の確認

W-01〜W-08（認証/権限/締め切り/チャット/会計/兼任/自動通知/催促文コピー）は設計に持ち込んでいないことを確認。ADR-004 が W-01/02 と整合。

## 4. 過剰（要件にない実装）の点検

- 現設計に、要件を超える機能は含めていない。将来拡張（CSVエクスポート等）は「スコープ外・メモ」に留置。

## 5. 空欄・未確定

- 非機能 ★（RPO=1日 / RTO=翌日）は既定値。⑫の最終合意で依頼者確認。
- パート別集計を「出席＋未定も見せるか」→ 設計では出席/欠席/未定を併記で対応済み（AC-03）。
