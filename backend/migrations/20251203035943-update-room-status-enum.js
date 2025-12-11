'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // First, update any rooms with 'occupied' or 'cleaning' status to 'available'
    await queryInterface.sequelize.query(`
      UPDATE rooms
      SET status = 'available'
      WHERE status IN ('occupied', 'cleaning')
    `);

    // Then change the enum to only allow 'available' and 'maintenance'
    await queryInterface.changeColumn('rooms', 'status', {
      type: Sequelize.ENUM('available', 'maintenance'),
      defaultValue: 'available',
      allowNull: false
    });
  },

  async down (queryInterface, Sequelize) {
    // Revert the enum back to the original values
    await queryInterface.changeColumn('rooms', 'status', {
      type: Sequelize.ENUM('available', 'occupied', 'maintenance', 'cleaning'),
      defaultValue: 'available',
      allowNull: false
    });
  }
};
