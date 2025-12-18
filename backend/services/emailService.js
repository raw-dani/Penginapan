const nodemailer = require('nodemailer')
const path = require('path')
const fs = require('fs').promises
const { SmtpSetting, HotelBranding } = require('../models')

// Global transporter variable
let transporter = null
let smtpSettings = null

// Initialize email service with database settings
async function initializeEmailService() {
  try {
    // Try to get SMTP settings from database
    smtpSettings = await SmtpSetting.findOne({
      where: { is_active: true }
    })

    if (smtpSettings) {
      // Create transporter with database settings
      const emailConfig = {
        host: smtpSettings.smtp_host,
        port: smtpSettings.smtp_port,
        secure: smtpSettings.encryption === 'ssl',
        auth: {
          user: smtpSettings.smtp_user,
          pass: smtpSettings.smtp_pass
        },
        tls: {
          rejectUnauthorized: false
        }
      }

      transporter = nodemailer.createTransport(emailConfig)
      console.log('✅ Email transporter created with database settings')
    } else {
      // Fall back to environment variables
      console.log('⚠️ No active SMTP settings found, using environment variables')

      const emailConfig = {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        tls: {
          rejectUnauthorized: false
        }
      }

      transporter = nodemailer.createTransport(emailConfig)
      console.log('✅ Email transporter created with environment variables')
    }
  } catch (error) {
    console.error('Email service initialization failed:', error.message)

    // Create mock transporter for development
    transporter = {
      sendMail: async (mailOptions) => {
        console.log('📧 [MOCK EMAIL] Would send email:', {
          to: mailOptions.to,
          subject: mailOptions.subject,
          html: mailOptions.html ? 'HTML content included' : 'No HTML'
        })
        return { messageId: 'mock-' + Date.now() }
      }
    }
    console.log('📧 Mock email transporter created for development')
  }
}

// Initialize on module load
initializeEmailService()

// Function to refresh email settings (call this when settings are updated)
async function refreshEmailSettings() {
  console.log('🔄 Refreshing email settings...')
  await initializeEmailService()
}

class EmailService {
  /**
   * Get hotel branding data
   */
  async getHotelBranding() {
    try {
      const branding = await HotelBranding.findOne({
        where: { is_active: true }
      })
      return branding || {
        hotel_name: 'Hotel Management System',
        address: 'Default Address',
        phone: '+62 812-3456-7890',
        email: 'info@hotel.com',
        website: '',
        tagline: '',
        instagram: '',
        facebook: '',
        tiktok: '',
        footer_text: 'Powered by Hotel Management System',
        copyright_text: '© 2025 Hotel Management System. All rights reserved.'
      }
    } catch (error) {
      console.error('Failed to fetch hotel branding:', error)
      return {
        hotel_name: 'Hotel Management System',
        address: 'Default Address',
        phone: '+62 812-3456-7890',
        email: 'info@hotel.com',
        website: '',
        tagline: '',
        instagram: '',
        facebook: '',
        tiktok: '',
        footer_text: 'Powered by Hotel Management System',
        copyright_text: '© 2025 Hotel Management System. All rights reserved.'
      }
    }
  }

