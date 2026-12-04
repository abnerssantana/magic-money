import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { AjustesView } from "@/components/views";

export const metadata: Metadata = { title: "Ajustes" };

export default function AjustesPage() {
  return (
    <>
      <Heading level={1} type="display-3">
        Ajustes
      </Heading>
      <AjustesView />
    </>
  );
}
