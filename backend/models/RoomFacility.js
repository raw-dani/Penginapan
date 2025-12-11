const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RoomFacility = sequelize.define('RoomFacility', {
  room_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: {
      model: 'rooms',
      key: 'id'
    }
  },
  facility_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references: {
      model: 'facilities',
      key: 'id'
    }
  }
}, {
  tableName: 'room_facility_assignments',
  timestamps: false
});

module.exports = RoomFacility;