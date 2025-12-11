const { SmtpSetting } = require('../models')
const nodemailer = require('nodemailer')
const emailService = require('../services/emailService')

// Get SMTP settings
exports.getSmtpSettings = async (req, res) => {
  try {
    const settings = await SmtpSetting.findOne({
      where: { is_active: true },
      attributes: ['id', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_from', 'smtp_from_name', 'encryption', 'is_active', 'test_email', 'last_test_date', 'test_status', 'test_message']
    })

    if (!settings) {
      return res.json({
        success: true,
        data: {
          settings: null,
          message: 'No SMTP settings configured'
        }
      })
    }

    res.json({
      success: true,
      data: { settings }
    })
  } catch (error) {
    console.error('Get SMTP settings error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get SMTP settings'
    })
  }
}

// Create or update SMTP settings
exports.saveSmtpSettings = async (req, res) => {
  try {
    const {
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_pass,
      smtp_from,
      smtp_from_name,
      encryption,
      test_email
    } = req.body

    // Validate required fields
    if (!smtp_host || !smtp_port || !smtp_user || !smtp_pass || !smtp_from) {
      return res.status(400).json({
        success: false,
        message: 'All SMTP fields are required'
      })
    }

    // First, deactivate all existing settings
    await SmtpSetting.update(
      { is_active: false },
      { where: {} }
    )

    // Create new settings
    const settings = await SmtpSetting.create({
      smtp_host,
      smtp_port: parseInt(smtp_port),
      smtp_user,
      smtp_pass,
      smtp_from,
      smtp_from_name: smtp_from_name || 'Hotel Management System',
      encryption: encryption || 'tls',
      is_active: true,
      test_email,
      test_status: null,
      test_message: null
    })

    // Refresh email service with new settings
    await emailService.refreshEmailSettings()

    res.json({
      success: true,
      message: 'SMTP settings saved successfully',
      data: { settings }
    })
  } catch (error) {
    console.error('Save SMTP settings error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to save SMTP settings'
    })
  }
}

// Update SMTP settings
exports.updateSmtpSettings = async (req, res) => {
  try {
    const { id } = req.params
    const updateData = req.body

    // Remove sensitive fields from update if they're empty
    if (!updateData.smtp_pass || updateData.smtp_pass.trim() === '') {
      delete updateData.smtp_pass
    }

    const settings = await SmtpSetting.findByPk(id)
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'SMTP settings not found'
      })
    }

    await settings.update(updateData)

    // Refresh email service with new settings
    await emailService.refreshEmailSettings()

    res.json({
      success: true,
      message: 'SMTP settings updated successfully',
      data: { settings }
    })
  } catch (error) {
    console.error('Update SMTP settings error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update SMTP settings'
    })
  }
}

