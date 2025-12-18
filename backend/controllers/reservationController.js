const { Reservation, Room, Guest, Payment, Voucher, VoucherUsage, Discount } = require('../models')
const { Op } = require('sequelize')

// Get all reservations with filtering and pagination
exports.getReservations = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      start_date,
      end_date,
      guest_id,
      room_id
    } = req.query

    const offset = (page - 1) * limit

    let whereClause = {}

    // Status filter
    if (status) {
      whereClause.status = status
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

    // Guest filter (for admin/staff)
    if (guest_id && (req.user.role === 'admin' || req.user.role === 'manager')) {
      whereClause.guest_id = guest_id
    }

    // Room filter
    if (room_id) {
      whereClause.room_id = room_id
    }

    // For guests, only show their own reservations
    if (req.user.role === 'guest') {
      whereClause.guest_id = req.user.userId
    }

    const { count, rows: reservations } = await Reservation.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Guest,
          as: 'guest',
          attributes: ['id', 'full_name', 'email', 'phone']
        },
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'room_number', 'floor'],
          include: [{
            model: require('../models').RoomType,
            as: 'type',
            attributes: ['name', 'base_price']
          }]
        },
        {
          model: Payment,
          as: 'payments',
          attributes: ['id', 'amount', 'payment_status', 'payment_date']
        },
        {
          model: VoucherUsage,
          as: 'voucher_usages',
          include: [{
            model: Voucher,
            as: 'voucher',
            attributes: ['id', 'code', 'name', 'discount_type', 'discount_value']
          }]
        },
        {
          model: Discount,
          as: 'discount_applied',
          attributes: ['id', 'name', 'discount_type', 'discount_value']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    })

    res.json({
      success: true,
      data: {
        reservations,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get reservations error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get reservations'
    })
  }
}

// Get single reservation by ID
exports.getReservation = async (req, res) => {
  try {
    const { id } = req.params

    const reservation = await Reservation.findByPk(id, {
      include: [
        {
          model: Guest,
          as: 'guest',
          attributes: ['id', 'full_name', 'email', 'phone']
        },
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'room_number', 'floor', 'description'],
          include: [{
            model: require('../models').RoomType,
            as: 'type',
            attributes: ['name', 'base_price', 'max_occupancy']
          }]
        },
        {
          model: Payment,
          as: 'payments',
          attributes: ['id', 'amount', 'payment_status', 'payment_method', 'transaction_id', 'payment_date']
        }
      ]
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest' && reservation.guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    res.json({
      success: true,
      data: { reservation }
    })
  } catch (error) {
    console.error('Get reservation error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get reservation'
    })
  }
}

