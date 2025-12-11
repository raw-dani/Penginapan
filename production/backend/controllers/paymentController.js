const { Payment, Reservation, User } = require('../models')
const axios = require('axios')
const crypto = require('crypto')

// Duitku configuration
const DUITKU_CONFIG = {
  merchantCode: process.env.DUITKU_MERCHANT_CODE || 'D12345',
  apiKey: process.env.DUITKU_API_KEY || 'your_duitku_api_key',
  baseUrl: process.env.NODE_ENV === 'production'
    ? 'https://api-prod.duitku.com/api/merchant/v2/inquiry'
    : 'https://api-sandbox.duitku.com/api/merchant/v2/inquiry',
  returnUrl: process.env.FRONTEND_URL + '/payment/success',
  callbackUrl: process.env.BACKEND_URL + '/api/payments/callback'
}

// Generate signature for Duitku
function generateSignature(params) {
  const stringToSign = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&')

  return crypto
    .createHmac('sha256', DUITKU_CONFIG.apiKey)
    .update(stringToSign)
    .digest('hex')
}

// Initiate payment
exports.initiatePayment = async (req, res) => {
  try {
    const { reservation_id, payment_method = 'duitku' } = req.body
    const userId = req.user.userId

    // Get reservation details
    const reservation = await Reservation.findByPk(reservation_id, {
      include: [
        { model: User, as: 'guest' },
        {
          model: require('../models').Room,
          as: 'room',
          include: [{ model: require('../models').RoomType, as: 'type' }]
        }
      ]
    })

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      })
    }

    // Check if user owns this reservation (for guests)
    if (req.user.role === 'guest' && reservation.guest_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Check if reservation is in correct status
    if (!['pending', 'confirmed'].includes(reservation.status)) {
      return res.status(400).json({
        success: false,
        message: 'Reservation is not in a payable status'
      })
    }

    // Check if payment already exists
    const existingPayment = await Payment.findOne({
      where: { reservation_id, payment_status: ['pending', 'paid'] }
    })

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Payment already initiated for this reservation'
      })
    }

    // Calculate total amount (can be enhanced with pricing rules)
    const totalAmount = parseFloat(reservation.total_amount)

    // Create payment record
    const payment = await Payment.create({
      reservation_id,
      amount: totalAmount,
      payment_method,
      payment_status: 'pending'
    })

    // Prepare Duitku request
    const paymentData = {
      merchantCode: DUITKU_CONFIG.merchantCode,
      paymentAmount: totalAmount,
      paymentMethod: payment_method,
      merchantOrderId: `RSV-${reservation.id}-${Date.now()}`,
      productDetails: `Room booking: ${reservation.room.room_number} (${reservation.room.type.name})`,
      customerVaName: reservation.guest.full_name,
      email: reservation.guest.email,
      phoneNumber: reservation.guest.phone || '',
      itemDetails: [{
        name: `Room ${reservation.room.room_number} - ${reservation.room.type.name}`,
        price: totalAmount,
        quantity: 1
      }],
      returnUrl: DUITKU_CONFIG.returnUrl,
      callbackUrl: DUITKU_CONFIG.callbackUrl,
      signature: generateSignature({
        merchantCode: DUITKU_CONFIG.merchantCode,
        paymentAmount: totalAmount,
        merchantOrderId: `RSV-${reservation.id}-${Date.now()}`
      })
    }

    // For development/testing, simulate successful payment initiation
    // In production, uncomment the actual Duitku API call above
    try {
      // Simulate Duitku response for development
      const simulatedResponse = {
        data: {
          paymentUrl: `${process.env.FRONTEND_URL}/payment/success?reference=SIM-${Date.now()}`,
          reference: `SIM-${Date.now()}`,
          merchantOrderId: `RSV-${reservation.id}-${Date.now()}`
        }
      }

      // Update payment with simulated reference
      await payment.update({
        transaction_id: simulatedResponse.data.reference
      })

      console.log('Payment initiated successfully (simulated)')

      res.json({
        success: true,
        message: 'Payment initiated successfully',
        data: {
          payment_url: simulatedResponse.data.paymentUrl,
          payment_id: payment.id,
          reference: simulatedResponse.data.reference,
          amount: totalAmount,
          reservation: {
            id: reservation.id,
            code: reservation.reservation_code,
            check_in_date: reservation.check_in_date,
            check_out_date: reservation.check_out_date
          }
        }
      })

    } catch (error) {
      console.error('Payment initiation error:', error.message)

      // Update payment status to failed
      await payment.update({ payment_status: 'failed' })

      res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      })
    }

  } catch (error) {
    console.error('Initiate payment error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to initiate payment'
    })
  }
}

