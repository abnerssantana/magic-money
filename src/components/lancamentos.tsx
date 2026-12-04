"use client";

import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { Plus, Trash2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentProps, type FormEvent } from "react";
import { byDate, faltaOf, statusOf, entradasSummary, paidOf } from "@/lib/derive";
import { dispatch } from "@/lib/offline/store";
import { Invalid, newId, sanitizeOp, type Op } from "@/lib/ops";
import { addMonth, dayLabel, fmtInput, money, parseBRL, ymLabel } from "@/lib/format";
import { TIPOS, type Conta, type Entrada, type Kind } from "@/lib/types";

type Rec = Conta | Entrada;
type IsoDate = ComponentProps<typeof DateInput>["value"];
const isConta = (r: Rec): r is Conta => "previsto" in r;
const isDone = (r: Rec) => (isConta(r) ? r.pago : r.recebido);
const amountOf = (r: Rec) => (isConta(r) ? r.previsto : r.valor);

interface Props {
  kind: Kind;
  month: string;
  months: string[];
  today: string;
  records: Rec[];
  /** Contas atrasadas em todos os meses (não só neste). */
  overdue?: { count: number; total: number };
}

const COPY = {
  conta: { singular: "conta", plural: "contas", novo: "Nova conta", editar: "Editar conta", vazio: "Nenhuma conta neste mês", filtros: ["Todas", "Abertas", "Pagas"], done: "Pago", marcar: "Pagar", desfazer: "Desfazer" },
  entrada: { singular: "entrada", plural: "entradas", novo: "Nova entrada", editar: "Editar entrada", vazio: "Nenhuma entrada neste mês", filtros: ["Todas", "A receber", "Recebidas"], done: "Recebido", marcar: "Receber", desfazer: "Desfazer" },
} as const;