// Create new reservation
exports.createReservation = async (req, res) => {
  try {
    const {
      room_id,
      check_in_date,
      check_out_date,
      number_of_guests,
      special_requests,
      guest_id,
      voucher_code
    } = req.body

    // For guests, use their own userId; for staff, use provided guest_id
    if (req.user.role === 'guest' && guest_id && guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Guests can only create reservations for themselves'
      })
    }

    // For staff, guest_id is required; for guests, use their own ID
    const finalGuestId = req.user.role !== 'guest' ? guest_id : req.user.userId
    if (!finalGuestId) {
      return res.status(400).json({
        success: false,
        message: 'Guest ID is required'
      })
    }

    // Validate dates
    const checkIn = new Date(check_in_date)
    const checkOut = new Date(check_out_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (checkIn < today) {
      return res.status(400).json({
        success: false,
        message: 'Check-in date cannot be in the past'
      })
    }

    if (checkOut <= checkIn) {
      return res.status(400).json({
        success: false,
        message: 'Check-out date must be after check-in date'
      })
    }

    // Check room availability
    const conflictingReservations = await Reservation.findAll({
      where: {
        room_id,
        status: { [Op.in]: ['pending', 'confirmed', 'checked_in'] },
        [Op.or]: [
          {
            check_in_date: { [Op.lt]: checkOut },
            check_out_date: { [Op.gt]: checkIn }
          }
        ]
      }
    })

    if (conflictingReservations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Room is not available for the selected dates'
      })
    }

    // Get room and room type details
    const room = await Room.findByPk(room_id, {
      include: [{
        model: require('../models').RoomType,
        as: 'type'
      }]
    })

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      })
    }

    // Validate guest count
    if (number_of_guests > room.type.max_occupancy) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${room.type.max_occupancy} guests allowed for this room type`
      })
    }

    // Calculate total amount with discounts and vouchers
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
    let baseAmount = room.type.base_price * nights
    let discountAmount = 0
    let voucherDiscount = 0
    let appliedVoucher = null

    // Apply automatic discounts first
    const applicableDiscounts = await Discount.findAll({
      where: {
        is_active: true,
        start_date: { [Op.lte]: new Date() },
        end_date: { [Op.gte]: new Date() }
      }
    })

    // Find the best applicable discount
    let bestDiscount = null
    let maxDiscountAmount = 0

    for (const discount of applicableDiscounts) {
      if (discount.isApplicable(room_id, room.type.id, nights)) {
        const discountValue = discount.calculateDiscount(baseAmount)
        if (discountValue > maxDiscountAmount) {
          maxDiscountAmount = discountValue
          bestDiscount = discount
        }
      }
    }

    if (bestDiscount) {
      discountAmount = maxDiscountAmount
    }

    // Apply voucher if provided
    if (voucher_code) {
      const voucher = await Voucher.findOne({
        where: { code: voucher_code.toUpperCase() }
      })

      if (voucher) {
        // Check if voucher has already been used by this guest
        const existingUsage = await VoucherUsage.findOne({
          where: {
            voucher_id: voucher.id,
            reservation_id: {
              [Op.in]: await Reservation.findAll({
                where: { guest_id: finalGuestId },
                attributes: ['id']
              }).then(reservations => reservations.map(r => r.id))
            }
          }
        })

        if (!existingUsage) {
          voucherDiscount = voucher.calculateDiscount(baseAmount - discountAmount)
          if (voucherDiscount > 0) {
            appliedVoucher = voucher
          }
        }
      }
    }

    const totalAmount = baseAmount - discountAmount - voucherDiscount

    // Generate reservation code
    const reservationCode = `RSV-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

    // Create reservation
    const reservation = await Reservation.create({
      reservation_code: reservationCode,
      guest_id: finalGuestId,
      room_id,
      check_in_date: checkIn,
      check_out_date: checkOut,
      original_check_out_date: checkOut, // Store original check-out date
      number_of_guests,
      total_amount: totalAmount,
      special_requests,
      status: 'pending',
      discount_applied_id: bestDiscount ? bestDiscount.id : null,
      discount_amount: discountAmount // Store the calculated discount amount
    })

    // Record voucher usage if voucher was applied
    if (appliedVoucher && voucherDiscount > 0) {
      await VoucherUsage.create({
        voucher_id: appliedVoucher.id,
        reservation_id: reservation.id,
        discount_amount: voucherDiscount
      })

      // Increment voucher usage count
      await appliedVoucher.increment('used_count')
    }


    // Get complete reservation data
    const completeReservation = await Reservation.findByPk(reservation.id, {
      include: [
        {
          model: Guest,
          as: 'guest',
          attributes: ['id', 'full_name', 'email', 'phone']
        },
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'room_number', 'floor'],
          include: [{
            model: require('../models').RoomType,
            as: 'type',
            attributes: ['name', 'base_price']
          }]
        }
      ]
    })

    res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      data: {
        reservation: completeReservation,
        payment_required: true,
        pricing: {
          base_amount: baseAmount,
          discount_amount: discountAmount,
          voucher_discount: voucherDiscount,
          total_amount: totalAmount,
          applied_discount: bestDiscount ? {
            id: bestDiscount.id,
            name: bestDiscount.name,
            discount_type: bestDiscount.discount_type,
            discount_value: bestDiscount.discount_value
          } : null,
          applied_voucher: appliedVoucher ? {
            id: appliedVoucher.id,
            code: appliedVoucher.code,
            name: appliedVoucher.name,
            discount_type: appliedVoucher.discount_type,
            discount_value: appliedVoucher.discount_value
          } : null
        }
      }
    })
  } catch (error) {
    console.error('Create reservation error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to create reservation'
    })
  }
}

