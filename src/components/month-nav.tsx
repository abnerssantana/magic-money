"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { thisMonth, ymLabel } from "@/lib/format";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Navegação de mês por URL (?mes=AAAA-MM): funciona com voltar do navegador e links. */
export function MonthNav({ months, current }: { months: string[]; current: string }) {
  const i = months.indexOf(current);
  const prev = i > 0 ? months[i - 1] : null;
  const next = i >= 0 && i < months.length - 1 ? months[i + 1] : null;
  const now = thisMonth();

  return (
    <HStack justify="between" align="center" gap={2}>
      <IconButton label="Mês anterior" variant="ghost" size="lg" icon={<Icon icon={ChevronLeft} />} href={prev ? `?mes=${prev}` : undefined} isDisabled={!prev} />
      <VStack align="center" gap={0}>
        <Text type="large" weight="bold" textWrap="nowrap">
          {cap(ymLabel(current))}
        </Text>
        {current !== now && months.includes(now) && <Button label="Ir para este mês" variant="ghost" size="sm" href={`?mes=${now}`} />}
      </VStack>
      <IconButton label="Próximo mês" variant="ghost" size="lg" icon={<Icon icon={ChevronRight} />} href={next ? `?mes=${next}` : undefined} isDisabled={!next} />
    </HStack>
  );
}
