# domain-model.md — ドメインモデル（⑩.1）

business-data.md を起点に、エンティティ・関係・不変条件を確定する。入力：business-data.md / business-flow.md / requirements.md。

## 1. ER 図

```mermaid
erDiagram
  PART ||--o{ MEMBER : "所属"
  MEMBER ||--o{ ATTENDANCE : "回答する"
  PRACTICE ||--o{ ATTENDANCE : "対象"

  PART {
    string id PK
    string name "表示名（フルート等）"
    int sortOrder "スコア順"
    boolean active "採用中か"
  }
  MEMBER {
    string id PK
    string name "氏名"
    string partId FK "1人1パート"
    boolean active "在団中か（退団で false）"
    datetime createdAt
  }
  PRACTICE {
    string id PK
    date date "練習日"
    time startTime "開始"
    time endTime "終了"
    string place "場所"
    string note "備考（任意）"
    datetime createdAt
  }
  ATTENDANCE {
    string id PK
    string practiceId FK
    string memberId FK
    string status "attend/absent/undecided"
    string comment "一言（任意・F-04）"
    datetime updatedAt
  }
```

## 2. エンティティ定義

| エンティティ | 説明 | 主なライフサイクル |
| --- | --- | --- |
| **Part（パート）** | 楽器区分マスタ。スコア順（sortOrder）を持つ | 運営が登録・並べ替え・無効化（active） |
| **Member（団員）** | 氏名と所属パート。1人1パート（D-05） | 運営一括 or 各自追加、退団で active=false（F-33） |
| **Practice（練習）** | 1回の練習。日付・時間・場所 | 運営が登録/編集/削除（F-20/21） |
| **Attendance（出欠回答）** | 練習×団員の出欠。3区分＋任意コメント | 団員がいつでも変更（締め切りなし D-04） |

## 3. 集約と境界

規模が小さくトランザクション境界も単純なので、集約は最小限に：

- **Practice 集約**：Practice がルート。その練習に対する Attendance 群を束ねる（「ある練習の出欠一覧・集計」の一貫性単位）。
- **Member 集約**：Member がルート（Part は参照）。
- **Part 集約**：マスタ。

> AI支援開発上のコンテキスト境界（機能別CLAUDE.md）も、practice / member / part の3つに対応させる（⑪）。

## 4. 不変条件（Invariant）

- **INV-1**：Attendance は (practiceId, memberId) で一意（同一練習に同一人物の回答は1つ）。→ DB複合ユニーク制約。
- **INV-2**：status は `attend` / `absent` / `undecided` のいずれか（enum）。未回答は行なし＝実質 undecided として集計。
- **INV-3**：Member.partId は存在する Part を指す（1人1パート）。Part 無効化時も既存 Member の履歴集計が壊れないよう、Part は物理削除せず active=false。
- **INV-4**：パート別集計 ＝ そのパート所属 active メンバーの status 別人数の合計。二重計上しない（1人1パートより自明）。
- **INV-5**：退団者（active=false）は既定の集計・入力対象から除外。過去練習の記録は保持。

## 5. 集計の定義（AC-03 の具体化）

ある練習について：

- パート別に `出席数 / 欠席数 / 未定数`（未定＝undecided ＋ 未回答）を出す。
- 全体合計 `出席計 / 欠席計 / 未定計` を出す。
- 「未回答者一覧（F-14）」＝その練習に行がない、または status=undecided の active メンバー。

## 6. インデックス方針（性能）

- Attendance(practiceId) … 練習ごとの集計取得。
- Attendance(practiceId, memberId) UNIQUE … INV-1。
- Member(partId, active) … パート別の在団メンバー抽出。
- Practice(date) … 一覧・並び。

## 7. 引き継ぎ

- ⑩.2/⑩.3：集計は読み取り専用のユースケースとして分離。書き込みは upsert（練習×メンバーで1行）。
- ⑩.4：パート別ビュー（縦持ち）・個人別ビュー・未回答者ビューの3表示。
