'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'position', {
      type: Sequelize.ENUM(
        'owner',
        'general_manager',
        'operations_manager',
        'finance_manager',
        'front_office_manager',
        'housekeeping_manager',
        'maintenance_manager',
        'food_beverage_manager',
        'hr_manager',
        'it_administrator',
        'accountant',
        'receptionist',
        'concierge',
        'housekeeper',
        'maintenance_technician',
        'chef',
        'waiter',
        'bartender',
        'security_guard',
        'bellboy',
        'driver'
      ),
      allowNull: true,
      comment: 'Specific job position/title'
    });

    await queryInterface.addColumn('users', 'department', {
      type: Sequelize.ENUM(
        'management',
        'operations',
        'finance',
        'front_office',
        'housekeeping',
        'maintenance',
        'food_beverage',
        'human_resources',
        'information_technology',
        'security',
        'transportation'
      ),
      allowNull: true,
      comment: 'Department the user belongs to'
    });

    // Add indexes
    await queryInterface.addIndex('users', ['position']);
    await queryInterface.addIndex('users', ['department']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('users', ['position']);
    await queryInterface.removeIndex('users', ['department']);

    await queryInterface.removeColumn('users', 'department');
    await queryInterface.removeColumn('users', 'position');
  }
};