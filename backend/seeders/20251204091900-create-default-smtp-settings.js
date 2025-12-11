'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const { SmtpSetting } = require('../models');

    // Create default SMTP settings (disabled by default for security)
    await SmtpSetting.create({
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_user: 'your_email@gmail.com',
      smtp_pass: 'your_app_password',
      smtp_from: 'your_email@gmail.com',
      smtp_from_name: 'Hotel Management System',
      encryption: 'tls',
      is_active: false, // Disabled by default for security
      test_email: null,
      last_test_date: null,
      test_status: null,
      test_message: 'SMTP not configured yet'
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('smtp_settings', null, {});
  }
};