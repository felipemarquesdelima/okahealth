# Okamed Academy

**Capacitação hospitalar para assistência e engenharia clínica.**

Plataforma web da Okamed para cursos gravados, treinamentos ao vivo, avaliações, certificados, presença e gestão de capacitação de empresas e hospitais.

## Tecnologias

- React + Vite
- Node.js + Express
- SQLite com migrations versionadas
- Autenticação JWT e senhas com bcrypt
- Upload local em desenvolvimento, com configuração preparada para storage externo

## Requisitos

- Node.js 22 ou superior
- npm 10 ou superior
- Windows PowerShell, Prompt de Comando ou terminal equivalente

## Instalação no Windows

```powershell
cd caminho\do\okahealth
npm install
```

Copie `.env.example` para `.env` e ajuste os valores. O repositório já pode possuir um `.env` local, mas ele não deve ser versionado.

```powershell
Copy-Item .env.example .env
```

Defina principalmente:

```dotenv
NODE_ENV=development
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173
APP_URL=http://localhost:5173
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3001,http://127.0.0.1:3001
VITE_PORT=5173
BACKEND_URL=
VITE_PROXY_TARGET=
JWT_SECRET=use-uma-chave-longa-e-aleatoria
DATABASE_PATH=./data/okamed-academy.db
UPLOAD_DIR=./uploads
MAX_UPLOAD_MB=20
PAYMENT_PROVIDER=
STORAGE_PROVIDER=local
NGROK_AUTHTOKEN=
NGROK_DOMAIN=
NGROK_TARGET=http://127.0.0.1:5173
```

## Banco e migrations

Crie ou atualize a estrutura do banco:

```powershell
npm run migrate
```

As migrations ficam em `server/migrations` e são registradas na tabela `schema_migrations`.

## Criar o primeiro administrador

Não existe administrador fixo em produção. Com o banco migrado, execute no PowerShell:

```powershell
$env:ADMIN_PASSWORD="uma-senha-segura-com-10-ou-mais-caracteres"
npm run create-admin -- --name="Administrador Okamed" --email="admin@okamed.com.br"
Remove-Item Env:ADMIN_PASSWORD
```

Depois, entre na plataforma e acesse **Gestão da plataforma** para cadastrar:

- categorias;
- empresas e hospitais;
- instrutores e demais usuários;
- cursos, módulos, aulas e avaliações;
- materiais;
- treinamentos ao vivo.

## Rodar em desenvolvimento

Inicie frontend e backend juntos:

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001/api
- Health check: http://localhost:3001/api/health

Para executar separadamente, use dois terminais:

```powershell
npm run dev:backend
```

```powershell
npm run dev:frontend
```

No Windows, também é possível iniciar o modo local com dois cliques em `iniciar-local.bat`.

## Como rodar com ngrok

O modo público usa apenas **um túnel ngrok**.

No desenvolvimento, o ngrok aponta para o Vite em `http://localhost:5173`. O Vite encaminha `/api` e `/uploads` para o backend em `http://localhost:3001`, então o navegador acessa tudo pelo mesmo domínio público e evita problemas de CORS ou API apontando para `localhost`.

Para usar:

1. Instale as dependências:

```powershell
npm install
```

2. Crie o `.env`, se ainda não existir:

```powershell
Copy-Item .env.example .env
```

O `.env` deve ficar na raiz do projeto, no mesmo diretório do `package.json` principal.

3. Entre em https://dashboard.ngrok.com/get-started/your-authtoken, copie seu token e coloque no `.env`:

```dotenv
NGROK_AUTHTOKEN=cole_seu_token_aqui
NGROK_DOMAIN=
NGROK_TARGET=http://127.0.0.1:5173
```

Deixe `NGROK_DOMAIN` vazio para o ngrok atribuir o domínio automaticamente, sem domínio fixo no script. Se sua conta/plano suportar domínios aleatórios, o link será aleatório; em contas free atuais, o ngrok pode usar o dev domain automático da conta. Preencha `NGROK_DOMAIN` apenas se você tiver um domínio reservado no ngrok.

Se preferir usar o ngrok CLI global, autentique uma vez no computador:

```powershell
ngrok config add-authtoken SEU_TOKEN
```

Nesse caso, `NGROK_AUTHTOKEN` pode ficar vazio no `.env`. O script vai mostrar apenas um aviso e continuar usando o CLI autenticado.

4. Rode o modo público de desenvolvimento:

```powershell
npm run dev:public
```

O terminal vai iniciar:

- API em `http://localhost:3001`;
- frontend Vite em `http://localhost:5173`;
- ngrok apontando para `NGROK_TARGET`.

Quando o túnel abrir, copie a linha:

```text
Link público: https://...
```

A saída original do ngrok também aparece no terminal com a linha `Forwarding`.

Também é possível dar dois cliques em:

```text
iniciar-publico-ngrok.bat
```

Esse arquivo verifica Node/npm, instala dependências se `node_modules` não existir, cria `.env` a partir do exemplo quando necessário e roda `npm run dev:public`.

### Modo público buildado

Para testar a versão compilada, use:

```powershell
npm run start:public
```

Esse comando compila o frontend, sobe o backend em `http://localhost:3001` e abre um único túnel ngrok para a porta `3001`. Nesse modo, o Express serve o `client/dist` e a API no mesmo host.

