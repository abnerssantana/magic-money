"use client";

import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { Download, LogOut, Upload } from "lucide-react";
import { useTheme } from "next-themes";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { importarBackupAction, sairAction, salvarAjustesAction } from "@/lib/actions";
import { addMonth, fmtInput, ymLabel } from "@/lib/format";

interface Props {
  saldo: number;
  saldoData?: string;
  gastoSolto: number;
  gastoSoltoInicio?: string;
  months: string[];
  rev: number;
  counts: { contas: number; entradas: number };
}

const subscribe = () => () => {};

export function AjustesForm({ saldo, saldoData, gastoSolto, gastoSoltoInicio, months, rev, counts }: Props) {
  const showToast = useToast();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [pendingSave, startSave] = useTransition();
  const [pendingImport, startImport] = useTransition();
  const [pendingExit, startExit] = useTransition();

  const [saldoV, setSaldoV] = useState(fmtInput(saldo));
  const [gs, setGs] = useState(fmtInput(gastoSolto));
  const [desde, setDesde] = useState(gastoSoltoInicio && gastoSoltoInicio !== "9999-99" ? gastoSoltoInicio : "");
  const [error, setError] = useState<string | null>(null);
  const [importText, setImportText] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const monthOptions = (() => {
    const set = new Set(months);
    const last = months[months.length - 1];
    if (last) for (let k = 1; k <= 12; k++) set.add(addMonth(last, k));
    if (desde) set.add(desde);
    return [{ value: "", label: "Desde o início" }, ...[...set].sort().map((m) => ({ value: m, label: ymLabel(m) }))];
  })();

  const save = () => {
    setError(null);
    startSave(async () => {
      const r = await salvarAjustesAction({ saldo: saldoV, gastoSolto: gs, gastoSoltoInicio: desde });
      if (r.error) setError(r.error);
      else showToast({ body: "Ajustes salvos" });
    });
  };

  const doImport = () =>
    startImport(async () => {
      const r = await importarBackupAction(importText ?? "");
      setImportText(null);
      if (r.error) showToast({ body: r.error, type: "error" });
      else showToast({ body: "Backup restaurado" });
    });

  return (
    <VStack gap={4}>
      {error && <Banner status="error" title={error} collapsible={false} />}

      <Card>
        <VStack gap={4}>
          <Heading level={2} type="display-3">
            Saldo inicial
          </Heading>
          <TextInput
            label="Em caixa"
            description={saldoData ? `Quanto havia em ${saldoData.split("-").reverse().join("/")}` : undefined}
            size="lg"
            value={saldoV}
            onChange={setSaldoV}
            inputMode="decimal"
            startIcon="R$"
          />
        </VStack>
      </Card>

      <Card>
        <VStack gap={4}>
          <Heading level={2} type="display-3">
            Gasto solto estimado
          </Heading>
          <Text color="secondary">Comida, combustível e o que não é conta fixa. Entra no Resumo como saída mensal.</Text>
          <TextInput label="Por mês (R$)" size="lg" value={gs} onChange={setGs} inputMode="decimal" placeholder="0,00" />
          <Selector label="A partir de" size="lg" options={monthOptions} value={desde} onChange={(v) => setDesde(v ?? "")} presentation="adaptive" />
          <Button label="Salvar ajustes" variant="primary" size="lg" isLoading={pendingSave} onClick={save} width="100%" />
        </VStack>
      </Card>

      <Card>
        <VStack gap={4}>
          <Heading level={2} type="display-3">
            Aparência
          </Heading>
          {mounted && (
            <SegmentedControl label="Aparência" value={theme ?? "system"} onChange={setTheme} layout="fill">
              <SegmentedControlItem value="system" label="Automático" />
              <SegmentedControlItem value="light" label="Claro" />
              <SegmentedControlItem value="dark" label="Escuro" />
            </SegmentedControl>
          )}
        </VStack>
      </Card>

      <Card>
        <VStack gap={4}>
          <Heading level={2} type="display-3">
            Backup
          </Heading>
          <Text color="secondary">Os dados ficam num arquivo privado no Vercel Blob, com cópia automática do dia anterior. Você também pode baixar ou restaurar um arquivo.</Text>
          <Button label="Baixar backup (JSON)" variant="secondary" size="lg" icon={<Icon icon={Download} />} href="/backup" width="100%" />
          <Button label="Restaurar de arquivo…" variant="secondary" size="lg" icon={<Icon icon={Upload} />} onClick={() => file.current?.click()} isLoading={pendingImport} width="100%" />
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) setImportText(await f.text());
            }}
          />
        </VStack>
      </Card>

      <Button label="Sair deste aparelho" variant="ghost" size="lg" icon={<Icon icon={LogOut} />} isLoading={pendingExit} onClick={() => startExit(() => sairAction())} width="100%" />

      <Text type="supporting" color="secondary" justify="center">
        {counts.contas} contas · {counts.entradas} entradas · versão dos dados {rev}
      </Text>

      <AlertDialog
        isOpen={importText !== null}
        onOpenChange={(o) => !o && setImportText(null)}
        title="Restaurar backup?"
        description="Todos os dados atuais serão substituídos pelo conteúdo do arquivo. Uma cópia do estado de hoje fica guardada."
        actionLabel="Restaurar"
        cancelLabel="Cancelar"
        onAction={doImport}
      />
    </VStack>
  );
}
