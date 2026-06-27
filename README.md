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
cd C:\dev\okahealth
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
JWT_SECRET=use-uma-chave-longa-e-aleatoria
DATABASE_PATH=./data/okamed-academy.db
UPLOAD_DIR=./uploads
MAX_UPLOAD_MB=20
PAYMENT_PROVIDER=
STORAGE_PROVIDER=local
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
- CORS aceita somente `CLIENT_ORIGIN`;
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
| `npm run dev:backend`                                | Inicia somente a API                                     |
| `npm run dev:frontend`                               | Inicia somente o React                                   |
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
