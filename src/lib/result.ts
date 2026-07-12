// Server Action の共通戻り値（api-contract §1「{ ok:true, data } | { ok:false, error }」）。
// サイレント失敗を作らないため、失敗は必ず型で表現し呼び出し側に返す（security-rules §4）。

export type ActionError =
  | { code: "VALIDATION"; message: string; fields?: Record<string, string[]> } // 入力不正（フィールド脇に表示）
  | { code: "NOT_FOUND"; message: string } // 対象が存在しない
  | { code: "UNEXPECTED"; message: string }; // 想定外（画面には「時間をおいて再度お試しください」）

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionError };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function err(error: ActionError): ActionResult<never> {
  return { ok: false, error };
}

// 想定外の例外を握り潰さず（サイレント失敗禁止）、ログに残しつつユーザー向けの一般メッセージに変換する。
// 個人情報をログに不必要に出さない（security-rules §3）。
export function unexpected(context: string, cause: unknown): ActionResult<never> {
  console.error(`[${context}] 想定外のエラー`, cause);
  return err({
    code: "UNEXPECTED",
    message: "時間をおいて再度お試しください。",
  });
}
