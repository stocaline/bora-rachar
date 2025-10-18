import { Response } from 'express'
import { AuthRequest } from '../middleware/auth'
import { prisma } from '../lib/prisma'

export class UserController {
  async getProfile(req: AuthRequest, res: Response) {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
      },
    })

    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' })
    }

    return res.json(user)
  }

  async searchUsers(req: AuthRequest, res: Response) {
    const { query } = req.query

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Parâmetro de busca inválido' })
    }

    const users = await prisma.user.findMany({
      where: {
        AND: [
          {
            id: {
              not: req.userId,
            },
          },
          {
            OR: [
              {
                name: {
                  contains: query,
                  mode: 'insensitive',
                },
              },
              {
                email: {
                  contains: query,
                  mode: 'insensitive',
                },
              },
            ],
          },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      take: 20,
    })

    return res.json(users)
  }
}
