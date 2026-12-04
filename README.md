# Magic Money

Controle de contas e entradas, pensado para o celular (iOS em primeiro lugar) e que **funciona sem internet**. Next.js 16 + [Astryx](https://www.npmjs.com/package/@astryxdesign/core) (mesma biblioteca do Singularity) + Vercel Blob + [Serwist](https://serwist.pages.dev) para o PWA.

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

## Modo offline

O app é offline-first: a tela nunca lê direto do servidor, e sim de uma cópia guardada no aparelho (IndexedDB).

- **Abrir sem internet**: o service worker (Serwist) pré-carrega as quatro telas e os arquivos do app na instalação. Os dados vêm da cópia local.
- **Alterar sem internet**: toda alteração (criar, editar, excluir, marcar pago/recebido, ajustes) vira uma *operação* pequena e idempotente (`src/lib/ops.ts`). Ela é aplicada na hora na tela e entra numa fila no aparelho. Um aviso mostra "Sem conexão" e quantas alterações aguardam.
- **Voltar a internet**: a fila é enviada em lote para `/api/sync`, que aplica tudo numa única gravação. Os ids dos lançamentos novos são gerados no aparelho, então reenviar depois de uma queda não duplica. Sincroniza ao voltar a conexão, ao reabrir o app e a cada 20 s enquanto há algo pendente (o iOS não tem Background Sync).
- **Privacidade**: os dados financeiros ficam só no IndexedDB (o service worker nunca os coloca no Cache Storage) e são apagados ao sair da conta.
- **Conflitos**: vale a última gravação. Se um lançamento foi excluído em outro aparelho, a alteração feita offline sobre ele é ignorada.
- Restaurar backup e baixar backup precisam de internet.

### Instalar no iPhone

Abra o site no **Safari** → Compartilhar → **Adicionar à Tela de Início**. O app mostra essa dica sozinho na primeira visita. Ícone (180×180), imagens de abertura para 10 tamanhos de iPhone (claro e escuro), barra de status e áreas seguras já estão configurados. Para regenerar os PNGs depois de mudar `src/app/icon.svg`: `npm run pwa:assets`.

### Testar o offline

O service worker fica desligado em `npm run dev`. Para testar:

```bash
npm run build
MAGIC_MONEY_LOCAL=1 APP_PASSWORD=minha-senha npm start   # dados em .data/data.json
```

No DevTools → Network, marque *Offline*. (`MAGIC_MONEY_LOCAL` serve só para teste local; na Vercel não defina.)

## Como os dados são gravados no servidor

Tudo vive em um JSON em `magic-money/data.json` no Blob (o mesmo caminho da versão anterior, então nada se perde). `/api/sync` relê o arquivo, aplica o lote de operações e grava com `ifMatch` (ETag): se outro aparelho salvou no meio, relê e reaplica, então uma gravação nunca sobrescreve a outra. Na primeira alteração de cada dia, o estado anterior é copiado para `magic-money/backups/AAAA-MM-DD.json`. Preview e desenvolvimento usam o prefixo `magic-money-dev/`.

## Desenvolvimento

```bash
npm install
APP_PASSWORD=minha-senha npm run dev
```

Depois de editar `src/theme/magicTheme.ts`, rode `npm run theme` para recompilar o CSS do tema.
