import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

// Versão do pré-cache das páginas: muda a cada deploy, então o service worker baixa a casca nova.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout.trim() ||
  "dev";

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/sw.ts",
  useNativeEsbuild: true,
  // Páginas do app, pré-carregadas na instalação para abrirem sem internet na primeira vez.
  additionalPrecacheEntries: ["/", "/entradas", "/resumo", "/ajustes", "/~offline"].map((url) => ({ url, revision })),
  // As imagens de abertura do iOS são grandes e o sistema as lê direto, sem passar pelo cache.
  globIgnores: ["public/splash/**"],
});
