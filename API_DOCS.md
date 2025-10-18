# Documentação Completa da API - Bora Rachar

## Visão Geral

Base URL: `http://localhost:3333/api`

Todas as rotas, exceto autenticação, requerem o header:
```
Authorization: Bearer <token>
```

## Autenticação

### POST /auth/register
Registra um novo usuário.

**Request:**
```json
{
  "name": "string (min 2 chars)",
  "email": "string (valid email)",
  "password": "string (min 6 chars)",
  "phone": "string (optional)"
}
```

**Response 201:**
```json
{
  "user": {
    "id": "uuid",
    "name": "string",
    "email": "string",
    "phone": "string | null",
    "createdAt": "datetime"
  },
  "token": "jwt-token"
}
```

**Erros:**
- 400: Usuário já existe
- 400: Dados inválidos

---

### POST /auth/login
Faz login de um usuário existente.

**Request:**
```json
{
  "email": "string",
  "password": "string"
}
```

**Response 200:**
```json
{
  "user": {
    "id": "uuid",
    "name": "string",
    "email": "string",
    "phone": "string | null"
  },
  "token": "jwt-token"
}
```

**Erros:**
- 401: Credenciais inválidas

---

## Usuários

### GET /users/profile
Retorna o perfil do usuário autenticado.

**Response 200:**
```json
{
  "id": "uuid",
  "name": "string",
  "email": "string",
  "phone": "string | null",
  "createdAt": "datetime"
}
```

---

### GET /users/search?query={termo}
Busca usuários por nome ou email (exceto o próprio usuário).

**Query params:**
- `query`: string (obrigatório)

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "string",
    "email": "string"
  }
]
```

---

## Amizades

### POST /friendships/request
Envia uma solicitação de amizade.

**Request:**
```json
{
  "receiverId": "uuid"
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "status": "PENDING",
  "createdAt": "datetime",
  "initiator": {
    "id": "uuid",
    "name": "string",
    "email": "string"
  },
  "receiver": {
    "id": "uuid",
    "name": "string",
    "email": "string"
  }
}
```

**Erros:**
- 400: Não pode adicionar a si mesmo
- 400: Solicitação já existe
- 404: Usuário não encontrado

---

### GET /friendships/pending
Lista solicitações de amizade pendentes recebidas.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "status": "PENDING",
    "createdAt": "datetime",
    "initiator": {
      "id": "uuid",
      "name": "string",
      "email": "string"
    }
  }
]
```

---

### POST /friendships/respond
Aceita ou rejeita uma solicitação de amizade.

**Request:**
```json
{
  "friendshipId": "uuid",
  "accept": true
}
```

**Response 200:**
```json
{
  "id": "uuid",
  "status": "ACCEPTED | REJECTED",
  "createdAt": "datetime",
  "updatedAt": "datetime",
  "initiator": { ... },
  "receiver": { ... }
}
```

**Erros:**
- 403: Sem permissão
- 404: Solicitação não encontrada
- 400: Solicitação já foi respondida

---

### GET /friendships
Lista todos os amigos (amizades aceitas).

**Response 200:**
```json
[
  {
    "friendshipId": "uuid",
    "id": "uuid",
    "name": "string",
    "email": "string"
  }
]
```

---

### DELETE /friendships/:friendshipId
Remove uma amizade.

**Response 204:** No content

**Erros:**
- 403: Sem permissão
- 404: Amizade não encontrada

---

## Grupos

### POST /groups
Cria um novo grupo.

**Request:**
```json
{
  "name": "string (min 2 chars)",
  "description": "string (optional)",
  "memberIds": ["uuid"] // array opcional de IDs de amigos
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "name": "string",
  "description": "string | null",
  "createdAt": "datetime",
  "members": [
    {
      "id": "uuid",
      "isAdmin": true,
      "joinedAt": "datetime",
      "user": {
        "id": "uuid",
        "name": "string",
        "email": "string"
      }
    }
  ]
}
```

**Erros:**
- 400: Membros não são amigos

---

