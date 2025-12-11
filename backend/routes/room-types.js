const express = require('express')
const router = express.Router()
const roomTypeController = require('../controllers/roomTypeController')
const { authenticate, authorize } = require('../middleware/auth')

// Public routes (no authentication required)
router.get('/', roomTypeController.getRoomTypes)
router.get('/:id', roomTypeController.getRoomType)
router.post('/', roomTypeController.createRoomType)
router.put('/:id', roomTypeController.updateRoomType)
router.delete('/:id', roomTypeController.deleteRoomType)

module.exports = router