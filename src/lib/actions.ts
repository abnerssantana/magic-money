"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isConfigured, requireSession, signIn, signOut } from "./auth";
import { mutate } from "./db";
import { addMonthsToDate, addMonth, isDate, isMonth, parseBRL } from "./format";
import { TIPOS, type ActionResult, type Conta, type Dados, type Entrada, type Kind } from "./types";

class Invalid extends Error {}

const MAX_ROWS = 5000;
const MAX_REPEAT = 36;

async function run(task: () => Promise<ActionResult | void>): Promise<ActionResult> {
  await requireSession();
  try {
    const result = (await task()) ?? {};
    refresh();
    return result;
  } catch (error) {
    if (error instanceof Invalid) return { error: error.message };
    throw error;
  }
}

function newId(db: Dados, prefix: string): string {
  db.nextId = (db.nextId || 1000) + 1;
  return `${prefix}${db.nextId}${Math.random().toString(36).slice(2, 5)}`;
}

function cleanName(value: unknown): string {
  const nome = String(value ?? "").trim().slice(0, 80);
  if (!nome) throw new Invalid("Informe o nome.");
  return nome;
}

function cleanMoney(value: unknown, label: string): number {
  const n = parseBRL(value);
  if (n == null || Number.isNaN(n) || n < 0 || n > 1e9) throw new Invalid(`${label} inválido.`);
  return n;
}

function cleanDate(value: unknown): string {
  const venc = String(value ?? "");
  if (!venc) return "";
  if (!isDate(venc)) throw new Invalid("Data inválida.");
  return venc;
}

function cleanMonth(value: unknown, venc: string): string {
  if (venc) return venc.slice(0, 7); // a data manda no mês
  if (!isMonth(value)) throw new Invalid("Mês inválido.");
  return value;
}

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

// Lançamentos ----------------------------------------------------------------

export interface ContaInput {
  id: string | null;
  nome: string;
  valor: string;
  venc: string;
  mes: string;
  tipo: string;
  parcial: string;
  repetir: number;
}

export async function salvarContaAction(input: ContaInput): Promise<ActionResult> {
  return run(async () => {
    const nome = cleanName(input.nome);
    const previsto = cleanMoney(input.valor, "Valor");
    const venc = cleanDate(input.venc);
    const mes = cleanMonth(input.mes, venc);
    const tipo = (TIPOS as readonly string[]).includes(input.tipo) ? input.tipo : "Gasto";
    const parcialRaw = parseBRL(input.parcial);
    if (Number.isNaN(parcialRaw)) throw new Invalid("Valor pago parcial inválido.");
    const parcial = parcialRaw && parcialRaw > 0 ? parcialRaw : null;
    const repetir = input.id ? 1 : Math.min(Math.max(Math.floor(Number(input.repetir) || 1), 1), MAX_REPEAT);

    await mutate((db) => {
      if (input.id) {
        const it = db.items.find((i) => i.id === input.id);
        if (!it) throw new Invalid("Esta conta não existe mais (pode ter sido excluída em outro aparelho).");
        Object.assign(it, { nome, tipo, previsto, venc, mes, parcial: it.pago ? null : parcial });
        return;
      }
      if (db.items.length + repetir > MAX_ROWS) throw new Invalid("Limite de lançamentos atingido.");
      for (let k = 0; k < repetir; k++) {
        const v = venc ? addMonthsToDate(venc, k) : "";
        const conta: Conta = { id: newId(db, "x"), nome, tipo, previsto, venc: v, mes: v ? v.slice(0, 7) : addMonth(mes, k), pago: false, parcial: k === 0 ? parcial : null };
        db.items.push(conta);
      }
    });
    return { mes };
  });
}

export interface EntradaInput {
  id: string | null;
  nome: string;
  valor: string;
  venc: string;
  mes: string;
  repetir: number;
}

