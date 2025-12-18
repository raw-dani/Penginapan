const express = require('express')
const router = express.Router()
const voucherController = require('../controllers/voucherController')
const { authenticate, authorize } = require('../middleware/auth')

// All voucher routes require authentication
router.use(authenticate)

// Get all vouchers (admin/manager/staff)
router.get('/',
  authorize('admin', 'manager', 'staff'),
  voucherController.getVouchers
)

// Get single voucher
router.get('/:id',
  authorize('admin', 'manager', 'staff'),
  voucherController.getVoucher
)

// Create voucher (admin/manager only)
router.post('/',
  authorize('admin', 'manager'),
  voucherController.createVoucher
)

// Update voucher (admin/manager only)
router.put('/:id',
  authorize('admin', 'manager'),
  voucherController.updateVoucher
)

// Delete voucher (admin/manager only)
router.delete('/:id',
  authorize('admin', 'manager'),
  voucherController.deleteVoucher
)

// Validate voucher code (authenticated users for reservation process)
router.post('/validate',
  voucherController.validateVoucher
)

module.exports = router