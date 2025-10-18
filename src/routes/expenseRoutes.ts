import { Router } from 'express'
import { ExpenseController } from '../controllers/expenseController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const expenseController = new ExpenseController()

router.use(authMiddleware)

router.post('/', (req, res) => expenseController.createExpense(req, res))
router.get('/group/:groupId', (req, res) => expenseController.getExpensesByGroup(req, res))
router.get('/:expenseId', (req, res) => expenseController.getExpense(req, res))
router.delete('/:expenseId', (req, res) => expenseController.deleteExpense(req, res))
router.patch('/splits/:splitId/mark-paid', (req, res) => expenseController.markAsPaid(req, res))
router.patch('/splits/:splitId/mark-unpaid', (req, res) => expenseController.markAsUnpaid(req, res))

export { router as expenseRoutes }
