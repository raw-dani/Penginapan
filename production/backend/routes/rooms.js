const express = require('express')
const router = express.Router()
const roomController = require('../controllers/roomController')
const { authenticate, authorize } = require('../middleware/auth')

// Public routes (no authentication required)
router.get('/availability', roomController.getRoomAvailability)

// All other routes require authentication
router.use(authenticate)

// Get all rooms (with filtering and pagination)
router.get('/', roomController.getRooms)

// Get single room
router.get('/:id', roomController.getRoom)

// Admin/Manager only routes
router.post('/', authorize('admin', 'manager'), roomController.createRoom)
router.put('/:id', authorize('admin', 'manager'), roomController.updateRoom)
router.delete('/:id', authorize('admin', 'manager'), roomController.deleteRoom)

module.exports = router