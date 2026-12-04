import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export default function OfflinePage() {
  return (
    <EmptyState
      title="Você está sem conexão"
      description="Esta página ainda não foi salva neste aparelho. Volte para o início, que funciona sem internet."
      actions={<Button label="Ir para o início" variant="primary" href="/" />}
    />
  );
}
