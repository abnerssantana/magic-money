# Magic Money

Controle de contas e entradas, pensado para o celular. Next.js 16 + [Astryx](https://www.npmjs.com/package/@astryxdesign/core) (mesma biblioteca do Singularity) + Vercel Blob.

- **Contas**: lista do mês com marcar como pago, pagamento parcial, atrasadas em destaque, filtro e repetição mensal.
- **Entradas**: o mesmo fluxo para o que você recebe.
- **Resumo**: caixa estimado, ponto mais baixo e projeção mês a mês com gráfico.
- **Ajustes**: saldo inicial, gasto solto estimado, tema claro/escuro, backup (baixar/restaurar) e sair.

## Variáveis de ambiente

| Variável | Para quê |
| --- | --- |
| `APP_PASSWORD` | Senha de acesso (obrigatória) |
| `SESSION_SECRET` | 32+ caracteres para assinar a sessão (recomendada; sem ela a sessão é derivada da senha) |
| `BLOB_READ_WRITE_TOKEN` | Criada ao conectar um Blob store **privado** ao projeto |

Sem `BLOB_READ_WRITE_TOKEN`, em desenvolvimento os dados ficam em `.data/data.json`.

## Como os dados são gravados

Tudo vive em um JSON em `magic-money/data.json` no Blob (o mesmo caminho da versão anterior, então nada se perde). Cada alteração é uma Server Action que relê o arquivo, aplica **só aquela mudança** e grava com `ifMatch` (ETag): se outro aparelho salvou no meio, relê e reaplica, então uma gravação nunca sobrescreve a outra. Na primeira alteração de cada dia, o estado anterior é copiado para `magic-money/backups/AAAA-MM-DD.json`. Preview e desenvolvimento usam o prefixo `magic-money-dev/`.

## Desenvolvimento

```bash
npm install
APP_PASSWORD=minha-senha npm run dev
```

Depois de editar `src/theme/magicTheme.ts`, rode `npm run theme` para recompilar o CSS do tema.
