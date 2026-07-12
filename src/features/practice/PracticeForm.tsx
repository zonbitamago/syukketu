"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  createPractice,
  updatePractice,
} from "@/server/practice/actions";

// 練習の登録・編集フォーム（§3）。素の form＋Server Action（React Hook Form は使わない）。
// 失敗は握り潰さず、フィールドエラー／全体エラーを明示する（security-rules §4）。

export interface PracticeFormInitial {
  id?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  place: string;
  note?: string;
}

export function PracticeForm({
  initial,
}: {
  initial?: PracticeFormInitial;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const isEdit = Boolean(initial?.id);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFields({});
    setFormError(null);

    const form = new FormData(e.currentTarget);
    const payload = {
      date: String(form.get("date") ?? ""),
      startTime: String(form.get("startTime") ?? ""),
      endTime: String(form.get("endTime") ?? ""),
      place: String(form.get("place") ?? ""),
      note: String(form.get("note") ?? "") || undefined,
    };

    startTransition(async () => {
      const result =
        isEdit && initial?.id
          ? await updatePractice({ id: initial.id, ...payload })
          : await createPractice(payload);

      if (result.ok) {
        router.push(isEdit && initial?.id ? `/practice/${initial.id}` : "/");
        router.refresh();
      } else if (result.error.code === "VALIDATION" && result.error.fields) {
        setFields(result.error.fields);
      } else {
        setFormError(result.error.message);
      }
    });
  }

  return (
    <form className="stack pform" onSubmit={handleSubmit}>
      <label className="pform__field">
        <span>練習日</span>
        <input type="date" name="date" defaultValue={initial?.date} required />
        <FieldError errors={fields.date} />
      </label>

      <label className="pform__field">
        <span>開始</span>
        <input
          type="time"
          name="startTime"
          defaultValue={initial?.startTime}
          required
        />
        <FieldError errors={fields.startTime} />
      </label>

      <label className="pform__field">
        <span>終了</span>
        <input
          type="time"
          name="endTime"
          defaultValue={initial?.endTime}
          required
        />
        <FieldError errors={fields.endTime} />
      </label>

      <label className="pform__field">
        <span>場所</span>
        <input
          type="text"
          name="place"
          defaultValue={initial?.place}
          maxLength={100}
          required
        />
        <FieldError errors={fields.place} />
      </label>

      <label className="pform__field">
        <span>備考（任意）</span>
        <textarea name="note" defaultValue={initial?.note} maxLength={500} rows={3} />
        <FieldError errors={fields.note} />
      </label>

      {formError ? (
        <p className="attendance-input__error" role="alert">
          {formError}
        </p>
      ) : null}

      <button type="submit" className="btn-primary" disabled={isPending}>
        {isEdit ? "更新する" : "登録する"}
      </button>
    </form>
  );
}

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return (
    <span className="pform__error" role="alert">
      {errors.join(" / ")}
    </span>
  );
}
