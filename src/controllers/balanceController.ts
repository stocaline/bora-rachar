import { Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { BalanceService } from '../services/balanceService'
import { prisma } from '../lib/prisma'

const balanceService = new BalanceService()

export class BalanceController {
  async getMyBalances(req: AuthRequest, res: Response) {
    const balances = await balanceService.getAllUserBalances(req.userId!)

    return res.json(balances)
  }

  async getGroupBalance(req: AuthRequest, res: Response) {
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

    const balances = await balanceService.getUserBalancesByGroup(req.userId!, groupId)

    return res.json(balances)
  }

  async getGroupSummary(req: AuthRequest, res: Response) {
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

    const summary = await balanceService.getGroupSummary(groupId)

    return res.json(summary)
  }
}
