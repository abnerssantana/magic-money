"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { flush, useStore } from "@/lib/offline/store";

/** Só aparece quando há algo a dizer: sem conexão, alterações na fila ou falha ao sincronizar. */
export function SyncStatus() {
  const { status, ops, view } = useStore();
  const pending = ops.length;
  if (!view) return null;

  const plural = pending === 1 ? "1 alteração" : `${pending} alterações`;

  if (status === "offline")
    return <Banner status="info" title="Sem conexão" description={pending ? `${plural} guardada${pending === 1 ? "" : "s"} neste aparelho. Enviamos quando a internet voltar.` : "Você pode continuar usando o app; as alterações ficam guardadas e são enviadas depois."} collapsible={false} />;

  if (status === "error")
    return <Banner status="warning" title="Não foi possível sincronizar" description={pending ? `${plural} aguardando envio.` : undefined} endContent={<Button label="Tentar agora" size="sm" onClick={() => void flush()} />} collapsible={false} />;

  if (pending && status === "syncing") return <Banner status="info" title={`Sincronizando ${plural}…`} collapsible={false} />;

  return null;
}
