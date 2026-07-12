"use client";

import { useMemo, useState } from "react";

// 「自分は誰か」を選ぶUI（ログイン代替・§4）。人数が多い（30〜80人）ため、
// 1本の長い <select> ではなく「パートを選ぶ → そのパートの数人から自分を選ぶ」の
// 2段階ドリルダウンにする（1人1パート D-05 の実態を活かす）。スマホ縦・入力不要。
//
// 保存（localStorage）や選択後の副作用は親が持ち、本コンポーネントは値と選択を
// 受け渡すだけの制御コンポーネント（MemberPicker / BulkAttendance で共用）。

export interface SelfPickMember {
  id: string;
  name: string;
  partName?: string;
}

const NO_PART = "（パート未設定）";

export function SelfMemberPicker({
  members,
  value,
  onSelect,
}: {
  members: SelfPickMember[];
  /** 現在選択中の memberId（未選択なら null）。 */
  value: string | null;
  /** 選択変更。未選択に戻すときは null。 */
  onSelect: (id: string | null) => void;
}) {
  // パート名で束ねる（出現順＝呼び出し側の並び順＝スコア順 F-13 を尊重）。
  const groups = useMemo(() => {
    const order: string[] = [];
    const byPart = new Map<string, SelfPickMember[]>();
    for (const m of members) {
      const key = m.partName ?? NO_PART;
      let bucket = byPart.get(key);
      if (!bucket) {
        bucket = [];
        byPart.set(key, bucket);
        order.push(key);
      }
      bucket.push(m);
    }
    return order.map((partName) => ({ partName, members: byPart.get(partName)! }));
  }, [members]);

  const selected = value ? members.find((m) => m.id === value) ?? null : null;

  // 開いているパート。パートが1つだけなら最初から開いておく。
  const [openPart, setOpenPart] = useState<string | null>(
    groups.length === 1 ? groups[0].partName : null,
  );

  // 選択済みなら「あなた: 〇〇さん [変更]」のコンパクト表示。
  if (selected) {
    return (
      <div className="member-picker">
        <p className="member-picker__label">あなた</p>
        <div className="self-picker__current">
          <span className="self-picker__name">
            {selected.name}
            {selected.partName ? (
              <span className="self-picker__part">（{selected.partName}）</span>
            ) : null}
          </span>
          <button
            type="button"
            className="self-picker__change"
            onClick={() => {
              setOpenPart(null);
              onSelect(null);
            }}
          >
            変更
          </button>
        </div>
      </div>
    );
  }

  const open = groups.find((g) => g.partName === openPart) ?? null;

  return (
    <div className="member-picker">
      <p className="member-picker__label">あなたは誰ですか？</p>

      {!open ? (
        <>
          <p className="self-picker__hint text-muted">まずパートを選んでください</p>
          <div className="self-picker__chips">
            {groups.map((g) => (
              <button
                key={g.partName}
                type="button"
                className="self-picker__chip"
                onClick={() => setOpenPart(g.partName)}
              >
                {g.partName}
                <span className="self-picker__chip-count">{g.members.length}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="self-picker__crumb">
            <button
              type="button"
              className="self-picker__back"
              onClick={() => setOpenPart(null)}
            >
              ← パート選択
            </button>
            <span className="self-picker__crumb-part">{open.partName}</span>
          </div>
          <ul className="self-picker__members">
            {open.members.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className="self-picker__member"
                  onClick={() => onSelect(m.id)}
                >
                  {m.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
