/**
 * What every Studio server action returns. Error values are dictionary keys
 * so the form can show them next to the field in the selected language.
 * Shared by server and client code, so it imports nothing server-only.
 */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; errors: Record<string, string>; vars?: Record<string, string> };

export function actionOk<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}
