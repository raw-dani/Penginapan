const { Payment, Reservation, Guest, User } = require('../models')
const { Op } = require('sequelize')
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
    const { reservation_id, payment_id, payment_method = 'duitku', bank_account_id } = req.body
    const proofOfTransferFile = req.file // For file uploads
    const userId = req.user.userId

    let reservation;
    let totalAmount;
    let payment;

    if (payment_id) {
      // Payment for extension
      payment = await Payment.findByPk(payment_id, {
        include: [{
          model: Reservation,
          as: 'reservation',
          include: [
            { model: Guest, as: 'guest' },
            {
              model: require('../models').Room,
              as: 'room',
              include: [{ model: require('../models').RoomType, as: 'type' }]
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

      reservation = payment.reservation
      totalAmount = parseFloat(payment.amount)

      // Check permissions
      if (req.user.role === 'guest' && reservation.guest_id !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        })
      }

      // Update payment method and bank account
      await payment.update({
        payment_method,
        bank_account_id: bank_account_id || null
      })

    } else {
      // Payment for new reservation
      reservation = await Reservation.findByPk(reservation_id, {
        include: [
          { model: Guest, as: 'guest' },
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
      totalAmount = parseFloat(reservation.total_amount)

      // Create payment record
      payment = await Payment.create({
        reservation_id,
        amount: totalAmount,
        payment_method,
        payment_status: 'pending',
        bank_account_id: bank_account_id || null
      })
    }

    // Handle different payment methods
    if (payment_method === 'duitku') {
      // Prepare Duitku request
      const merchantOrderId = `RSV-${reservation.id}-${Date.now()}`
      const paymentData = {
        merchantCode: DUITKU_CONFIG.merchantCode,
        paymentAmount: totalAmount,
        paymentMethod: payment_method,
        merchantOrderId: merchantOrderId,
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
          merchantOrderId: merchantOrderId
        })
      }

      try {
        // Call Duitku API to create invoice
        const response = await axios.post(DUITKU_CONFIG.baseUrl, paymentData, {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        })

        // Update payment with reference
        await payment.update({
          transaction_id: response.data.reference || response.data.merchantOrderId
        })

        console.log('Payment initiated successfully with Duitku')

        res.json({
          success: true,
          message: 'Payment initiated successfully',
          data: {
            payment_url: response.data.paymentUrl,
            payment_id: payment.id,
            reference: response.data.reference,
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
        console.error('Duitku API error:', error.response?.data || error.message)

        // For development/testing, fall back to simulation if API fails
        if (process.env.NODE_ENV === 'development' && error.response?.status === 404) {
          console.log('Falling back to payment simulation for development')

          // Update payment with simulated reference
          await payment.update({
            transaction_id: `SIM-${Date.now()}`
          })

          res.json({
            success: true,
            message: 'Payment initiated successfully (simulated)',
            data: {
              payment_url: `${process.env.FRONTEND_URL}/payment/success?reference=SIM-${Date.now()}`,
              payment_id: payment.id,
              reference: `SIM-${Date.now()}`,
              amount: totalAmount,
              reservation: {
                id: reservation.id,
                code: reservation.reservation_code,
                check_in_date: reservation.check_in_date,
                check_out_date: reservation.check_out_date
              }
            }
          })
        } else {
          // Update payment status to failed
          await payment.update({ payment_status: 'failed' })

          res.status(500).json({
            success: false,
            message: 'Failed to initiate payment',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
          })
        }
      }
    } else if (payment_method === 'bank_transfer' || payment_method === 'qris') {
      // For bank transfer and QRIS, create pending payment and handle file upload if provided
      const updateData = {
        transaction_id: `MANUAL-${Date.now()}`
      }

      // Handle proof of transfer file upload
      if (proofOfTransferFile) {
        const fs = require('fs')
        const path = require('path')

        // Create uploads/proof-of-transfer directory if it doesn't exist
        const uploadDir = path.join(__dirname, '../uploads/proof-of-transfer')
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true })
        }

        // Move uploaded file to permanent location
        const fileExtension = path.extname(proofOfTransferFile.originalname)
        const fileName = `proof-${payment.id}-${Date.now()}${fileExtension}`
        const filePath = path.join(uploadDir, fileName)

        fs.renameSync(proofOfTransferFile.path, filePath)

        updateData.proof_of_transfer_url = `/uploads/proof-of-transfer/${fileName}`
      }

      await payment.update(updateData)

      console.log(`Payment initiated successfully with ${payment_method}`)

      res.json({
        success: true,
        message: `Payment initiated with ${payment_method}. ${proofOfTransferFile ? 'Proof of transfer uploaded.' : 'Please complete the payment and upload proof of transfer.'}`,
        data: {
          payment_id: payment.id,
          reference: updateData.transaction_id,
          amount: totalAmount,
          payment_method: payment_method,
          proof_uploaded: !!proofOfTransferFile,
          reservation: {
            id: reservation.id,
            code: reservation.reservation_code,
            check_in_date: reservation.check_in_date,
            check_out_date: reservation.check_out_date
          }
        }
      })
    } else {
      // Unsupported payment method
      await payment.update({ payment_status: 'failed' })

      res.status(400).json({
        success: false,
        message: 'Unsupported payment method'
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

      // Send confirmation email (email service will check if notifications are enabled)
      try {
        const reservation = await Reservation.findByPk(reservationId, {
          include: [
            { model: User, as: 'guest' },
            {
              model: require('../models').Room,
              as: 'room',
              include: [{ model: require('../models').RoomType, as: 'type' }]
            }
          ]
        })

        if (reservation) {
          const emailService = require('../services/emailService')
          await emailService.sendPaymentSuccess(reservation.guest.email, {
            reservation: reservation,
            amount: payment.amount,
            payment_date: payment.payment_date,
            transaction_id: payment.transaction_id
          })
          console.log('Payment confirmation email sent for reservation:', reservationId)
        }
      } catch (emailError) {
        console.error('Failed to send payment confirmation email:', emailError)
      }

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
            { model: Guest, as: 'guest', attributes: ['id', 'full_name', 'email'] },
            {
              model: require('../models').Room,
              as: 'room',
              attributes: ['id', 'room_number'],
              include: [{ model: require('../models').RoomType, as: 'type', attributes: ['name'] }]
            },
            {
              model: require('../models').VoucherUsage,
              as: 'voucher_usages',
              include: [{ model: require('../models').Voucher, as: 'voucher', attributes: ['name', 'code'] }],
              required: false
            },
            {
              model: require('../models').Discount,
              as: 'discount_applied',
              attributes: ['id', 'name', 'discount_type', 'discount_value']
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

// Cancel extension payment and revert check-out date
exports.cancelExtensionPayment = async (req, res) => {
  try {
    const { id } = req.params

    const payment = await Payment.findByPk(id, {
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    if (!payment.is_extension) {
      return res.status(400).json({
        success: false,
        message: 'This is not an extension payment'
      })
    }

    if (payment.payment_status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending extension payments can be cancelled'
      })
    }

    // Find all paid extension payments for this reservation (excluding the one being cancelled)
    const paidExtensions = await Payment.findAll({
      where: {
        reservation_id: payment.reservation_id,
        is_extension: true,
        payment_status: 'paid',
        id: { [Op.ne]: payment.id } // Exclude the payment being cancelled
      },
      order: [['created_at', 'DESC']] // Most recent first
    })

    console.log('Cancelling extension payment:', payment.id, 'for reservation:', payment.reservation_id)
    console.log('Found paid extensions:', paidExtensions.length, paidExtensions.map(p => ({ id: p.id, checkOut: p.extension_check_out_date })))

    // Delete the extension payment
    await payment.destroy()

    let newCheckOutDate;
    let newTotalAmount;

    if (paidExtensions.length > 0) {
      // If there are other paid extensions, revert to the most recent one's check-out date
      const mostRecentExtension = paidExtensions[0];
      newCheckOutDate = mostRecentExtension.extension_check_out_date;

      console.log('Reverting to most recent extension check-out date:', newCheckOutDate)

      // Calculate total amount: original booking + all remaining paid extensions
      const registrationPayment = await Payment.findOne({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: false,
          payment_status: 'paid'
        }
      })

      if (registrationPayment) {
        newTotalAmount = registrationPayment.amount + paidExtensions.reduce((sum, ext) => sum + parseFloat(ext.amount), 0);
      }
    } else {
      // No other paid extensions, revert to original booking
      newCheckOutDate = payment.reservation.original_check_out_date;

      console.log('No paid extensions remaining, reverting to original check-out date:', newCheckOutDate)

      const registrationPayment = await Payment.findOne({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: false,
          payment_status: 'paid'
        }
      })

      newTotalAmount = registrationPayment ? registrationPayment.amount : payment.reservation.total_amount;
    }

    console.log('Updating reservation check_out_date to:', newCheckOutDate, 'total_amount to:', newTotalAmount)

    // Update reservation with correct check-out date and total amount
    await payment.reservation.update({
      check_out_date: newCheckOutDate,
      total_amount: newTotalAmount
    })

    res.json({
      success: true,
      message: 'Extension payment cancelled successfully. Check-out date reverted.',
      data: {
        reservation: payment.reservation
      }
    })

  } catch (error) {
    console.error('Cancel extension payment error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to cancel extension payment'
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
      attributes: ['id', 'reservation_id', 'amount', 'payment_method', 'refund_method', 'payment_status', 'transaction_id', 'payment_date', 'created_at', 'refund_reason', 'refund_requested_at', 'is_extension', 'extension_check_in_date', 'extension_check_out_date', 'proof_of_transfer_url', 'refund_completion_proof_url', 'bank_account_id'],
      include: [{
        model: Reservation,
        as: 'reservation',
        attributes: ['id', 'reservation_code', 'check_in_date', 'check_out_date', 'original_check_out_date', 'number_of_guests', 'status'],
        include: [
          { model: Guest, as: 'guest', attributes: ['full_name', 'email'] },
          {
            model: require('../models').Room,
            as: 'room',
            attributes: ['room_number'],
            include: [{ model: require('../models').RoomType, as: 'type', attributes: ['name'] }]
          },
          {
            model: require('../models').VoucherUsage,
            as: 'voucher_usages',
            include: [{ model: require('../models').Voucher, as: 'voucher', attributes: ['name', 'code'] }],
            required: false
          },
          {
            model: require('../models').Discount,
            as: 'discount_applied',
            attributes: ['id', 'name', 'discount_type', 'discount_value'],
            required: false
          }
        ]
      }, {
        model: require('../models').BankAccount,
        as: 'bank_account',
        attributes: ['id', 'bank_name', 'account_number', 'account_holder_name', 'qr_code_url'],
        required: false
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    })

    // Calculate payment-specific date ranges
    const paymentsWithDateRanges = payments.map(payment => {
      const paymentData = payment.toJSON();

      if (payment.is_extension) {
        // For extension payments, use stored extension dates
        paymentData.payment_period = {
          check_in_date: payment.extension_check_in_date,
          check_out_date: payment.extension_check_out_date,
          type: 'extension'
        };
      } else {
        // For original payments, show the booking period (original dates before any extensions)
        let bookingCheckOutDate = payment.reservation.original_check_out_date;

        // If original_check_out_date is not set (for legacy reservations), calculate it from payment amount
        if (!bookingCheckOutDate && payment.reservation.room?.type?.base_price) {
          const roomRate = payment.reservation.room.type.base_price;
          const paymentAmount = parseFloat(payment.amount);
          const nights = Math.ceil(paymentAmount / roomRate);

          const checkInDate = new Date(payment.reservation.check_in_date);
          bookingCheckOutDate = new Date(checkInDate);
          bookingCheckOutDate.setDate(checkInDate.getDate() + nights);
        } else if (!bookingCheckOutDate) {
          // Fallback: assume minimum 1 night stay
          const checkInDate = new Date(payment.reservation.check_in_date);
          bookingCheckOutDate = new Date(checkInDate);
          bookingCheckOutDate.setDate(checkInDate.getDate() + 1);
        }

        paymentData.payment_period = {
          check_in_date: payment.reservation.check_in_date,
          check_out_date: bookingCheckOutDate,
          type: 'booking'
        };
      }

      return paymentData;
    })

    res.json({
      success: true,
      data: {
        payments: paymentsWithDateRanges,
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

// Approve payment (for bank transfer and QRIS)
exports.approvePayment = async (req, res) => {
  try {
    const { id } = req.params

    // Check permissions - only admin, manager, or finance can approve
    if (!['admin', 'manager', 'finance'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only admin, manager, or finance can approve payments.'
      })
    }

    const payment = await Payment.findByPk(id, {
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    if (payment.payment_status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending payments can be approved'
      })
    }

    if (!['bank_transfer', 'qris'].includes(payment.payment_method)) {
      return res.status(400).json({
        success: false,
        message: 'Only bank transfer and QRIS payments can be approved manually'
      })
    }

    // Update payment status to paid
    await payment.update({
      payment_status: 'paid',
      payment_date: new Date()
    })

    // Update reservation status if it's a registration payment
    if (!payment.is_extension) {
      await Reservation.update(
        { status: 'confirmed' },
        { where: { id: payment.reservation_id } }
      )

      // Send confirmation email
      try {
        const reservation = await Reservation.findByPk(payment.reservation_id, {
          include: [
            { model: require('../models').Guest, as: 'guest' },
            {
              model: require('../models').Room,
              as: 'room',
              include: [{ model: require('../models').RoomType, as: 'type' }]
            }
          ]
        })

        if (reservation) {
          const emailService = require('../services/emailService')
          await emailService.sendPaymentSuccess(reservation.guest.email, {
            reservation: reservation,
            amount: payment.amount,
            payment_date: payment.payment_date,
            transaction_id: payment.transaction_id
          })
          console.log('Payment confirmation email sent for reservation:', payment.reservation_id)
        }
      } catch (emailError) {
        console.error('Failed to send payment confirmation email:', emailError)
      }
    }

    console.log('Payment approved successfully:', payment.id)

    res.json({
      success: true,
      message: 'Payment approved successfully',
      data: { payment }
    })

  } catch (error) {
    console.error('Approve payment error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to approve payment'
    })
  }
}

// Process cash payment
exports.processCashPayment = async (req, res) => {
  try {
    const { reservation_id, payment_id } = req.body

    let payment;
    let reservation;

    if (payment_id) {
      // Payment for extension
      payment = await Payment.findByPk(payment_id, {
        include: [{
          model: Reservation,
          as: 'reservation',
          include: [
            { model: Guest, as: 'guest' },
            {
              model: require('../models').Room,
              as: 'room',
              include: [{ model: require('../models').RoomType, as: 'type' }]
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

      reservation = payment.reservation
    } else {
      // Payment for new reservation
      reservation = await Reservation.findByPk(reservation_id, {
        include: [
          { model: Guest, as: 'guest' },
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

      // Check permissions
      if (req.user.role === 'guest' && reservation.guest_id !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        })
      }

      if (reservation.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Reservation is not in pending status'
        })
      }

      // Check if payment already exists
      const existingPayment = await Payment.findOne({
        where: {
          reservation_id,
          payment_status: { [Op.in]: ['pending', 'paid'] }
        }
      })

      if (existingPayment) {
        return res.status(400).json({
          success: false,
          message: 'Payment already exists for this reservation'
        })
      }

      // Create cash payment
      payment = await Payment.create({
        reservation_id,
        amount: reservation.total_amount,
        payment_method: 'cash',
        payment_status: 'paid',
        payment_date: new Date()
      })

      // Update reservation status
      await reservation.update({ status: 'confirmed' })
    }

    // For extension payments, just mark as paid
    if (payment_id) {
      await payment.update({
        payment_method: 'cash',
        payment_status: 'paid',
        payment_date: new Date()
      })
    }

    // Send email confirmation
    try {
      const emailService = require('../services/emailService')
      await emailService.sendPaymentSuccess(reservation.guest.email, {
        reservation: reservation,
        amount: payment.amount,
        payment_date: payment.payment_date,
        transaction_id: payment.transaction_id
      })
    } catch (emailError) {
      console.error('Email sending failed:', emailError)
    }

    res.json({
      success: true,
      message: payment_id ? 'Extension payment processed successfully' : 'Cash payment processed successfully',
      data: {
        payment,
        reservation
      }
    })

  } catch (error) {
    console.error('Cash payment error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to process cash payment'
    })
  }
}

// Request refund (creates refund request for admin approval)
exports.requestRefund = async (req, res) => {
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

    // Check if refund already requested
    if (['refund_requested', 'refunded', 'refund_rejected'].includes(payment.payment_status)) {
      return res.status(400).json({
        success: false,
        message: 'Refund already requested or processed'
      })
    }

    // Calculate total refund amount for registration payments
    let totalRefundAmount = parseFloat(payment.amount);
    let refundBreakdown = null;

    if (!payment.is_extension) {
      // For registration payments, calculate total including all extensions
      const allExtensions = await Payment.findAll({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: true,
          payment_status: 'paid'
        }
      })

      const extensionsTotal = allExtensions.reduce((sum, ext) => sum + parseFloat(ext.amount), 0);
      totalRefundAmount = parseFloat(payment.amount) + extensionsTotal;

      refundBreakdown = {
        original_booking: parseFloat(payment.amount),
        extensions: extensionsTotal,
        extension_count: allExtensions.length,
        total: totalRefundAmount
      }

      console.log(`Registration refund request: original=${payment.amount}, extensions=${extensionsTotal}, total=${totalRefundAmount}`)
    }

    // Update payment with refund request
    await payment.update({
      payment_status: 'refund_requested',
      refund_reason: reason,
      refund_requested_by: req.user.userId,
      refund_requested_at: new Date()
    })

    // Return payment with total refund amount
    const responsePayment = payment.toJSON();
    responsePayment.total_refund_amount = totalRefundAmount;
    responsePayment.refund_breakdown = refundBreakdown;

    res.json({
      success: true,
      message: 'Refund request submitted successfully. Waiting for admin approval.',
      data: {
        payment: responsePayment,
        total_refund_amount: totalRefundAmount,
        refund_breakdown: refundBreakdown
      }
    })

  } catch (error) {
    console.error('Request refund error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to request refund'
    })
  }
}

// Approve or reject refund (admin/manager only)
exports.processRefundRequest = async (req, res) => {
  try {
    const { id } = req.params
    const { action, reason, refund_method } = req.body // action: 'approve' or 'reject', refund_method: optional

    if (!['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only admin or manager can process refund requests.'
      })
    }

    const payment = await Payment.findByPk(id, {
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    if (payment.payment_status !== 'refund_requested') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not in refund requested status'
      })
    }

    if (action === 'approve') {
      // Process the actual refund based on selected method
      try {
        const finalRefundMethod = refund_method || payment.payment_method;

        if (finalRefundMethod === 'cash' || finalRefundMethod === 'bank_transfer') {
          // For cash and bank transfer, set status to refund_processing (waiting for completion)
          console.log(`Processing ${finalRefundMethod} refund for payment:`, payment.id)

          await payment.update({
            payment_status: 'refund_processing',
            refund_method: finalRefundMethod,
            refund_processed_by: req.user.userId,
            refund_processed_at: new Date()
          })

        } else if (finalRefundMethod === 'duitku') {
          // Process through Duitku refund API
          const refundData = {
            merchantCode: DUITKU_CONFIG.merchantCode,
            paymentAmount: payment.amount,
            merchantOrderId: payment.transaction_id,
            reason: payment.refund_reason || 'Admin approved refund',
            signature: generateSignature({
              merchantCode: DUITKU_CONFIG.merchantCode,
              paymentAmount: payment.amount,
              merchantOrderId: payment.transaction_id
            })
          }

          // Call Duitku refund API
          const refundUrl = process.env.NODE_ENV === 'production'
            ? 'https://api-prod.duitku.com/api/merchant/refund'
            : 'https://api-sandbox.duitku.com/api/merchant/refund'

          await axios.post(refundUrl, refundData, {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 30000
          })

          // Update payment status to processing (will be completed later)
          await payment.update({
            payment_status: 'refund_processing',
            refund_method: finalRefundMethod,
            refund_processed_by: req.user.userId,
            refund_processed_at: new Date()
          })

        } else if (finalRefundMethod === 'qris') {
          // For QRIS, set to processing (QRIS refunds are typically manual)
          console.log('Processing QRIS refund for payment:', payment.id)

          await payment.update({
            payment_status: 'refund_processing',
            refund_method: finalRefundMethod,
            refund_processed_by: req.user.userId,
            refund_processed_at: new Date()
          })
        }

        // Handle reservation status based on payment type (same for all refund methods)
        if (payment.is_extension) {
          // For extension payments, we need to handle cascading refunds
          // Find all extensions that were created AFTER this one (they depend on it)
          const subsequentExtensions = await Payment.findAll({
            where: {
              reservation_id: payment.reservation_id,
              is_extension: true,
              payment_status: 'paid',
              created_at: { [Op.gt]: payment.created_at } // Created after this extension
            },
            order: [['created_at', 'ASC']] // Oldest first for proper refund processing
          })

          console.log(`Found ${subsequentExtensions.length} subsequent extensions to refund`)

          // Refund all subsequent extensions first
          for (const subsequentExt of subsequentExtensions) {
            console.log(`Refunding subsequent extension payment: ${subsequentExt.id}`)

            // Mark subsequent extension as refunded
            await subsequentExt.update({
              payment_status: 'refunded',
              refund_method: finalRefundMethod,
              refund_reason: `Auto-refunded due to refund of dependent extension (${payment.id})`,
              refund_processed_by: req.user.userId,
              refund_processed_at: new Date()
            })
          }

          // Now handle the main extension refund and reservation reversion
          const remainingPaidExtensions = await Payment.findAll({
            where: {
              reservation_id: payment.reservation_id,
              is_extension: true,
              payment_status: 'paid', // Only still-paid extensions
              id: { [Op.ne]: payment.id } // Exclude the payment being refunded
            },
            order: [['created_at', 'DESC']] // Most recent first
          })

          let newCheckOutDate;
          let newTotalAmount;

          if (remainingPaidExtensions.length > 0) {
            // If there are other paid extensions, revert to the most recent one's check-out date
            const mostRecentExtension = remainingPaidExtensions[0];
            newCheckOutDate = mostRecentExtension.extension_check_out_date;

            // Calculate total amount: original booking + all remaining paid extensions
            const registrationPayment = await Payment.findOne({
              where: {
                reservation_id: payment.reservation_id,
                is_extension: false,
                payment_status: 'paid'
              }
            })

            if (registrationPayment) {
              newTotalAmount = registrationPayment.amount + remainingPaidExtensions.reduce((sum, ext) => sum + parseFloat(ext.amount), 0);
            }
          } else {
            // No other paid extensions, revert to original booking
            newCheckOutDate = payment.reservation.original_check_out_date;

            const registrationPayment = await Payment.findOne({
              where: {
                reservation_id: payment.reservation_id,
                is_extension: false,
                payment_status: 'paid'
              }
            })

            newTotalAmount = registrationPayment ? registrationPayment.amount : Math.max(0, payment.reservation.total_amount - payment.amount);
          }

          await payment.reservation.update({
            check_out_date: newCheckOutDate,
            total_amount: newTotalAmount
          })

          console.log(`Extension refund completed. Reservation reverted to check_out_date: ${newCheckOutDate}, total_amount: ${newTotalAmount}`)
        } else {
          // For registration payments, cancel the entire reservation and refund all extensions
          console.log(`Refunding registration payment, cancelling reservation and refunding all extensions`)

          // Find all extension payments for this reservation
          const allExtensions = await Payment.findAll({
            where: {
              reservation_id: payment.reservation_id,
              is_extension: true,
              payment_status: 'paid'
            }
          })

          console.log(`Found ${allExtensions.length} extensions to refund for cancelled reservation`)

          // Refund all extensions
          for (const extension of allExtensions) {
            console.log(`Refunding extension payment: ${extension.id}`)

            await extension.update({
              payment_status: 'refunded',
              refund_method: finalRefundMethod,
              refund_reason: `Auto-refunded due to refund of original booking (${payment.id})`,
              refund_processed_by: req.user.userId,
              refund_processed_at: new Date()
            })
          }

          // Cancel the reservation
          await payment.reservation.update({ status: 'cancelled' })
        }

        console.log(`Refund processed successfully via ${finalRefundMethod} for payment:`, payment.id)

      } catch (refundError) {
        console.error('Refund processing error:', refundError.response?.data || refundError.message)

        // For development/testing, fall back to simulation if API fails
        if (process.env.NODE_ENV === 'development' && (refundError.response?.status === 404 || !refundError.response)) {
          console.log('Falling back to refund simulation for development')

          const finalRefundMethod = refund_method || payment.payment_method;

          // Update payment status to processing
          await payment.update({
            payment_status: 'refund_processing',
            refund_method: finalRefundMethod,
            refund_processed_by: req.user.userId,
            refund_processed_at: new Date()
          })

          // Handle reservation status based on payment type
          if (payment.is_extension) {
            // For extension payments, we need to handle cascading refunds
            // Find all extensions that were created AFTER this one (they depend on it)
            const subsequentExtensions = await Payment.findAll({
              where: {
                reservation_id: payment.reservation_id,
                is_extension: true,
                payment_status: 'paid',
                created_at: { [Op.gt]: payment.created_at } // Created after this extension
              },
              order: [['created_at', 'ASC']] // Oldest first for proper refund processing
            })

            console.log(`Found ${subsequentExtensions.length} subsequent extensions to refund`)

            // Refund all subsequent extensions first
            for (const subsequentExt of subsequentExtensions) {
              console.log(`Refunding subsequent extension payment: ${subsequentExt.id}`)

              // Mark subsequent extension as refunded
              await subsequentExt.update({
                payment_status: 'refunded',
                refund_method: finalRefundMethod,
                refund_reason: `Auto-refunded due to refund of dependent extension (${payment.id})`,
                refund_processed_by: req.user.userId,
                refund_processed_at: new Date()
              })
            }

            // Now handle the main extension refund and reservation reversion
            const remainingPaidExtensions = await Payment.findAll({
              where: {
                reservation_id: payment.reservation_id,
                is_extension: true,
                payment_status: 'paid', // Only still-paid extensions
                id: { [Op.ne]: payment.id } // Exclude the payment being refunded
              },
              order: [['created_at', 'DESC']] // Most recent first
            })

            let newCheckOutDate;
            let newTotalAmount;

            if (remainingPaidExtensions.length > 0) {
              // If there are other paid extensions, revert to the most recent one's check-out date
              const mostRecentExtension = remainingPaidExtensions[0];
              newCheckOutDate = mostRecentExtension.extension_check_out_date;

              // Calculate total amount: original booking + all remaining paid extensions
              const registrationPayment = await Payment.findOne({
                where: {
                  reservation_id: payment.reservation_id,
                  is_extension: false,
                  payment_status: 'paid'
                }
              })

              if (registrationPayment) {
                newTotalAmount = registrationPayment.amount + remainingPaidExtensions.reduce((sum, ext) => sum + parseFloat(ext.amount), 0);
              }
            } else {
              // No other paid extensions, revert to original booking
              newCheckOutDate = payment.reservation.original_check_out_date;

              const registrationPayment = await Payment.findOne({
                where: {
                  reservation_id: payment.reservation_id,
                  is_extension: false,
                  payment_status: 'paid'
                }
              })

              newTotalAmount = registrationPayment ? registrationPayment.amount : Math.max(0, payment.reservation.total_amount - payment.amount);
            }

            await payment.reservation.update({
              check_out_date: newCheckOutDate,
              total_amount: newTotalAmount
            })

            console.log(`Extension refund completed. Reservation reverted to check_out_date: ${newCheckOutDate}, total_amount: ${newTotalAmount}`)
          } else {
            // For registration payments, cancel the entire reservation and refund all extensions
            console.log(`Refunding registration payment, cancelling reservation and refunding all extensions`)

            // Find all extension payments for this reservation
            const allExtensions = await Payment.findAll({
              where: {
                reservation_id: payment.reservation_id,
                is_extension: true,
                payment_status: 'paid'
              }
            })

            console.log(`Found ${allExtensions.length} extensions to refund for cancelled reservation`)

            // Refund all extensions
            for (const extension of allExtensions) {
              console.log(`Refunding extension payment: ${extension.id}`)

              await extension.update({
                payment_status: 'refunded',
                refund_method: finalRefundMethod,
                refund_reason: `Auto-refunded due to refund of original booking (${payment.id})`,
                refund_processed_by: req.user.userId,
                refund_processed_at: new Date()
              })
            }

            // Cancel the reservation
            await payment.reservation.update({ status: 'cancelled' })
          }

          console.log('Refund simulated successfully for payment:', payment.id)
        } else {
          throw new Error('Failed to process refund with payment gateway')
        }
      }

      res.json({
        success: true,
        message: 'Refund approved and processed successfully',
        data: { payment }
      })

    } else if (action === 'reject') {
      // Reject the refund request
      await payment.update({
        payment_status: 'paid', // Reset to paid status
        refund_reason: payment.refund_reason + ` (Rejected: ${reason})`,
        refund_processed_by: req.user.userId,
        refund_processed_at: new Date()
      })

      res.json({
        success: true,
        message: 'Refund request rejected',
        data: { payment }
      })

    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use "approve" or "reject".'
      })
    }

  } catch (error) {
    console.error('Process refund request error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to process refund request'
    })
  }
}

// Complete refund (mark as refunded after funds are returned)
exports.completeRefund = async (req, res) => {
  try {
    const { id } = req.params
    const refundCompletionFile = req.file // For file uploads

    const payment = await Payment.findByPk(id, {
      include: [{ model: Reservation, as: 'reservation' }]
    })

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      })
    }

    if (payment.payment_status !== 'refund_processing') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not in refund processing status'
      })
    }

    // Check permissions - only admin, manager, or finance can complete refunds
    if (!['admin', 'manager', 'finance'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only admin, manager, or finance can complete refunds.'
      })
    }

    const updateData = {
      payment_status: 'refunded'
    }

    // Handle refund completion proof file upload
    if (refundCompletionFile) {
      const fs = require('fs')
      const path = require('path')

      // Create uploads/refund-completion directory if it doesn't exist
      const uploadDir = path.join(__dirname, '../uploads/refund-completion')
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
      }

      // Move uploaded file to permanent location
      const fileExtension = path.extname(refundCompletionFile.originalname)
      const fileName = `refund-completion-${payment.id}-${Date.now()}${fileExtension}`
      const filePath = path.join(uploadDir, fileName)

      fs.renameSync(refundCompletionFile.path, filePath)

      updateData.refund_completion_proof_url = `/uploads/refund-completion/${fileName}`
    }

    // Update payment status to refunded
    await payment.update(updateData)

    // Handle reservation status based on payment type (same logic as in processRefundRequest)
    if (payment.is_extension) {
      // For extension payments, we need to handle cascading refunds
      // Find all extensions that were created AFTER this one (they depend on it)
      const subsequentExtensions = await Payment.findAll({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: true,
          payment_status: 'paid',
          created_at: { [Op.gt]: payment.created_at } // Created after this extension
        },
        order: [['created_at', 'ASC']] // Oldest first for proper refund processing
      })

      console.log(`Found ${subsequentExtensions.length} subsequent extensions to refund`)

      // Refund all subsequent extensions first
      for (const subsequentExt of subsequentExtensions) {
        console.log(`Refunding subsequent extension payment: ${subsequentExt.id}`)

        // Mark subsequent extension as refunded
        await subsequentExt.update({
          payment_status: 'refunded',
          refund_method: payment.refund_method,
          refund_reason: `Auto-refunded due to refund of dependent extension (${payment.id})`,
          refund_processed_by: req.user.userId,
          refund_processed_at: new Date()
        })
      }

      // Now handle the main extension refund and reservation reversion
      const remainingPaidExtensions = await Payment.findAll({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: true,
          payment_status: 'paid', // Only still-paid extensions
          id: { [Op.ne]: payment.id } // Exclude the payment being refunded
        },
        order: [['created_at', 'DESC']] // Most recent first
      })

      let newCheckOutDate;
      let newTotalAmount;

      if (remainingPaidExtensions.length > 0) {
        // If there are other paid extensions, revert to the most recent one's check-out date
        const mostRecentExtension = remainingPaidExtensions[0];
        newCheckOutDate = mostRecentExtension.extension_check_out_date;

        // Calculate total amount: original booking + all remaining paid extensions
        const registrationPayment = await Payment.findOne({
          where: {
            reservation_id: payment.reservation_id,
            is_extension: false,
            payment_status: 'paid'
          }
        })

        if (registrationPayment) {
          newTotalAmount = registrationPayment.amount + remainingPaidExtensions.reduce((sum, ext) => sum + parseFloat(ext.amount), 0);
        }
      } else {
        // No other paid extensions, revert to original booking
        newCheckOutDate = payment.reservation.original_check_out_date;

        const registrationPayment = await Payment.findOne({
          where: {
            reservation_id: payment.reservation_id,
            is_extension: false,
            payment_status: 'paid'
          }
        })

        newTotalAmount = registrationPayment ? registrationPayment.amount : Math.max(0, payment.reservation.total_amount - payment.amount);
      }

      await payment.reservation.update({
        check_out_date: newCheckOutDate,
        total_amount: newTotalAmount
      })

      console.log(`Extension refund completed. Reservation reverted to check_out_date: ${newCheckOutDate}, total_amount: ${newTotalAmount}`)
    } else {
      // For registration payments, cancel the entire reservation and refund all extensions
      console.log(`Completing registration payment refund, cancelling reservation and refunding all extensions`)

      // Find all extension payments for this reservation
      const allExtensions = await Payment.findAll({
        where: {
          reservation_id: payment.reservation_id,
          is_extension: true,
          payment_status: 'paid'
        }
      })

      console.log(`Found ${allExtensions.length} extensions to refund for cancelled reservation`)

      // Refund all extensions
      for (const extension of allExtensions) {
        console.log(`Refunding extension payment: ${extension.id}`)

        await extension.update({
          payment_status: 'refunded',
          refund_method: payment.refund_method,
          refund_reason: `Auto-refunded due to refund of original booking (${payment.id})`,
          refund_processed_by: req.user.userId,
          refund_processed_at: new Date()
        })
      }

      // Cancel the reservation
      await payment.reservation.update({ status: 'cancelled' })
    }

    console.log('Refund completed successfully:', payment.id)

    res.json({
      success: true,
      message: 'Refund completed successfully',
      data: { payment }
    })

  } catch (error) {
    console.error('Complete refund error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to complete refund'
    })
  }
}

