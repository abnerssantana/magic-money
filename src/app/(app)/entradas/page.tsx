import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/data-gate";
import { EntradasView } from "@/components/views";

export const metadata: Metadata = { title: "Entradas" };

export default function EntradasPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <EntradasView />
    </Suspense>
  );
}
