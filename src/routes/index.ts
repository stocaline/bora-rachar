import { Router } from 'express'
import { authRoutes } from './authRoutes'
import { userRoutes } from './userRoutes'
import { friendshipRoutes } from './friendshipRoutes'
import { groupRoutes } from './groupRoutes'
import { expenseRoutes } from './expenseRoutes'
import { balanceRoutes } from './balanceRoutes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/friendships', friendshipRoutes)
router.use('/groups', groupRoutes)
router.use('/expenses', expenseRoutes)
router.use('/balances', balanceRoutes)

export { router }
