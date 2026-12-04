"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VStack } from "@astryxdesign/core/VStack";
import type { ReactNode } from "react";
import { refresh, useStore } from "@/lib/offline/store";
import type { Dados } from "@/lib/types";

export function ListSkeleton() {
  return (
    <VStack gap={3} aria-busy="true">
      <Skeleton height={44} radius="rounded" />
      <Skeleton height={112} radius={4} index={1} />
      <Skeleton height={44} radius={3} index={2} />
      <Skeleton height={64} index={3} />
      <Skeleton height={64} index={4} />
      <Skeleton height={64} index={5} />
    </VStack>
  );
}

/** Mostra a tela quando há dados no aparelho; senão esqueleto (carregando) ou aviso (sem dados e sem rede). */
export function DataGate({ children }: { children: (db: Dados) => ReactNode }) {
  const { ready, view, status } = useStore();
  if (view) return <>{children(view)}</>;
  if (status === "unauth") return null; // o SyncBoot leva ao login
  if (!ready || status === "idle" || status === "syncing") return <ListSkeleton />;
  return (
    <EmptyState
      title="Sem dados neste aparelho"
      description={status === "offline" ? "Conecte-se à internet uma vez para carregar seus dados. Depois disso o app funciona sem conexão." : "Não foi possível carregar agora."}
      actions={<Button label="Tentar de novo" variant="primary" onClick={() => void refresh()} />}
    />
  );
}
