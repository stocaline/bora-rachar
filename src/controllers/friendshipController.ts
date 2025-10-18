import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../middleware/auth'
import { prisma } from '../lib/prisma'

const sendRequestSchema = z.object({
  receiverId: z.string().uuid('ID inválido'),
})

const respondRequestSchema = z.object({
  friendshipId: z.string().uuid('ID inválido'),
  accept: z.boolean(),
})

export class FriendshipController {
  async sendRequest(req: AuthRequest, res: Response) {
    const { receiverId } = sendRequestSchema.parse(req.body)

    if (receiverId === req.userId) {
      return res.status(400).json({ error: 'Você não pode adicionar a si mesmo' })
    }

    const receiverExists = await prisma.user.findUnique({
      where: { id: receiverId },
    })

    if (!receiverExists) {
      return res.status(404).json({ error: 'Usuário não encontrado' })
    }

    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { initiatorId: req.userId, receiverId },
          { initiatorId: receiverId, receiverId: req.userId },
        ],
      },
    })

    if (existingFriendship) {
      return res.status(400).json({ error: 'Solicitação de amizade já existe' })
    }

    const friendship = await prisma.friendship.create({
      data: {
        initiatorId: req.userId!,
        receiverId,
      },
      include: {
        initiator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return res.status(201).json(friendship)
  }

  async getPendingRequests(req: AuthRequest, res: Response) {
    const requests = await prisma.friendship.findMany({
      where: {
        receiverId: req.userId,
        status: 'PENDING',
      },
      include: {
        initiator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return res.json(requests)
  }

  async respondToRequest(req: AuthRequest, res: Response) {
    const { friendshipId, accept } = respondRequestSchema.parse(req.body)

    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
    })

    if (!friendship) {
      return res.status(404).json({ error: 'Solicitação não encontrada' })
    }

    if (friendship.receiverId !== req.userId) {
      return res.status(403).json({ error: 'Sem permissão para responder esta solicitação' })
    }

    if (friendship.status !== 'PENDING') {
      return res.status(400).json({ error: 'Esta solicitação já foi respondida' })
    }

    const updatedFriendship = await prisma.friendship.update({
      where: { id: friendshipId },
      data: {
        status: accept ? 'ACCEPTED' : 'REJECTED',
      },
      include: {
        initiator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return res.json(updatedFriendship)
  }

  async getFriends(req: AuthRequest, res: Response) {
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { initiatorId: req.userId },
          { receiverId: req.userId },
        ],
        status: 'ACCEPTED',
      },
      include: {
        initiator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    const friends = friendships.map((friendship) => {
      const friend = friendship.initiatorId === req.userId
        ? friendship.receiver
        : friendship.initiator

      return {
        friendshipId: friendship.id,
        ...friend,
      }
    })

    return res.json(friends)
  }

  async removeFriend(req: AuthRequest, res: Response) {
    const { friendshipId } = req.params

    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
    })

    if (!friendship) {
      return res.status(404).json({ error: 'Amizade não encontrada' })
    }

    if (friendship.initiatorId !== req.userId && friendship.receiverId !== req.userId) {
      return res.status(403).json({ error: 'Sem permissão para remover esta amizade' })
    }

    await prisma.friendship.delete({
      where: { id: friendshipId },
    })

    return res.status(204).send()
  }
}
