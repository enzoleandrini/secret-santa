import { cookies } from "next/headers";

export const RETURN_COOKIE = "return_to";
const INVITE_PATH = /^\/invite\/[0-9a-f-]{36}$/;

/** Where to go after signing in. Call only from actions and route handlers. */
export async function takeReturnPath() {
  const store = await cookies();
  const path = store.get(RETURN_COOKIE)?.value;
  store.delete(RETURN_COOKIE);
  return path && INVITE_PATH.test(path) ? path : "/events";
}
