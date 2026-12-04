"use client";

import { AppShell } from "@astryxdesign/core/AppShell";
import { Icon } from "@astryxdesign/core/Icon";
import { Section } from "@astryxdesign/core/Section";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ListChecks, HandCoins, ChartColumn, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { InstallHint } from "@/components/install-hint";
import { SyncBoot } from "@/components/sync-boot";
import { SyncStatus } from "@/components/sync-status";

const TABS = [
  { href: "/", label: "Contas", icon: ListChecks, keepMonth: true },
  { href: "/entradas", label: "Entradas", icon: HandCoins, keepMonth: true },
  { href: "/resumo", label: "Resumo", icon: ChartColumn, keepMonth: false },
  { href: "/ajustes", label: "Ajustes", icon: Settings, keepMonth: false },
];

function BottomTabs() {
  const pathname = usePathname();
  const mes = useSearchParams().get("mes");
  const current = TABS.find((t) => (t.href === "/" ? pathname === "/" : pathname.startsWith(t.href)))?.href ?? "/";

  return (
    <Section variant="section" padding={0} dividers={["top"]} className="fixed inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)]">
      <nav aria-label="Principal">
        <HStack>
          {TABS.map((t) => {
            const active = t.href === current;
            return (
              <Link
                key={t.href}
                href={t.keepMonth && mes ? `${t.href}?mes=${mes}` : t.href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-2"
              >
                <Icon icon={t.icon} size="md" color={active ? "accent" : "secondary"} />
                <Text type="supporting" size="xsm" weight={active ? "bold" : "medium"} color={active ? "accent" : "secondary"}>
                  {t.label}
                </Text>
              </Link>
            );
          })}
        </HStack>
      </nav>
    </Section>
  );
}

/** Coluna única de largura de celular, com a barra de abas fixa embaixo. */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell variant="wash" contentPadding={0}>
      <SyncBoot />
      <VStack gap={4} paddingInline={4} paddingBlockStart={4} className="mx-auto w-full max-w-[560px] pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        <SyncStatus />
        <InstallHint />
        {children}
      </VStack>
      <Suspense fallback={null}>
        <BottomTabs />
      </Suspense>
    </AppShell>
  );
}
