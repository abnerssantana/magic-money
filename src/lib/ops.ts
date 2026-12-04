// Operações de alteração, compartilhadas entre navegador e servidor.
//
// Todo lançamento vira uma operação pequena e idempotente. O navegador aplica a operação na hora
// (otimista, inclusive sem internet) e a guarda numa fila; o servidor aplica a mesma função em cima
// dos dados reais. Idempotente quer dizer que repetir uma operação (reenvio depois de a internet
// cair no meio) dá o mesmo resultado: criar usa ids gerados no aparelho e ignora id que já existe,
// "marcar" define um valor em vez de alternar, excluir de algo que não existe não faz nada.
import { addMonth, addMonthsToDate, isDate, isMonth } from "./format";
import { TIPOS, type Conta, type Dados, type Entrada, type Kind } from "./types";

export type Op =
  | { t: "marcar"; kind: Kind; id: string; value: boolean }
  | { t: "conta"; id: string | null; ids: string[]; nome: string; valor: number; venc: string; mes: string; tipo: string; parcial: number | null; repetir: number }
  | { t: "entrada"; id: string | null; ids: string[]; nome: string; valor: number; venc: string; mes: string; repetir: number }
  | { t: "excluir"; kind: Kind; id: string }
  | { t: "ajustes"; saldo: number; gastoSolto: number; gastoSoltoInicio: string };

export class Invalid extends Error {}

