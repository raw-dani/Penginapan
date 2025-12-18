const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Discount = sequelize.define('Discount', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  discount_type: {
    type: DataTypes.ENUM('percentage', 'fixed'),
    allowNull: false,
    defaultValue: 'percentage'
  },
  discount_value: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  applicable_to: {
    type: DataTypes.ENUM('all', 'room_type', 'specific_room'),
    allowNull: false,
    defaultValue: 'all'
  },
  applicable_ids: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    validate: {
      isArray(value) {
        if (value && !Array.isArray(value)) {
          throw new Error('Applicable IDs must be an array')
        }
      }
    }
  },
  min_stay_nights: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1
    }
  },
  start_date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  end_date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  created_by: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  }
}, {
  tableName: 'discounts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['is_active', 'start_date', 'end_date']
    },
    {
      fields: ['applicable_to']
    }
  ]
})

// Instance methods
Discount.prototype.isValid = function() {
  const now = new Date()
  return this.is_active &&
         this.start_date <= now &&
         this.end_date >= now
}

Discount.prototype.isApplicable = function(roomId, roomTypeId, stayNights = 1) {
  if (!this.isValid()) {
    return false
  }

  // Check minimum stay requirement
  if (this.min_stay_nights && stayNights < this.min_stay_nights) {
    return false
  }

  // Check applicability
  switch (this.applicable_to) {
    case 'all':
      return true
    case 'room_type':
      return this.applicable_ids && this.applicable_ids.includes(roomTypeId)
    case 'specific_room':
      return this.applicable_ids && this.applicable_ids.includes(roomId)
    default:
      return false
  }
}

Discount.prototype.calculateDiscount = function(amount) {
  if (!this.isValid()) {
    return 0
  }

  let discount = 0

  if (this.discount_type === 'percentage') {
    discount = (amount * this.discount_value) / 100
  } else {
    // Fixed amount
    discount = this.discount_value
  }

  // Ensure discount doesn't exceed the purchase amount
  return Math.min(discount, amount)
}

module.exports = Discount