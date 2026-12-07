import { cookies } from "next/headers"

import { SESSION_COOKIE, sessionSecret, verifySessionToken } from "@/lib/auth"

/** Sesión del usuario que hace la petición (o null). Solo en el servidor. */
export async function sesionActual() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value || ""
  return verifySessionToken(token, sessionSecret())
}
