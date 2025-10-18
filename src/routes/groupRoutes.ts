import { Router } from 'express'
import { GroupController } from '../controllers/groupController'
import { authMiddleware } from '../middleware/auth'

const router = Router()
const groupController = new GroupController()

router.use(authMiddleware)

router.post('/', (req, res) => groupController.createGroup(req, res))
router.get('/', (req, res) => groupController.getGroups(req, res))
router.get('/:groupId', (req, res) => groupController.getGroup(req, res))
router.post('/:groupId/members', (req, res) => groupController.addMember(req, res))
router.delete('/:groupId/members/:memberId', (req, res) => groupController.removeMember(req, res))
router.delete('/:groupId', (req, res) => groupController.deleteGroup(req, res))

export { router as groupRoutes }
