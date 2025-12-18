const { sequelize } = require('../config/database')

// Import models
const User = require('./User')
const Guest = require('./Guest')
const RoomType = require('./RoomType')
const Room = require('./Room')
const Facility = require('./Facility')
const RoomFacility = require('./RoomFacility')
const Reservation = require('./Reservation')
const Payment = require('./Payment')
const BankAccount = require('./BankAccount')
const Permission = require('./Permission')
const RolePermission = require('./RolePermission')
const SmtpSetting = require('./SmtpSetting')
const HotelBranding = require('./HotelBranding')
const Voucher = require('./Voucher')
const Discount = require('./Discount')
const VoucherUsage = require('./VoucherUsage')

// Define associations

// Hotel Guests (separate from staff users)
Guest.hasMany(Reservation, {
  foreignKey: 'guest_id',
  as: 'reservations'
})

Reservation.belongsTo(Guest, {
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

Room.belongsToMany(Facility, {
  through: RoomFacility,
  foreignKey: 'room_id',
  otherKey: 'facility_id',
  as: 'facilities'
})

Facility.belongsToMany(Room, {
  through: RoomFacility,
  foreignKey: 'facility_id',
  otherKey: 'room_id',
  as: 'rooms'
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

Payment.belongsTo(BankAccount, {
  foreignKey: 'bank_account_id',
  as: 'bank_account'
})

BankAccount.hasMany(Payment, {
  foreignKey: 'bank_account_id',
  as: 'payments'
})

// Permission associations
Permission.hasMany(RolePermission, {
  foreignKey: 'permission_id',
  as: 'role_permissions'
})

RolePermission.belongsTo(Permission, {
  foreignKey: 'permission_id',
  as: 'permission'
})

// Voucher associations
User.hasMany(Voucher, {
  foreignKey: 'created_by',
  as: 'created_vouchers'
})

Voucher.belongsTo(User, {
  foreignKey: 'created_by',
  as: 'creator'
})

Voucher.hasMany(VoucherUsage, {
  foreignKey: 'voucher_id',
  as: 'usages'
})

VoucherUsage.belongsTo(Voucher, {
  foreignKey: 'voucher_id',
  as: 'voucher'
})

// Voucher usage with reservations
Reservation.hasMany(VoucherUsage, {
  foreignKey: 'reservation_id',
  as: 'voucher_usages'
})

VoucherUsage.belongsTo(Reservation, {
  foreignKey: 'reservation_id',
  as: 'reservation'
})

// Discount applied to reservations (no foreign key constraint to avoid circular dependency)
Reservation.belongsTo(Discount, {
  foreignKey: 'discount_applied_id',
  as: 'discount_applied'
})

// Discount associations
User.hasMany(Discount, {
  foreignKey: 'created_by',
  as: 'created_discounts'
})

Discount.belongsTo(User, {
  foreignKey: 'created_by',
  as: 'creator'
})

// Export models
module.exports = {
  sequelize,
  User,
  Guest,
  RoomType,
  Room,
  Facility,
  RoomFacility,
  Reservation,
  Payment,
  BankAccount,
  Permission,
  RolePermission,
  SmtpSetting,
  HotelBranding,
  Voucher,
  Discount,
  VoucherUsage
}
