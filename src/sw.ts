/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import { ExpirationPlugin, NetworkFirst, NetworkOnly, Serwist, type PrecacheEntry, type RuntimeCaching, type SerwistGlobalConfig } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const DAY = 24 * 60 * 60;

// Regras nossas vêm antes do defaultCache (vale a primeira que combinar).
const runtimeCaching: RuntimeCaching[] = [
  // Dados financeiros nunca vão para o Cache Storage: a única cópia no aparelho é a do IndexedDB,
  // que o app apaga ao sair da conta. Sem rede, a falha chega ao app, que cuida da fila.
  {
    matcher: ({ sameOrigin, url }) => sameOrigin && (url.pathname.startsWith("/api/") || url.pathname === "/backup"),
    handler: new NetworkOnly(),
  },
  // Navegação entre as telas: rede primeiro, mas cai no que está salvo se a rede demorar mais de 3 s
  // (comum no celular) ou falhar. O padrão do Serwist expira em 1 dia; aqui são 30.
  {
    matcher: ({ request, sameOrigin }) => sameOrigin && request.headers.get("RSC") === "1",
    handler: new NetworkFirst({
      cacheName: "pages-rsc",
      networkTimeoutSeconds: 3,
      plugins: [new ExpirationPlugin({ maxEntries: 32, maxAgeSeconds: 30 * DAY })],
    }),
  },
  ...defaultCache,
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching,
  // Documento que não está salvo e não há rede: página de aviso, em vez do erro do navegador.
  fallbacks: {
    entries: [{ url: "/~offline", matcher: ({ request }) => request.destination === "document" }],
  },
});

serwist.addEventListeners();