// Print invoice (generate PDF invoice)
exports.printInvoice = async (req, res) => {
  try {
    const { id } = req.params

    const payment = await Payment.findByPk(id, {
      include: [{
        model: Reservation,
        as: 'reservation',
        include: [
          { model: Guest, as: 'guest' },
          {
            model: require('../models').Room,
            as: 'room',
            include: [{ model: require('../models').RoomType, as: 'type' }]
          },
          {
            model: require('../models').VoucherUsage,
            as: 'voucher_usages',
            include: [{ model: require('../models').Voucher, as: 'voucher', attributes: ['name', 'code'] }],
            required: false
          }
        ]
      }, {
        model: require('../models').BankAccount,
        as: 'bank_account',
        required: false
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

    // Load hotel branding
    const { HotelBranding } = require('../models')
    const branding = await HotelBranding.findOne({
      where: { is_active: true }
    })

    // Generate HTML invoice
    const invoiceHtml = generateInvoiceHtml(payment, branding)

    // Generate PDF using Puppeteer
    const puppeteer = require('puppeteer')
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    })

    const page = await browser.newPage()
    await page.setContent(invoiceHtml, { waitUntil: 'networkidle0' })

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    })

    await browser.close()

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${payment.reservation.reservation_code}.pdf`)

    res.send(pdfBuffer)

  } catch (error) {
    console.error('Print invoice error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to generate invoice'
    })
  }
}

// Generate invoice HTML template
function generateInvoiceHtml(payment, branding = null) {
  const reservation = payment.reservation
  const guest = reservation.guest
  const room = reservation.room
  const roomType = room.type
  const voucherUsages = reservation.voucher_usages || []

  // Default branding if none configured
  const hotelName = branding?.hotel_name || 'Hotel Management System'
  const hotelAddress = branding?.address || ''
  const hotelPhone = branding?.phone || ''
  const hotelEmail = branding?.email || ''
  const hotelWebsite = branding?.website || ''
  const hotelTagline = branding?.tagline || ''
  const logoUrl = branding?.logo_url ? `http://localhost:3001${branding.logo_url}` : null
  const footerText = branding?.footer_text || 'Powered by Hotel Management System'
  const copyrightText = branding?.copyright_text || '© 2025 Hotel Management System. All rights reserved.'

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Invoice - ${reservation.reservation_code}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        body {
          font-family: 'Inter', Arial, sans-serif;
          margin: 0;
          padding: 20px;
          background-color: #f8f9fa;
          position: relative;
        }

        /* PAID watermark */
        .watermark {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-45deg);
          font-size: 120px;
          font-weight: 900;
          color: rgba(25, 135, 84, 0.1);
          z-index: 1000;
          pointer-events: none;
          user-select: none;
        }

        .invoice-container {
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
          overflow: hidden;
          position: relative;
        }

        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 20px 30px;
          text-align: center;
          position: relative;
        }

        .logo-section {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
          margin-bottom: 20px;
        }

        .logo {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: bold;
        }

        .hotel-info h1 {
          margin: 0;
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }

        .tagline {
          margin: 8px 0 0 0;
          font-size: 16px;
          opacity: 0.9;
          font-weight: 400;
        }

        .invoice-title {
          font-size: 20px;
          font-weight: 600;
          margin: 15px 0 10px 0;
        }

        .reservation-code {
          background: rgba(255, 255, 255, 0.2);
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 500;
          display: inline-block;
        }

        .content {
          padding: 25px 30px;
        }

        .invoice-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          margin-bottom: 40px;
        }

        .info-section h3 {
          color: #1a1a1a;
          font-size: 18px;
          font-weight: 600;
          margin: 0 0 16px 0;
          padding-bottom: 8px;
          border-bottom: 2px solid #667eea;
        }

        .info-item {
          margin-bottom: 8px;
          font-size: 14px;
          line-height: 1.5;
        }

        .info-label {
          font-weight: 600;
          color: #666;
          display: inline-block;
          width: 80px;
        }

        .reservation-table {
          width: 100%;
          border-collapse: collapse;
          margin: 30px 0;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .reservation-table th {
          background: #f8f9fa;
          color: #1a1a1a;
          padding: 16px;
          text-align: left;
          font-weight: 600;
          font-size: 14px;
          border-bottom: 1px solid #e9ecef;
        }

        .reservation-table td {
          padding: 16px;
          border-bottom: 1px solid #e9ecef;
          font-size: 14px;
          background: white;
        }

        .reservation-table tbody tr:hover {
          background: #f8f9fa;
        }

        .total-section {
          background: #f8f9fa;
          padding: 24px;
          border-radius: 8px;
          margin-top: 30px;
          text-align: right;
        }

        .total-amount {
          font-size: 28px;
          font-weight: 700;
          color: #28a745;
          margin: 0;
        }

        .total-label {
          font-size: 14px;
          color: #666;
          margin-bottom: 8px;
          font-weight: 500;
        }

        .footer {
          background: #1a1a1a;
          color: white;
          padding: 30px;
          text-align: center;
          margin-top: 40px;
        }

        .footer-content {
          max-width: 600px;
          margin: 0 auto;
        }

        .footer-text {
          font-size: 14px;
          margin-bottom: 16px;
          opacity: 0.9;
        }

        .contact-info {
          display: flex;
          justify-content: center;
          gap: 30px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .contact-item {
          font-size: 13px;
          opacity: 0.8;
        }

        .copyright {
          font-size: 12px;
          opacity: 0.6;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding-top: 16px;
          margin-top: 20px;
        }

        .status-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .status-paid {
          background: #d4edda;
          color: #155724;
        }

        @media print {
          body { background: white; }
          .watermark { display: block !important; }
          .invoice-container { box-shadow: none; }
        }
      </style>
    </head>
    <body>
      <!-- PAID Watermark -->
      <div class="watermark">PAID</div>

      <div class="invoice-container">
        <!-- Header -->
        <div class="header">
          <div class="logo-section">
            ${logoUrl ? `<img src="${logoUrl}" alt="${hotelName} Logo" class="logo" style="width: 80px; height: 80px; object-fit: contain;">` : `<div class="logo">${hotelName.charAt(0)}</div>`}
            <div class="hotel-info">
              <h1>${hotelName}</h1>
              ${hotelTagline ? `<p class="tagline">${hotelTagline}</p>` : ''}
            </div>
          </div>
          <h2 class="invoice-title">Invoice</h2>
          <div class="reservation-code">Reservation: ${reservation.reservation_code}</div>
        </div>

        <!-- Content -->
        <div class="content">
          <div class="invoice-details">
            <div class="info-section">
              <h3>Guest Information</h3>
              <div class="info-item"><span class="info-label">Name:</span> ${guest.full_name}</div>
              <div class="info-item"><span class="info-label">Email:</span> ${guest.email}</div>
              ${guest.phone ? `<div class="info-item"><span class="info-label">Phone:</span> ${guest.phone}</div>` : ''}
            </div>

            <div class="info-section">
              <h3>Payment Information</h3>
              <div class="info-item"><span class="info-label">Payment ID:</span> ${payment.id}</div>
              <div class="info-item">
                <span class="info-label">Status:</span>
                <span class="status-badge status-paid">${payment.payment_status.toUpperCase()}</span>
              </div>
              <div class="info-item"><span class="info-label">Method:</span> ${payment.payment_method.toUpperCase()}</div>
              <div class="info-item"><span class="info-label">Date:</span> ${new Date(payment.payment_date || payment.created_at).toLocaleDateString('id-ID')}</div>
              ${payment.transaction_id ? `<div class="info-item"><span class="info-label">Txn ID:</span> ${payment.transaction_id}</div>` : ''}
            </div>
          </div>

          <table class="reservation-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Type</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Nights</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${room.room_number}</td>
                <td>${roomType.name}</td>
                <td>${new Date(reservation.check_in_date).toLocaleDateString('id-ID')}</td>
                <td>${new Date(reservation.check_out_date).toLocaleDateString('id-ID')}</td>
                <td>${Math.ceil((new Date(reservation.check_out_date).getTime() - new Date(reservation.check_in_date).getTime()) / (1000 * 60 * 60 * 24))}</td>
                <td>${formatCurrency(payment.amount)}</td>
              </tr>
            </tbody>
          </table>

          <div class="pricing-breakdown" style="margin-top: 30px; background: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef;">
            <h3 style="margin-top: 0; color: #1a1a1a; font-size: 18px; font-weight: 600; border-bottom: 2px solid #667eea; padding-bottom: 8px;">Payment Summary</h3>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              ${(() => {
                // Calculate base amount
                const nights = Math.ceil((new Date(reservation.check_out_date).getTime() - new Date(reservation.check_in_date).getTime()) / (1000 * 60 * 60 * 24));
                const baseAmount = roomType.base_price * nights;

                // Get discount and voucher amounts
                const discountAmount = reservation.discount_amount || 0;
                const voucherAmount = voucherUsages.reduce((sum, usage) => sum + parseFloat(usage.discount_amount || 0), 0);
                const finalAmount = payment.amount;

                return `
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 600; color: #1a1a1a;">Original Price:</span>
                    <span style="font-weight: 500;">${formatCurrency(baseAmount)}</span>
                  </div>

                  ${discountAmount > 0 ? `
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 600; color: #dc3545;">${reservation.discount_applied ? reservation.discount_applied.name + ' Discount:' : 'Discount:'}</span>
                    <span style="font-weight: 500; color: #dc3545;">-${formatCurrency(discountAmount)}</span>
                  </div>
                  ` : ''}

                  ${voucherAmount > 0 ? `
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-weight: 600; color: #28a745;">${voucherUsages.length === 1 ? 'Voucher (' + voucherUsages[0].voucher.code + '):' : 'Vouchers:'}</span>
                    <span style="font-weight: 500; color: #28a745;">-${formatCurrency(voucherAmount)}</span>
                  </div>
                  ` : ''}

                  <div style="border-top: 1px solid #dee2e6; margin: 12px 0; padding-top: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <span style="font-weight: 700; font-size: 1.1em; color: #1a1a1a;">Total Amount Paid:</span>
                      <span style="font-weight: 700; font-size: 1.2em; color: #28a745; background: #d4edda; padding: 8px 16px; border-radius: 6px; border: 2px solid #c3e6cb;">${formatCurrency(finalAmount)}</span>
                    </div>
                  </div>
                `;
              })()}
            </div>
          </div>          
        </div>

        <!-- Footer -->
        <div class="footer">
          <div class="footer-content">
            <div class="footer-text">${footerText}</div>
            <div class="contact-info">
              ${hotelPhone ? `<div class="contact-item">📞 ${hotelPhone}</div>` : ''}
              ${hotelEmail ? `<div class="contact-item">✉️ ${hotelEmail}</div>` : ''}
              ${hotelWebsite ? `<div class="contact-item">🌐 ${hotelWebsite}</div>` : ''}
              ${hotelAddress ? `<div class="contact-item">📍 ${hotelAddress}</div>` : ''}
            </div>
            <div class="copyright">${copyrightText}</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `
}

// Format currency helper
function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}
