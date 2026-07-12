import Link from "next/link";
import * as practiceService from "@/server/practice/service";
import {
  PracticeForm,
  type PracticeFormInitial,
} from "@/features/practice/PracticeForm";
import { formatDate, formatTime } from "@/features/practice/format";

// 練習の登録・編集ページ（§1 管理系）。?id=... があれば編集、なければ新規登録。

function toInitial(p: {
  id: string;
  date: Date | string;
  startTime: Date | string;
  endTime: Date | string;
  place: string;
  note?: string | null;
}): PracticeFormInitial {
  const d = p.date instanceof Date ? p.date : new Date(p.date);
  const isoDate = d.toISOString().slice(0, 10);
  return {
    id: p.id,
    date: isoDate,
    startTime: formatTime(p.startTime),
    endTime: formatTime(p.endTime),
    place: p.place,
    note: p.note ?? undefined,
  };
}

export default async function ManagePracticesPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;

  let initial: PracticeFormInitial | undefined;
  if (id) {
    const practices = await practiceService.listPractices();
    const found = practices.find((p) => p.id === id);
    if (found) initial = toInitial(found);
  }

  return (
    <>
      <header className="app-header row-between">
        <Link className="app-header__back" href="/">
          ← 一覧
        </Link>
        <h1 className="app-header__title">
          {initial ? "練習を編集" : "練習を登録"}
        </h1>
      </header>
      <main className="app-main">
        {initial ? (
          <p className="text-muted" style={{ marginBottom: 12 }}>
            {formatDate(initial.date)} の練習
          </p>
        ) : null}
        <PracticeForm initial={initial} />
      </main>
    </>
  );
}
