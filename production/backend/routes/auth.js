const express = require('express')
const router = express.Router()
const authController = require('../controllers/authController')
const { authenticate } = require('../middleware/auth')

// Public routes
router.post('/login', authController.login)
router.post('/register', authController.register)

// Protected routes
router.use(authenticate)
router.get('/me', authController.getProfile)
router.put('/profile', authController.updateProfile)
router.put('/change-password', authController.changePassword)
router.post('/logout', authController.logout)

module.exports = router