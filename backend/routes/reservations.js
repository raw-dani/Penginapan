const express = require('express')
const router = express.Router()
const reservationController = require('../controllers/reservationController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

// Get all reservations (with role-based filtering)
router.get('/', reservationController.getReservations)

// Get single reservation
router.get('/:id', reservationController.getReservation)

// Create new reservation (guests can create their own)
router.post('/', reservationController.createReservation)

// Update reservation (admin/manager/staff can update any, guests can update their own with restrictions)
router.put('/:id', reservationController.updateReservation)

// Cancel reservation
router.delete('/:id', reservationController.cancelReservation)

// Check-in guest (staff only)
router.post('/:id/check-in',
  authorize('admin', 'manager', 'staff'),
  reservationController.checkIn
)

// Check-out guest (staff only)
router.post('/:id/check-out',
  authorize('admin', 'manager', 'staff'),
  reservationController.checkOut
)

// Extend stay
router.post('/:id/extend',
  reservationController.extendStay
)

// Get all guests (staff only)
router.get('/guests',
  authorize('admin', 'manager', 'staff'),
  reservationController.getGuests
)

// Calculate reservation cost
router.post('/calculate-cost', reservationController.calculateCost)

// Validate voucher code
router.post('/validate-voucher', reservationController.validateVoucher)

module.exports = router
