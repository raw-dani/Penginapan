const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Permission = sequelize.define('Permission', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [3, 100]
    }
  },
  display_name: {
    type: DataTypes.STRING(150),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [3, 150]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  module: {
    type: DataTypes.ENUM(
      'dashboard',
      'rooms',
      'reservations',
      'payments',
      'bank_accounts',
      'refunds',
      'guests',
      'reports',
      'user_management',
      'settings',
      'system'
    ),
    allowNull: false
  },
  action: {
    type: DataTypes.ENUM(
      'view',
      'create',
      'edit',
      'delete',
      'manage',
      'approve',
      'export'
    ),
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'permissions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['name'] },
    { fields: ['module'] },
    { fields: ['action'] },
    { fields: ['is_active'] }
  ]
})

module.exports = Permission