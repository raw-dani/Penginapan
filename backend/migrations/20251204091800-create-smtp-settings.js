'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('smtp_settings', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      smtp_host: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      smtp_port: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 587
      },
      smtp_user: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      smtp_pass: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      smtp_from: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      smtp_from_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
        defaultValue: 'Hotel Management System'
      },
      encryption: {
        type: Sequelize.ENUM('none', 'ssl', 'tls'),
        allowNull: false,
        defaultValue: 'tls'
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      test_email: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      last_test_date: {
        type: Sequelize.DATE,
        allowNull: true
      },
      test_status: {
        type: Sequelize.ENUM('pending', 'success', 'failed'),
        allowNull: true
      },
      test_message: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Add indexes
    await queryInterface.addIndex('smtp_settings', ['is_active']);
    await queryInterface.addIndex('smtp_settings', ['smtp_user']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('smtp_settings');
  }
};