export function Lancamentos({ kind, month, months, today, records, overdue }: Props) {
  const copy = COPY[kind];
  const showToast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [filter, setFilter] = useState("todas");
  const [sheet, setSheet] = useState<{ record: Rec | null; n: number } | null>(null);

  // Tudo passa pelo store: a alteração aparece na hora, fica guardada no aparelho e é enviada quando houver internet.
  const list = records;
  const toggle = (id: string, done: boolean) => dispatch({ t: "marcar", kind, id, value: done });

  const rows = [...list].sort(byDate).filter((r) => (filter === "todas" ? true : filter === "abertas" ? !isDone(r) : isDone(r)));

  const contas = list.filter(isConta);
  const resumoConta = {
    previsto: contas.reduce((s, c) => s + c.previsto, 0),
    pago: contas.reduce((s, c) => s + paidOf(c), 0),
  };
  const resumoEntrada = entradasSummary(list.filter((r): r is Entrada => !isConta(r)));

  const open = (record: Rec | null) => setSheet({ record, n: 1 });

  return (
    <VStack gap={4}>
      {kind === "conta" && overdue && overdue.count > 0 && (
        <Banner
          status="error"
          title={`${overdue.count} ${overdue.count > 1 ? "contas atrasadas" : "conta atrasada"} · ${money(overdue.total)}`}
          collapsible={false}
        />
      )}

      <Card>
        <VStack gap={4}>
          <Grid columns={3} gap={3}>
            {kind === "conta" ? (
              <>
                <Stat label="Previsto" value={money(resumoConta.previsto)} />
                <Stat label="Pago" value={money(resumoConta.pago)} />
                <Stat label="Falta pagar" value={money(resumoConta.previsto - resumoConta.pago)} tone={resumoConta.previsto - resumoConta.pago <= 0.004 ? "success" : "error"} />
              </>
            ) : (
              <>
                <Stat label="Previsto" value={money(resumoEntrada.previsto)} />
                <Stat label="Recebido" value={money(resumoEntrada.recebido)} />
                <Stat label="A receber" value={money(resumoEntrada.aReceber)} tone={resumoEntrada.aReceber <= 0.004 ? "success" : undefined} />
              </>
            )}
          </Grid>
          <ProgressBar
            label={kind === "conta" ? "Contas pagas no mês" : "Entradas recebidas no mês"}
            isLabelHidden
            value={kind === "conta" ? (resumoConta.previsto > 0 ? Math.min(100, (resumoConta.pago / resumoConta.previsto) * 100) : 0) : resumoEntrada.previsto > 0 ? Math.min(100, (resumoEntrada.recebido / resumoEntrada.previsto) * 100) : 0}
            variant="success"
          />
        </VStack>
      </Card>

      <SegmentedControl label="Filtrar" value={filter} onChange={setFilter} layout="fill">
        <SegmentedControlItem value="todas" label={copy.filtros[0]} />
        <SegmentedControlItem value="abertas" label={copy.filtros[1]} />
        <SegmentedControlItem value="feitas" label={copy.filtros[2]} />
      </SegmentedControl>

      {rows.length === 0 ? (
        <EmptyState
          title={list.length === 0 ? copy.vazio : "Nada por aqui"}
          description={list.length === 0 ? `Toque em “+” para adicionar.` : "Nenhum lançamento neste filtro."}
          actions={list.length === 0 ? <Button label={`Adicionar ${copy.singular}`} variant="primary" onClick={() => open(null)} /> : undefined}
        />
      ) : (
        <List edge="flush" hasDividers>
          {rows.map((r) => {
            const finished = isDone(r);
            const st = isConta(r) ? statusOf(r, today) : null;
            return (
              <ListItem
                key={r.id}
                itemKey={r.id}
                onClick={() => open(r)}
                startContent={
                  <span onClick={(e) => e.stopPropagation()}>
                    <CheckboxInput label={finished ? `Desmarcar ${r.nome}` : `Marcar ${r.nome} como ${copy.done.toLowerCase()}`} isLabelHidden value={finished} onChange={(v) => toggle(r.id, v)} />
                  </span>
                }
                label={
                  <Text hasStrikethrough={isConta(r) && finished} color={finished ? "secondary" : "primary"} weight="semibold">
                    {r.nome}
                  </Text>
                }
                description={[isConta(r) ? r.tipo : null, r.venc ? `${isConta(r) ? "vence" : "dia"} ${dayLabel(r.venc)}` : "sem data"].filter(Boolean).join(" · ")}
                endContent={
                  <VStack gap={0.5} hAlign="end">
                    <Text weight="semibold" hasTabularNumbers>
                      {money(amountOf(r))}
                    </Text>
                    {st === "Atrasado" && <Badge variant="error" label="Atrasado" />}
                    {st === "Parcial" && isConta(r) && <Badge variant="warning" label={`Falta ${money(faltaOf(r))}`} />}
                    {finished && <Badge variant="success" label={copy.done === "Pago" ? "Pago" : "Recebido"} />}
                  </VStack>
                }
              />
            );
          })}
        </List>
      )}

      <IconButton
        label={copy.novo}
        variant="primary"
        size="lg"
        elevation="med"
        icon={<Icon icon={Plus} />}
        onClick={() => open(null)}
        className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10"
      />

      <BottomSheet label={sheet?.record ? copy.editar : copy.novo} isOpen={sheet !== null} onOpenChange={(o) => !o && setSheet(null)} purpose="form" height="tall" padding={4}>
        {sheet && (
          <SheetForm
            key={sheet.n}
            kind={kind}
            record={sheet.record}
            month={month}
            months={months}
            onClose={() => setSheet(null)}
            onSaved={(mes) => {
              setSheet(null);
              showToast({ body: sheet.record ? "Alterações salvas" : `${copy.singular[0].toUpperCase()}${copy.singular.slice(1)} adicionada` });
              if (mes !== month) router.replace(`${pathname}?mes=${mes}`);
            }}
            onDeleted={() => {
              setSheet(null);
              showToast({ body: "Lançamento excluído" });
            }}
          />
        )}
      </BottomSheet>
    </VStack>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "success" | "error" }) {
  return (
    <VStack gap={0.5}>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
      <Text weight="bold" hasTabularNumbers className={tone === "error" ? "text-error" : tone === "success" ? "text-success" : undefined}>
        {value}
      </Text>
    </VStack>
  );
}

const REPEAT = [
  { value: "1", label: "Só neste mês" },
  { value: "3", label: "Por 3 meses" },
  { value: "6", label: "Por 6 meses" },
  { value: "12", label: "Por 12 meses" },
];

