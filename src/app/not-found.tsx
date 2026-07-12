import Link from "next/link";
import { EmptyState } from "@/ui/EmptyState";

export default function NotFound() {
  return (
    <main className="app-main">
      <EmptyState
        title="ページが見つかりません"
        description="URL が間違っているか、削除された可能性があります。"
        action={
          <Link className="btn-primary" href="/">
            練習一覧へ
          </Link>
        }
      />
    </main>
  );
}
