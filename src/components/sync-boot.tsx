"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { init, refresh, useStore } from "@/lib/offline/store";

/** Liga o store offline e leva ao login quando a sessão expira. Não renderiza nada. */
export function SyncBoot() {
  const router = useRouter();
  const { authFailures } = useStore();
  // Só conta como "sessão expirada" uma falha que acontece DEPOIS desta montagem. O estado de antes do
  // login (visita sem sessão) ainda está na memória e não pode mandar a pessoa de volta ao login.
  const baseline = useRef(authFailures);

  useEffect(() => {
    void init().then(() => refresh()); // refresh de novo a cada montagem: cobre o retorno do login
  }, []);

  useEffect(() => {
    if (authFailures > baseline.current) router.replace("/entrar");
  }, [authFailures, router]);

  return null;
}
