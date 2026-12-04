"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isConfigured, requireSession, signIn, signOut } from "./auth";
import { mutate } from "./db";
import { isDate, isMonth } from "./format";
import { MAX_ROWS } from "./ops";
import type { ActionResult, Conta, Dados, Entrada } from "./types";

// Sessão ---------------------------------------------------------------------

export async function entrarAction(password: string): Promise<{ error?: string }> {
  if (!isConfigured()) return { error: "App sem senha configurada (APP_PASSWORD)." };
  const forwarded = (await headers()).get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  const error = await signIn(String(password ?? ""), ip);
  if (error) return { error };
  redirect("/");
}

export async function sairAction(): Promise<void> {
  await signOut();
  redirect("/entrar");
}

// Backup (precisa de internet; os lançamentos do dia a dia passam por /api/sync) ----------------

const str = (v: unknown, max = 80) => String(v ?? "").slice(0, max);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** Restaura de um backup, reconstruindo cada registro campo a campo (nada do arquivo entra sem validar). */
export async function importarBackupAction(json: string): Promise<ActionResult> {
  await requireSession();
  let raw: Partial<Dados>;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "Arquivo inválido." };
  }
  if (!raw || !Array.isArray(raw.items) || !Array.isArray(raw.entradas) || typeof raw.saldoInicial !== "number") return { error: "Formato de backup não reconhecido." };
  if (raw.items.length > MAX_ROWS || raw.entradas.length > MAX_ROWS) return { error: "Arquivo grande demais." };

  const items: Conta[] = raw.items.map((i, n) => ({
    id: str(i?.id, 40) || `i${n}`,
    mes: isMonth(i?.mes) ? i.mes : "",
    venc: isDate(i?.venc) ? i.venc : "",
    nome: str(i?.nome),
    tipo: str(i?.tipo, 20) || "Outro",
    previsto: num(i?.previsto),
    pago: i?.pago === true,
    parcial: typeof i?.parcial === "number" && i.parcial > 0 ? i.parcial : null,
  }));
  const entradas: Entrada[] = raw.entradas.map((e, n) => ({
    id: str(e?.id, 40) || `e${n}`,
    mes: isMonth(e?.mes) ? e.mes : "",
    venc: isDate(e?.venc) ? e.venc : "",
    nome: str(e?.nome),
    valor: num(e?.valor),
    recebido: e?.recebido === true,
  }));
  if (items.some((i) => !i.mes || !i.nome) || entradas.some((e) => !e.mes || !e.nome)) return { error: "Há lançamentos sem nome ou mês no arquivo." };

  await mutate((db) => {
    db.items = items;
    db.entradas = entradas;
    db.saldoInicial = raw.saldoInicial as number;
    db.saldoInicialData = isDate(raw.saldoInicialData) ? raw.saldoInicialData : db.saldoInicialData;
    db.gastoSolto = num(raw.gastoSolto);
    db.gastoSoltoInicio = isMonth(raw.gastoSoltoInicio) ? raw.gastoSoltoInicio : "9999-99";
    db.nextId = Math.max(db.nextId || 1000, num(raw.nextId));
  });
  return {};
}