### GET /groups
Lista todos os grupos que o usuário é membro.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "string",
    "description": "string | null",
    "createdAt": "datetime",
    "members": [ ... ],
    "_count": {
      "expenses": 5
    }
  }
]
```

---

### GET /groups/:groupId
Retorna detalhes de um grupo específico.

**Response 200:**
```json
{
  "id": "uuid",
  "name": "string",
  "description": "string | null",
  "members": [ ... ],
  "expenses": [
    {
      "id": "uuid",
      "description": "string",
      "amount": 200.50,
      "type": "GENERAL | SPECIFIC_ONE | SPECIFIC_MANY",
      "createdAt": "datetime",
      "createdBy": {
        "id": "uuid",
        "name": "string"
      },
      "splits": [ ... ]
    }
  ]
}
```

**Erros:**
- 403: Não é membro do grupo
- 404: Grupo não encontrado

---

### POST /groups/:groupId/members
Adiciona um membro ao grupo (apenas admins).

**Request:**
```json
{
  "userId": "uuid"
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "isAdmin": false,
  "joinedAt": "datetime",
  "user": {
    "id": "uuid",
    "name": "string",
    "email": "string"
  }
}
```

**Erros:**
- 403: Apenas admins podem adicionar membros
- 400: Usuário já é membro
- 400: Usuário não é amigo

---

### DELETE /groups/:groupId/members/:memberId
Remove um membro do grupo.

**Response 204:** No content

**Erros:**
- 403: Sem permissão
- 400: Não pode remover o último admin
- 404: Membro não encontrado

---

### DELETE /groups/:groupId
Deleta um grupo (apenas admins).

**Response 204:** No content

**Erros:**
- 403: Apenas admins podem deletar
- 404: Grupo não encontrado

---

## Gastos

### POST /expenses
Cria um novo gasto.

**Request para gasto GERAL:**
```json
{
  "groupId": "uuid",
  "description": "string (min 2 chars)",
  "amount": 200.50,
  "type": "GENERAL"
}
```

**Request para gasto ESPECÍFICO (uma pessoa):**
```json
{
  "groupId": "uuid",
  "description": "string",
  "amount": 30.00,
  "type": "SPECIFIC_ONE",
  "splitUserIds": ["uuid-da-pessoa"]
}
```

**Request para gasto ESPECÍFICO (várias pessoas):**
```json
{
  "groupId": "uuid",
  "description": "string",
  "amount": 80.00,
  "type": "SPECIFIC_MANY",
  "splitUserIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "description": "string",
  "amount": 200.50,
  "type": "GENERAL",
  "createdAt": "datetime",
  "createdBy": {
    "id": "uuid",
    "name": "string",
    "email": "string"
  },
  "splits": [
    {
      "id": "uuid",
      "amount": 66.83,
      "isPaid": false,
      "user": {
        "id": "uuid",
        "name": "string"
      }
    }
  ]
}
```

**Erros:**
- 403: Não é membro do grupo
- 400: Usuários não são membros do grupo

---

### GET /expenses/group/:groupId
Lista todos os gastos de um grupo.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "description": "string",
    "amount": 200.50,
    "type": "GENERAL",
    "createdAt": "datetime",
    "createdBy": { ... },
    "splits": [
      {
        "id": "uuid",
        "amount": 66.83,
        "isPaid": false,
        "paidAt": null,
        "user": { ... },
        "payments": []
      }
    ]
  }
]
```

---

### GET /expenses/:expenseId
Retorna detalhes de um gasto específico.

**Response 200:** Similar ao response de criação, mas com informações de pagamentos.

---

### DELETE /expenses/:expenseId
Deleta um gasto (apenas quem criou pode deletar).

**Response 204:** No content

**Erros:**
- 403: Apenas quem criou pode deletar
- 400: Não pode deletar gasto com pagamentos registrados
- 404: Gasto não encontrado

---

### PATCH /expenses/splits/:splitId/mark-paid
Marca uma divisão como paga (apenas quem criou o gasto).

**Response 200:**
```json
{
  "id": "uuid",
  "amount": 66.83,
  "isPaid": true,
  "paidAt": "datetime",
  "user": {
    "id": "uuid",
    "name": "string"
  }
}
```

**Erros:**
- 403: Apenas quem criou o gasto pode marcar como pago
- 400: Divisão já está paga
- 404: Divisão não encontrada

---

### PATCH /expenses/splits/:splitId/mark-unpaid
Desmarca uma divisão como paga (apenas quem criou o gasto).

**Response 204:** No content

**Erros:**
- 403: Apenas quem criou pode desmarcar
- 400: Divisão não está marcada como paga

---

## Saldos

### GET /balances/my-balances
Retorna saldos do usuário em todos os grupos.

**Response 200:**
```json
[
  {
    "groupId": "uuid",
    "groupName": "Churras Galera",
    "balances": [
      {
        "userId": "uuid",
        "userName": "João Silva",
        "amount": 66.83,
        "type": "TO_PAY"
      },
      {
        "userId": "uuid",
        "userName": "Maria Santos",
        "amount": 30.00,
        "type": "TO_RECEIVE"
      }
    ]
  }
]
```

---

### GET /balances/group/:groupId
Retorna saldos do usuário em um grupo específico.

**Response 200:**
```json
[
  {
    "userId": "uuid",
    "userName": "João Silva",
    "amount": 66.83,
    "type": "TO_PAY | TO_RECEIVE"
  }
]
```

---

### GET /balances/group/:groupId/summary
Retorna resumo completo do grupo.

**Response 200:**
```json
{
  "totalExpenses": 280.50,
  "totalPaid": 100.00,
  "totalPending": 180.50,
  "expensesCount": 3,
  "userSummaries": [
    {
      "userId": "uuid",
      "userName": "João Silva",
      "spent": 200.00,
      "owes": 40.00,
      "shouldReceive": 133.66,
      "balance": 93.66
    }
  ]
}
```

---

## Códigos de Status HTTP

- **200**: Sucesso
- **201**: Criado com sucesso
- **204**: Sucesso sem conteúdo
- **400**: Requisição inválida
- **401**: Não autenticado
- **403**: Sem permissão
- **404**: Não encontrado
- **500**: Erro interno do servidor

## Tipos de Gasto

- **GENERAL**: Dividido igualmente entre todos os membros do grupo (exceto quem criou)
- **SPECIFIC_ONE**: Para uma pessoa específica
- **SPECIFIC_MANY**: Para várias pessoas específicas

## Status de Amizade

- **PENDING**: Aguardando resposta
- **ACCEPTED**: Aceita
- **REJECTED**: Rejeitada

## Tipos de Saldo

- **TO_PAY**: Valor que você deve pagar para alguém
- **TO_RECEIVE**: Valor que alguém deve pagar para você