export const MAX_ROWS = 5000;
export const MAX_REPEAT = 36;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Gera um id no aparelho (único o bastante para não colidir com os ids antigos "i12", "e3"). */
export const newId = () => `m${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

const cents = (n: number) => Math.round(n * 100) / 100;

// Validação ------------------------------------------------------------------

function str(v: unknown, label: string, max = 80): string {
  const s = String(v ?? "").trim().slice(0, max);
  if (!s) throw new Invalid(`Informe ${label}.`);
  return s;
}

function money(v: unknown, label: string, allowNegative = false): number {
  if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 1e9 || (!allowNegative && v < 0)) throw new Invalid(`${label} inválido.`);
  return cents(v);
}

function id(v: unknown): string {
  if (typeof v !== "string" || !ID.test(v)) throw new Invalid("Identificador inválido.");
  return v;
}

function kind(v: unknown): Kind {
  if (v !== "conta" && v !== "entrada") throw new Invalid("Tipo inválido.");
  return v;
}

function dateAndMonth(vencRaw: unknown, mesRaw: unknown): { venc: string; mes: string } {
  const venc = String(vencRaw ?? "");
  if (venc && !isDate(venc)) throw new Invalid("Data inválida.");
  if (venc) return { venc, mes: venc.slice(0, 7) }; // a data manda no mês
  if (!isMonth(mesRaw)) throw new Invalid("Mês inválido.");
  return { venc: "", mes: mesRaw };
}

function creation(o: Record<string, unknown>): { id: string | null; ids: string[]; repetir: number } {
  if (o.id) return { id: id(o.id), ids: [], repetir: 1 };
  const repetir = Math.floor(Number(o.repetir));
  if (!Number.isInteger(repetir) || repetir < 1 || repetir > MAX_REPEAT) throw new Invalid("Repetição inválida.");
  if (!Array.isArray(o.ids) || o.ids.length !== repetir) throw new Invalid("Identificadores inválidos.");
  return { id: null, ids: o.ids.map(id), repetir };
}

/** Fronteira de confiança: reconstrói a operação campo a campo, sem copiar nada do que chegou. */
export function sanitizeOp(raw: unknown): Op {
  if (!raw || typeof raw !== "object") throw new Invalid("Operação inválida.");
  const o = raw as Record<string, unknown>;
  switch (o.t) {
    case "marcar":
      return { t: "marcar", kind: kind(o.kind), id: id(o.id), value: o.value === true };
    case "excluir":
      return { t: "excluir", kind: kind(o.kind), id: id(o.id) };
    case "conta": {
      const parcial = o.parcial == null ? null : money(o.parcial, "Valor pago");
      return {
        t: "conta",
        ...creation(o),
        nome: str(o.nome, "o nome"),
        valor: money(o.valor, "Valor"),
        ...dateAndMonth(o.venc, o.mes),
        tipo: (TIPOS as readonly string[]).includes(String(o.tipo)) ? String(o.tipo) : "Gasto",
        parcial: parcial && parcial > 0 ? parcial : null,
      };
    }
    case "entrada":
      return { t: "entrada", ...creation(o), nome: str(o.nome, "o nome"), valor: money(o.valor, "Valor"), ...dateAndMonth(o.venc, o.mes) };
    case "ajustes": {
      const gastoSoltoInicio = String(o.gastoSoltoInicio ?? "");
      if (gastoSoltoInicio && !isMonth(gastoSoltoInicio)) throw new Invalid("Mês inicial inválido.");
      return { t: "ajustes", saldo: money(o.saldo, "Saldo inicial", true), gastoSolto: money(o.gastoSolto, "Gasto solto"), gastoSoltoInicio: gastoSoltoInicio || "9999-99" };
    }
    default:
      throw new Invalid("Operação desconhecida.");
  }
}

// Aplicação ------------------------------------------------------------------

/** Aplica a operação em `db` (mutando). Registro que não existe mais é ignorado, nunca é erro. */
export function applyOp(db: Dados, op: Op): void {
  switch (op.t) {
    case "marcar": {
      if (op.kind === "conta") {
        const it = db.items.find((i) => i.id === op.id);
        if (it) {
          it.pago = op.value;
          if (op.value) it.parcial = null;
        }
      } else {
        const e = db.entradas.find((x) => x.id === op.id);
        if (e) e.recebido = op.value;
      }
      return;
    }
    case "excluir": {
      if (op.kind === "conta") db.items = db.items.filter((i) => i.id !== op.id);
      else db.entradas = db.entradas.filter((e) => e.id !== op.id);
      return;
    }
    case "conta": {
      if (op.id) {
        const it = db.items.find((i) => i.id === op.id);
        if (it) Object.assign(it, { nome: op.nome, tipo: op.tipo, previsto: op.valor, venc: op.venc, mes: op.mes, parcial: it.pago ? null : op.parcial });
        return;
      }
      op.ids.forEach((newId, k) => {
        if (db.items.length >= MAX_ROWS || db.items.some((i) => i.id === newId)) return;
        const venc = op.venc ? addMonthsToDate(op.venc, k) : "";
        const conta: Conta = { id: newId, nome: op.nome, tipo: op.tipo, previsto: op.valor, venc, mes: venc ? venc.slice(0, 7) : addMonth(op.mes, k), pago: false, parcial: k === 0 ? op.parcial : null };
        db.items.push(conta);
      });
      return;
    }
    case "entrada": {
      if (op.id) {
        const e = db.entradas.find((x) => x.id === op.id);
        if (e) Object.assign(e, { nome: op.nome, valor: op.valor, venc: op.venc, mes: op.mes });
        return;
      }
      op.ids.forEach((newId, k) => {
        if (db.entradas.length >= MAX_ROWS || db.entradas.some((x) => x.id === newId)) return;
        const venc = op.venc ? addMonthsToDate(op.venc, k) : "";
        const entrada: Entrada = { id: newId, nome: op.nome, valor: op.valor, venc, mes: venc ? venc.slice(0, 7) : addMonth(op.mes, k), recebido: false };
        db.entradas.push(entrada);
      });
      return;
    }
    case "ajustes": {
      db.saldoInicial = op.saldo;
      db.gastoSolto = op.gastoSolto;
      db.gastoSoltoInicio = op.gastoSoltoInicio;
      return;
    }
  }
}
