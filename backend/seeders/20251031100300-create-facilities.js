const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Facility = sequelize.define('Facility', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  icon: {
    type: DataTypes.STRING,
    allowNull: false
  }
}, {
  tableName: 'facilities',
  timestamps: false
});

module.exports = {
  async up() {
    await Facility.sync();
    
    // Insert initial facilities data
    await Facility.bulkCreate([
      {
        id: 1,
        name: 'Wi-Fi',
        description: 'High-speed internet access',
        icon: 'wifi'
      },
      {
        id: 2,
        name: 'AC',
        description: 'Air conditioning',
        icon: 'air-conditioner'
      },
      {
        id: 3,
        name: 'TV',
        description: 'Television with cable channels',
        icon: 'television'
      },
      {
        id: 4,
        name: 'Breakfast',
        description: 'Complimentary breakfast',
        icon: 'food'
      },
      {
        id: 5,
        name: 'Mini Bar',
        description: 'In-room mini bar',
        icon: 'glass-cocktail'
      },
      {
        id: 6,
        name: 'Safe',
        description: 'In-room safe',
        icon: 'safe'
      },
      {
        id: 7,
        name: 'Balcony',
        description: 'Private balcony',
        icon: 'balcony'
      },
      {
        id: 8,
        name: 'Jacuzzi',
        description: 'In-room jacuzzi',
        icon: 'hot-tub'
      }
    ], { ignoreDuplicates: true });
  },
  
  async down() {
    await Facility.drop();
  }
};