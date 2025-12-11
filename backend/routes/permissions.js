const express = require('express')
const router = express.Router()
const permissionController = require('../controllers/permissionController')
const { authenticate, authorize } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

// Get all permissions (grouped by module)
router.get('/grouped', authorize('admin'), permissionController.getPermissionsGrouped)

// Get all permissions
router.get('/', authorize('admin'), permissionController.getPermissions)

// Get role permissions
router.get('/roles/:role', authorize('admin'), permissionController.getRolePermissions)

// Update role permissions
router.put('/roles/:role', authorize('admin'), permissionController.updateRolePermissions)

// Get user permissions
router.get('/users/:userId', permissionController.getUserPermissions)

// Check specific permission
router.get('/check/:permission', permissionController.checkPermission)

// Get roles with permission counts
router.get('/roles-summary', authorize('admin'), permissionController.getRolesWithPermissions)

module.exports = router