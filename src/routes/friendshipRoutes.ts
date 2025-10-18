import { Router } from 'express'
import { FriendshipController } from '../controllers/friendshipController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const friendshipController = new FriendshipController()

router.use(authMiddleware)

router.post('/request', (req, res) => friendshipController.sendRequest(req, res))
router.get('/pending', (req, res) => friendshipController.getPendingRequests(req, res))
router.post('/respond', (req, res) => friendshipController.respondToRequest(req, res))
router.get('/', (req, res) => friendshipController.getFriends(req, res))
router.delete('/:friendshipId', (req, res) => friendshipController.removeFriend(req, res))

export { router as friendshipRoutes }
