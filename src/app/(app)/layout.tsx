import { AppFrame } from "@/components/app-frame";
import { requireSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <AppFrame>{children}</AppFrame>;
}
