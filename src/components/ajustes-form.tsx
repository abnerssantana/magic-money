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
import { importarBackupAction, sairAction } from "@/lib/actions";
import { clearLocal, dispatch, refresh, useStore } from "@/lib/offline/store";
import { Invalid, sanitizeOp } from "@/lib/ops";
import { addMonth, fmtInput, parseBRL, ymLabel } from "@/lib/format";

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
  const { ops, status } = useStore();
  const [confirmExit, setConfirmExit] = useState(false);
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
    try {
      const saldoN = parseBRL(saldoV);
      const gsN = parseBRL(gs) ?? 0;
      if (saldoN == null || Number.isNaN(saldoN)) throw new Invalid("Saldo inicial inválido.");
      if (Number.isNaN(gsN)) throw new Invalid("Gasto solto inválido.");
      dispatch(sanitizeOp({ t: "ajustes", saldo: saldoN, gastoSolto: gsN, gastoSoltoInicio: desde }));
      showToast({ body: "Ajustes salvos" });
    } catch (err) {
      if (err instanceof Invalid) setError(err.message);
      else throw err;
    }
  };

  const exit = () =>
    startExit(async () => {
      await clearLocal(); // os dados financeiros não ficam no aparelho depois de sair
      await sairAction();
    });

  const doImport = () =>
    startImport(async () => {
      setImportText(null);
      try {
        // Restaurar substitui tudo no servidor, então precisa de internet e da fila já enviada.
        if (ops.length) throw new Error("Aguarde as alterações pendentes serem enviadas.");
        const r = await importarBackupAction(importText ?? "");
        if (r.error) throw new Error(r.error);
        await refresh();
        showToast({ body: "Backup restaurado" });
      } catch (err) {
        showToast({ body: err instanceof Error && !(err instanceof TypeError) ? err.message : "Sem conexão: restaurar backup precisa de internet.", type: "error" });
      }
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
          <Button label="Salvar ajustes" variant="primary" size="lg" onClick={save} width="100%" />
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

      <Button label="Sair deste aparelho" variant="ghost" size="lg" icon={<Icon icon={LogOut} />} isLoading={pendingExit} onClick={() => (ops.length ? setConfirmExit(true) : exit())} width="100%" />

      <Text type="supporting" color="secondary" justify="center">
        {counts.contas} contas · {counts.entradas} entradas · versão dos dados {rev}
      </Text>

      <AlertDialog
        isOpen={confirmExit}
        onOpenChange={setConfirmExit}
        title="Sair com alterações pendentes?"
        description={`Há ${ops.length} alteração(ões) neste aparelho que ainda não foram enviadas${status === "offline" ? " (sem conexão)" : ""}. Se sair agora, elas serão perdidas.`}
        actionLabel="Sair mesmo assim"
        cancelLabel="Cancelar"
        onAction={exit}
      />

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
