const { Guest, Reservation, Payment, User } = require('../models')
const { Op, QueryTypes } = require('sequelize')

// Get all guests with filtering and pagination
exports.getGuests = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      email,
      phone,
      created_after,
      created_before,
      has_reservations,
      sort_by = 'full_name',
      sort_order = 'ASC'
    } = req.query

    const offset = (page - 1) * limit

    // Allow authenticated users to access guest list for reservation purposes
    // But limit what data they can see based on their role
    const isStaff = ['admin', 'manager', 'staff'].includes(req.user.role)
    const isGuest = req.user.role === 'guest'

    let whereClause = {}

    // For guests, only show themselves
    if (isGuest) {
      whereClause.id = req.user.userId
    }

    // Search filter (only for staff)
    if (isStaff && search) {
      whereClause[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } }
      ]
    }

    // Email filter (staff only)
    if (isStaff && email) {
      whereClause.email = { [Op.like]: `%${email}%` }
    }

    // Phone filter (staff only)
    if (isStaff && phone) {
      whereClause.phone = { [Op.like]: `%${phone}%` }
    }

    // Date range filter (staff only)
    if (isStaff && (created_after || created_before)) {
      whereClause.created_at = {}
      if (created_after) {
        whereClause.created_at[Op.gte] = new Date(created_after)
      }
      if (created_before) {
        whereClause.created_at[Op.lte] = new Date(created_before)
      }
    }

    // Has reservations filter (staff only)
    if (isStaff && has_reservations === 'true') {
      whereClause.id = {
        [Op.in]: await Reservation.findAll({
          attributes: ['guest_id'],
          group: ['guest_id']
        }).then(reservations => reservations.map(r => r.guest_id))
      }
    }

    const { count, rows: guests } = await Guest.findAndCountAll({
      where: whereClause,
      attributes: [
        'id',
        'full_name',
        'email',
        'phone',
        'is_active',
        'date_of_birth',
        'gender',
        'nationality',
        'id_type',
        'id_number',
        'address',
        'city',
        'state',
        'country',
        'postal_code',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_contact_relationship',
        'preferred_language',
        'dietary_restrictions',
        'special_requirements',
        'created_at',
        'updated_at'
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort_by, sort_order.toUpperCase()]],
      include: [
        {
          model: Reservation,
          as: 'reservations',
          attributes: ['id', 'status', 'check_in_date', 'check_out_date', 'total_amount'],
          limit: 1,
          order: [['created_at', 'DESC']]
        }
      ]
    })

    res.json({
      success: true,
      data: {
        guests,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get guests error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get guests'
    })
  }
}

// Get single guest by ID
exports.getGuest = async (req, res) => {
  try {
    const { id } = req.params

    // Only admin, manager, and staff can access guest details
    if (!['admin', 'manager', 'staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const guest = await Guest.findOne({
      where: { id },
      attributes: [
        'id',
        'full_name',
        'email',
        'phone',
        'is_active',
        'date_of_birth',
        'gender',
        'nationality',
        'id_type',
        'id_number',
        'address',
        'city',
        'state',
        'country',
        'postal_code',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_contact_relationship',
        'preferred_language',
        'dietary_restrictions',
        'special_requirements',
        'created_at',
        'updated_at'
      ],
      include: [
        {
          model: Reservation,
          as: 'reservations',
          attributes: [
            'id',
            'reservation_code',
            'check_in_date',
            'check_out_date',
            'number_of_guests',
            'status',
            'total_amount',
            'special_requests',
            'created_at'
          ],
          include: [
            {
              model: require('../models').Room,
              as: 'room',
              attributes: ['id', 'room_number', 'floor']
            },
            {
              model: Payment,
              as: 'payments',
              attributes: ['id', 'amount', 'payment_status', 'payment_date']
            }
          ],
          order: [['check_in_date', 'DESC']]
        }
      ]
    })

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: 'Guest not found'
      })
    }

    // Calculate guest statistics
    const stats = {
      total_reservations: guest.reservations.length,
      confirmed_reservations: guest.reservations.filter(r => r.status === 'confirmed').length,
      checked_in_reservations: guest.reservations.filter(r => r.status === 'checked_in').length,
      completed_reservations: guest.reservations.filter(r => r.status === 'checked_out').length,
      cancelled_reservations: guest.reservations.filter(r => r.status === 'cancelled').length,
      total_spent: guest.reservations.reduce((sum, r) => sum + parseFloat(r.total_amount), 0),
      last_stay: guest.reservations.length > 0 ? guest.reservations[0].check_in_date : null,
      average_stay_duration: guest.reservations.length > 0 
        ? guest.reservations.reduce((sum, r) => {
            const checkIn = new Date(r.check_in_date)
            const checkOut = new Date(r.check_out_date)
            return sum + Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
          }, 0) / guest.reservations.length
        : 0
    }

    res.json({
      success: true,
      data: {
        guest,
        stats
      }
    })
  } catch (error) {
    console.error('Get guest error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get guest'
    })
  }
}

