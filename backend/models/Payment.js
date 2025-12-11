const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  reservation_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'reservations',
      key: 'id'
    }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  payment_method: {
    type: DataTypes.ENUM('duitku', 'cash', 'bank_transfer', 'qris'),
    defaultValue: 'duitku',
    allowNull: false
  },
  refund_method: {
    type: DataTypes.ENUM('duitku', 'cash', 'bank_transfer', 'qris'),
    allowNull: true,
    comment: 'Method used for refund processing'
  },
  payment_status: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded', 'refund_requested', 'refund_rejected', 'refund_processing'),
    defaultValue: 'pending',
    allowNull: false
  },
  transaction_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Transaction ID from Duitku or other payment gateway'
  },
  payment_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  refund_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  refund_requested_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  refund_requested_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  refund_processed_by: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  refund_processed_at: {
    type: DataTypes.DATE,
    allowNull: true
  },
  is_extension: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false
  },
  extension_check_in_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Specific check-in date for extension payments'
  },
  extension_check_out_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Specific check-out date for extension payments'
  },
  proof_of_transfer_url: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'URL to uploaded proof of transfer image'
  },
  refund_completion_proof_url: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'URL to uploaded proof of refund completion'
  },
  bank_account_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'bank_accounts',
      key: 'id'
    },
    comment: 'Selected bank account for bank transfer or QRIS payments'
  }
}, {
  tableName: 'payments',
  indexes: [
    { fields: ['reservation_id'] },
    { fields: ['payment_status'] },
    { fields: ['transaction_id'] },
    { fields: ['payment_date'] }
  ]
})

module.exports = Payment