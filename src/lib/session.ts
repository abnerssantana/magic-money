// Sessão: cookie com a data de expiração assinada por HMAC (Web Crypto, roda no proxy e no servidor).
export const SESSION_COOKIE = "mm_sessao";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 60; // 60 dias, em segundos

const encoder = new TextEncoder();

function secret(): string {
  const own = process.env.SESSION_SECRET;
  if (own) {
    if (own.length < 32) throw new Error("SESSION_SECRET precisa ter 32+ caracteres.");
    return own;
  }
  const password = process.env.APP_PASSWORD;
  if (!password) throw new Error("APP_PASSWORD não configurado.");
  return `magic-money:sessao:${password}`;
}

async function key(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

const toBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function createSessionToken(): Promise<string> {
  const expiresAt = String(Date.now() + SESSION_MAX_AGE * 1000);
  const signature = await crypto.subtle.sign("HMAC", await key(), encoder.encode(expiresAt));
  return `${expiresAt}.${toBase64Url(signature)}`;
}

/** Nunca lança: ausente, expirado, adulterado ou sem segredo configurado = sessão inválida. */
export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [expiresAt, signature] = token.split(".");
  if (!expiresAt || !signature || !(Number(expiresAt) > Date.now())) return false;
  try {
    return await crypto.subtle.verify("HMAC", await key(), fromBase64Url(signature), encoder.encode(expiresAt));
  } catch {
    return false;
  }
}
