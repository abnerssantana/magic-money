const TZ = "America/Sao_Paulo";

export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (n: number) => brl.format(Math.round((n + Number.EPSILON) * 100) / 100);

/** Data de hoje no fuso do Brasil (o servidor roda em UTC). */
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
export const thisMonth = () => today().slice(0, 7);

export const isMonth = (s: unknown): s is string => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export const ymLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MESES[m - 1]} de ${y}`;
};
export const ymShort = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${MES_CURTO[m - 1]}/${String(y).slice(2)}`;
};
export const addMonth = (ym: string, k: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + k, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const dayLabel = (iso: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "");

/** Mesma data k meses depois, ajustando para o último dia quando o mês é mais curto. */
export function addMonthsToDate(iso: string, k: number): string {
  const ym = addMonth(iso.slice(0, 7), k);
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${ym}-${String(Math.min(Number(iso.slice(8, 10)), last)).padStart(2, "0")}`;
}

/** Aceita "1.234,56", "1234,56", "1234.56" e "R$ 1.234,56". null = vazio, NaN = inválido. */
export function parseBRL(input: unknown): number | null {
  let s = String(input ?? "").replace(/[R$\s]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

export const fmtInput = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));