function SheetForm({
  kind,
  record,
  month,
  months,
  onClose,
  onSaved,
  onDeleted,
}: {
  kind: Kind;
  record: Rec | null;
  month: string;
  months: string[];
  onClose: () => void;
  onSaved: (mes: string) => void;
  onDeleted: () => void;
}) {
  const copy = COPY[kind];
  const editing = record !== null;
  const [nome, setNome] = useState(record?.nome ?? "");
  const [valor, setValor] = useState(record ? fmtInput(amountOf(record)) : "");
  const [venc, setVenc] = useState<IsoDate>((record?.venc || undefined) as IsoDate);
  const [mes, setMes] = useState(record?.mes ?? month);
  const [tipo, setTipo] = useState(record && isConta(record) ? record.tipo : "Gasto");
  const [parcial, setParcial] = useState(record && isConta(record) && record.parcial ? fmtInput(record.parcial) : "");
  const [repetir, setRepetir] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const monthOptions = (() => {
    const set = new Set(months);
    const last = months[months.length - 1] ?? month;
    for (let k = 1; k <= 12; k++) set.add(addMonth(last, k));
    set.add(mes);
    return [...set].sort().map((m) => ({ value: m, label: ymLabel(m) }));
  })();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const op = buildOp(kind, record, { nome, valor, venc: venc ?? "", mes, tipo, parcial, repetir: Number(repetir) });
      dispatch(op);
      onSaved(op.t === "conta" || op.t === "entrada" ? op.mes : mes);
    } catch (err) {
      if (err instanceof Invalid) setError(err.message);
      else throw err;
    }
  };

  const remove = () => {
    setConfirmDelete(false);
    dispatch({ t: "excluir", kind, id: record!.id });
    onDeleted();
  };

  return (
    <form onSubmit={submit} noValidate>
      <VStack gap={4}>
        <Heading level={2} type="display-3">
          {editing ? copy.editar : copy.novo}
        </Heading>

        {error && <Banner status="error" title={error} collapsible={false} />}

        <TextInput label="Nome" size="lg" value={nome} onChange={setNome} hasAutoFocus={!editing} isRequired enterKeyHint="next" />

        <TextInput label="Valor (R$)" size="lg" value={valor} onChange={setValor} inputMode="decimal" placeholder="0,00" isRequired />
        <DateInput label={kind === "conta" ? "Vencimento" : "Data"} size="lg" value={venc} onChange={setVenc} hasClear isOptional width="100%" />

        {!venc && <Selector label="Mês" size="lg" options={monthOptions} value={mes} onChange={(v) => v && setMes(v)} presentation="adaptive" />}

        {kind === "conta" && (
          <>
            <Selector label="Tipo" size="lg" options={TIPOS.map((t) => ({ value: t, label: t }))} value={tipo} onChange={(v) => v && setTipo(v)} presentation="adaptive" />
            {record && isConta(record) && !record.pago && (
              <TextInput label="Já paguei (parcial)" size="lg" value={parcial} onChange={setParcial} inputMode="decimal" placeholder="vazio = nada pago" isOptional />
            )}
          </>
        )}

        {!editing && <Selector label="Repetir" size="lg" options={REPEAT} value={repetir} onChange={(v) => v && setRepetir(v)} presentation="adaptive" />}

        <VStack gap={2}>
          <Button type="submit" label="Salvar" variant="primary" size="lg" width="100%" />
          {editing ? (
            <Button label="Excluir" variant="ghost" size="lg" icon={<Icon icon={Trash2} />} onClick={() => setConfirmDelete(true)} width="100%" />
          ) : (
            <Button label="Cancelar" variant="ghost" size="lg" onClick={onClose} width="100%" />
          )}
        </VStack>
      </VStack>

      <AlertDialog
        isOpen={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Excluir lançamento?"
        description={`“${record?.nome}” será removido. Isso não pode ser desfeito.`}
        actionLabel="Excluir"
        cancelLabel="Cancelar"
        onAction={remove}
      />
    </form>
  );
}


interface Fields {
  nome: string;
  valor: string;
  venc: string;
  mes: string;
  tipo: string;
  parcial: string;
  repetir: number;
}

/** Monta a operação a partir do formulário. Lança Invalid com mensagem para a pessoa. */
function buildOp(kind: Kind, record: Rec | null, f: Fields): Op {
  const valor = parseBRL(f.valor);
  if (valor == null || Number.isNaN(valor)) throw new Invalid("Informe um valor válido.");
  const parcial = parseBRL(f.parcial);
  if (Number.isNaN(parcial)) throw new Invalid("Valor pago parcial inválido.");

  const creating = record === null;
  const base = {
    id: record?.id ?? null,
    // Ids gerados aqui, no aparelho: se o envio for repetido depois de uma queda de internet, não duplica.
    ids: creating ? Array.from({ length: f.repetir }, newId) : [],
    repetir: creating ? f.repetir : 1,
    nome: f.nome,
    valor,
    venc: f.venc,
    mes: f.mes,
  };
  return sanitizeOp(kind === "conta" ? { t: "conta", ...base, tipo: f.tipo, parcial } : { t: "entrada", ...base });
}
