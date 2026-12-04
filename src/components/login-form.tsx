"use client";

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Lock } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { entrarAction } from "@/lib/actions";

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await entrarAction(password);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <form onSubmit={submit}>
      <VStack gap={4}>
        {/* Nome de usuário oculto: ajuda o gerenciador de senhas a salvar e preencher. */}
        <input type="text" name="username" defaultValue="magic-money" autoComplete="username" hidden readOnly suppressHydrationWarning />
        <TextInput
          label="Senha"
          type="password"
          size="lg"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          hasAutoFocus
          isRequired
          status={error ? { type: "error", message: error } : undefined}
          statusVariant="detached"
          enterKeyHint="go"
        />
        <Button type="submit" label="Entrar" variant="primary" size="lg" icon={<Icon icon={Lock} />} isLoading={pending} width="100%" />
      </VStack>
    </form>
  );
}
