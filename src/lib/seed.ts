import type { Conta, Dados, Entrada } from "./types";

// Dados iniciais (cronograma da planilha Controle, dez/2026 a dez/2027).
// Usados só na primeira gravação, quando ainda não existe arquivo no Blob.
export function seedData(): Dados {
  const months: string[] = [];
  for (let i = 0; i < 13; i++) {
    const y = 2026 + Math.floor((11 + i) / 12);
    const m = ((11 + i) % 12) + 1;
    months.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  const lastDay = (ym: string) => {
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m, 0).getDate();
  };
  const d = (ym: string, day: number) => `${ym}-${String(Math.min(day, lastDay(ym))).padStart(2, "0")}`;
  const mp = [4454.38, 581.23, 321.57, 224.97, 201.79, 201.79, 46.3, 46.3];
  const itau = [2390.79, 501.26, 119.8, 119.8, 119.8, 119.8];
  const brad = [1696.43, 503.18, 463.19, 463.19, 351.77, 351.77, 351.77, 351.77, 324.48];
  const efi = [2286.55];

  const items: Conta[] = [];
  let n = 0;
  const add = (mes: string, venc: string, nome: string, tipo: string, previsto: number) =>
    items.push({ id: `i${++n}`, mes, venc, nome, tipo, previsto: Math.round(previsto * 100) / 100, pago: false, parcial: null });

  months.forEach((ym, i) => {
    add(ym, d(ym, 2), "Carro", "Fixo", 1439);
    if (i < mp.length) add(ym, d(ym, 4), "Mercado Pago (fatura)", "Cartão", mp[i]);
    add(ym, d(ym, 5), "Casa", "Fixo", 660);
    if (i >= 1) add(ym, d(ym, 15), "Empréstimo Bradesco (parcela)", "Empréstimo", 664);
    add(ym, d(ym, 20), "Apartamento", "Fixo", i === 0 ? 2200 : i === 1 ? 2020 : 1920);
    add(ym, d(ym, 20), "Consórcio", "Fixo", 810);
    if (i < 4) add(ym, d(ym, 30), "Praia", "Fixo", 360);
    if (i < itau.length) add(ym, "", "Itaú (fatura)", "Cartão", itau[i]);
    if (i < brad.length) add(ym, "", "Bradesco (fatura)", "Cartão", brad[i]);
    if (i < efi.length) add(ym, "", "Efí (fatura)", "Cartão", efi[i]);
  });

  const entradas: Entrada[] = [];
  let e = 0;
  const addE = (mes: string, venc: string, nome: string, valor: number) => entradas.push({ id: `e${++e}`, mes, venc, nome, valor, recebido: false });
  months.forEach((ym, i) => {
    addE(ym, d(ym, 5), "Salário", 5000);
    addE(ym, d(ym, 15), "Repasse do app / extras", i === 0 ? 2200 : 2000);
    if (i === 0) {
      addE(ym, d(ym, 4), "Empréstimo Bradesco (liberação)", 9020);
      addE(ym, d(ym, 18), "13º salário (aprox.)", 1800);
    }
  });

  return { rev: 0, saldoInicial: 1020, saldoInicialData: "2026-12-01", gastoSolto: 500, gastoSoltoInicio: "2027-01", items, entradas, nextId: 1000 };
}
