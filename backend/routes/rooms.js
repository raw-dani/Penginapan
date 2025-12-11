const express = require('express')
const router = express.Router()
const roomController = require('../controllers/roomController')
const { authenticate, authorize } = require('../middleware/auth')

// Public routes (no authentication required)
router.get('/availability', roomController.getRoomAvailability)
router.get('/', roomController.getRooms)
router.get('/:id', roomController.getRoom)
router.post('/', roomController.createRoom)
router.put('/:id', roomController.updateRoom)
router.delete('/:id', roomController.deleteRoom)

module.exports = router