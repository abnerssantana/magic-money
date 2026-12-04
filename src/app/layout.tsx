import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PwaProvider } from "@/components/pwa-provider";
import splashDevices from "@/lib/splash-devices.json";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Magic Money", template: "%s · Magic Money" },
  description: "Controle básico de contas e entradas.",
  robots: { index: false, follow: false },
  applicationName: "Magic Money",
  // O Next só emite a versão sem prefixo; iOS mais antigos exigem esta para abrir em tela cheia.
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false }, // o iOS não transforma números em links de ligação
  // iOS: abre em tela cheia e mostra a imagem de abertura certa para cada tamanho de iPhone (claro e escuro).
  appleWebApp: {
    capable: true,
    title: "Magic Money",
    statusBarStyle: "default",
    startupImage: splashDevices.flatMap(({ w, h, dpr }) =>
      (["light", "dark"] as const).map((scheme) => ({
        url: `/splash/${w * dpr}x${h * dpr}-${scheme}.png`,
        media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait) and (prefers-color-scheme: ${scheme})`,
      })),
    ),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#121714" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={figtree.variable}>
      <body>
        <PwaProvider>
          <Providers>{children}</Providers>
        </PwaProvider>
      </body>
    </html>
  );
}
