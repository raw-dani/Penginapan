const express = require('express')
const router = express.Router()
const reportController = require('../controllers/reportController')
const { authenticate, authorize } = require('../middleware/auth')

// Apply authentication to all routes
router.use(authenticate)

// Dashboard statistics - accessible by admin, manager, staff
router.get('/dashboard', authorize('admin', 'manager', 'staff'), reportController.getDashboardStats)

// Summary statistics - admin only
router.get('/summary', authorize('admin'), reportController.getSummaryStats)

// Revenue reports - admin and manager
router.get('/revenue', authorize('admin', 'manager'), reportController.getRevenueReport)

// Occupancy reports - admin and manager
router.get('/occupancy', authorize('admin', 'manager'), reportController.getOccupancyReport)

// Guest analytics - admin and manager
router.get('/guests', authorize('admin', 'manager'), reportController.getGuestReport)

// Room performance - admin and manager
router.get('/rooms/performance', authorize('admin', 'manager'), reportController.getRoomPerformanceReport)

// Room availability for calendar - admin, manager, staff
router.get('/rooms/availability', authorize('admin', 'manager', 'staff'), reportController.getRoomAvailability)

// Get available rooms - admin, manager, staff
router.get('/rooms/available', authorize('admin', 'manager', 'staff'), reportController.getAvailableRooms)

// Get application information - accessible to all authenticated users
router.get('/app-info', reportController.getAppInfo)

// Export endpoints - admin only
router.get('/revenue/export', authorize('admin'), reportController.exportRevenueReport)
router.get('/occupancy/export', authorize('admin'), reportController.exportOccupancyReport)
router.get('/guests/export', authorize('admin'), reportController.exportGuestReport)

module.exports = router
