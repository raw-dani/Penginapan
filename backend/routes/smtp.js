const express = require('express')
const router = express.Router()
const smtpController = require('../controllers/smtpController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication and admin authorization
router.use(authenticate)
router.use(authorize('admin'))

// Get current SMTP settings
router.get('/', smtpController.getSmtpSettings)

// Get SMTP settings history
router.get('/history', smtpController.getSmtpHistory)

// Save new SMTP settings
router.post('/', smtpController.saveSmtpSettings)

// Update SMTP settings
router.put('/:id', smtpController.updateSmtpSettings)

// Test SMTP connection (saved settings)
router.post('/:id/test', smtpController.testSmtpConnection)

// Test SMTP setup (before saving)
router.post('/test-setup', smtpController.testSmtpSetup)

// Delete SMTP settings
router.delete('/:id', smtpController.deleteSmtpSettings)

module.exports = router