### Portas ocupadas

Se `5173` estiver ocupada, pare o outro processo ou altere no `.env`:

```dotenv
VITE_PORT=5174
NGROK_TARGET=http://127.0.0.1:5174
```

Se `3001` estiver ocupada, pare o outro backend ou altere:

```dotenv
PORT=3002
```

O Vite lê o `PORT` da raiz para apontar o proxy do frontend para o backend correto. No modo buildado, `npm run start:public` usa `PORT` como alvo do ngrok.

Se o ngrok informar que já existe uma sessão/túnel aberto, feche o outro terminal do ngrok ou encerre o processo antigo antes de rodar novamente.

## Seed opcional de desenvolvimento

O seed nunca é executado automaticamente. Ele existe apenas para desenvolvimento e é bloqueado quando `NODE_ENV=production`.

```powershell
npm run seed:dev
```

Contas criadas pelo seed, todas com senha `123456`:

| Perfil               | E-mail                      |
| -------------------- | --------------------------- |
| Administrador        | admin@okamedacademy.com     |
| Instrutor            | instrutor@okamedacademy.com |
| Empresa/Hospital     | empresa@okamedacademy.com   |
| Aluno                | aluno@okamedacademy.com     |
| Aluno concluído      | bruno@okamedacademy.com     |
| Aluno com pendências | carla@okamedacademy.com     |

Essas contas não existem em uma instalação normal e não devem ser usadas em produção.

Para limpar completamente o banco de desenvolvimento:

```powershell
# Pare o backend antes do reset
npm run reset:dev
npm run migrate
```

## Produção

Em produção:

- nenhum seed é carregado automaticamente;
- o banco inicia vazio após as migrations;
- `JWT_SECRET` precisa ter no mínimo 32 caracteres;
- CORS aceita somente as origens configuradas em `FRONTEND_URL`, `CLIENT_ORIGIN`, `APP_URL` e `ALLOWED_ORIGINS`;
- o reset e o seed de desenvolvimento são bloqueados;
- erros internos não são enviados ao navegador;
- vendas pagas dependem de `PAYMENT_PROVIDER` configurado.

Exemplo de preparação:

```powershell
$env:NODE_ENV="production"
$env:JWT_SECRET="uma-chave-de-producao-longa-segura-e-exclusiva"
$env:DATABASE_PATH="./data/okamed-academy-production.db"
npm run migrate
npm run build
npm start
```

O frontend e a API ficam disponíveis em http://localhost:3001.

## Pagamentos

O banco possui estrutura para:

- `orders` e itens do pedido;
- `payments` e status de pagamento;
- `course_access`;
- `invoices`.

Enquanto `PAYMENT_PROVIDER` estiver vazio, cursos pagos não criam acesso e a API orienta a configuração de um gateway. Os adaptadores previstos incluem Stripe, Mercado Pago, Pagar.me e Asaas.

## Uploads

Em desenvolvimento, arquivos permitidos são armazenados em `server/uploads`:

- PDF;
- JPEG, PNG e WebP;
- MP4 e WebM.

O tamanho é controlado por `MAX_UPLOAD_MB`. Para produção, configure um adapter de storage para S3, Cloudflare R2, Google Cloud Storage ou Azure Blob.

## Scripts

| Comando                                              | Função                                                   |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `npm install`                                        | Instala frontend e backend                               |
| `npm run migrate`                                    | Aplica migrations pendentes                              |
| `npm run create-admin -- --name="..." --email="..."` | Cria o primeiro administrador                            |
| `npm run dev`                                        | Inicia frontend e backend                                |
| `npm run dev:public`                                 | Inicia frontend, backend e um túnel ngrok para testes externos |
| `npm run dev:backend`                                | Inicia somente a API                                     |
| `npm run dev:frontend`                               | Inicia somente o React                                   |
| `npm run dev:frontend:public`                        | Inicia o Vite em modo acessível por ngrok                |
| `npm run ngrok`                                      | Abre um túnel público para o frontend/Vite               |
| `npm run start:public`                               | Compila, inicia o backend e abre ngrok para a versão buildada |
| `npm run seed:dev`                                   | Insere dados opcionais exclusivamente em desenvolvimento |
| `npm run reset:dev`                                  | Remove o banco de desenvolvimento                        |
| `npm run build`                                      | Compila o frontend                                       |
| `npm start`                                          | Executa a versão compilada                               |

## Estrutura

```text
client/
  src/pages/             páginas públicas, painéis e gestão
  src/components.jsx     componentes compartilhados
  src/api.js             cliente HTTP
server/
  migrations/            migrations SQL versionadas
  src/config.js          configuração de ambiente
  src/migrate.js         executor de migrations
  src/create-admin.js    criação segura do primeiro admin
  src/seed.js            seed opcional e bloqueado em produção
  src/reset-dev.js       reset exclusivo de desenvolvimento
  src/index.js           API e servidor de produção
  uploads/               armazenamento local
```

## Próximas integrações

- provedor de vídeo/WebRTC, como LiveKit, Daily ou Jitsi;
- adapter de pagamentos;
- envio de e-mail para recuperação de senha e convites;
- storage externo;
- PostgreSQL para operação em escala;
- auditoria, observabilidade, testes E2E e pipeline CI/CD.
