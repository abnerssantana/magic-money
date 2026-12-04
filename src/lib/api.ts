import "server-only";
import { hasSession } from "./auth";

export const noStore = { "cache-control": "no-store" } as const;

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: noStore });
}

/** Sessão válida e, nas escritas, requisição vinda do próprio site (defesa extra além do SameSite=Lax). */
export async function guard(request: Request, write = false): Promise<Response | null> {
  if (!(await hasSession())) return json({ error: "sessão expirada" }, 401);
  if (write) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host")) return json({ error: "origem inválida" }, 403);
  }
  return null;
}