// Get all guests (for staff to select when creating reservations)
exports.getGuests = async (req, res) => {
  try {
    // Only admin, manager, and staff can access this
    if (!['admin', 'manager', 'staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const guests = await Guest.findAll({
      attributes: ['id', 'full_name', 'email', 'phone'],
      order: [['full_name', 'ASC']]
    })

    res.json({
      success: true,
      data: {
        guests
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

// Update reservation
exports.updateReservation = async (req, res) => {
  try {
    const { id } = req.params
    const { status, special_requests } = req.body

    const reservation = await Reservation.findByPk(id, {
      include: ['room']
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest' && reservation.guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Status validation
    const allowedStatuses = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      })
    }


    // Update reservation
    await reservation.update({
      status,
      special_requests
    })

    res.json({
      success: true,
      message: 'Reservation updated successfully',
      data: { reservation }
    })
  } catch (error) {
    console.error('Update reservation error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update reservation'
    })
  }
}

// Cancel reservation
exports.cancelReservation = async (req, res) => {
  try {
    const { id } = req.params
    const { reason, request_refund } = req.body

    const reservation = await Reservation.findByPk(id, {
      include: ['room', 'guest']
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest' && reservation.guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Check if reservation can be cancelled
    if (reservation.status === 'checked_out' || reservation.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel reservation that is already checked out or cancelled'
      })
    }

    // For checked_in reservations, require a reason
    if (reservation.status === 'checked_in' && !reason) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation reason is required for checked-in reservations'
      })
    }

    // Handle refund request for confirmed reservations
    let updateData = { status: 'cancelled' }
    if (reason) {
      updateData.cancellation_reason = reason
    }

    if (reservation.status === 'confirmed' && request_refund) {
      // Find ALL paid payments for this reservation (both registration and extension)
      const existingPayments = await Payment.findAll({
        where: {
          reservation_id: id,
          payment_status: 'paid'
        }
      })

      if (existingPayments.length > 0) {
        // Create refund requests for ALL paid payments
        for (const payment of existingPayments) {
          await payment.update({
            payment_status: 'refund_requested',
            refund_reason: reason || 'Reservation cancelled by customer',
            refund_requested_by: req.user.userId,
            refund_requested_at: new Date()
          })
        }

        // Update reservation status to indicate refund is pending
        updateData.status = 'cancelled_pending_refund'
      }
    }

    await reservation.update(updateData)

    // Update room status if it was occupied
    if (reservation.room.status === 'occupied') {
      await reservation.room.update({ status: 'available' })
    }

    let message = 'Reservation cancelled successfully'
    if (request_refund) {
      message += '. Refund request has been submitted for processing.'
    }

    res.json({
      success: true,
      message: message
    })
  } catch (error) {
    console.error('Cancel reservation error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to cancel reservation'
    })
  }
}

// Check-in guest
exports.checkIn = async (req, res) => {
  try {
    const { id } = req.params

    const reservation = await Reservation.findByPk(id, {
      include: ['room', 'guest']
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Validate reservation status
    if (reservation.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Reservation must be confirmed before check-in'
      })
    }

    // Check dates
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const checkInDate = new Date(reservation.check_in_date)
    checkInDate.setHours(0, 0, 0, 0)

    if (checkInDate > today) {
      return res.status(400).json({
        success: false,
        message: 'Check-in date has not arrived yet'
      })
    }

    // Update reservation status
    await reservation.update({ status: 'checked_in' })

    res.json({
      success: true,
      message: 'Guest checked in successfully',
      data: {
        reservation,
        check_in_time: new Date()
      }
    })
  } catch (error) {
    console.error('Check-in error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to check in guest'
    })
  }
}

