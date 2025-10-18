import { prisma } from '../lib/prisma'

interface Balance {
  userId: string
  userName: string
  amount: number
  type: 'TO_PAY' | 'TO_RECEIVE'
}

interface GroupBalance {
  groupId: string
  groupName: string
  balances: Balance[]
}

export class BalanceService {
  async getUserBalancesByGroup(userId: string, groupId: string): Promise<Balance[]> {
    // Busca todos os gastos do grupo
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
          },
        },
      },
    })

    const balanceMap = new Map<string, { name: string; amount: number }>()

    for (const expense of expenses) {
      // Se o usuário criou o gasto, ele deve receber
      if (expense.createdById === userId) {
        for (const split of expense.splits) {
          if (!split.isPaid) {
            const current = balanceMap.get(split.userId) || { name: split.user.name, amount: 0 }
            current.amount += split.amount
            balanceMap.set(split.userId, current)
          }
        }
      }

      // Se o usuário deve pagar
      const userSplit = expense.splits.find((s) => s.userId === userId)
      if (userSplit && !userSplit.isPaid) {
        const current = balanceMap.get(expense.createdById) || {
          name: expense.createdBy.name,
          amount: 0,
        }
        current.amount -= userSplit.amount
        balanceMap.set(expense.createdById, current)
      }
    }

    const balances: Balance[] = []

    for (const [userId, { name, amount }] of balanceMap.entries()) {
      if (Math.abs(amount) > 0.01) {
        balances.push({
          userId,
          userName: name,
          amount: Math.abs(amount),
          type: amount > 0 ? 'TO_RECEIVE' : 'TO_PAY',
        })
      }
    }

    return balances
  }

  async getAllUserBalances(userId: string): Promise<GroupBalance[]> {
    const groups = await prisma.group.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
      select: {
        id: true,
        name: true,
      },
    })

    const groupBalances: GroupBalance[] = []

    for (const group of groups) {
      const balances = await this.getUserBalancesByGroup(userId, group.id)

      if (balances.length > 0) {
        groupBalances.push({
          groupId: group.id,
          groupName: group.name,
          balances,
        })
      }
    }

    return groupBalances
  }

  async getGroupSummary(groupId: string) {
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
          },
        },
      },
    })

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    const totalPaid = expenses.reduce((sum, exp) => {
      const paidAmount = exp.splits
        .filter((s) => s.isPaid)
        .reduce((s, split) => s + split.amount, 0)
      return sum + paidAmount
    }, 0)
    const totalPending = totalExpenses - totalPaid

    // Cria um mapa de saldos entre usuários
    const userBalances = new Map<string, { name: string; spent: number; owes: number; shouldReceive: number }>()

    for (const expense of expenses) {
      // Quem criou gastou
      const creator = userBalances.get(expense.createdById) || {
        name: expense.createdBy.name,
        spent: 0,
        owes: 0,
        shouldReceive: 0,
      }
      creator.spent += expense.amount
      userBalances.set(expense.createdById, creator)

      // Quem deve pagar
      for (const split of expense.splits) {
        const payer = userBalances.get(split.userId) || {
          name: split.user.name,
          spent: 0,
          owes: 0,
          shouldReceive: 0,
        }

        if (!split.isPaid) {
          payer.owes += split.amount
          creator.shouldReceive += split.amount
        }

        userBalances.set(split.userId, payer)
      }
    }

    return {
      totalExpenses,
      totalPaid,
      totalPending,
      expensesCount: expenses.length,
      userSummaries: Array.from(userBalances.entries()).map(([userId, data]) => ({
        userId,
        userName: data.name,
        spent: data.spent,
        owes: data.owes,
        shouldReceive: data.shouldReceive,
        balance: data.shouldReceive - data.owes,
      })),
    }
  }
}
