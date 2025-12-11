const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const BankAccount = sequelize.define('BankAccount', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  bank_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  account_number: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true
    }
  },
  account_holder_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  qr_code_url: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'URL to QR code image for QRIS payments'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false
  },
  payment_methods: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: ['bank_transfer'],
    comment: 'Array of supported payment methods: bank_transfer, qris',
    get() {
      const rawValue = this.getDataValue('payment_methods');
      // Ensure it's always returned as an array
      if (Array.isArray(rawValue)) {
        return rawValue;
      }
      if (typeof rawValue === 'string') {
        try {
          return JSON.parse(rawValue);
        } catch (e) {
          return ['bank_transfer'];
        }
      }
      return ['bank_transfer'];
    },
    set(value) {
      // Ensure it's stored as an array
      if (Array.isArray(value)) {
        this.setDataValue('payment_methods', value);
      } else if (typeof value === 'string') {
        try {
          this.setDataValue('payment_methods', JSON.parse(value));
        } catch (e) {
          this.setDataValue('payment_methods', ['bank_transfer']);
        }
      } else {
        this.setDataValue('payment_methods', ['bank_transfer']);
      }
    }
  }
}, {
  tableName: 'bank_accounts',
  indexes: [
    { fields: ['bank_name'] },
    { fields: ['account_number'] },
    { fields: ['is_active'] }
  ]
})

module.exports = BankAccount