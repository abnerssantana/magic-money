import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/data-gate";
import { ContasView } from "@/components/views";

export const metadata: Metadata = { title: "Contas" };

export default function ContasPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ContasView />
    </Suspense>
  );
}
