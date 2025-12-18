const express = require('express')
const router = express.Router()
const discountController = require('../controllers/discountController')
const { authenticate, authorize } = require('../middleware/auth')

// All discount routes require authentication
router.use(authenticate)

// Get all discounts (admin/manager/staff)
router.get('/',
  authorize('admin', 'manager', 'staff'),
  discountController.getDiscounts
)

// Get single discount
router.get('/:id',
  authorize('admin', 'manager', 'staff'),
  discountController.getDiscount
)

// Create discount (admin/manager only)
router.post('/',
  authorize('admin', 'manager'),
  discountController.createDiscount
)

// Update discount (admin/manager only)
router.put('/:id',
  authorize('admin', 'manager'),
  discountController.updateDiscount
)

// Delete discount (admin/manager only)
router.delete('/:id',
  authorize('admin', 'manager'),
  discountController.deleteDiscount
)

// Get applicable discounts for a room (used during reservation)
router.get('/applicable/room',
  discountController.getApplicableDiscounts
)

module.exports = router