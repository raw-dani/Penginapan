const express = require('express')
const router = express.Router()
const facilityController = require('../controllers/facilityController')
const { authenticate, authorize } = require('../middleware/auth')

// Public routes (no authentication required)
router.get('/', facilityController.getFacilities)
router.get('/:id', facilityController.getFacility)
router.post('/', facilityController.createFacility)
router.put('/:id', facilityController.updateFacility)
router.delete('/:id', facilityController.deleteFacility)

module.exports = router