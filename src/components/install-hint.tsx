"use client";

import { Banner } from "@astryxdesign/core/Banner";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Share } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const KEY = "mm:instalar:dispensado";
const subscribe = () => () => {};

/** No iOS não existe botão de instalar: só o menu Compartilhar do Safari. Ensina o caminho, uma vez. */
function shouldShow(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  // iPadOS 13+ se apresenta como Mac, mas tem tela de toque.
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia("(display-mode: standalone)").matches;
  // Dentro do app do Instagram, Chrome etc. no iOS o "Adicionar à Tela de Início" não existe: só vale no Safari.
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV/.test(ua);
  return ios && safari && !standalone && localStorage.getItem(KEY) !== "1";
}

export function InstallHint() {
  const eligible = useSyncExternalStore(subscribe, shouldShow, () => false);
  const [dismissed, setDismissed] = useState(false);
  if (!eligible || dismissed) return null;

  return (
    <Banner
      status="info"
      title="Instale na tela de início"
      isDismissable
      onDismiss={() => {
        localStorage.setItem(KEY, "1");
        setDismissed(true);
      }}
      dismissLabel="Dispensar"
      collapsible={false}
      description={
        <Text type="supporting">
          Toque em <Icon icon={Share} size="sm" label="Compartilhar" /> Compartilhar e depois em “Adicionar à Tela de Início”. Assim o app abre em tela cheia e funciona sem internet.
        </Text>
      }
    />
  );
}
