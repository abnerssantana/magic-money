# Magic Money

Controle básico de contas e entradas (página única + API em `api/data.js`).
Os dados ficam em um JSON privado no Vercel Blob (`magic-money/data.json`).

- `APP_PASSWORD`: senha do app (variável de ambiente na Vercel)
- `BLOB_READ_WRITE_TOKEN`: criado ao conectar o Blob store ao projeto
- `api/_seed.js`: dados iniciais, usados só na primeira leitura
