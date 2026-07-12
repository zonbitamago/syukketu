"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createMember,
  deactivateMember,
  updateMember,
} from "@/server/member/actions";
import { Card } from "@/ui/Card";
import { EmptyState } from "@/ui/EmptyState";

// 団員の管理（§1 管理系）。追加フォーム＋在団メンバーをパート別アコーディオンで表示。
// 人数が多く（N-02: 30〜80人）1本の長い一覧が辛いため、パート見出し（名前＋人数）で
// 折りたたみ、開いたパートの中で氏名・所属パートの編集（F-32）と退団（F-33）を行う。
// 素の form＋Server Action。失敗は明示（security-rules §4）。横スクロール禁止（§5）。

const OTHER_KEY = "__other__"; // 有効パートに一致しない団員（無効パート等）の受け皿

export interface ManagedMember {
  id: string;
  name: string;
  partId: string;
}

export interface PartOption {
  id: string;
  name: string;
}

export function MemberManager({
  members,
  parts,
}: {
  members: ManagedMember[];
  parts: PartOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const partName = (partId: string) =>
    parts.find((p) => p.id === partId)?.name ?? "未所属";

  // パート別にグルーピング（parts のスコア順に見出しを並べる・F-13）。
  // 空パートは見出しごと省く。有効パートに一致しない団員は末尾「その他」にまとめる。
  const groups = useMemo(() => {
    const byPart = new Map<string, ManagedMember[]>();
    for (const m of members) {
      const key = parts.some((p) => p.id === m.partId) ? m.partId : OTHER_KEY;
      const bucket = byPart.get(key);
      if (bucket) bucket.push(m);
      else byPart.set(key, [m]);
    }
    const ordered = parts
      .filter((p) => byPart.has(p.id))
      .map((p) => ({ key: p.id, name: p.name, members: byPart.get(p.id)! }));
    const other = byPart.get(OTHER_KEY);
    if (other) ordered.push({ key: OTHER_KEY, name: "その他", members: other });
    return ordered;
  }, [members, parts]);

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      partId: String(data.get("partId") ?? ""),
    };
    startTransition(async () => {
      const result = await createMember(payload);
      if (result.ok) {
        form.reset();
        router.refresh();
      } else {
        setError(result.error.message);
      }
    });
  }

  function handleUpdate(id: string, e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const payload = {
      id,
      name: String(data.get("name") ?? ""),
      partId: String(data.get("partId") ?? ""),
    };
    startTransition(async () => {
      const result = await updateMember(payload);
      if (result.ok) {
        setEditingId(null);
        router.refresh();
      } else {
        setError(result.error.message);
      }
    });
  }

  function handleDeactivate(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deactivateMember({ id });
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error.message);
      }
    });
  }

  return (
    <div className="stack">
      <Card>
        <form className="stack pform" onSubmit={handleAdd}>
          <label className="pform__field">
            <span>氏名</span>
            <input type="text" name="name" required maxLength={50} />
          </label>
          <label className="pform__field">
            <span>パート</span>
            <select name="partId" required defaultValue="">
              <option value="" disabled>
                選択してください
              </option>
              {parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary" disabled={isPending}>
            団員を追加
          </button>
        </form>
      </Card>

      {error ? (
        <p className="attendance-input__error" role="alert">
          {error}
        </p>
      ) : null}

      {members.length === 0 ? (
        <EmptyState title="まだ団員がいません" />
      ) : (
        <div className="member-groups">
          {groups.map((g) => (
            <details key={g.key} className="part-group">
              <summary className="part-group__summary">
                <span className="part-group__name">{g.name}</span>
                <span className="part-group__count">{g.members.length}</span>
              </summary>
              <ul>
                {g.members.map((m) => (
                  <li key={m.id}>{renderMember(m)}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );

  // 1団員のカード（表示 or 編集フォーム）。groups から呼び出す。
  function renderMember(m: ManagedMember) {
    if (editingId === m.id) {
      return (
        <Card>
          <form className="stack pform" onSubmit={(e) => handleUpdate(m.id, e)}>
            <label className="pform__field">
              <span>氏名</span>
              <input type="text" name="name" required maxLength={50} defaultValue={m.name} />
            </label>
            <label className="pform__field">
              <span>パート</span>
              <select name="partId" required defaultValue={m.partId}>
                {parts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="row-between">
              <button
                type="button"
                className="link-muted"
                disabled={isPending}
                onClick={() => setEditingId(null)}
              >
                キャンセル
              </button>
              <button type="submit" className="btn-primary" disabled={isPending}>
                保存
              </button>
            </div>
          </form>
        </Card>
      );
    }
    return (
      <Card>
        <div className="row-between">
          <span>
            <b>{m.name}</b> <span className="text-muted">{partName(m.partId)}</span>
          </span>
          <span className="member-actions">
            <button
              type="button"
              className="link-action"
              disabled={isPending}
              onClick={() => {
                setError(null);
                setEditingId(m.id);
              }}
            >
              編集
            </button>
            <button
              type="button"
              className="link-danger"
              disabled={isPending}
              onClick={() => handleDeactivate(m.id)}
            >
              退団
            </button>
          </span>
        </div>
      </Card>
    );
  }
}
