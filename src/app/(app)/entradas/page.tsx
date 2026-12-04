import type { Metadata } from "next";
import { Lancamentos } from "@/components/lancamentos";
import { MonthNav } from "@/components/month-nav";
import { loadMonth } from "@/lib/page-data";

export const metadata: Metadata = { title: "Entradas" };

export default async function EntradasPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { db, months, month, today } = await loadMonth((await searchParams).mes);

  return (
    <>
      <MonthNav months={months} current={month} />
      <Lancamentos key={month} kind="entrada" month={month} months={months} today={today} records={db.entradas.filter((e) => e.mes === month)} />
    </>
  );
}
