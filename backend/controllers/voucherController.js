const { Voucher, VoucherUsage, User } = require('../models')
const { Op } = require('sequelize')

// Get all vouchers with filtering and pagination
exports.getVouchers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      start_date,
      end_date
    } = req.query

    const offset = (page - 1) * limit

    let whereClause = {}

    // Status filter
    if (status === 'active') {
      whereClause.is_active = true
      whereClause.start_date = { [Op.lte]: new Date() }
      whereClause.end_date = { [Op.gte]: new Date() }
    } else if (status === 'inactive') {
      whereClause.is_active = false
    } else if (status === 'expired') {
      whereClause.end_date = { [Op.lt]: new Date() }
    } else if (status === 'upcoming') {
      whereClause.start_date = { [Op.gt]: new Date() }
    }

    // Search filter
    if (search) {
      whereClause[Op.or] = [
        { code: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } }
      ]
    }

    // Date range filter
    if (start_date || end_date) {
      whereClause.created_at = {}
      if (start_date) {
        whereClause.created_at[Op.gte] = new Date(start_date)
      }
      if (end_date) {
        whereClause.created_at[Op.lte] = new Date(end_date)
      }
    }

    const { count, rows: vouchers } = await Voucher.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'full_name', 'username']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    })

    res.json({
      success: true,
      data: {
        vouchers,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get vouchers error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get vouchers'
    })
  }
}

// Get single voucher by ID
exports.getVoucher = async (req, res) => {
  try {
    const { id } = req.params

    const voucher = await Voucher.findByPk(id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'full_name', 'username']
        },
        {
          model: VoucherUsage,
          as: 'usages',
          include: [{
            model: require('../models').Reservation,
            as: 'reservation',
            attributes: ['id', 'reservation_code', 'check_in_date', 'check_out_date'],
            include: [{
              model: require('../models').Guest,
              as: 'guest',
              attributes: ['full_name', 'email']
            }]
          }]
        }
      ]
    })

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: 'Voucher not found'
      })
    }

    res.json({
      success: true,
      data: { voucher }
    })
  } catch (error) {
    console.error('Get voucher error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get voucher'
    })
  }
}

// Create new voucher
exports.createVoucher = async (req, res) => {
  try {
    const {
      code,
      name,
      description,
      discount_type,
      discount_value,
      min_purchase_amount,
      max_discount_amount,
      usage_limit,
      start_date,
      end_date
    } = req.body

    // Validate dates
    const start = new Date(start_date)
    const end = new Date(end_date)

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      })
    }

    // Validate discount value
    if (discount_type === 'percentage' && discount_value > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 100%'
      })
    }

    const voucher = await Voucher.create({
      code: code.toUpperCase(),
      name,
      description,
      discount_type,
      discount_value,
      min_purchase_amount: min_purchase_amount || 0,
      max_discount_amount,
      usage_limit,
      start_date: start,
      end_date: end,
      created_by: req.user.userId
    })

    // Get complete voucher data
    const completeVoucher = await Voucher.findByPk(voucher.id, {
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'full_name', 'username']
      }]
    })

    res.status(201).json({
      success: true,
      message: 'Voucher created successfully',
      data: { voucher: completeVoucher }
    })
  } catch (error) {
    console.error('Create voucher error:', error)

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'Voucher code already exists'
      })
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create voucher'
    })
  }
}

// Update voucher
exports.updateVoucher = async (req, res) => {
  try {
    const { id } = req.params
    const {
      name,
      description,
      discount_type,
      discount_value,
      min_purchase_amount,
      max_discount_amount,
      usage_limit,
      start_date,
      end_date,
      is_active
    } = req.body

    const voucher = await Voucher.findByPk(id)

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: 'Voucher not found'
      })
    }

    // Validate dates if provided
    let start = voucher.start_date
    let end = voucher.end_date

    if (start_date) {
      start = new Date(start_date)
    }
    if (end_date) {
      end = new Date(end_date)
    }

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      })
    }

    // Validate discount value
    if (discount_type === 'percentage' && discount_value > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 100%'
      })
    }

    await voucher.update({
      name,
      description,
      discount_type,
      discount_value,
      min_purchase_amount: min_purchase_amount || 0,
      max_discount_amount,
      usage_limit,
      start_date: start,
      end_date: end,
      is_active
    })

    res.json({
      success: true,
      message: 'Voucher updated successfully',
      data: { voucher }
    })
  } catch (error) {
    console.error('Update voucher error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update voucher'
    })
  }
}

// Delete voucher
exports.deleteVoucher = async (req, res) => {
  try {
    const { id } = req.params

    const voucher = await Voucher.findByPk(id, {
      include: [{
        model: VoucherUsage,
        as: 'usages'
      }]
    })

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: 'Voucher not found'
      })
    }

    // Check if voucher has been used
    if (voucher.usages && voucher.usages.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete voucher that has been used'
      })
    }

    await voucher.destroy()

    res.json({
      success: true,
      message: 'Voucher deleted successfully'
    })
  } catch (error) {
    console.error('Delete voucher error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete voucher'
    })
  }
}

// Validate voucher code
exports.validateVoucher = async (req, res) => {
  try {
    const { code, amount } = req.body

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Voucher code is required'
      })
    }

    const voucher = await Voucher.findOne({
      where: {
        code: code.toUpperCase()
      }
    })

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: 'Invalid voucher code'
      })
    }

    const discountAmount = voucher.calculateDiscount(amount || 0)

    res.json({
      success: true,
      data: {
        voucher: {
          id: voucher.id,
          code: voucher.code,
          name: voucher.name,
          discount_type: voucher.discount_type,
          discount_value: voucher.discount_value,
          discount_amount: discountAmount,
          is_valid: voucher.isValid(),
          min_purchase_amount: voucher.min_purchase_amount,
          max_discount_amount: voucher.max_discount_amount,
          usage_limit: voucher.usage_limit,
          used_count: voucher.used_count,
          start_date: voucher.start_date,
          end_date: voucher.end_date
        }
      }
    })
  } catch (error) {
    console.error('Validate voucher error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to validate voucher'
    })
  }
}