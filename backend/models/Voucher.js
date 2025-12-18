const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Voucher = sequelize.define('Voucher', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  code: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [3, 50]
    }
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
  min_purchase_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  max_discount_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: 0
    }
  },
  usage_limit: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1
    }
  },
  used_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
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
  tableName: 'vouchers',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      unique: true,
      fields: ['code']
    },
    {
      fields: ['is_active', 'start_date', 'end_date']
    }
  ]
})

// Instance methods
Voucher.prototype.isValid = function() {
  const now = new Date()
  return this.is_active &&
         this.start_date <= now &&
         this.end_date >= now &&
         (this.usage_limit === null || this.used_count < this.usage_limit)
}

Voucher.prototype.calculateDiscount = function(amount) {
  if (!this.isValid()) {
    return 0
  }

  // Check minimum purchase amount
  if (this.min_purchase_amount && amount < this.min_purchase_amount) {
    return 0
  }

  let discount = 0

  if (this.discount_type === 'percentage') {
    discount = (amount * this.discount_value) / 100
    // Apply max discount limit if set
    if (this.max_discount_amount && discount > this.max_discount_amount) {
      discount = this.max_discount_amount
    }
  } else {
    // Fixed amount
    discount = this.discount_value
  }

  // Ensure discount doesn't exceed the purchase amount
  return Math.min(discount, amount)
}

module.exports = Voucher