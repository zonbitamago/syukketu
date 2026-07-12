import Link from "next/link";
import * as partService from "@/server/part/service";
import { PartManager } from "@/features/part/PartManager";

// パートの管理ページ（§1 管理系）。sortOrder 順の全パート（無効含む）を RSC で取得。

// DB を直接読むため常に動的レンダリング（登録・並べ替え・無効化を即反映）。
export const dynamic = "force-dynamic";

export default async function ManagePartsPage() {
  const parts = await partService.listParts(true);

  return (
    <>
      <header className="app-header row-between">
        <Link className="app-header__back" href="/">
          ← 一覧
        </Link>
        <h1 className="app-header__title">パートの管理</h1>
      </header>
      <main className="app-main">
        <PartManager
          parts={parts.map((p) => ({
            id: p.id,
            name: p.name,
            active: p.active,
          }))}
        />
      </main>
    </>
  );
}
