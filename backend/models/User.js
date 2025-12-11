const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')
const bcrypt = require('bcryptjs')

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [3, 50]
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  password_hash: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  full_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 100]
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    validate: {
      isValidPhone(value) {
        if (value && value.trim() !== '') {
          if (!/^[\+]?[0-9\-\s\(\)]+$/i.test(value)) {
            throw new Error('Phone number format is invalid');
          }
        }
      }
    }
  },
  role: {
    type: DataTypes.ENUM('admin', 'manager', 'staff'),
    defaultValue: 'staff',
    allowNull: false
  },
  position: {
    type: DataTypes.ENUM(
      'owner',
      'general_manager',
      'operations_manager',
      'finance_manager',
      'front_office_manager',
      'housekeeping_manager',
      'maintenance_manager',
      'food_beverage_manager',
      'hr_manager',
      'it_administrator',
      'accountant',
      'receptionist',
      'concierge',
      'housekeeper',
      'maintenance_technician',
      'chef',
      'waiter',
      'bartender',
      'security_guard',
      'bellboy',
      'driver'
    ),
    allowNull: true,
    comment: 'Specific job position/title'
  },
  department: {
    type: DataTypes.ENUM(
      'management',
      'operations',
      'finance',
      'front_office',
      'housekeeping',
      'maintenance',
      'food_beverage',
      'human_resources',
      'information_technology',
      'security',
      'transportation'
    ),
    allowNull: true,
    comment: 'Department the user belongs to'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['email'] },
    { fields: ['username'] },
    { fields: ['role'] },
    { fields: ['position'] },
    { fields: ['department'] },
    { fields: ['is_active'] }
  ]
})

// Instance methods
User.prototype.checkPassword = async function(password) {
  return await bcrypt.compare(password, this.password_hash)
}

User.prototype.toJSON = function() {
  const values = { ...this.get() }
  delete values.password_hash
  return values
}

// Hooks
User.beforeCreate(async (user) => {
  if (user.password_hash && !user.password_hash.startsWith('$2a$')) {
    const salt = await bcrypt.genSalt(12)
    user.password_hash = await bcrypt.hash(user.password_hash, salt)
  }
})

User.beforeUpdate(async (user) => {
  if (user.changed('password_hash') && user.password_hash && !user.password_hash.startsWith('$2a$')) {
    const salt = await bcrypt.genSalt(12)
    user.password_hash = await bcrypt.hash(user.password_hash, salt)
  }
})

module.exports = User