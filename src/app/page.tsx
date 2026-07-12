import Link from "next/link";
import * as practiceService from "@/server/practice/service";
import { PracticeCard } from "@/features/practice/PracticeCard";
import { EmptyState } from "@/ui/EmptyState";

// ホーム＝練習一覧（§1）。RSC で読み取り（サーバー状態は RSC 取得の方針・§4）、
// PracticeCard を縦並び。空なら EmptyState。

// DB を直接読むため常に動的レンダリング（ビルド時スナップショットで古くならないように）。
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rows = await practiceService.listPracticeSummaries();

  return (
    <>
      <header className="app-header row-between">
        <h1 className="app-header__title">出欠くん</h1>
        <Link className="app-header__nav" href="/manage/practices">
          練習を追加
        </Link>
      </header>

      <main className="app-main">
        {rows.length === 0 ? (
          <EmptyState
            title="まだ練習がありません"
            description="最初の練習を登録しましょう。"
            action={
              <Link className="btn-primary" href="/manage/practices">
                練習を登録
              </Link>
            }
          />
        ) : (
          <>
            <Link className="btn-primary block-link" href="/my">
              自分の出欠をまとめて入力
            </Link>
            <ul className="practice-list">
              {rows.map(({ practice, total, unansweredCount }) => (
                <PracticeCard
                  key={practice.id}
                  practice={practice}
                  summary={{
                    attend: total.attend,
                    absent: total.absent,
                    undecided: total.undecided,
                    unansweredCount,
                  }}
                />
              ))}
            </ul>
          </>
        )}

        {/* 管理系への導線（控えめにメニューとしてまとめる・component-frontend §1） */}
        <nav className="manage-nav" aria-label="管理メニュー">
          <p className="manage-nav__title">管理</p>
          <Link className="manage-nav__link" href="/manage/practices">
            練習の管理
          </Link>
          <Link className="manage-nav__link" href="/manage/members">
            団員の管理
          </Link>
          <Link className="manage-nav__link" href="/manage/parts">
            パートの管理
          </Link>
        </nav>
      </main>
    </>
  );
}
