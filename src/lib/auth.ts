import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken, verifySessionToken } from "./session";

const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
// Tentativas erradas por IP, na memória da instância: junto com o atraso de 1 s e uma senha longa, inviabiliza força bruta.
const failures = new Map<string, number[]>();

export const isConfigured = () => Boolean(process.env.APP_PASSWORD);

export async function hasSession(): Promise<boolean> {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Server Actions são endpoints públicos: toda leitura e escrita repete a checagem do proxy. */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect("/entrar");
}

function passwordMatches(input: string): boolean {
  const expected = process.env.APP_PASSWORD ?? "";
  const sha = (s: string) => createHash("sha256").update(s).digest();
  return expected.length > 0 && timingSafeEqual(sha(input), sha(expected));
}

/** Retorna uma mensagem de erro, ou abre a sessão e retorna null. */
export async function signIn(password: string, ip: string): Promise<string | null> {
  const now = Date.now();
  const recent = (failures.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_FAILURES) return "Muitas tentativas. Aguarde 15 minutos.";

  if (!passwordMatches(password)) {
    failures.set(ip, [...recent, now]);
    await new Promise((r) => setTimeout(r, 1000));
    return "Senha incorreta.";
  }

  failures.delete(ip);
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return null;
}

export async function signOut(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}
