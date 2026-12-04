import { AppFrame } from "@/components/app-frame";

// Casca estática: não lê cookies nem dados. Os dados vêm do store do aparelho (e a sessão é checada
// nas rotas /api), então o service worker consegue pré-carregar estas páginas e abri-las sem internet.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppFrame>{children}</AppFrame>;
}
