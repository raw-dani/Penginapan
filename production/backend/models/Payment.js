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
    type: DataTypes.ENUM('duitku', 'cash', 'bank_transfer'),
    defaultValue: 'duitku',
    allowNull: false
  },
  payment_status: {
    type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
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