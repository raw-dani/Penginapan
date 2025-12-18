const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const VoucherUsage = sequelize.define('VoucherUsage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  voucher_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Vouchers',
      key: 'id'
    }
  },
  reservation_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Reservations',
      key: 'id'
    }
  },
  discount_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  applied_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'voucher_usages',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['voucher_id', 'reservation_id']
    },
    {
      fields: ['reservation_id']
    }
  ]
})

module.exports = VoucherUsage