// Create new guest
exports.createGuest = async (req, res) => {
  try {
    const {
      full_name,
      email,
      phone,
      date_of_birth,
      gender,
      nationality,
      id_type,
      id_number,
      address,
      city,
      state,
      country,
      postal_code,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relationship,
      preferred_language,
      dietary_restrictions,
      special_requirements
    } = req.body

    // Only admin, manager, and staff can create guests
    if (!['admin', 'manager', 'staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Check if email already exists in guests
    const existingGuest = await Guest.findOne({ where: { email } })
    if (existingGuest) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      })
    }

    // Create guest with all provided data
    const guestData = {
      full_name,
      email,
      phone: phone || null,
      date_of_birth: date_of_birth || null,
      gender: gender || null,
      nationality: nationality || null,
      id_type: id_type || null,
      id_number: id_number || null,
      address: address || null,
      city: city || null,
      state: state || null,
      country: country || null,
      postal_code: postal_code || null,
      emergency_contact_name: emergency_contact_name || null,
      emergency_contact_phone: emergency_contact_phone || null,
      emergency_contact_relationship: emergency_contact_relationship || null,
      preferred_language: preferred_language || 'id',
      dietary_restrictions: dietary_restrictions || null,
      special_requirements: special_requirements || null,
    }

    const guest = await Guest.create(guestData)

    console.log('Guest created:', guest.id, guest.full_name, guest.email)
    console.log('Guest data saved:', guestData)

    res.status(201).json({
      success: true,
      message: 'Guest created successfully',
      data: { guest }
    })
  } catch (error) {
    console.error('Create guest error:', error)
    console.error('Request body:', req.body)
    res.status(500).json({
      success: false,
      message: 'Failed to create guest',
      error: error.message
    })
  }
}

// Update guest
exports.updateGuest = async (req, res) => {
  try {
    const { id } = req.params
    const {
      full_name,
      email,
      phone,
      is_active,
      date_of_birth,
      gender,
      nationality,
      id_type,
      id_number,
      address,
      city,
      state,
      country,
      postal_code,
      emergency_contact_name,
      emergency_contact_phone,
      emergency_contact_relationship,
      preferred_language,
      dietary_restrictions,
      special_requirements
    } = req.body

    const guest = await Guest.findOne({ where: { id } })

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: 'Guest not found'
      })
    }

    // Check permissions - guests can update their own info, staff can update any
    if (req.user.role === 'guest' && guest.id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Check if email already exists (if changing email)
    if (email && email !== guest.email) {
      const existingGuest = await Guest.findOne({
        where: {
          email,
          id: { [Op.ne]: id }
        }
      })
      if (existingGuest) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        })
      }
    }

    // Prepare update data with all fields
    const updateData = {
      full_name,
      email,
      phone: phone || null,
      is_active: is_active !== undefined ? is_active : guest.is_active,
      date_of_birth: date_of_birth || null,
      gender: gender || null,
      nationality: nationality || null,
      id_type: id_type || null,
      id_number: id_number || null,
      address: address || null,
      city: city || null,
      state: state || null,
      country: country || null,
      postal_code: postal_code || null,
      emergency_contact_name: emergency_contact_name || null,
      emergency_contact_phone: emergency_contact_phone || null,
      emergency_contact_relationship: emergency_contact_relationship || null,
      preferred_language: preferred_language || 'id',
      dietary_restrictions: dietary_restrictions || null,
      special_requirements: special_requirements || null,
    }

    await guest.update(updateData)

    console.log('Guest updated:', guest.id, guest.full_name, guest.email)
    console.log('Update data:', updateData)

    res.json({
      success: true,
      message: 'Guest updated successfully',
      data: { guest }
    })
  } catch (error) {
    console.error('Update guest error:', error)
    console.error('Request body:', req.body)
    res.status(500).json({
      success: false,
      message: 'Failed to update guest',
      error: error.message
    })
  }
}

// Delete guest
exports.deleteGuest = async (req, res) => {
  try {
    const { id } = req.params

    // Only admin and manager can delete guests
    if (!['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const guest = await Guest.findOne({
      where: { id },
      include: ['reservations']
    })

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: 'Guest not found'
      })
    }

    // Check if guest has active reservations
    const activeReservations = guest.reservations?.filter(r => 
      ['confirmed', 'checked_in'].includes(r.status)
    ) || []

    if (activeReservations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete guest with active reservations'
      })
    }

    // Soft delete by deactivating the account
    await guest.update({ is_active: false })

    res.json({
      success: true,
      message: 'Guest deactivated successfully'
    })
  } catch (error) {
    console.error('Delete guest error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete guest'
    })
  }
}

// Get guest statistics
exports.getGuestStats = async (req, res) => {
  try {
    // Only admin, manager, and staff can access guest statistics
    if (!['admin', 'manager', 'staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const totalGuests = await Guest.count()
    const activeGuests = await Guest.count({ where: { is_active: true } })
    
    // Guests with reservations
    const guestsWithReservations = await Guest.count({
      where: {
        id: {
          [Op.in]: await Reservation.findAll({
            attributes: ['guest_id'],
            group: ['guest_id']
          }).then(reservations => reservations.map(r => r.guest_id))
        }
      }
    })

    // Guests by registration month (last 12 months) - MySQL and SQLite compatible
    const monthlyGuests = await Guest.sequelize.query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as count
      FROM \`guests\`
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month
    `, { type: QueryTypes.SELECT })

    // Most frequent guests - simplified query using raw SQL
    const topGuests = await Guest.sequelize.query(`
      SELECT
        g.id,
        g.full_name,
        g.email,
        g.phone,
        COUNT(r.id) as reservation_count
      FROM \`guests\` g
      INNER JOIN \`reservations\` r ON g.id = r.guest_id
      WHERE g.is_active = true
      GROUP BY g.id, g.full_name, g.email, g.phone
      ORDER BY reservation_count DESC
      LIMIT 10
    `, { type: QueryTypes.SELECT })

    res.json({
      success: true,
      data: {
        overview: {
          total_guests: totalGuests,
          active_guests: activeGuests,
          guests_with_reservations: guestsWithReservations,
          new_guests_this_month: await Guest.count({
            where: {
              created_at: {
                [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
              }
            }
          })
        },
        monthly_registrations: monthlyGuests,
        top_guests: topGuests
      }
    })
  } catch (error) {
    console.error('Get guest stats error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get guest statistics'
    })
  }
}