// Check-out guest
exports.checkOut = async (req, res) => {
  try {
    const { id } = req.params

    const reservation = await Reservation.findByPk(id, {
      include: ['room', 'guest']
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Validate reservation status
    if (reservation.status !== 'checked_in') {
      return res.status(400).json({
        success: false,
        message: 'Guest must be checked in before check-out'
      })
    }

    // Update reservation status
    await reservation.update({ status: 'checked_out' })

    res.json({
      success: true,
      message: 'Guest checked out successfully',
      data: {
        reservation,
        check_out_time: new Date()
      }
    })
  } catch (error) {
    console.error('Check-out error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to check out guest'
    })
  }
}

// Extend reservation stay
exports.extendStay = async (req, res) => {
  try {
    const { id } = req.params
    const { new_check_out_date } = req.body

    const reservation = await Reservation.findByPk(id, {
      include: [{
        model: Room,
        as: 'room',
        include: [{
          model: require('../models').RoomType,
          as: 'type'
        }]
      }]
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest' && reservation.guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Validate new check-out date
    const newCheckOut = new Date(new_check_out_date)
    const currentCheckOut = new Date(reservation.check_out_date)
    const checkInDate = new Date(reservation.check_in_date)

    if (newCheckOut <= currentCheckOut) {
      return res.status(400).json({
        success: false,
        message: 'New check-out date must be after current check-out date'
      })
    }

    if (newCheckOut <= checkInDate) {
      return res.status(400).json({
        success: false,
        message: 'New check-out date must be after check-in date'
      })
    }

    // Check if room is available for extended period
    const conflictingReservations = await Reservation.findAll({
      where: {
        room_id: reservation.room_id,
        id: { [Op.ne]: id }, // Exclude current reservation
        status: { [Op.in]: ['pending', 'confirmed', 'checked_in'] },
        [Op.or]: [
          {
            check_in_date: { [Op.lt]: newCheckOut },
            check_out_date: { [Op.gt]: currentCheckOut }
          }
        ]
      }
    })

    if (conflictingReservations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Room is not available for the extended period'
      })
    }

    // Calculate additional amount
    const additionalNights = Math.ceil((newCheckOut - currentCheckOut) / (1000 * 60 * 60 * 24))
    const additionalAmount = reservation.room.type.base_price * additionalNights
    const newTotalAmount = parseFloat(reservation.total_amount) + additionalAmount

    // Check if there's an existing payment for this reservation
    const existingPayment = await Payment.findOne({
      where: {
        reservation_id: id,
        payment_status: { [Op.in]: ['paid', 'pending'] }
      }
    })

    // Update reservation (don't update original_check_out_date as it should remain the same)
    await reservation.update({
      check_out_date: newCheckOut,
      total_amount: newTotalAmount
    })

    // If there was a paid payment, create additional payment for the extension
    let extensionPayment = null
    if (existingPayment && existingPayment.payment_status === 'paid') {
      extensionPayment = await Payment.create({
        reservation_id: id,
        amount: additionalAmount,
        payment_method: 'pending', // Will be updated when payment is made
        payment_status: 'pending',
        transaction_id: null,
        is_extension: true,
        extension_check_in_date: currentCheckOut, // Store the extension start date
        extension_check_out_date: newCheckOut    // Store the extension end date
      })
    }

    res.json({
      success: true,
      message: 'Stay extended successfully',
      data: {
        reservation,
        additional_nights: additionalNights,
        additional_amount: additionalAmount,
        new_total_amount: newTotalAmount,
        extension_payment_required: !!extensionPayment,
        extension_payment: extensionPayment
      }
    })
  } catch (error) {
    console.error('Extend stay error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to extend stay'
    })
  }
}