  /**
   * Send booking confirmation email
   */
  async sendBookingConfirmation(guestEmail, bookingData) {
    try {
      const template = await this.loadTemplate('booking-confirmation')
      const branding = await this.getHotelBranding()

      const html = this.renderTemplate(template, {
        guestName: bookingData.guest_name || bookingData.guest?.full_name,
        roomNumber: bookingData.room_number || bookingData.room?.room_number,
        roomType: bookingData.room_type || bookingData.room?.type?.name,
        checkInDate: this.formatDate(bookingData.check_in_date),
        checkOutDate: this.formatDate(bookingData.check_out_date),
        numberOfGuests: bookingData.number_of_guests,
        totalAmount: this.formatCurrency(bookingData.total_amount),
        reservationCode: bookingData.reservation_code,
        specialRequests: bookingData.special_requests || 'None',
        // Branding variables
        hotelName: branding.hotel_name,
        hotelAddress: branding.address,
        hotelPhone: branding.phone,
        hotelEmail: branding.email,
        hotelWebsite: branding.website || '',
        hotelTagline: branding.tagline || '',
        hotelInstagram: branding.instagram || '',
        hotelFacebook: branding.facebook || '',
        hotelTiktok: branding.tiktok || '',
        footerText: branding.footer_text,
        copyrightText: branding.copyright_text
      })

      await this.sendEmail(guestEmail, `Booking Confirmation - ${branding.hotel_name}`, html)

      console.log(`✅ Booking confirmation sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send booking confirmation:', error)
      throw error
    }
  }

  /**
   * Send payment success email
   */
  async sendPaymentSuccess(guestEmail, paymentData) {
    try {
      const template = await this.loadTemplate('payment-success')
      const branding = await this.getHotelBranding()

      const html = this.renderTemplate(template, {
        guestName: paymentData.guest_name || paymentData.reservation?.guest?.full_name,
        reservationCode: paymentData.reservation_code || paymentData.reservation?.reservation_code,
        amount: this.formatCurrency(paymentData.amount),
        paymentDate: this.formatDate(paymentData.payment_date || new Date()),
        transactionId: paymentData.transaction_id,
        // Branding variables
        hotelName: branding.hotel_name,
        hotelAddress: branding.address,
        hotelPhone: branding.phone,
        hotelEmail: branding.email,
        hotelWebsite: branding.website || '',
        hotelTagline: branding.tagline || '',
        hotelInstagram: branding.instagram || '',
        hotelFacebook: branding.facebook || '',
        hotelTiktok: branding.tiktok || '',
        footerText: branding.footer_text,
        copyrightText: branding.copyright_text
      })

      await this.sendEmail(guestEmail, `Payment Successful - ${branding.hotel_name}`, html)

      console.log(`✅ Payment success email sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send payment success email:', error)
      throw error
    }
  }

  /**
   * Send check-in reminder
   */
  async sendCheckInReminder(guestEmail, bookingData) {
    try {
      const template = await this.loadTemplate('checkin-reminder')
      const html = this.renderTemplate(template, {
        guestName: bookingData.guest_name || bookingData.guest?.full_name,
        roomNumber: bookingData.room_number || bookingData.room?.room_number,
        checkInDate: this.formatDate(bookingData.check_in_date),
        checkInTime: '14:00', // Default check-in time
        reservationCode: bookingData.reservation_code
      })

      await this.sendEmail(guestEmail, 'Check-in Reminder - Penginapan', html)

      console.log(`✅ Check-in reminder sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send check-in reminder:', error)
      throw error
    }
  }

  /**
   * Send check-out reminder
   */
  async sendCheckOutReminder(guestEmail, bookingData) {
    try {
      const template = await this.loadTemplate('checkout-reminder')
      const html = this.renderTemplate(template, {
        guestName: bookingData.guest_name || bookingData.guest?.full_name,
        roomNumber: bookingData.room_number || bookingData.room?.room_number,
        checkOutDate: this.formatDate(bookingData.check_out_date),
        checkOutTime: '12:00', // Default check-out time
        reservationCode: bookingData.reservation_code
      })

      await this.sendEmail(guestEmail, 'Check-out Reminder - Penginapan', html)

      console.log(`✅ Check-out reminder sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send check-out reminder:', error)
      throw error
    }
  }

  /**
   * Send booking cancellation email
   */
  async sendBookingCancelled(guestEmail, bookingData) {
    try {
      const template = await this.loadTemplate('booking-cancelled')
      const html = this.renderTemplate(template, {
        guestName: bookingData.guest_name || bookingData.guest?.full_name,
        reservationCode: bookingData.reservation_code,
        cancellationDate: this.formatDate(new Date())
      })

      await this.sendEmail(guestEmail, 'Booking Cancelled - Penginapan', html)

      console.log(`✅ Booking cancellation email sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send booking cancellation email:', error)
      throw error
    }
  }

  /**
   * Send welcome email to new guests
   */
  async sendWelcomeEmail(guestEmail, guestData) {
    try {
      const template = await this.loadTemplate('welcome-guest')
      const html = this.renderTemplate(template, {
        guestName: guestData.full_name,
        email: guestData.email
      })

      await this.sendEmail(guestEmail, 'Welcome to Penginapan!', html)

      console.log(`✅ Welcome email sent to ${guestEmail}`)
    } catch (error) {
      console.error('Failed to send welcome email:', error)
      throw error
    }
  }

  /**
   * Send monthly report to admin
   */
  async sendMonthlyReport(adminEmail, reportData, period) {
    try {
      const template = await this.loadTemplate('monthly-report')
      const html = this.renderTemplate(template, {
        period: period,
        totalRevenue: this.formatCurrency(reportData.totalRevenue || 0),
        totalBookings: reportData.totalBookings || 0,
        occupancyRate: reportData.occupancyRate || 0,
        topRoom: reportData.topRoom || 'N/A'
      })

      await this.sendEmail(adminEmail, `Monthly Report - ${period}`, html)

      console.log(`✅ Monthly report sent to ${adminEmail}`)
    } catch (error) {
      console.error('Failed to send monthly report:', error)
      throw error
    }
  }

  /**
   * Load email template
   */
  async loadTemplate(templateName) {
    try {
      const templatePath = path.join(__dirname, '../templates', `${templateName}.html`)
      const template = await fs.readFile(templatePath, 'utf8')
      return template
    } catch (error) {
      console.error(`Template ${templateName} not found, using default template`)
      return this.getDefaultTemplate(templateName)
    }
  }

  /**
   * Render template with data
   */
  renderTemplate(template, data) {
    let rendered = template
    Object.keys(data).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g')
      rendered = rendered.replace(regex, data[key] || '')
    })
    return rendered
  }

  /**
   * Send email
   */
  async sendEmail(to, subject, html, retryCount = 0) {
    try {
      // Check if email notifications are enabled
      const emailNotificationsEnabled = await this.isEmailNotificationEnabled()

      if (!emailNotificationsEnabled) {
        console.log('Email notifications are disabled. Skipping email send to:', to)
        // Return a mock response to indicate email was "sent" but actually skipped
        return { messageId: 'email-disabled-' + Date.now() }
      }

      // Get from address from database settings or fallback to env
      const fromAddress = smtpSettings
        ? `"${smtpSettings.smtp_from_name}" <${smtpSettings.smtp_from}>`
        : process.env.SMTP_FROM || process.env.SMTP_USER

      const mailOptions = {
        from: fromAddress,
        to: to,
        subject: subject,
        html: html
      }

      const info = await transporter.sendMail(mailOptions)
      console.log('Email sent successfully:', info.messageId)

      return info
    } catch (error) {
      console.error('Email sending failed:', error)

      // Retry logic (max 3 attempts)
      if (retryCount < 3) {
        console.log(`Retrying email send (attempt ${retryCount + 1})...`)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000))
        return this.sendEmail(to, subject, html, retryCount + 1)
      }

      throw error
    }
  }

  /**
   * Check if email notifications are enabled
   */
  async isEmailNotificationEnabled() {
    try {
      // Try to get SMTP settings from database
      const smtpSettings = await SmtpSetting.findOne({
        where: { is_active: true }
      })

      // Email notifications are enabled if SMTP settings are active
      return !!smtpSettings?.is_active
    } catch (error) {
      console.error('Error checking SMTP settings:', error)
      // Default to disabled if there's an error checking settings
      return false
    }
  }

  /**
   * Format date for email
   */
  formatDate(date) {
    if (!date) return 'N/A'
    const d = new Date(date)
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  /**
   * Format currency for email
   */
  formatCurrency(amount) {
    if (!amount) return 'Rp 0'
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  /**
   * Default template if file not found
   */
  getDefaultTemplate(templateName) {
    const templates = {
      'booking-confirmation': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Booking Confirmation</h2>
          <p>Dear {{guestName}},</p>
          <p>Your booking has been confirmed!</p>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Reservation Code:</strong> {{reservationCode}}</p>
            <p><strong>Room:</strong> {{roomNumber}} ({{roomType}})</p>
            <p><strong>Check-in:</strong> {{checkInDate}}</p>
            <p><strong>Check-out:</strong> {{checkOutDate}}</p>
            <p><strong>Guests:</strong> {{numberOfGuests}}</p>
            <p><strong>Total Amount:</strong> {{totalAmount}}</p>
            <p><strong>Special Requests:</strong> {{specialRequests}}</p>
          </div>
          <p>Thank you for choosing Penginapan!</p>
        </div>
      `,
      'payment-success': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Payment Successful</h2>
          <p>Dear {{guestName}},</p>
          <p>Your payment has been processed successfully!</p>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Reservation Code:</strong> {{reservationCode}}</p>
            <p><strong>Amount Paid:</strong> {{amount}}</p>
            <p><strong>Payment Date:</strong> {{paymentDate}}</p>
            <p><strong>Transaction ID:</strong> {{transactionId}}</p>
          </div>
          <p>Your booking is now confirmed. See you soon!</p>
        </div>
      `,
      'checkin-reminder': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Check-in Reminder</h2>
          <p>Dear {{guestName}},</p>
          <p>This is a reminder that your check-in date is tomorrow!</p>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Room:</strong> {{roomNumber}}</p>
            <p><strong>Check-in Date:</strong> {{checkInDate}}</p>
            <p><strong>Check-in Time:</strong> {{checkInTime}}</p>
            <p><strong>Reservation Code:</strong> {{reservationCode}}</p>
          </div>
          <p>We look forward to welcoming you!</p>
        </div>
      `,
      'checkout-reminder': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Check-out Reminder</h2>
          <p>Dear {{guestName}},</p>
          <p>This is a reminder that your check-out date is today!</p>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Room:</strong> {{roomNumber}}</p>
            <p><strong>Check-out Date:</strong> {{checkOutDate}}</p>
            <p><strong>Check-out Time:</strong> {{checkOutTime}}</p>
            <p><strong>Reservation Code:</strong> {{reservationCode}}</p>
          </div>
          <p>Thank you for staying with us!</p>
        </div>
      `,
      'booking-cancelled': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Booking Cancelled</h2>
          <p>Dear {{guestName}},</p>
          <p>Your booking has been cancelled.</p>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Reservation Code:</strong> {{reservationCode}}</p>
            <p><strong>Cancellation Date:</strong> {{cancellationDate}}</p>
          </div>
          <p>If you have any questions, please contact us.</p>
        </div>
      `,
      'welcome-guest': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Penginapan!</h2>
          <p>Dear {{guestName}},</p>
          <p>Welcome to Penginapan! Your account has been created successfully.</p>
          <p>You can now book rooms and manage your reservations online.</p>
          <p>Thank you for choosing us!</p>
        </div>
      `,
      'monthly-report': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Monthly Report - {{period}}</h2>
          <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
            <p><strong>Total Revenue:</strong> {{totalRevenue}}</p>
            <p><strong>Total Bookings:</strong> {{totalBookings}}</p>
            <p><strong>Occupancy Rate:</strong> {{occupancyRate}}%</p>
            <p><strong>Top Performing Room:</strong> {{topRoom}}</p>
          </div>
        </div>
      `
    }

    return templates[templateName] || '<div>Template not found</div>'
  }
}

module.exports = new EmailService()
module.exports.refreshEmailSettings = refreshEmailSettings
