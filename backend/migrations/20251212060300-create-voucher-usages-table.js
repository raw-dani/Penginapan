'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('voucher_usages', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      voucher_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'vouchers',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      reservation_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Reservations',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      discount_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      applied_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    })

    // Add indexes
    await queryInterface.addIndex('voucher_usages', ['voucher_id', 'reservation_id'], { unique: true })
    await queryInterface.addIndex('voucher_usages', ['reservation_id'])
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('voucher_usages')
  }
}