const express = require('express')
const router = express.Router()
const hotelBrandingController = require('../controllers/hotelBrandingController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication and admin authorization
router.use(authenticate)
router.use(authorize('admin'))

// Get current hotel branding
router.get('/', hotelBrandingController.getHotelBranding)

// Get branding history
router.get('/history', hotelBrandingController.getBrandingHistory)

// Save new hotel branding (with logo upload)
router.post('/', hotelBrandingController.uploadLogo, hotelBrandingController.saveHotelBranding)

// Update hotel branding (with logo upload)
router.put('/:id', hotelBrandingController.uploadLogo, hotelBrandingController.updateHotelBranding)

// Delete hotel branding
router.delete('/:id', hotelBrandingController.deleteHotelBranding)

module.exports = router