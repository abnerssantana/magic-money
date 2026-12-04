import "server-only";
import { allMonths } from "./derive";
import { readDb } from "./db";
import { isMonth, thisMonth, today } from "./format";
import type { Dados } from "./types";

/** Lê os dados e resolve o mês da URL: o pedido se existir, senão este mês (ou o mais próximo com dados). */
export async function loadMonth(mesParam: string | string[] | undefined): Promise<{ db: Dados; months: string[]; month: string; today: string }> {
  const db = await readDb();
  const now = today();
  const months = allMonths(db, now);
  const wanted = Array.isArray(mesParam) ? mesParam[0] : mesParam;
  const cur = thisMonth();
  let month = isMonth(wanted) && months.includes(wanted) ? wanted : months.includes(cur) ? cur : (months.find((m) => m > cur) ?? months[months.length - 1] ?? cur);
  if (!months.length) month = cur;
  return { db, months: months.length ? months : [month], month, today: now };
}
