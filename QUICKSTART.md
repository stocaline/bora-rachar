# Guia de Início Rápido

## Pré-requisitos

- Node.js 18+
- Docker e Docker Compose (ou PostgreSQL instalado localmente)

## Passos para rodar o projeto

### 1. Instalar dependências

```bash
npm install
```

### 2. Subir o banco de dados PostgreSQL

```bash
docker-compose up -d
```

Isso vai criar um container PostgreSQL na porta 5432.

### 3. Rodar as migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Iniciar o servidor

```bash
npm run dev
```

O servidor estará rodando em `http://localhost:3333`

## Testando a API

### Opção 1: Usar o arquivo api-examples.http

Se você usa VSCode com a extensão REST Client, pode abrir o arquivo `api-examples.http` e executar as requisições diretamente.

### Opção 2: Usar curl ou Postman

#### 1. Registrar um usuário

```bash
curl -X POST http://localhost:3333/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@email.com",
    "password": "senha123"
  }'
```

Resposta:
```json
{
  "user": {
    "id": "...",
    "name": "João Silva",
    "email": "joao@email.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Copie o token retornado.

#### 2. Ver seu perfil

```bash
curl http://localhost:3333/api/users/profile \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

#### 3. Criar um grupo

```bash
curl -X POST http://localhost:3333/api/groups \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Churras Galera",
    "description": "Grupo do churras"
  }'
```

#### 4. Criar um gasto

```bash
curl -X POST http://localhost:3333/api/expenses \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -H "Content-Type: application/json" \
  -d '{
    "groupId": "ID_DO_GRUPO",
    "description": "Carne do churras",
    "amount": 200,
    "type": "GENERAL"
  }'
```

## Visualizar o banco de dados

Para abrir uma interface visual do banco:

```bash
npm run prisma:studio
```

Acesse: `http://localhost:5555`

## Fluxo completo de exemplo

1. Registrar 2 ou mais usuários
2. Fazer login com cada um e guardar os tokens
3. Usuário 1 busca usuário 2 pelo email
4. Usuário 1 envia solicitação de amizade para usuário 2
5. Usuário 2 aceita a solicitação
6. Usuário 1 cria um grupo e adiciona usuário 2
7. Usuário 1 adiciona um gasto geral
8. Usuário 1 marca o gasto como pago pelo usuário 2
9. Ver saldos do grupo

## Comandos úteis

```bash
# Desenvolvimento com hot reload
npm run dev

# Build para produção
npm run build

# Rodar em produção
npm start

# Ver logs do PostgreSQL
docker-compose logs -f postgres

# Parar o PostgreSQL
docker-compose down

# Resetar o banco (CUIDADO!)
npm run prisma:migrate reset
```

## Estrutura de pastas

```
bora-rachar/
├── prisma/
│   └── schema.prisma         # Schema do banco de dados
├── src/
│   ├── controllers/          # Lógica dos endpoints
│   ├── middleware/           # Autenticação e error handling
│   ├── routes/               # Definição das rotas
│   ├── services/             # Lógica de negócio
│   ├── utils/                # Funções utilitárias
│   ├── lib/                  # Configurações (Prisma)
│   └── server.ts             # Arquivo principal
├── .env                      # Variáveis de ambiente
├── docker-compose.yml        # Config do PostgreSQL
└── package.json
```

## Troubleshooting

### Erro de conexão com o banco

Verifique se o PostgreSQL está rodando:
```bash
docker-compose ps
```

### Erro nas migrations

Resete o banco:
```bash
npm run prisma:migrate reset
```

### Porta 3333 já em uso

Mude a porta no arquivo `.env`:
```env
PORT=3000
```
