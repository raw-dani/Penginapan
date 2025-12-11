const { BankAccount } = require('../models')
const path = require('path')
const fs = require('fs')

// Get all bank accounts (admin only)
exports.getBankAccounts = async (req, res) => {
  try {
    const bankAccounts = await BankAccount.findAll({
      where: { is_active: true },
      order: [['bank_name', 'ASC']]
    })

    res.json({
      success: true,
      data: {
        bank_accounts: bankAccounts
      }
    })
  } catch (error) {
    console.error('Get bank accounts error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get bank accounts'
    })
  }
}

// Get single bank account
exports.getBankAccount = async (req, res) => {
  try {
    const { id } = req.params

    const bankAccount = await BankAccount.findByPk(id)

    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      })
    }

    res.json({
      success: true,
      data: { bank_account: bankAccount }
    })
  } catch (error) {
    console.error('Get bank account error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get bank account'
    })
  }
}

// Create new bank account (admin only)
exports.createBankAccount = async (req, res) => {
  try {
    const { bank_name, account_number, account_holder_name, payment_methods, qr_code_url } = req.body

    // Validate required fields
    if (!bank_name || !account_number || !account_holder_name) {
      return res.status(400).json({
        success: false,
        message: 'Bank name, account number, and account holder name are required'
      })
    }

    // Parse payment_methods if it's a string (from FormData)
    let parsedPaymentMethods = payment_methods
    if (typeof payment_methods === 'string') {
      try {
        parsedPaymentMethods = JSON.parse(payment_methods)
      } catch (e) {
        parsedPaymentMethods = ['bank_transfer']
      }
    }

    // Check if account number already exists
    const existingAccount = await BankAccount.findOne({
      where: { account_number }
    })

    if (existingAccount) {
      return res.status(409).json({
        success: false,
        message: 'Account number already exists'
      })
    }

    // Handle QR code URL
    let finalQrCodeUrl = qr_code_url
    if (req.file) {
      finalQrCodeUrl = `/uploads/qr-codes/${req.file.filename}`
    }

    const bankAccount = await BankAccount.create({
      bank_name,
      account_number,
      account_holder_name,
      payment_methods: parsedPaymentMethods || ['bank_transfer'],
      qr_code_url: finalQrCodeUrl
    })

    res.status(201).json({
      success: true,
      message: 'Bank account created successfully',
      data: { bank_account: bankAccount }
    })
  } catch (error) {
    console.error('Create bank account error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to create bank account'
    })
  }
}

// Update bank account (admin only)
exports.updateBankAccount = async (req, res) => {
  try {
    const { id } = req.params
    const { bank_name, account_number, account_holder_name, payment_methods, qr_code_url, is_active } = req.body

    // Parse payment_methods if it's a string (from FormData)
    let parsedPaymentMethods = payment_methods
    if (typeof payment_methods === 'string') {
      try {
        parsedPaymentMethods = JSON.parse(payment_methods)
      } catch (e) {
        // Keep existing payment methods if parsing fails
        parsedPaymentMethods = undefined
      }
    }

    const bankAccount = await BankAccount.findByPk(id)

    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      })
    }

    // Check if account number is being changed and if it conflicts
    if (account_number && account_number !== bankAccount.account_number) {
      const existingAccount = await BankAccount.findOne({
        where: { account_number, id: { [require('sequelize').Op.ne]: id } }
      })

      if (existingAccount) {
        return res.status(409).json({
          success: false,
          message: 'Account number already exists'
        })
      }
    }

    // Handle QR code URL for updates
    let finalQrCodeUrl = qr_code_url !== undefined ? qr_code_url : bankAccount.qr_code_url
    if (req.file) {
      finalQrCodeUrl = `/uploads/qr-codes/${req.file.filename}`
    }

    await bankAccount.update({
      bank_name: bank_name || bankAccount.bank_name,
      account_number: account_number || bankAccount.account_number,
      account_holder_name: account_holder_name || bankAccount.account_holder_name,
      payment_methods: parsedPaymentMethods || bankAccount.payment_methods,
      qr_code_url: finalQrCodeUrl,
      is_active: is_active !== undefined ? is_active : bankAccount.is_active
    })

    res.json({
      success: true,
      message: 'Bank account updated successfully',
      data: { bank_account: bankAccount }
    })
  } catch (error) {
    console.error('Update bank account error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update bank account'
    })
  }
}

// Delete bank account (admin only)
exports.deleteBankAccount = async (req, res) => {
  try {
    const { id } = req.params

    const bankAccount = await BankAccount.findByPk(id)

    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      })
    }

    // Soft delete by setting inactive
    await bankAccount.update({ is_active: false })

    res.json({
      success: true,
      message: 'Bank account deactivated successfully'
    })
  } catch (error) {
    console.error('Delete bank account error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete bank account'
    })
  }
}

// Upload QR code image
exports.uploadQRCode = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      })
    }

    const qrCodeUrl = `/uploads/qr-codes/${req.file.filename}`

    res.json({
      success: true,
      message: 'QR code uploaded successfully',
      data: {
        qr_code_url: qrCodeUrl,
        filename: req.file.filename
      }
    })
  } catch (error) {
    console.error('Upload QR code error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to upload QR code'
    })
  }
}