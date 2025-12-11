const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  room_number: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [1, 10]
    }
  },
  room_type_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'room_types',
      key: 'id'
    }
  },
  floor: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: -2,
      max: 50
    }
  },
  status: {
    type: DataTypes.ENUM('available', 'occupied', 'maintenance', 'cleaning'),
    defaultValue: 'available',
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  image_url: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    }
  }
}, {
  tableName: 'rooms',
  indexes: [
    { fields: ['room_number'] },
    { fields: ['room_type_id'] },
    { fields: ['status'] },
    { fields: ['floor'] }
  ]
})

module.exports = Room