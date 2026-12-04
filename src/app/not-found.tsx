import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export default function NotFound() {
  return <EmptyState title="Página não encontrada" description="Esse endereço não existe." actions={<Button label="Voltar ao início" variant="primary" href="/" />} />;
}
