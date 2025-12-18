const { Discount, User } = require('../models')
const { Op } = require('sequelize')

// Get all discounts with filtering and pagination
exports.getDiscounts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      applicable_to,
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

    // Applicable to filter
    if (applicable_to) {
      whereClause.applicable_to = applicable_to
    }

    // Search filter
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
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

    const { count, rows: discounts } = await Discount.findAndCountAll({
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
        discounts,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get discounts error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get discounts'
    })
  }
}

// Get single discount by ID
exports.getDiscount = async (req, res) => {
  try {
    const { id } = req.params

    const discount = await Discount.findByPk(id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'full_name', 'username']
        }
      ]
    })

    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      })
    }

    res.json({
      success: true,
      data: { discount }
    })
  } catch (error) {
    console.error('Get discount error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get discount'
    })
  }
}

// Create new discount
exports.createDiscount = async (req, res) => {
  try {
    const {
      name,
      description,
      discount_type,
      discount_value,
      applicable_to,
      applicable_ids,
      min_stay_nights,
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

    // Validate applicable_ids based on applicable_to
    if (applicable_to !== 'all' && (!applicable_ids || applicable_ids.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Applicable IDs are required when not applying to all'
      })
    }

    const discount = await Discount.create({
      name,
      description,
      discount_type,
      discount_value,
      applicable_to,
      applicable_ids: applicable_ids || [],
      min_stay_nights,
      start_date: start,
      end_date: end,
      created_by: req.user.userId
    })

    // Get complete discount data
    const completeDiscount = await Discount.findByPk(discount.id, {
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'full_name', 'username']
      }]
    })

    res.status(201).json({
      success: true,
      message: 'Discount created successfully',
      data: { discount: completeDiscount }
    })
  } catch (error) {
    console.error('Create discount error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to create discount'
    })
  }
}

// Update discount
exports.updateDiscount = async (req, res) => {
  try {
    const { id } = req.params
    const {
      name,
      description,
      discount_type,
      discount_value,
      applicable_to,
      applicable_ids,
      min_stay_nights,
      start_date,
      end_date,
      is_active
    } = req.body

    const discount = await Discount.findByPk(id)

    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      })
    }

    // Validate dates if provided
    let start = discount.start_date
    let end = discount.end_date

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

    // Validate applicable_ids based on applicable_to
    if (applicable_to !== 'all' && (!applicable_ids || applicable_ids.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Applicable IDs are required when not applying to all'
      })
    }

    await discount.update({
      name,
      description,
      discount_type,
      discount_value,
      applicable_to,
      applicable_ids: applicable_ids || [],
      min_stay_nights,
      start_date: start,
      end_date: end,
      is_active
    })

    res.json({
      success: true,
      message: 'Discount updated successfully',
      data: { discount }
    })
  } catch (error) {
    console.error('Update discount error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update discount'
    })
  }
}

// Delete discount
exports.deleteDiscount = async (req, res) => {
  try {
    const { id } = req.params

    const discount = await Discount.findByPk(id)

    if (!discount) {
      return res.status(404).json({
        success: false,
        message: 'Discount not found'
      })
    }

    await discount.destroy()

    res.json({
      success: true,
      message: 'Discount deleted successfully'
    })
  } catch (error) {
    console.error('Delete discount error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete discount'
    })
  }
}

// Get applicable discounts for a room
exports.getApplicableDiscounts = async (req, res) => {
  try {
    const { room_id, room_type_id, stay_nights } = req.query

    if (!room_id && !room_type_id) {
      return res.status(400).json({
        success: false,
        message: 'Either room_id or room_type_id is required'
      })
    }

    const now = new Date()
    const whereClause = {
      is_active: true,
      start_date: { [Op.lte]: now },
      end_date: { [Op.gte]: now }
    }

    const discounts = await Discount.findAll({
      where: whereClause,
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'full_name', 'username']
      }],
      order: [['created_at', 'DESC']]
    })

    // Filter discounts that are applicable
    const applicableDiscounts = discounts.filter(discount => {
      return discount.isApplicable(room_id, room_type_id, parseInt(stay_nights) || 1)
    })

    res.json({
      success: true,
      data: {
        discounts: applicableDiscounts
      }
    })
  } catch (error) {
    console.error('Get applicable discounts error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get applicable discounts'
    })
  }
}