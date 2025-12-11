const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Guest = sequelize.define('Guest', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  full_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false
  },
  // Personal Information
  date_of_birth: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  gender: {
    type: DataTypes.ENUM('male', 'female', 'other'),
    allowNull: true
  },
  nationality: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  // Identity
  id_type: {
    type: DataTypes.ENUM('ktp', 'passport', 'sim', 'npwp', 'other'),
    allowNull: true
  },
  id_number: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true
  },
  // Complete Address
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  city: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  state: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  country: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  postal_code: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  // Emergency Contact
  emergency_contact_name: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  emergency_contact_phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  emergency_contact_relationship: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  // Preferences & Requirements
  preferred_language: {
    type: DataTypes.STRING(10),
    allowNull: true,
    defaultValue: 'id'
  },
  dietary_restrictions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  special_requirements: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'guests',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['email'] },
    { fields: ['phone'] },
    { fields: ['is_active'] },
    { fields: ['nationality'] },
    { fields: ['id_type', 'id_number'] }
  ]
});

module.exports = Guest;