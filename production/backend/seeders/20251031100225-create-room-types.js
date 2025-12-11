'use strict'

const { RoomType } = require('../models')

module.exports = {
  async up(queryInterface, Sequelize) {
    await RoomType.bulkCreate([
      {
        name: 'Standard',
        description: 'Standard room with basic amenities',
        base_price: 150000,
        max_occupancy: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Deluxe',
        description: 'Deluxe room with premium amenities',
        base_price: 250000,
        max_occupancy: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Family',
        description: 'Family room suitable for up to 4 people',
        base_price: 350000,
        max_occupancy: 4,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Suite',
        description: 'Luxury suite with separate living area',
        base_price: 500000,
        max_occupancy: 2,
        created_at: new Date(),
        updated_at: new Date()
      }
    ])
  },

  async down(queryInterface, Sequelize) {
    await RoomType.destroy({ where: {} })
  }
}
