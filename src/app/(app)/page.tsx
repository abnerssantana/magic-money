import type { Metadata } from "next";
import { Lancamentos } from "@/components/lancamentos";
import { MonthNav } from "@/components/month-nav";
import { faltaOf, statusOf } from "@/lib/derive";
import { loadMonth } from "@/lib/page-data";

export const metadata: Metadata = { title: "Contas" };

export default async function ContasPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { db, months, month, today } = await loadMonth((await searchParams).mes);
  const atrasadas = db.items.filter((i) => statusOf(i, today) === "Atrasado");

  return (
    <>
      <MonthNav months={months} current={month} />
      <Lancamentos
        key={month}
        kind="conta"
        month={month}
        months={months}
        today={today}
        records={db.items.filter((i) => i.mes === month)}
        overdue={{ count: atrasadas.length, total: atrasadas.reduce((s, i) => s + faltaOf(i), 0) }}
      />
    </>
  );
}
