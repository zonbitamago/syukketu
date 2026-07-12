import Link from "next/link";
import * as memberService from "@/server/member/service";
import * as partService from "@/server/part/service";
import { MemberManager } from "@/features/member/MemberManager";

// 団員の管理ページ（§1 管理系）。在団メンバーとパートを RSC で取得して MemberManager に渡す。

// DB を直接読むため常に動的レンダリング（追加・退団を即反映）。
export const dynamic = "force-dynamic";

export default async function ManageMembersPage() {
  const [members, parts] = await Promise.all([
    memberService.listMembers(false),
    partService.listParts(false),
  ]);

  return (
    <>
      <header className="app-header row-between">
        <Link className="app-header__back" href="/">
          ← 一覧
        </Link>
        <h1 className="app-header__title">団員の管理</h1>
      </header>
      <main className="app-main">
        <MemberManager
          members={members.map((m) => ({
            id: m.id,
            name: m.name,
            partId: m.partId,
          }))}
          parts={parts.map((p) => ({ id: p.id, name: p.name }))}
        />
      </main>
    </>
  );
}