export async function salvarEntradaAction(input: EntradaInput): Promise<ActionResult> {
  return run(async () => {
    const nome = cleanName(input.nome);
    const valor = cleanMoney(input.valor, "Valor");
    const venc = cleanDate(input.venc);
    const mes = cleanMonth(input.mes, venc);
    const repetir = input.id ? 1 : Math.min(Math.max(Math.floor(Number(input.repetir) || 1), 1), MAX_REPEAT);

    await mutate((db) => {
      if (input.id) {
        const e = db.entradas.find((x) => x.id === input.id);
        if (!e) throw new Invalid("Esta entrada não existe mais (pode ter sido excluída em outro aparelho).");
        Object.assign(e, { nome, valor, venc, mes });
        return;
      }
      if (db.entradas.length + repetir > MAX_ROWS) throw new Invalid("Limite de lançamentos atingido.");
      for (let k = 0; k < repetir; k++) {
        const v = venc ? addMonthsToDate(venc, k) : "";
        const entrada: Entrada = { id: newId(db, "x"), nome, valor, venc: v, mes: v ? v.slice(0, 7) : addMonth(mes, k), recebido: false };
        db.entradas.push(entrada);
      }
    });
    return { mes };
  });
}

export async function marcarAction(kind: Kind, id: string, value: boolean): Promise<ActionResult> {
  return run(async () => {
    await mutate((db) => {
      if (kind === "conta") {
        const it = db.items.find((i) => i.id === id);
        if (!it) throw new Invalid("Conta não encontrada.");
        it.pago = value;
        if (value) it.parcial = null;
      } else {
        const e = db.entradas.find((x) => x.id === id);
        if (!e) throw new Invalid("Entrada não encontrada.");
        e.recebido = value;
      }
    });
  });
}

export async function excluirAction(kind: Kind, id: string): Promise<ActionResult> {
  return run(async () => {
    await mutate((db) => {
      if (kind === "conta") db.items = db.items.filter((i) => i.id !== id);
      else db.entradas = db.entradas.filter((e) => e.id !== id);
    });
  });
}

// Ajustes --------------------------------------------------------------------

export async function salvarAjustesAction(input: { saldo: string; gastoSolto: string; gastoSoltoInicio: string }): Promise<ActionResult> {
  return run(async () => {
    const saldo = parseBRL(input.saldo);
    if (saldo == null || Number.isNaN(saldo) || Math.abs(saldo) > 1e9) throw new Invalid("Saldo inicial inválido.");
    const gs = parseBRL(input.gastoSolto) ?? 0;
    if (Number.isNaN(gs) || gs < 0 || gs > 1e9) throw new Invalid("Gasto solto inválido.");
    if (input.gastoSoltoInicio && !isMonth(input.gastoSoltoInicio)) throw new Invalid("Mês inicial inválido.");
    await mutate((db) => {
      db.saldoInicial = saldo;
      db.gastoSolto = gs;
      db.gastoSoltoInicio = input.gastoSoltoInicio || "9999-99";
    });
  });
}

const str = (v: unknown, max = 80) => String(v ?? "").slice(0, max);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/** Restaura de um backup, reconstruindo cada registro campo a campo (nada do arquivo entra sem validar). */
export async function importarBackupAction(json: string): Promise<ActionResult> {
  return run(async () => {
    let raw: Partial<Dados>;
    try {
      raw = JSON.parse(json);
    } catch {
      throw new Invalid("Arquivo inválido.");
    }
    if (!raw || !Array.isArray(raw.items) || !Array.isArray(raw.entradas) || typeof raw.saldoInicial !== "number") throw new Invalid("Formato de backup não reconhecido.");
    if (raw.items.length > MAX_ROWS || raw.entradas.length > MAX_ROWS) throw new Invalid("Arquivo grande demais.");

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
    if (items.some((i) => !i.mes || !i.nome) || entradas.some((e) => !e.mes || !e.nome)) throw new Invalid("Há lançamentos sem nome ou mês no arquivo.");

    await mutate((db) => {
      db.items = items;
      db.entradas = entradas;
      db.saldoInicial = raw.saldoInicial as number;
      db.saldoInicialData = isDate(raw.saldoInicialData) ? raw.saldoInicialData : db.saldoInicialData;
      db.gastoSolto = num(raw.gastoSolto);
      db.gastoSoltoInicio = isMonth(raw.gastoSoltoInicio) ? raw.gastoSoltoInicio : "9999-99";
      db.nextId = Math.max(db.nextId || 1000, num(raw.nextId));
    });
  });
}
