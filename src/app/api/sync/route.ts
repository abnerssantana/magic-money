import { guard, json } from "@/lib/api";
import { mutate, readDb } from "@/lib/db";
import { applyOp, sanitizeOp, type Op } from "@/lib/ops";
import type { Dados } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_OPS = 500;

/**
 * Recebe a fila de operações do aparelho e aplica tudo numa única gravação (com ifMatch).
 * Operação inválida é descartada e contada em `rejected`, nunca trava as seguintes: a fila do
 * aparelho tem que sempre andar. Devolve os dados atualizados, que viram a nova base do aparelho.
 */
export async function POST(request: Request) {
  const denied = await guard(request, true);
  if (denied) return denied;

  let raw: unknown;
  try {
    raw = (await request.json())?.ops;
  } catch {
    return json({ error: "corpo inválido" }, 400);
  }
  if (!Array.isArray(raw) || raw.length > MAX_OPS) return json({ error: "operações inválidas" }, 400);

  const ops: Op[] = [];
  let rejected = 0;
  for (const item of raw) {
    try {
      ops.push(sanitizeOp(item));
    } catch {
      rejected++;
    }
  }

  let data: Dados | null = null;
  if (ops.length) {
    await mutate((db) => {
      ops.forEach((op) => applyOp(db, op));
      data = db; // o mesmo objeto que será gravado (já com a nova revisão ao fim do mutate)
    });
  }
  return json({ data: data ?? (await readDb()), rejected });
}
