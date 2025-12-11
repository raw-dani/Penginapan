const { HotelBranding } = require('../models')
const multer = require('multer')
const path = require('path')
const fs = require('fs')

// Configure multer for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/branding')
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const fileExtension = path.extname(file.originalname)
    const fileName = `hotel-logo-${Date.now()}${fileExtension}`
    cb(null, fileName)
  }
})

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|svg|gif/i
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Only image files (JPEG, PNG, SVG, GIF) are allowed'))
    }
  }
})

// Get hotel branding settings
exports.getHotelBranding = async (req, res) => {
  try {
    const branding = await HotelBranding.findOne({
      where: { is_active: true }
    })

    if (!branding) {
      return res.json({
        success: true,
        data: {
          branding: null,
          message: 'No hotel branding configured'
        }
      })
    }

    res.json({
      success: true,
      data: { branding }
    })
  } catch (error) {
    console.error('Get hotel branding error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get hotel branding'
    })
  }
}

// Create or update hotel branding
exports.saveHotelBranding = async (req, res) => {
  try {
    const {
      hotel_name,
      address,
      phone,
      email,
      website,
      tagline,
      instagram,
      facebook,
      tiktok,
      footer_text,
      copyright_text,
      remove_logo
    } = req.body

    // Validate required fields
    if (!hotel_name || !address || !phone || !email) {
      return res.status(400).json({
        success: false,
        message: 'Hotel name, address, phone, and email are required'
      })
    }

    // Check if there's an existing active branding
    const existingBranding = await HotelBranding.findOne({
      where: { is_active: true }
    })

    let logo_url = existingBranding?.logo_url || null

    // Handle logo changes
    if (req.file) {
      // New logo uploaded - delete old logo if exists
      if (existingBranding?.logo_url) {
        const oldLogoPath = path.join(__dirname, '../', existingBranding.logo_url)
        if (fs.existsSync(oldLogoPath)) {
          fs.unlinkSync(oldLogoPath)
        }
      }
      logo_url = `/uploads/branding/${req.file.filename}`
    } else if (remove_logo === 'true') {
      // Logo should be removed - delete old logo if exists
      if (existingBranding?.logo_url) {
        const oldLogoPath = path.join(__dirname, '../', existingBranding.logo_url)
        if (fs.existsSync(oldLogoPath)) {
          fs.unlinkSync(oldLogoPath)
        }
      }
      logo_url = null
    }
    // If no logo file and no remove_logo flag, keep existing logo_url

    if (existingBranding) {
      // Update existing branding
      await existingBranding.update({
        hotel_name,
        logo_url,
        address,
        phone,
        email,
        website: website || null,
        tagline: tagline || null,
        instagram: instagram || null,
        facebook: facebook || null,
        tiktok: tiktok || null,
        footer_text: footer_text || 'Powered by Hotel Management System',
        copyright_text: copyright_text || '© 2025 Hotel Management System. All rights reserved.'
      })

      res.json({
        success: true,
        message: 'Hotel branding updated successfully',
        data: { branding: existingBranding }
      })
    } else {
      // Create new branding
      const branding = await HotelBranding.create({
        hotel_name,
        logo_url,
        address,
        phone,
        email,
        website: website || null,
        tagline: tagline || null,
        instagram: instagram || null,
        facebook: facebook || null,
        tiktok: tiktok || null,
        footer_text: footer_text || 'Powered by Hotel Management System',
        copyright_text: copyright_text || '© 2025 Hotel Management System. All rights reserved.',
        is_active: true
      })

      res.json({
        success: true,
        message: 'Hotel branding created successfully',
        data: { branding }
      })
    }
  } catch (error) {
    console.error('Save hotel branding error:', error)

    // If it's a validation error, return more specific message
    if (error.name === 'SequelizeValidationError') {
      const messages = error.errors.map(err => err.message)
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      })
    }

    res.status(500).json({
      success: false,
      message: 'Failed to save hotel branding'
    })
  }
}

// Update hotel branding
exports.updateHotelBranding = async (req, res) => {
  try {
    const { id } = req.params
    const updateData = req.body

    // Handle logo upload for updates
    if (req.file) {
      updateData.logo_url = `/uploads/branding/${req.file.filename}`
    }

    const branding = await HotelBranding.findByPk(id)
    if (!branding) {
      return res.status(404).json({
        success: false,
        message: 'Hotel branding not found'
      })
    }

    await branding.update(updateData)

    res.json({
      success: true,
      message: 'Hotel branding updated successfully',
      data: { branding }
    })
  } catch (error) {
    console.error('Update hotel branding error:', error)

    if (error.name === 'SequelizeValidationError') {
      const messages = error.errors.map(err => err.message)
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      })
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update hotel branding'
    })
  }
}

// Delete hotel branding
exports.deleteHotelBranding = async (req, res) => {
  try {
    const { id } = req.params

    const branding = await HotelBranding.findByPk(id)
    if (!branding) {
      return res.status(404).json({
        success: false,
        message: 'Hotel branding not found'
      })
    }

    // Delete logo file if exists
    if (branding.logo_url) {
      const logoPath = path.join(__dirname, '../', branding.logo_url)
      if (fs.existsSync(logoPath)) {
        fs.unlinkSync(logoPath)
      }
    }

    await branding.destroy()

    res.json({
      success: true,
      message: 'Hotel branding deleted successfully'
    })
  } catch (error) {
    console.error('Delete hotel branding error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete hotel branding'
    })
  }
}

// Get branding history
exports.getBrandingHistory = async (req, res) => {
  try {
    const branding = await HotelBranding.findAll({
      order: [['created_at', 'DESC']],
      attributes: ['id', 'hotel_name', 'logo_url', 'phone', 'email', 'website', 'is_active', 'created_at', 'updated_at']
    })

    res.json({
      success: true,
      data: { branding }
    })
  } catch (error) {
    console.error('Get branding history error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get branding history'
    })
  }
}

// Middleware for file upload
exports.uploadLogo = upload.single('logo')

module.exports = exports