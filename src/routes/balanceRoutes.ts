import { Router } from 'express'
import { BalanceController } from '../controllers/balanceController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const balanceController = new BalanceController()

router.use(authMiddleware)

router.get('/my-balances', (req, res) => balanceController.getMyBalances(req, res))
router.get('/group/:groupId', (req, res) => balanceController.getGroupBalance(req, res))
router.get('/group/:groupId/summary', (req, res) => balanceController.getGroupSummary(req, res))

export { router as balanceRoutes }