// Test SMTP connection with saved settings
exports.testSmtpConnection = async (req, res) => {
  try {
    const { id } = req.params
    const { test_email } = req.body

    const settings = await SmtpSetting.findByPk(id)
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'SMTP settings not found'
      })
    }

    // Create transporter
    const transporter = nodemailer.createTransporter({
      host: settings.smtp_host,
      port: settings.smtp_port,
      secure: settings.encryption === 'ssl',
      auth: {
        user: settings.smtp_user,
        pass: settings.smtp_pass
      },
      tls: {
        rejectUnauthorized: false
      }
    })

    // Test connection
    await transporter.verify()

    // Send test email if test_email provided
    let emailSent = false
    if (test_email) {
      try {
        await transporter.sendMail({
          from: `"${settings.smtp_from_name}" <${settings.smtp_from}>`,
          to: test_email,
          subject: 'SMTP Test - Hotel Management System',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #1976d2;">SMTP Configuration Test</h2>
              <p>This is a test email to verify your SMTP configuration is working correctly.</p>
              <p><strong>Test Details:</strong></p>
              <ul>
                <li>SMTP Host: ${settings.smtp_host}</li>
                <li>SMTP Port: ${settings.smtp_port}</li>
                <li>Encryption: ${settings.encryption}</li>
                <li>From: ${settings.smtp_from}</li>
              </ul>
              <p>If you received this email, your SMTP settings are configured correctly!</p>
              <p style="color: #666; font-size: 12px;">Sent at: ${new Date().toLocaleString()}</p>
            </div>
          `
        })
        emailSent = true
      } catch (emailError) {
        console.error('Test email failed:', emailError)
      }
    }

    // Update test status
    await settings.update({
      last_test_date: new Date(),
      test_status: 'success',
      test_message: emailSent
        ? `SMTP connection successful. Test email sent to ${test_email}`
        : 'SMTP connection successful. No test email sent.'
    })

    res.json({
      success: true,
      message: emailSent
        ? `SMTP test successful. Email sent to ${test_email}`
        : 'SMTP connection test successful',
      data: {
        emailSent,
        settings
      }
    })
  } catch (error) {
    console.error('Test SMTP connection error:', error)

    // Update test status to failed
    try {
      const settings = await SmtpSetting.findByPk(req.params.id)
      if (settings) {
        await settings.update({
          last_test_date: new Date(),
          test_status: 'failed',
          test_message: error.message
        })
      }
    } catch (updateError) {
      console.error('Failed to update test status:', updateError)
    }

    res.status(500).json({
      success: false,
      message: 'SMTP test failed',
      error: error.message
    })
  }
}

// Test SMTP setup with form data (before saving)
exports.testSmtpSetup = async (req, res) => {
  try {
    const {
      smtp_host,
      smtp_port,
      smtp_user,
      smtp_pass,
      smtp_from,
      smtp_from_name,
      encryption,
      test_email
    } = req.body

    // Validate required fields
    if (!smtp_host || !smtp_port || !smtp_user || !smtp_pass || !smtp_from) {
      return res.status(400).json({
        success: false,
        message: 'All SMTP fields are required for testing'
      })
    }

    // Create transporter with form data
    const transporter = nodemailer.createTransporter({
      host: smtp_host,
      port: parseInt(smtp_port),
      secure: encryption === 'ssl',
      auth: {
        user: smtp_user,
        pass: smtp_pass
      },
      tls: {
        rejectUnauthorized: false
      }
    })

    // Test connection
    await transporter.verify()

    // Send test email if test_email provided
    let emailSent = false
    if (test_email) {
      try {
        await transporter.sendMail({
          from: `"${smtp_from_name || 'Hotel Management System'}" <${smtp_from}>`,
          to: test_email,
          subject: 'SMTP Setup Test - Hotel Management System',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #1976d2;">SMTP Setup Test</h2>
              <p>This is a test email to verify your SMTP setup before saving the configuration.</p>
              <p><strong>Test Details:</strong></p>
              <ul>
                <li>SMTP Host: ${smtp_host}</li>
                <li>SMTP Port: ${smtp_port}</li>
                <li>Encryption: ${encryption}</li>
                <li>From: ${smtp_from}</li>
              </ul>
              <p>If you received this email, your SMTP setup is working correctly!</p>
              <p style="color: #666; font-size: 12px;">Test performed at: ${new Date().toLocaleString()}</p>
            </div>
          `
        })
        emailSent = true
      } catch (emailError) {
        console.error('Setup test email failed:', emailError)
      }
    }

    res.json({
      success: true,
      message: emailSent
        ? `SMTP setup test successful. Test email sent to ${test_email}`
        : 'SMTP setup test successful. Connection verified.',
      data: {
        emailSent,
        test_status: 'success',
        test_message: emailSent
          ? `SMTP connection successful. Test email sent to ${test_email}`
          : 'SMTP connection successful. No test email sent.',
        last_test_date: new Date()
      }
    })
  } catch (error) {
    console.error('Test SMTP setup error:', error)

    res.status(500).json({
      success: false,
      message: 'SMTP setup test failed',
      error: error.message,
      data: {
        test_status: 'failed',
        test_message: error.message,
        last_test_date: new Date()
      }
    })
  }
}

// Get SMTP settings history
exports.getSmtpHistory = async (req, res) => {
  try {
    const settings = await SmtpSetting.findAll({
      order: [['created_at', 'DESC']],
      attributes: ['id', 'smtp_host', 'smtp_user', 'smtp_from', 'is_active', 'last_test_date', 'test_status', 'test_message', 'created_at', 'updated_at']
    })

    res.json({
      success: true,
      data: { settings }
    })
  } catch (error) {
    console.error('Get SMTP history error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get SMTP history'
    })
  }
}

// Delete SMTP settings
exports.deleteSmtpSettings = async (req, res) => {
  try {
    const { id } = req.params

    const settings = await SmtpSetting.findByPk(id)
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'SMTP settings not found'
      })
    }

    await settings.destroy()

    res.json({
      success: true,
      message: 'SMTP settings deleted successfully'
    })
  } catch (error) {
    console.error('Delete SMTP settings error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete SMTP settings'
    })
  }
}