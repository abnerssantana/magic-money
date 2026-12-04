"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import type { ReactNode } from "react";

/**
 * Registra o service worker (gerado em /serwist/sw.js pela rota do Serwist). Fica desligado em
 * desenvolvimento: o cache do service worker atrapalha o hot reload. Para testar o offline, use
 * `npm run build && npm start`.
 */
export function PwaProvider({ children }: { children: ReactNode }) {
  return (
    <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"} reloadOnOnline={false}>
      {children}
    </SerwistProvider>
  );
}
