import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { connection } from "next/server";
import { LoginForm } from "@/components/login-form";
import { isConfigured } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage() {
  // Lê as variáveis de ambiente a cada acesso, não no build.
  await connection();
  const configured = isConfigured();

  return (
    <VStack gap={6} minHeight="100dvh" justify="center" paddingInline={5} paddingBlock={8} className="mx-auto w-full max-w-[400px]">
      <VStack gap={1}>
        <Heading level={1} type="display-2">
          Magic Money
        </Heading>
        <Text color="secondary">Controle básico das suas contas.</Text>
      </VStack>
      {configured ? <LoginForm /> : <Text color="secondary">Defina APP_PASSWORD nas variáveis de ambiente do projeto para liberar o acesso.</Text>}
    </VStack>
  );
}