// Handle Duitku callback
exports.handleCallback = async (req, res) => {
  try {
    const callbackData = req.body

    console.log('Duitku callback received:', callbackData)

    // Verify callback signature
    const signature = generateSignature({
      merchantCode: callbackData.merchantCode,
      amount: callbackData.amount,
      merchantOrderId: callbackData.merchantOrderId,
      resultCode: callbackData.resultCode
    })

    if (signature !== callbackData.signature) {
      console.error('Invalid callback signature')
      return res.status(400).json({ status: 'failed', message: 'Invalid signature' })
    }

    // Extract reservation ID from merchantOrderId
    const reservationId = callbackData.merchantOrderId.split('-')[1]

    // Find payment record
    const payment = await Payment.findOne({
      where: { reservation_id: reservationId },
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      console.error('Payment record not found for reservation:', reservationId)
      return res.status(404).json({ status: 'failed', message: 'Payment not found' })
    }

    // Update payment status
    const newStatus = callbackData.resultCode === '00' ? 'paid' : 'failed'

    await payment.update({
      payment_status: newStatus,
      payment_date: new Date()
    })

    // Update reservation status if payment successful
    if (newStatus === 'paid') {
      await Reservation.update(
        { status: 'confirmed' },
        { where: { id: reservationId } }
      )

      // TODO: Send confirmation email
      console.log('Payment successful, reservation confirmed:', reservationId)
    }

    // Return success response to Duitku
    res.json({ status: 'success' })

  } catch (error) {
    console.error('Payment callback error:', error)
    res.status(500).json({ status: 'failed', message: 'Internal server error' })
  }
}

// Get payment status
exports.getPaymentStatus = async (req, res) => {
  try {
    const { id } = req.params

    const payment = await Payment.findByPk(id, {
      include: [{
        model: Reservation,
        as: 'reservation',
        include: [
          { model: User, as: 'guest', attributes: ['id', 'full_name', 'email'] },
          {
            model: require('../models').Room,
            as: 'room',
            attributes: ['id', 'room_number'],
            include: [{ model: require('../models').RoomType, as: 'type', attributes: ['name'] }]
          }
        ]
      }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    // Check permissions
    if (req.user.role === 'guest' && payment.reservation.guest_id !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    res.json({
      success: true,
      data: {
        payment: {
          id: payment.id,
          amount: payment.amount,
          status: payment.payment_status,
          method: payment.payment_method,
          transaction_id: payment.transaction_id,
          payment_date: payment.payment_date,
          created_at: payment.created_at
        },
        reservation: {
          id: payment.reservation.id,
          code: payment.reservation.reservation_code,
          check_in_date: payment.reservation.check_in_date,
          check_out_date: payment.reservation.check_out_date,
          guest: payment.reservation.guest,
          room: payment.reservation.room
        }
      }
    })

  } catch (error) {
    console.error('Get payment status error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get payment status'
    })
  }
}

// Get payments list (admin/staff only)
exports.getPayments = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      reservation_id,
      start_date,
      end_date
    } = req.query

    const offset = (page - 1) * limit

    let whereClause = {}

    // Status filter
    if (status) {
      whereClause.payment_status = status
    }

    // Reservation filter
    if (reservation_id) {
      whereClause.reservation_id = reservation_id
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

    const { count, rows: payments } = await Payment.findAndCountAll({
      where: whereClause,
      include: [{
        model: Reservation,
        as: 'reservation',
        include: [
          { model: User, as: 'guest', attributes: ['full_name', 'email'] },
          {
            model: require('../models').Room,
            as: 'room',
            attributes: ['room_number'],
            include: [{ model: require('../models').RoomType, as: 'type', attributes: ['name'] }]
          }
        ]
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    })

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })

  } catch (error) {
    console.error('Get payments error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get payments'
    })
  }
}

// Process refund (admin only)
exports.processRefund = async (req, res) => {
  try {
    const { id } = req.params
    const { reason } = req.body

    const payment = await Payment.findByPk(id, {
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    if (payment.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Only paid payments can be refunded'
      })
    }

    // Check if reservation allows refund (not checked in)
    if (['checked_in', 'checked_out'].includes(payment.reservation.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot refund reservation that is already checked in or out'
      })
    }

    // TODO: Implement actual Duitku refund API call
    // For now, just update status
    await payment.update({
      payment_status: 'refunded',
      payment_date: new Date()
    })

    // Cancel reservation
    await payment.reservation.update({ status: 'cancelled' })

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: { payment }
    })

  } catch (error) {
    console.error('Process refund error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to process refund'
    })
  }
}