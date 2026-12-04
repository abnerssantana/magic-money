"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useSearchParams } from "next/navigation";
import { AjustesForm } from "@/components/ajustes-form";
import { DataGate } from "@/components/data-gate";
import { Lancamentos } from "@/components/lancamentos";
import { MonthNav } from "@/components/month-nav";
import { faltaOf, projection, resolveMonth, statusOf } from "@/lib/derive";
import { allMonths } from "@/lib/derive";
import { money, thisMonth, today, ymLabel } from "@/lib/format";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ContasView() {
  const mes = useSearchParams().get("mes");
  return (
    <DataGate>
      {(db) => {
        const now = today();
        const { months, month } = resolveMonth(db, mes, now);
        const atrasadas = db.items.filter((i) => statusOf(i, now) === "Atrasado");
        return (
          <VStack gap={4}>
            <MonthNav months={months} current={month} />
            <Lancamentos
              key={month}
              kind="conta"
              month={month}
              months={months}
              today={now}
              records={db.items.filter((i) => i.mes === month)}
              overdue={{ count: atrasadas.length, total: atrasadas.reduce((s, i) => s + faltaOf(i), 0) }}
            />
          </VStack>
        );
      }}
    </DataGate>
  );
}

export function EntradasView() {
  const mes = useSearchParams().get("mes");
  return (
    <DataGate>
      {(db) => {
        const now = today();
        const { months, month } = resolveMonth(db, mes, now);
        return (
          <VStack gap={4}>
            <MonthNav months={months} current={month} />
            <Lancamentos key={month} kind="entrada" month={month} months={months} today={now} records={db.entradas.filter((e) => e.mes === month)} />
          </VStack>
        );
      }}
    </DataGate>
  );
}

export function ResumoView() {
  return (
    <DataGate>
      {(db) => {
        const { rows, minAcc, minYm, caixa, totalFalta } = projection(db, today());
        const cur = thisMonth();
        return (
          <VStack gap={4}>
            <Card>
              <Grid columns={3} gap={3}>
                <Stat label="Caixa estimado" value={money(caixa)} negative={caixa < 0} />
                <Stat label="Falta pagar" value={money(totalFalta)} />
                <Stat label="Mais baixo" value={money(minAcc)} negative={minAcc < 0} />
              </Grid>
            </Card>

            <List edge="flush" hasDividers header={<Text type="supporting" color="secondary">Mês a mês · saldo acumulado</Text>}>
              {rows.map((r) => (
                <ListItem
                  key={r.ym}
                  href={`/?mes=${r.ym}`}
                  label={
                    <Text weight={r.ym === cur ? "bold" : "semibold"} color={r.ym === cur ? "accent" : "primary"}>
                      {cap(ymLabel(r.ym))}
                    </Text>
                  }
                  description={`+ ${money(r.ent)}  ·  − ${money(r.sai + r.gs)}`}
                  endContent={
                    <VStack gap={0.5} hAlign="end">
                      <Text weight="semibold" hasTabularNumbers className={r.acc < 0 ? "text-error" : undefined}>
                        {money(r.acc)}
                      </Text>
                      {r.ym === minYm && <Badge variant="warning" label="Mais baixo" />}
                    </VStack>
                  }
                />
              ))}
            </List>

            <Text type="supporting" color="secondary">
              Acumulado = saldo inicial ({money(db.saldoInicial)}) + entradas − contas − gasto solto estimado, mês a mês. “Caixa estimado” = saldo inicial + entradas recebidas − contas pagas.
            </Text>
          </VStack>
        );
      }}
    </DataGate>
  );
}

export function AjustesView() {
  return (
    <DataGate>
      {(db) => (
        <AjustesForm
          saldo={db.saldoInicial}
          saldoData={db.saldoInicialData}
          gastoSolto={db.gastoSolto ?? 0}
          gastoSoltoInicio={db.gastoSoltoInicio}
          months={allMonths(db, today())}
          rev={db.rev}
          counts={{ contas: db.items.length, entradas: db.entradas.length }}
        />
      )}
    </DataGate>
  );
}

function Stat({ label, value, negative }: { label: string; value: string; negative?: boolean }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
      <Text weight="bold" hasTabularNumbers className={negative ? "text-error" : undefined}>
        {value}
      </Text>
    </VStack>
  );
}
