const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const HotelBranding = sequelize.define('HotelBranding', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  hotel_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  logo_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'URL to hotel logo image (PNG/SVG)'
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: {
      notEmpty: true,
      isValidPhone(value) {
        if (value && value.trim() !== '') {
          if (!/^[\+]?[0-9\-\s\(\)]+$/i.test(value)) {
            throw new Error('Phone number format is invalid');
          }
        }
      }
    }
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      isEmail: true
    }
  },
  website: {
    type: DataTypes.STRING(500),
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  tagline: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Hotel tagline/slogan'
  },
  instagram: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Instagram handle or URL'
  },
  facebook: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Facebook page URL'
  },
  tiktok: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'TikTok handle or URL'
  },
  footer_text: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: 'Powered by Hotel Management System',
    comment: 'Footer text for invoices and documents'
  },
  copyright_text: {
    type: DataTypes.STRING(500),
    allowNull: true,
    defaultValue: '© 2025 Hotel Management System. All rights reserved.',
    comment: 'Copyright notice'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'hotel_branding',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['is_active'] },
    { fields: ['hotel_name'] }
  ]
})

module.exports = HotelBranding