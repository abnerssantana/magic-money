// Store offline-first: a tela sempre lê daqui, nunca direto do servidor.
//
//   base  = último estado confirmado pelo servidor (guardado no IndexedDB do aparelho)
//   ops   = operações feitas aqui que o servidor ainda não confirmou (também no IndexedDB)
//   view  = base + ops, o que a tela mostra
//
// Sem internet, o app abre a partir do IndexedDB e continua aceitando alterações, que ficam na fila.
// Com internet, a fila é enviada em lote para /api/sync e a resposta vira a nova base.
import { del, get, set } from "idb-keyval";
import { useSyncExternalStore } from "react";
import { applyOp, type Op } from "../ops";
import type { Dados } from "../types";

const KEY = "mm:estado:v1";
const POLL_MS = 20_000; // confere a fila e, de tempos em tempos, o servidor
const STALE_MS = 90_000; // idade máxima da base antes de buscar de novo (app em primeiro plano)

export type SyncStatus = "idle" | "syncing" | "offline" | "error" | "unauth";

export interface StoreState {
  /** O IndexedDB já foi lido (antes disso a tela mostra o esqueleto). */
  ready: boolean;
  base: Dados | null;
  ops: Op[];
  /** base + ops. */
  view: Dados | null;
  status: SyncStatus;
  /** Operações que o servidor recusou por inválidas (não trava a fila). */
  rejected: number;
  /** Quantas vezes o servidor respondeu 401 (sessão expirada). Contador, não flag, para não vazar de um login para o outro. */
  authFailures: number;
}

const SERVER_STATE: StoreState = { ready: false, base: null, ops: [], view: null, status: "idle", rejected: 0, authFailures: 0 };

let state: StoreState = SERVER_STATE;
const listeners = new Set<() => void>();

function computeView(base: Dados | null, ops: Op[]): Dados | null {
  if (!base) return null;
  const view = structuredClone(base);
  for (const op of ops) applyOp(view, op);
  return view;
}

function setState(patch: Partial<StoreState>) {
  const next = { ...state, ...patch };
  if ("base" in patch || "ops" in patch) next.view = computeView(next.base, next.ops);
  state = next;
  listeners.forEach((l) => l());
}

const persist = () => set(KEY, { base: state.base, ops: state.ops }).catch(() => {});
const isNetworkError = (e: unknown) => e instanceof TypeError; // fetch sem rede (no iOS: "Load failed")

let flushing: Promise<void> | null = null;
let refreshing: Promise<void> | null = null;
let lastSync = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

/** Envia a fila ao servidor. Seguro chamar a qualquer hora: se já há um envio, espera por ele. */
export function flush(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    try {
      while (state.ops.length) {
        const sent = state.ops.length;
        setState({ status: "syncing" });
        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ops: state.ops.slice(0, sent) }),
          cache: "no-store",
        });
        if (res.status === 401) return setState({ status: "unauth", authFailures: state.authFailures + 1 });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { data, rejected } = (await res.json()) as { data: Dados; rejected: number };
        // Tira da fila só o que foi enviado; o que foi feito durante o envio continua e vai no próximo giro.
        setState({ base: data, ops: state.ops.slice(sent), status: "idle", rejected: state.rejected + rejected });
        lastSync = Date.now();
        await persist();
      }
    } catch (error) {
      setState({ status: isNetworkError(error) ? "offline" : "error" });
      if (!isNetworkError(error) && !retryTimer) retryTimer = setTimeout(() => ((retryTimer = null), void flush()), 15_000);
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

/** Atualiza a base a partir do servidor (ou envia a fila, se houver). */
export function refresh(): Promise<void> {
  if (state.ops.length) return flush();
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await fetch("/api/data", { cache: "no-store" });
      if (res.status === 401) return setState({ status: "unauth", authFailures: state.authFailures + 1 });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data } = (await res.json()) as { data: Dados };
      lastSync = Date.now();
      // Nunca volta no tempo: uma resposta lenta e antiga não pode sobrescrever uma base mais nova.
      if (!state.base || data.rev > state.base.rev) {
        setState({ base: data, status: "idle" });
        await persist();
      } else if (state.status !== "idle") setState({ status: "idle" });
    } catch (error) {
      setState({ status: isNetworkError(error) ? "offline" : "error" });
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Aplica a operação na hora, guarda na fila e tenta enviar. É o único caminho de escrita da tela. */
export function dispatch(op: Op): void {
  if (!state.base) return;
  setState({ ops: [...state.ops, op] });
  void persist();
  void flush();
}

let started = false;

/** Abre o estado do aparelho e liga os gatilhos de sincronização. Chamar uma vez, no navegador. */
export async function init(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const saved = await get<{ base: Dados | null; ops: Op[] }>(KEY);
    setState(saved?.base ? { ready: true, base: saved.base, ops: saved.ops ?? [] } : { ready: true });
  } catch {
    setState({ ready: true });
  }
  // Pede ao iOS/Android para não apagar os dados do app por falta de espaço.
  void navigator.storage?.persist?.();

  const visible = () => document.visibilityState === "visible";
  window.addEventListener("online", () => void refresh());
  document.addEventListener("visibilitychange", () => visible() && void refresh());
  setInterval(() => {
    if (visible() && (state.ops.length || Date.now() - lastSync > STALE_MS)) void refresh();
  }, POLL_MS);
  void refresh();
}

/** Apaga tudo que o aparelho guardou (ao sair da conta). */
export async function clearLocal(): Promise<void> {
  await del(KEY).catch(() => {});
  state = { ...SERVER_STATE, ready: true, authFailures: state.authFailures };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useStore = (): StoreState => useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
