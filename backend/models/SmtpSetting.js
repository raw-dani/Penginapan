const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const SmtpSetting = sequelize.define('SmtpSetting', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  smtp_host: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  smtp_port: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 587,
    validate: {
      min: 1,
      max: 65535
    }
  },
  smtp_user: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255],
      isEmail: true
    }
  },
  smtp_pass: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  smtp_from: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255],
      isEmail: true
    }
  },
  smtp_from_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    defaultValue: 'Hotel Management System'
  },
  encryption: {
    type: DataTypes.ENUM('none', 'ssl', 'tls'),
    allowNull: false,
    defaultValue: 'tls'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  test_email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  last_test_date: {
    type: DataTypes.DATE,
    allowNull: true
  },
  test_status: {
    type: DataTypes.ENUM('pending', 'success', 'failed'),
    allowNull: true
  },
  test_message: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'smtp_settings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['is_active'] },
    { fields: ['smtp_user'] }
  ]
})

module.exports = SmtpSetting