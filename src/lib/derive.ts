import type { Conta, Dados, Entrada } from "./types";

export type Status = "Pago" | "Parcial" | "Atrasado" | "Pendente";

export const paidOf = (it: Conta) => (it.pago ? it.previsto : Math.min(Math.max(it.parcial || 0, 0), it.previsto));
export const faltaOf = (it: Conta) => Math.max(it.previsto - paidOf(it), 0);

export function statusOf(it: Conta, today: string): Status {
  if (faltaOf(it) <= 0.004) return "Pago";
  if (paidOf(it) > 0) return "Parcial";
  if (it.venc && it.venc < today) return "Atrasado";
  return "Pendente";
}

export const byDate = (a: { venc: string; nome: string }, b: { venc: string; nome: string }) =>
  (a.venc || "9999-99-99").localeCompare(b.venc || "9999-99-99") || a.nome.localeCompare(b.nome);

const sum = <T,>(list: T[], f: (x: T) => number) => list.reduce((s, x) => s + f(x), 0);

/** Meses com lançamentos, mais o mês atual se cair no meio do intervalo. */
export function allMonths(d: Dados, today: string): string[] {
  const set = new Set([...d.items.map((i) => i.mes), ...d.entradas.map((e) => e.mes)]);
  const list = [...set].sort();
  const cur = today.slice(0, 7);
  if (!list.includes(cur) && list.length && cur > list[0] && cur < list[list.length - 1]) list.push(cur);
  return list.sort();
}

export function monthSummary(d: Dados, ym: string, today: string) {
  const contas = d.items.filter((i) => i.mes === ym);
  const previsto = sum(contas, (i) => i.previsto);
  const pago = sum(contas, paidOf);
  const atrasadas = d.items.filter((i) => statusOf(i, today) === "Atrasado");
  return {
    previsto,
    pago,
    falta: previsto - pago,
    pct: previsto > 0 ? Math.min(100, (pago / previsto) * 100) : 0,
    atrasadas: atrasadas.length,
    atrasadasTotal: sum(atrasadas, faltaOf),
  };
}

export function entradasSummary(list: Entrada[]) {
  const previsto = sum(list, (e) => e.valor);
  const recebido = sum(list.filter((e) => e.recebido), (e) => e.valor);
  return { previsto, recebido, aReceber: previsto - recebido };
}

export interface ProjectionRow {
  ym: string;
  ent: number;
  sai: number;
  gs: number;
  saldo: number;
  acc: number;
  falta: number;
}

export function projection(d: Dados, today: string) {
  const months = allMonths(d, today);
  let acc = d.saldoInicial;
  let minAcc = Infinity;
  let minYm: string | null = null;
  const rows: ProjectionRow[] = months.map((ym) => {
    const ent = sum(d.entradas.filter((e) => e.mes === ym), (e) => e.valor);
    const itens = d.items.filter((i) => i.mes === ym);
    const sai = sum(itens, (i) => i.previsto);
    const falta = sum(itens, faltaOf);
    const gs = ym >= (d.gastoSoltoInicio || "9999-99") ? d.gastoSolto || 0 : 0;
    acc += ent - sai - gs;
    if (acc < minAcc) {
      minAcc = acc;
      minYm = ym;
    }
    return { ym, ent, sai, gs, saldo: ent - sai - gs, acc, falta };
  });
  const caixa = d.saldoInicial + sum(d.entradas.filter((e) => e.recebido), (e) => e.valor) - sum(d.items, paidOf);
  return { rows, minAcc: rows.length ? minAcc : d.saldoInicial, minYm, caixa, totalFalta: sum(d.items, faltaOf) };
}

/** Mês mostrado: o pedido na URL se tiver dados, senão este mês (ou o mais próximo com dados). */
export function resolveMonth(d: Dados, mesParam: string | null | undefined, today: string): { months: string[]; month: string } {
  const months = allMonths(d, today);
  const cur = today.slice(0, 7);
  const month = mesParam && months.includes(mesParam) ? mesParam : months.includes(cur) ? cur : (months.find((m) => m > cur) ?? months[months.length - 1] ?? cur);
  return { months: months.length ? months : [month], month };
}
