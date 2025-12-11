const { sequelize } = require('../config/database')

// Import models
const User = require('./User')
const RoomType = require('./RoomType')
const Room = require('./Room')
const Reservation = require('./Reservation')
const Payment = require('./Payment')

// Define associations
User.hasMany(Reservation, {
  foreignKey: 'guest_id',
  as: 'reservations'
})

Reservation.belongsTo(User, {
  foreignKey: 'guest_id',
  as: 'guest'
})

RoomType.hasMany(Room, {
  foreignKey: 'room_type_id',
  as: 'rooms'
})

Room.belongsTo(RoomType, {
  foreignKey: 'room_type_id',
  as: 'type'
})

Room.hasMany(Reservation, {
  foreignKey: 'room_id',
  as: 'reservations'
})

Reservation.belongsTo(Room, {
  foreignKey: 'room_id',
  as: 'room'
})

Reservation.hasMany(Payment, {
  foreignKey: 'reservation_id',
  as: 'payments'
})

Payment.belongsTo(Reservation, {
  foreignKey: 'reservation_id',
  as: 'reservation'
})

// Export models
module.exports = {
  sequelize,
  User,
  RoomType,
  Room,
  Reservation,
  Payment
}