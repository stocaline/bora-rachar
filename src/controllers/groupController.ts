import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../middleware/auth'
import { prisma } from '../lib/prisma'

const createGroupSchema = z.object({
  name: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  description: z.string().optional(),
  memberIds: z.array(z.string().uuid()).optional(),
})

const addMemberSchema = z.object({
  userId: z.string().uuid('ID inválido'),
})

export class GroupController {
  async createGroup(req: AuthRequest, res: Response) {
    const { name, description, memberIds = [] } = createGroupSchema.parse(req.body)

    // Verifica se todos os membros são amigos do criador
    if (memberIds.length > 0) {
      const friendships = await prisma.friendship.findMany({
        where: {
          OR: [
            {
              initiatorId: req.userId,
              receiverId: { in: memberIds },
              status: 'ACCEPTED',
            },
            {
              receiverId: req.userId,
              initiatorId: { in: memberIds },
              status: 'ACCEPTED',
            },
          ],
        },
      })

      const friendIds = friendships.map((f) =>
        f.initiatorId === req.userId ? f.receiverId : f.initiatorId
      )

      const invalidMembers = memberIds.filter((id) => !friendIds.includes(id))

      if (invalidMembers.length > 0) {
        return res.status(400).json({
          error: 'Alguns usuários não são seus amigos',
          invalidMembers,
        })
      }
    }

    const group = await prisma.group.create({
      data: {
        name,
        description,
        members: {
          create: [
            {
              userId: req.userId!,
              isAdmin: true,
            },
            ...memberIds.map((userId) => ({
              userId,
              isAdmin: false,
            })),
          ],
        },
      },
      include: {
        members: {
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

    return res.status(201).json(group)
  }

  async getGroups(req: AuthRequest, res: Response) {
    const groups = await prisma.group.findMany({
      where: {
        members: {
          some: {
            userId: req.userId,
          },
        },
      },
      include: {
        members: {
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
        _count: {
          select: {
            expenses: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    return res.json(groups)
  }

  async getGroup(req: AuthRequest, res: Response) {
    const { groupId } = req.params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: {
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
        expenses: {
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
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    })

    if (!group) {
      return res.status(404).json({ error: 'Grupo não encontrado' })
    }

    const isMember = group.members.some((member) => member.userId === req.userId)

    if (!isMember) {
      return res.status(403).json({ error: 'Você não é membro deste grupo' })
    }

    return res.json(group)
  }

  async addMember(req: AuthRequest, res: Response) {
    const { groupId } = req.params
    const { userId } = addMemberSchema.parse(req.body)

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: true,
      },
    })

    if (!group) {
      return res.status(404).json({ error: 'Grupo não encontrado' })
    }

    const requesterMember = group.members.find((m) => m.userId === req.userId)

    if (!requesterMember) {
      return res.status(403).json({ error: 'Você não é membro deste grupo' })
    }

    if (!requesterMember.isAdmin) {
      return res.status(403).json({ error: 'Apenas administradores podem adicionar membros' })
    }

    const alreadyMember = group.members.some((m) => m.userId === userId)

    if (alreadyMember) {
      return res.status(400).json({ error: 'Usuário já é membro do grupo' })
    }

    // Verifica se é amigo
    const friendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          {
            initiatorId: req.userId,
            receiverId: userId,
            status: 'ACCEPTED',
          },
          {
            receiverId: req.userId,
            initiatorId: userId,
            status: 'ACCEPTED',
          },
        ],
      },
    })

    if (!friendship) {
      return res.status(400).json({ error: 'Você só pode adicionar amigos ao grupo' })
    }

    const newMember = await prisma.groupMember.create({
      data: {
        groupId,
        userId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return res.status(201).json(newMember)
  }

  async removeMember(req: AuthRequest, res: Response) {
    const { groupId, memberId } = req.params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: true,
      },
    })

    if (!group) {
      return res.status(404).json({ error: 'Grupo não encontrado' })
    }

    const requesterMember = group.members.find((m) => m.userId === req.userId)

    if (!requesterMember) {
      return res.status(403).json({ error: 'Você não é membro deste grupo' })
    }

    const memberToRemove = group.members.find((m) => m.id === memberId)

    if (!memberToRemove) {
      return res.status(404).json({ error: 'Membro não encontrado' })
    }

    // Permite remover a si mesmo ou admin pode remover outros
    if (memberToRemove.userId !== req.userId && !requesterMember.isAdmin) {
      return res.status(403).json({ error: 'Sem permissão para remover este membro' })
    }

    // Impede remover o último admin
    if (memberToRemove.isAdmin) {
      const adminCount = group.members.filter((m) => m.isAdmin).length
      if (adminCount === 1) {
        return res.status(400).json({ error: 'Não é possível remover o último administrador' })
      }
    }

    await prisma.groupMember.delete({
      where: { id: memberId },
    })

    return res.status(204).send()
  }

  async deleteGroup(req: AuthRequest, res: Response) {
    const { groupId } = req.params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: true,
      },
    })

    if (!group) {
      return res.status(404).json({ error: 'Grupo não encontrado' })
    }

    const requesterMember = group.members.find((m) => m.userId === req.userId)

    if (!requesterMember || !requesterMember.isAdmin) {
      return res.status(403).json({ error: 'Apenas administradores podem deletar o grupo' })
    }

    await prisma.group.delete({
      where: { id: groupId },
    })

    return res.status(204).send()
  }
}
