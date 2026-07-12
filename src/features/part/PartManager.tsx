"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createPart,
  reorderParts,
  updatePart,
} from "@/server/part/actions";
import { Card } from "@/ui/Card";
import { EmptyState } from "@/ui/EmptyState";

// パートの管理（§1 管理系）。追加・並べ替え（上下）・有効/無効の切替。
// 並び順は集計・表示の順（sortOrder）なので、上下ボタンで orderedIds を作り reorderParts へ。

export interface ManagedPart {
  id: string;
  name: string;
  active: boolean;
}

export function PartManager({ parts }: { parts: ManagedPart[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: { message: string } }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        router.refresh();
      } else {
        setError(result.error?.message ?? "操作に失敗しました。");
      }
    });
  }

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get("name") ?? "");
    run(async () => {
      const r = await createPart({ name });
      if (r.ok) form.reset();
      return r;
    });
  }

  function move(index: number, dir: -1 | 1) {
    const next = index + dir;
    if (next < 0 || next >= parts.length) return;
    const orderedIds = parts.map((p) => p.id);
    [orderedIds[index], orderedIds[next]] = [orderedIds[next], orderedIds[index]];
    run(() => reorderParts({ orderedIds }));
  }

  function toggleActive(part: ManagedPart) {
    run(() => updatePart({ id: part.id, active: !part.active }));
  }

  return (
    <div className="stack">
      <Card>
        <form className="stack pform" onSubmit={handleAdd}>
          <label className="pform__field">
            <span>パート名</span>
            <input type="text" name="name" required maxLength={50} />
          </label>
          <button type="submit" className="btn-primary" disabled={isPending}>
            パートを追加
          </button>
        </form>
      </Card>

      {error ? (
        <p className="attendance-input__error" role="alert">
          {error}
        </p>
      ) : null}

      {parts.length === 0 ? (
        <EmptyState title="まだパートがありません" />
      ) : (
        <ul>
          {parts.map((part, index) => (
            <li key={part.id}>
              <Card>
                <div className="row-between">
                  <span>
                    <b>{part.name}</b>{" "}
                    {!part.active ? (
                      <span className="text-muted">（無効）</span>
                    ) : null}
                  </span>
                  <span className="part-manager__actions">
                    <button
                      type="button"
                      aria-label="上へ"
                      disabled={isPending || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label="下へ"
                      disabled={isPending || index === parts.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="link-danger"
                      disabled={isPending}
                      onClick={() => toggleActive(part)}
                    >
                      {part.active ? "無効化" : "有効化"}
                    </button>
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