// Calculate reservation cost (for frontend display)
exports.calculateCost = async (req, res) => {
  try {
    const {
      room_id,
      check_in_date,
      check_out_date,
      number_of_guests,
      voucher_code,
      guest_id
    } = req.body

    // Validate required fields
    if (!room_id || !check_in_date || !check_out_date) {
      return res.status(400).json({
        success: false,
        message: 'Room ID, check-in date, and check-out date are required'
      })
    }

    // Get room and room type details
    const room = await Room.findByPk(room_id, {
      include: [{
        model: require('../models').RoomType,
        as: 'type'
      }]
    })

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      })
    }

    // Validate guest count
    if (number_of_guests > room.type.max_occupancy) {
      return res.status(400).json({
        success: false,
        message: `Maximum ${room.type.max_occupancy} guests allowed for this room type`
      })
    }

    // Calculate basic pricing
    const checkIn = new Date(check_in_date)
    const checkOut = new Date(check_out_date)
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
    const baseAmount = room.type.base_price * nights

    let discountAmount = 0
    let voucherDiscount = 0
    let appliedDiscount = null
    let appliedVoucher = null

    // Apply automatic discounts first
    const applicableDiscounts = await Discount.findAll({
      where: {
        is_active: true,
        start_date: { [Op.lte]: new Date() },
        end_date: { [Op.gte]: new Date() }
      }
    })

    // Find the best applicable discount
    let bestDiscount = null
    let maxDiscountAmount = 0

    for (const discount of applicableDiscounts) {
      if (discount.isApplicable(room_id, room.type.id, nights)) {
        const discountValue = discount.calculateDiscount(baseAmount)
        if (discountValue > maxDiscountAmount) {
          maxDiscountAmount = discountValue
          bestDiscount = discount
        }
      }
    }

    if (bestDiscount) {
      discountAmount = maxDiscountAmount
      appliedDiscount = {
        id: bestDiscount.id,
        name: bestDiscount.name,
        discount_type: bestDiscount.discount_type,
        discount_value: bestDiscount.discount_value
      }
    }

    // Apply voucher if provided
    if (voucher_code) {
      const voucher = await Voucher.findOne({
        where: { code: voucher_code.toUpperCase() }
      })

      if (voucher) {
        // Check if voucher has already been used by this guest (if guest_id provided)
        let alreadyUsed = false
        if (guest_id) {
          const existingUsage = await VoucherUsage.findOne({
            where: {
              voucher_id: voucher.id,
              reservation_id: {
                [Op.in]: await Reservation.findAll({
                  where: { guest_id: guest_id },
                  attributes: ['id']
                }).then(reservations => reservations.map(r => r.id))
              }
            }
          })
          alreadyUsed = !!existingUsage
        }

        if (!alreadyUsed) {
          voucherDiscount = voucher.calculateDiscount(baseAmount - discountAmount)
          if (voucherDiscount > 0) {
            appliedVoucher = {
              id: voucher.id,
              code: voucher.code,
              name: voucher.name,
              discount_type: voucher.discount_type,
              discount_value: voucher.discount_value
            }
          }
        }
      }
    }

    const totalAmount = Math.max(0, baseAmount - discountAmount - voucherDiscount)

    res.json({
      success: true,
      data: {
        pricing: {
          nights: nights,
          base_price: room.type.base_price,
          base_amount: baseAmount,
          discount_amount: discountAmount,
          voucher_discount: voucherDiscount,
          total_amount: totalAmount
        },
        applied_discount: appliedDiscount,
        applied_voucher: appliedVoucher,
        room_info: {
          id: room.id,
          room_number: room.room_number,
          type_name: room.type.name,
          max_occupancy: room.type.max_occupancy
        }
      }
    })
  } catch (error) {
    console.error('Calculate cost error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to calculate cost'
    })
  }
}

// Validate voucher code
exports.validateVoucher = async (req, res) => {
  try {
    const { voucher_code, room_id, check_in_date, check_out_date, guest_id } = req.body

    if (!voucher_code) {
      return res.status(400).json({
        success: false,
        message: 'Voucher code is required'
      })
    }

    const voucher = await Voucher.findOne({
      where: { code: voucher_code.toUpperCase() }
    })

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: 'Voucher code not found'
      })
    }

    // Check if voucher is active
    if (!voucher.is_active) {
      return res.status(400).json({
        success: false,
        message: 'Voucher is not active'
      })
    }

    // Check expiration
    const now = new Date()
    if (voucher.expires_at && voucher.expires_at < now) {
      return res.status(400).json({
        success: false,
        message: 'Voucher has expired'
      })
    }

    // Calculate potential discount if room info is provided
    let discountAmount = 0
    if (room_id && check_in_date && check_out_date) {
      const room = await Room.findByPk(room_id, {
        include: [{ model: require('../models').RoomType, as: 'type' }]
      })

      if (room) {
        const checkIn = new Date(check_in_date)
        const checkOut = new Date(check_out_date)
        const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
        const baseAmount = room.type.base_price * nights

        discountAmount = voucher.calculateDiscount(baseAmount)
      }
    }

    // Check if voucher has already been used by this guest (if guest_id provided)
    let alreadyUsed = false
    if (guest_id) {
      const existingUsage = await VoucherUsage.findOne({
        where: {
          voucher_id: voucher.id,
          reservation_id: {
            [Op.in]: await Reservation.findAll({
              where: { guest_id: guest_id },
              attributes: ['id']
            }).then(reservations => reservations.map(r => r.id))
          }
        }
      })
      alreadyUsed = !!existingUsage
    }

    res.json({
      success: true,
      data: {
        voucher: {
          id: voucher.id,
          code: voucher.code,
          name: voucher.name,
          discount_type: voucher.discount_type,
          discount_value: voucher.discount_value,
          discount_amount: discountAmount
        },
        is_valid: !alreadyUsed,
        already_used: alreadyUsed,
        message: alreadyUsed ? 'Voucher has already been used by this guest' : 'Voucher is valid'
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
