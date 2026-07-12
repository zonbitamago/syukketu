"use server";

import { revalidatePath } from "next/cache";
import { ok, unexpected, err, type ActionResult } from "@/lib/result";
import { memberIdInput, upsertAttendanceInput } from "./schema";
import * as service from "./service";

// 出欠の Server Action（入口）。zod で検証し、Result 型で返す（api-contract §1 / security-rules §1,4）。
// 副作用後は該当練習ページを revalidate して集計を最新化する。

type Attendance = Awaited<ReturnType<typeof service.upsertAttendance>>;

/**
 * 出欠を登録・変更する（F-02/03/04, INV-1）。
 * 楽観的更新の裏側で呼ばれ、失敗時は Result のエラーを画面がロールバックに使う（security-rules §4）。
 */
export async function upsertAttendance(raw: unknown): Promise<ActionResult<Attendance>> {
  const parsed = upsertAttendanceInput.safeParse(raw);
  if (!parsed.success) {
    return err({
      code: "VALIDATION",
      message: "入力内容を確認してください。",
      fields: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const attendance = await service.upsertAttendance(parsed.data);
    revalidatePath(`/practice/${parsed.data.practiceId}`); // 練習詳細（単数形ルート）
    revalidatePath("/"); // ホーム一覧の全体状況バッジも更新
    return ok(attendance);
  } catch (e) {
    return unexpected("upsertAttendance", e);
  }
}

/**
 * あるメンバーの全練習ぶんの回答を取得する（自分の出欠を一括入力する画面の初期表示・F-02）。
 * 読み取りのみ。誰でも閲覧可（D-02）。Attendance 型は upsert の戻り値（同モデル）を再利用。
 */
export async function getMemberAttendances(raw: unknown): Promise<ActionResult<Attendance[]>> {
  const parsed = memberIdInput.safeParse(raw);
  if (!parsed.success) {
    return err({
      code: "VALIDATION",
      message: "メンバーを指定してください。",
      fields: parsed.error.flatten().fieldErrors,
    });
  }
  try {
    return ok(await service.getMemberAttendances(parsed.data.memberId));
  } catch (e) {
    return unexpected("getMemberAttendances", e);
  }
}
