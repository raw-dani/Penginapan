const express = require('express')
const router = express.Router()
const bankAccountController = require('../controllers/bankAccountController')
const { authenticate, authorize } = require('../middleware/auth')
const multer = require('multer')
const path = require('path')

// Configure multer for QR code uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/qr-codes')
    // Create directory if it doesn't exist
    require('fs').mkdirSync(uploadDir, { recursive: true })
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, 'qr-' + uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only image files are allowed!'))
    }
  }
})

// All routes require authentication
router.use(authenticate)

// Get all bank accounts (admin/manager/staff)
router.get('/', authorize('admin', 'manager', 'staff'), bankAccountController.getBankAccounts)

// Get single bank account (admin/manager/staff)
router.get('/:id', authorize('admin', 'manager', 'staff'), bankAccountController.getBankAccount)

// Create bank account (admin only)
router.post('/', authorize('admin'), upload.single('qr_code'), bankAccountController.createBankAccount)

// Update bank account (admin only)
router.put('/:id', authorize('admin'), upload.single('qr_code'), bankAccountController.updateBankAccount)

// Delete bank account (admin only)
router.delete('/:id', authorize('admin'), bankAccountController.deleteBankAccount)

// Upload QR code (admin only)
router.post('/upload-qr', authorize('admin'), upload.single('qr_code'), bankAccountController.uploadQRCode)

module.exports = router