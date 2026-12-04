import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { AjustesForm } from "@/components/ajustes-form";
import { allMonths } from "@/lib/derive";
import { readDb } from "@/lib/db";
import { today } from "@/lib/format";

export const metadata: Metadata = { title: "Ajustes" };

export default async function AjustesPage() {
  const db = await readDb();
  return (
    <>
      <Heading level={1} type="display-3">
        Ajustes
      </Heading>
      <AjustesForm
        saldo={db.saldoInicial}
        saldoData={db.saldoInicialData}
        gastoSolto={db.gastoSolto ?? 0}
        gastoSoltoInicio={db.gastoSoltoInicio}
        months={allMonths(db, today())}
        rev={db.rev}
        counts={{ contas: db.items.length, entradas: db.entradas.length }}
      />
    </>
  );
}
