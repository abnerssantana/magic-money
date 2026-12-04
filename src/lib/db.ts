import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { cache } from "react";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { today } from "./format";
import { seedData } from "./seed";
import type { Dados } from "./types";

// Todos os dados ficam num único JSON no Blob privado (mesmo caminho do app antigo,
// então o que já foi lançado continua lá). Preview e desenvolvimento usam outro
// prefixo, para testes não tocarem nos dados reais.
const ROOT = process.env.VERCEL_ENV === "production" ? "magic-money" : "magic-money-dev";
const PATHNAME = `${ROOT}/data.json`;
const LOCAL_FILE = join(process.cwd(), ".data", "data.json");

export const hasBlobStore = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
// Sem Blob, em desenvolvimento os dados ficam em .data/data.json. MAGIC_MONEY_LOCAL=1 vale o mesmo
// num build de produção (só para testar localmente; na Vercel o disco é somente leitura).
const isLocalMode = () => !hasBlobStore() && (process.env.NODE_ENV !== "production" || process.env.MAGIC_MONEY_LOCAL === "1");

function token(): string {
  const value = process.env.BLOB_READ_WRITE_TOKEN;
  if (!value) throw new Error("BLOB_READ_WRITE_TOKEN não configurado.");
  return value;
}

async function load(): Promise<{ db: Dados; etag: string | null; exists: boolean }> {
  if (isLocalMode()) {
    try {
      return { db: JSON.parse(await readFile(LOCAL_FILE, "utf8")), etag: null, exists: true };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return { db: seedData(), etag: null, exists: false };
    }
  }
  // useCache: false lê direto da origem, então o que acabou de ser salvo aparece na hora.
  // Sem compressão: resposta comprimida vem com ETag fraco (W/"…"), que o If-Match nunca aceita.
  const result = await get(PATHNAME, { access: "private", useCache: false, token: token(), headers: { "accept-encoding": "identity" } });
  if (!result || result.statusCode !== 200 || !result.stream) return { db: seedData(), etag: null, exists: false };
  const text = await new Response(result.stream).text();
  return { db: JSON.parse(text), etag: result.blob.etag, exists: true };
}

/** Com ETag só grava se ninguém salvou desde a leitura (senão lança BlobPreconditionFailedError). */
async function save(db: Dados, etag: string | null): Promise<void> {
  const body = JSON.stringify(db);
  if (isLocalMode()) {
    await mkdir(dirname(LOCAL_FILE), { recursive: true });
    await writeFile(LOCAL_FILE, body);
    return;
  }
  await put(PATHNAME, body, {
    access: "private",
    contentType: "application/json",
    token: token(),
    ...(etag ? { allowOverwrite: true, ifMatch: etag } : {}),
  });
}

/** Leitura deduplicada por requisição: layout e página compartilham o mesmo download. */
export const readDb = cache(async (): Promise<Dados> => (await load()).db);

/**
 * Aplica uma alteração e salva. Se outro salvamento aconteceu entre a leitura e a gravação,
 * relê e reaplica (até 4 tentativas), então nenhuma alteração sobrescreve outra. Na primeira
 * alteração de cada dia guarda o estado anterior em <ROOT>/backups/AAAA-MM-DD.json.
 */
export async function mutate<T>(change: (db: Dados) => T): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const { db, etag, exists } = await load();
    const day = today();
    const backup = exists && etag && db.lastBackup !== day ? JSON.stringify(db) : null;

    const result = change(db);
    db.rev = (db.rev || 0) + 1;
    if (backup) db.lastBackup = day;

    try {
      await save(db, etag);
    } catch (error) {
      // Primeira gravação (sem ETag) disputada com outra: relê e tenta de novo.
      if (attempt < 4 && (error instanceof BlobPreconditionFailedError || etag === null)) continue;
      throw error;
    }

    if (backup) {
      await put(`${ROOT}/backups/${day}.json`, backup, { access: "private", contentType: "application/json", allowOverwrite: true, token: token() }).catch((e) =>
        console.error("Backup falhou:", e),
      );
    }
    return result;
  }
}
