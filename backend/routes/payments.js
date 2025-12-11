const express = require('express')
const router = express.Router()
const paymentController = require('../controllers/paymentController')
const { authenticate, authorize } = require('../middleware/auth')
const multer = require('multer')
const path = require('path')

// Configure multer for proof of transfer uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/proof-of-transfer')
    // Create directory if it doesn't exist
    require('fs').mkdirSync(uploadDir, { recursive: true })
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'proof-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only image and PDF files are allowed!'))
    }
  }
})

// Configure multer for refund completion proof uploads
const refundCompletionStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/refund-completion')
    // Create directory if it doesn't exist
    require('fs').mkdirSync(uploadDir, { recursive: true })
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'refund-completion-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const refundCompletionUpload = multer({
  storage: refundCompletionStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only image and PDF files are allowed!'))
    }
  }
})

// All routes require authentication
router.use(authenticate)

// Initiate payment (guests can initiate for their reservations, staff/admin for any)
router.post('/initiate', upload.single('proof_of_transfer'), paymentController.initiatePayment)

// Process cash payment (guests can pay for their reservations, staff/admin for any)
router.post('/cash', paymentController.processCashPayment)

// Handle Duitku callback (public endpoint, no auth required)
router.post('/callback', paymentController.handleCallback)

// Get payments list (admin/manager/staff only)
router.get('/', authorize('admin', 'manager', 'staff'), paymentController.getPayments)

// Get payment status
router.get('/:id', paymentController.getPaymentStatus)

// Request refund (guests can request, staff can request for any)
router.post('/:id/refund-request', paymentController.requestRefund)

// Process refund request (admin/manager only)
router.post('/:id/process-refund', authorize('admin', 'manager'), paymentController.processRefundRequest)

// Complete refund (admin/manager/finance only)
router.post('/:id/complete-refund', authorize('admin', 'manager', 'finance'), refundCompletionUpload.single('refund_completion_proof'), paymentController.completeRefund)

// Cancel extension payment (guests can cancel their own, staff can cancel any)
router.post('/:id/cancel-extension', paymentController.cancelExtensionPayment)

// Approve payment (admin/manager/finance only)
router.post('/:id/approve', authorize('admin', 'manager', 'finance'), paymentController.approvePayment)

// Print invoice (authenticated users can print invoices for their payments)
router.get('/:id/invoice', paymentController.printInvoice)

module.exports = router