import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../middleware/auth'
import { prisma } from '../lib/prisma'

const createExpenseSchema = z.object({
  groupId: z.string().uuid('ID do grupo inválido'),
  description: z.string().min(2, 'Descrição deve ter no mínimo 2 caracteres'),
  amount: z.number().positive('Valor deve ser positivo'),
  type: z.enum(['GENERAL', 'SPECIFIC_ONE', 'SPECIFIC_MANY']),
  splitUserIds: z.array(z.string().uuid()).optional(),
})

export class ExpenseController {
  async createExpense(req: AuthRequest, res: Response) {
    const { groupId, description, amount, type, splitUserIds = [] } = createExpenseSchema.parse(req.body)

    // Verifica se o usuário é membro do grupo
    const groupMember = await prisma.groupMember.findFirst({
      where: {
        groupId,
        userId: req.userId,
      },
    })

    if (!groupMember) {
      return res.status(403).json({ error: 'Você não é membro deste grupo' })
    }

    // Busca todos os membros do grupo
    const groupMembers = await prisma.groupMember.findMany({
      where: { groupId },
      select: { userId: true },
    })

    const allMemberIds = groupMembers.map((m) => m.userId)

    // Determina quem vai pagar baseado no tipo
    let payerIds: string[] = []

    switch (type) {
      case 'GENERAL':
        // Todos do grupo, exceto quem criou
        payerIds = allMemberIds.filter((id) => id !== req.userId)
        break

      case 'SPECIFIC_ONE':
        if (splitUserIds.length !== 1) {
          return res.status(400).json({ error: 'Para tipo SPECIFIC_ONE, deve haver exatamente 1 usuário' })
        }
        if (!allMemberIds.includes(splitUserIds[0])) {
          return res.status(400).json({ error: 'Usuário não é membro do grupo' })
        }
        payerIds = splitUserIds
        break

      case 'SPECIFIC_MANY':
        if (splitUserIds.length < 1) {
          return res.status(400).json({ error: 'Para tipo SPECIFIC_MANY, deve haver pelo menos 1 usuário' })
        }
        const invalidUsers = splitUserIds.filter((id) => !allMemberIds.includes(id))
        if (invalidUsers.length > 0) {
          return res.status(400).json({ error: 'Alguns usuários não são membros do grupo', invalidUsers })
        }
        payerIds = splitUserIds
        break
    }

    // Calcula quanto cada pessoa deve pagar
    const amountPerPerson = amount / payerIds.length

    // Cria o gasto e as divisões
    const expense = await prisma.expense.create({
      data: {
        description,
        amount,
        type,
        groupId,
        createdById: req.userId!,
        splits: {
          create: payerIds.map((userId) => ({
            userId,
            amount: amountPerPerson,
          })),
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    })

    return res.status(201).json(expense)
  }

  async getExpensesByGroup(req: AuthRequest, res: Response) {
    const { groupId } = req.params

    // Verifica se é membro
    const groupMember = await prisma.groupMember.findFirst({
      where: {
        groupId,
        userId: req.userId,
      },
    })

    if (!groupMember) {
      return res.status(403).json({ error: 'Você não é membro deste grupo' })
    }

    const expenses = await prisma.expense.findMany({
      where: { groupId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
            payments: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return res.json(expenses)
  }

  async getExpense(req: AuthRequest, res: Response) {
    const { expenseId } = req.params

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: {
        group: {
          include: {
            members: {
              select: {
                userId: true,
              },
            },
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            payments: {
              include: {
                payer: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!expense) {
      return res.status(404).json({ error: 'Gasto não encontrado' })
    }

    const isMember = expense.group.members.some((m) => m.userId === req.userId)

    if (!isMember) {
      return res.status(403).json({ error: 'Você não tem acesso a este gasto' })
    }

    return res.json(expense)
  }

  async deleteExpense(req: AuthRequest, res: Response) {
    const { expenseId } = req.params

    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: {
        splits: {
          include: {
            payments: true,
          },
        },
      },
    })

    if (!expense) {
      return res.status(404).json({ error: 'Gasto não encontrado' })
    }

    if (expense.createdById !== req.userId) {
      return res.status(403).json({ error: 'Apenas quem criou o gasto pode deletá-lo' })
    }

    // Verifica se há pagamentos registrados
    const hasPayments = expense.splits.some((split) => split.payments.length > 0)

    if (hasPayments) {
      return res.status(400).json({ error: 'Não é possível deletar um gasto com pagamentos registrados' })
    }

    await prisma.expense.delete({
      where: { id: expenseId },
    })

    return res.status(204).send()
  }

  async markAsPaid(req: AuthRequest, res: Response) {
    const { splitId } = req.params

    const split = await prisma.expenseSplit.findUnique({
      where: { id: splitId },
      include: {
        expense: {
          select: {
            createdById: true,
            amount: true,
          },
        },
        user: true,
      },
    })

    if (!split) {
      return res.status(404).json({ error: 'Divisão de gasto não encontrada' })
    }

    // Apenas o criador do gasto pode marcar como pago
    if (split.expense.createdById !== req.userId) {
      return res.status(403).json({ error: 'Apenas quem criou o gasto pode marcar como pago' })
    }

    if (split.isPaid) {
      return res.status(400).json({ error: 'Esta divisão já foi marcada como paga' })
    }

    // Atualiza a divisão e cria o registro de pagamento
    const [updatedSplit] = await prisma.$transaction([
      prisma.expenseSplit.update({
        where: { id: splitId },
        data: {
          isPaid: true,
          paidAt: new Date(),
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.payment.create({
        data: {
          amount: split.amount,
          payerId: split.userId,
          receiverId: split.expense.createdById,
          expenseSplitId: splitId,
        },
      }),
    ])

    return res.json(updatedSplit)
  }

  async markAsUnpaid(req: AuthRequest, res: Response) {
    const { splitId } = req.params

    const split = await prisma.expenseSplit.findUnique({
      where: { id: splitId },
      include: {
        expense: {
          select: {
            createdById: true,
          },
        },
        payments: true,
      },
    })

    if (!split) {
      return res.status(404).json({ error: 'Divisão de gasto não encontrada' })
    }

    if (split.expense.createdById !== req.userId) {
      return res.status(403).json({ error: 'Apenas quem criou o gasto pode desmarcar como pago' })
    }

    if (!split.isPaid) {
      return res.status(400).json({ error: 'Esta divisão não está marcada como paga' })
    }

    // Remove os pagamentos e atualiza a divisão
    await prisma.$transaction([
      prisma.payment.deleteMany({
        where: { expenseSplitId: splitId },
      }),
      prisma.expenseSplit.update({
        where: { id: splitId },
        data: {
          isPaid: false,
          paidAt: null,
        },
      }),
    ])

    return res.status(204).send()
  }
}
