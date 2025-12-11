const express = require('express')
const router = express.Router()
const paymentController = require('../controllers/paymentController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

// Initiate payment (guests can initiate for their reservations, staff/admin for any)
router.post('/initiate', paymentController.initiatePayment)

// Handle Duitku callback (public endpoint, no auth required)
router.post('/callback', paymentController.handleCallback)

// Get payment status
router.get('/:id', paymentController.getPaymentStatus)

// Get payments list (admin/manager/staff only)
router.get('/', authorize('admin', 'manager', 'staff'), paymentController.getPayments)

// Process refund (admin only)
router.post('/:id/refund', authorize('admin'), paymentController.processRefund)

module.exports = router