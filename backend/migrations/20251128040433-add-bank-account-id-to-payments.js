'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('payments', 'bank_account_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'bank_accounts',
        key: 'id'
      },
      comment: 'Selected bank account for bank transfer or QRIS payments'
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('payments', 'bank_account_id');
  }
};
