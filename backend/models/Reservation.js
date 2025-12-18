const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Reservation = sequelize.define('Reservation', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  reservation_code: {
    type: DataTypes.STRING(25),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [5, 25]
    }
  },
  guest_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'guests',
      key: 'id'
    }
  },
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'rooms',
      key: 'id'
    }
  },
  check_in_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    validate: {
      isDate: true,
      isAfterToday(value) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const checkIn = new Date(value);
        
        if (checkIn < today) {
          throw new Error('Check-in date cannot be in the past');
        }
      }
    }
  },
  check_out_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    validate: {
      isDate: true,
      isAfterCheckIn(value) {
        if (value <= this.check_in_date) {
          throw new Error('Check-out date must be after check-in date')
        }
      }
    }
  },
  number_of_guests: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 10
    }
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'cancelled_pending_refund'),
    defaultValue: 'pending',
    allowNull: false
  },
  special_requests: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  cancellation_reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  original_check_out_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Original check-out date before any extensions'
  },
  discount_applied_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'ID of the discount applied to this reservation'
  },
  discount_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0,
    comment: 'Calculated discount amount applied to this reservation'
  }
}, {
  tableName: 'reservations',
  indexes: [
    { fields: ['reservation_code'] },
    { fields: ['guest_id'] },
    { fields: ['room_id'] },
    { fields: ['check_in_date', 'check_out_date'] },
    { fields: ['status'] },
    { fields: ['created_at'] }
  ]
})

// Generate unique reservation code before creating
Reservation.beforeCreate(async (reservation) => {
  if (!reservation.reservation_code) {
    const timestamp = Date.now().toString().slice(-6)
    const random = Math.random().toString(36).substring(2, 5).toUpperCase()
    reservation.reservation_code = `RSV-${timestamp}-${random}`
  }
})

module.exports = Reservation
