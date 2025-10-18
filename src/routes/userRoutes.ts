import { Router } from 'express'
import { UserController } from '../controllers/userController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const userController = new UserController()

router.use(authMiddleware)

router.get('/profile', (req, res) => userController.getProfile(req, res))
router.get('/search', (req, res) => userController.searchUsers(req, res))

export { router as userRoutes }
