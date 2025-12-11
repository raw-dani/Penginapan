const express = require('express')
const router = express.Router()
const guestController = require('../controllers/guestController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

// Get all guests (admin/manager/staff only, or for reservation creation)
router.get('/', guestController.getGuests)

// Get guest statistics (admin/manager/staff only)
router.get('/stats', authorize('admin', 'manager', 'staff'), guestController.getGuestStats)

// Get single guest (admin/manager/staff only, or guest can access own data)
router.get('/:id', guestController.getGuest)

// Create new guest (admin/manager/staff only)
router.post('/', authorize('admin', 'manager', 'staff'), guestController.createGuest)

// Update guest (admin/manager/staff can update any, guest can update own data)
router.put('/:id', guestController.updateGuest)

// Delete guest (admin/manager only)
router.delete('/:id', authorize('admin', 'manager'), guestController.deleteGuest)

module.exports = router