const express = require('express')
const router = express.Router()
const userController = require('../controllers/userController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

// Get current user profile
router.get('/profile', userController.getProfile)

// Update current user profile
router.put('/profile', userController.updateProfile)

// Change password for current user
router.put('/:id/password', userController.changePassword)

// Admin only routes
router.get('/', authorize('admin'), userController.getUsers)
router.get('/:id', authorize('admin'), userController.getUser)
router.post('/', authorize('admin'), userController.createUser)
router.put('/:id', authorize('admin'), userController.updateUser)
router.delete('/:id', authorize('admin'), userController.deleteUser)

module.exports = router