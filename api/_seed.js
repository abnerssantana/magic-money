// Dados iniciais (cronograma da planilha Controle, dez/2026 a dez/2027)
const months = [];
for (let i = 0; i < 13; i++) { const y = 2026 + Math.floor((11 + i) / 12); const m = ((11 + i) % 12) + 1; months.push(`${y}-${String(m).padStart(2, '0')}`); }
const lastDay = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const d = (ym, day) => `${ym}-${String(Math.min(day, lastDay(ym))).padStart(2, '0')}`;
const mp = [4454.38, 581.23, 321.57, 224.97, 201.79, 201.79, 46.3, 46.3];
const itau = [2390.79, 501.26, 119.8, 119.8, 119.8, 119.8];
const brad = [1696.43, 503.18, 463.19, 463.19, 351.77, 351.77, 351.77, 351.77, 324.48];
const efi = [2286.55];
const items = []; let n = 0;
const add = (mes, venc, nome, tipo, previsto) => items.push({ id: 'i' + (++n), mes, venc, nome, tipo, previsto: Math.round(previsto * 100) / 100, pago: false, parcial: null });
months.forEach((ym, i) => {
  add(ym, d(ym, 2), 'Carro', 'Fixo', 1439);
  if (i < mp.length) add(ym, d(ym, 4), 'Mercado Pago (fatura)', 'Cartão', mp[i]);
  add(ym, d(ym, 5), 'Casa', 'Fixo', 660);
  if (i >= 1) add(ym, d(ym, 15), 'Empréstimo Bradesco (parcela)', 'Empréstimo', 664);
  add(ym, d(ym, 20), 'Apartamento', 'Fixo', i === 0 ? 2200 : i === 1 ? 2020 : 1920);
  add(ym, d(ym, 20), 'Consórcio', 'Fixo', 810);
  if (i < 4) add(ym, d(ym, 30), 'Praia', 'Fixo', 360);
  if (i < itau.length) add(ym, '', 'Itaú (fatura)', 'Cartão', itau[i]);
  if (i < brad.length) add(ym, '', 'Bradesco (fatura)', 'Cartão', brad[i]);
  if (i < efi.length) add(ym, '', 'Efí (fatura)', 'Cartão', efi[i]);
});
const entradas = []; let e = 0;
months.forEach((ym, i) => {
  entradas.push({ id: 'e' + (++e), mes: ym, venc: d(ym, 5), nome: 'Salário', valor: 5000, recebido: false });
  entradas.push({ id: 'e' + (++e), mes: ym, venc: d(ym, 15), nome: 'Repasse do app / extras', valor: i === 0 ? 2200 : 2000, recebido: false });
  if (i === 0) {
    entradas.push({ id: 'e' + (++e), mes: ym, venc: d(ym, 4), nome: 'Empréstimo Bradesco (liberação)', valor: 9020, recebido: false });
    entradas.push({ id: 'e' + (++e), mes: ym, venc: d(ym, 18), nome: '13º salário (aprox.)', valor: 1800, recebido: false });
  }
});
const data = { rev: 0, saldoInicial: 1020, saldoInicialData: '2026-12-01', gastoSolto: 500, gastoSoltoInicio: '2027-01', items, entradas, nextId: 1000 };
export default data;
