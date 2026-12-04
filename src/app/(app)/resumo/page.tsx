import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { projection } from "@/lib/derive";
import { money, thisMonth, today, ymLabel } from "@/lib/format";
import { readDb } from "@/lib/db";

export const metadata: Metadata = { title: "Resumo" };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function ResumoPage() {
  const db = await readDb();
  const { rows, minAcc, minYm, caixa, totalFalta } = projection(db, today());
  const cur = thisMonth();

  return (
    <>
      <Heading level={1} type="display-3">
        Resumo
      </Heading>

      <Card>
        <Grid columns={3} gap={3}>
          <Stat label="Caixa estimado" value={money(caixa)} tone={caixa < 0 ? "error" : undefined} />
          <Stat label="Falta pagar" value={money(totalFalta)} />
          <Stat label="Mais baixo" value={money(minAcc)} tone={minAcc < 0 ? "error" : undefined} />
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
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "error" }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
      <Text weight="bold" hasTabularNumbers className={tone === "error" ? "text-error" : undefined}>
        {value}
      </Text>
    </VStack>
  );
}
