# Bora Rachar - API

API para gerenciar divisão de contas entre amigos. Permite criar grupos, adicionar gastos e controlar quem deve pagar para quem.

## Funcionalidades

- **Autenticação**: Registro e login de usuários com JWT
- **Amizades**: Sistema de solicitação e aceitação de amigos
- **Grupos**: Criar grupos com amigos
- **Gastos**:
  - Gastos gerais (dividido entre todos do grupo)
  - Gastos específicos para uma pessoa
  - Gastos específicos para várias pessoas
- **Controle de pagamentos**: Marcar quem já pagou
- **Saldos**: Visualizar quanto você deve ou tem a receber

## Tecnologias

- Node.js + TypeScript
- Express
- Prisma ORM
- PostgreSQL
- JWT para autenticação
- Bcrypt para hash de senhas
- Zod para validação

## Instalação

### 1. Clone o repositório

```bash
git clone <repo-url>
cd bora-rachar
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/bora_rachar?schema=public"
JWT_SECRET="seu-secret-super-seguro-aqui"
PORT=3333
NODE_ENV="development"
```

### 4. Configure o banco de dados

```bash
# Gera o Prisma Client
npm run prisma:generate

# Executa as migrations
npm run prisma:migrate
```

### 5. Inicie o servidor

```bash
# Modo desenvolvimento
npm run dev

# Modo produção
npm run build
npm start
```

## Endpoints da API

### Autenticação

- `POST /api/auth/register` - Registrar novo usuário
- `POST /api/auth/login` - Login

### Usuários

- `GET /api/users/profile` - Ver meu perfil
- `GET /api/users/search?query=nome` - Buscar usuários

### Amizades

- `POST /api/friendships/request` - Enviar solicitação de amizade
- `GET /api/friendships/pending` - Ver solicitações pendentes
- `POST /api/friendships/respond` - Aceitar/rejeitar solicitação
- `GET /api/friendships` - Listar amigos
- `DELETE /api/friendships/:friendshipId` - Remover amigo

### Grupos

- `POST /api/groups` - Criar grupo
- `GET /api/groups` - Listar meus grupos
- `GET /api/groups/:groupId` - Ver detalhes do grupo
- `POST /api/groups/:groupId/members` - Adicionar membro
- `DELETE /api/groups/:groupId/members/:memberId` - Remover membro
- `DELETE /api/groups/:groupId` - Deletar grupo

### Gastos

- `POST /api/expenses` - Criar gasto
- `GET /api/expenses/group/:groupId` - Listar gastos do grupo
- `GET /api/expenses/:expenseId` - Ver detalhes do gasto
- `DELETE /api/expenses/:expenseId` - Deletar gasto
- `PATCH /api/expenses/splits/:splitId/mark-paid` - Marcar como pago
- `PATCH /api/expenses/splits/:splitId/mark-unpaid` - Desmarcar como pago

### Saldos

- `GET /api/balances/my-balances` - Ver meus saldos em todos os grupos
- `GET /api/balances/group/:groupId` - Ver meus saldos em um grupo
- `GET /api/balances/group/:groupId/summary` - Ver resumo do grupo

## Exemplos de Uso

### Registrar usuário

```bash
POST /api/auth/register
{
  "name": "João Silva",
  "email": "joao@email.com",
  "password": "senha123",
  "phone": "11999999999"
}
```

### Criar grupo

```bash
POST /api/groups
Headers: { "Authorization": "Bearer <token>" }
{
  "name": "Churras Galera",
  "description": "Grupo do churras de sábado",
  "memberIds": ["uuid-do-amigo-1", "uuid-do-amigo-2"]
}
```

### Criar gasto geral

```bash
POST /api/expenses
Headers: { "Authorization": "Bearer <token>" }
{
  "groupId": "uuid-do-grupo",
  "description": "Carne do churras",
  "amount": 200,
  "type": "GENERAL"
}
```

### Criar gasto específico

```bash
POST /api/expenses
Headers: { "Authorization": "Bearer <token>" }
{
  "groupId": "uuid-do-grupo",
  "description": "Cerveja do João",
  "amount": 30,
  "type": "SPECIFIC_ONE",
  "splitUserIds": ["uuid-do-joao"]
}
```

### Marcar como pago

```bash
PATCH /api/expenses/splits/:splitId/mark-paid
Headers: { "Authorization": "Bearer <token>" }
```

## Estrutura do Banco de Dados

### User
- Informações básicas do usuário
- Relacionamentos de amizade
- Participação em grupos

### Friendship
- Status: PENDING, ACCEPTED, REJECTED
- Relacionamento bidirecional entre usuários

### Group
- Informações do grupo
- Membros (com flag de admin)

### Expense
- Tipos: GENERAL, SPECIFIC_ONE, SPECIFIC_MANY
- Relacionado a um grupo e criador

### ExpenseSplit
- Divisão do gasto por pessoa
- Flag de pagamento

### Payment
- Registro de pagamento entre usuários

## Ferramentas Úteis

```bash
# Visualizar banco de dados
npm run prisma:studio

# Criar nova migration
npm run prisma:migrate

# Regenerar Prisma Client após mudanças no schema
npm run prisma:generate
```

## Licença

ISC
