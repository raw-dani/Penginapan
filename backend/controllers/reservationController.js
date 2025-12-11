const { Reservation, Room, Guest, Payment } = require('../models')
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
      guest_id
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

    // Calculate total amount (basic calculation - will be enhanced with pricing rules)
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
    const totalAmount = room.type.base_price * nights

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
      status: 'pending'
    })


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
        total_amount: totalAmount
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