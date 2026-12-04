import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { ResumoView } from "@/components/views";

export const metadata: Metadata = { title: "Resumo" };

export default function ResumoPage() {
  return (
    <>
      <Heading level={1} type="display-3">
        Resumo
      </Heading>
      <ResumoView />
    </>
  );
}
