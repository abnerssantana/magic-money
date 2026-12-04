"use client";

import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { LinkProvider } from "@astryxdesign/core/Link";
import ptBR from "@astryxdesign/core/locales/pt-BR.generated.js";
import { Theme } from "@astryxdesign/core/theme";
import Link from "next/link";
import { ThemeProvider, useTheme } from "next-themes";
import { useSyncExternalStore, type ReactNode } from "react";
import { magicTheme } from "@/theme/magic";

const subscribe = () => () => {};

/**
 * O next-themes é dono do modo claro/escuro (classe .dark no <html>, antes da pintura).
 * O Theme do Astryx só recebe o modo depois de montar, então não há divergência de hidratação.
 */
function AstryxTheme({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const mode = !mounted ? "system" : resolvedTheme === "dark" ? "dark" : "light";

  return (
    <Theme theme={magicTheme} mode={mode}>
      <InternationalizationProvider locale="pt-BR" messages={{ "pt-BR": ptBR }}>
        <LinkProvider component={Link}>{children}</LinkProvider>
      </InternationalizationProvider>
    </Theme>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AstryxTheme>{children}</AstryxTheme>
    </ThemeProvider>
  );
}
