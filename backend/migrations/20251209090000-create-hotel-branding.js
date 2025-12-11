'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('hotel_branding', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      hotel_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      logo_url: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'URL to hotel logo image (PNG/SVG)'
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      phone: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      website: {
        type: Sequelize.STRING(500),
        allowNull: true
      },
      tagline: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Hotel tagline/slogan'
      },
      instagram: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Instagram handle or URL'
      },
      facebook: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Facebook page URL'
      },
      tiktok: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'TikTok handle or URL'
      },
      footer_text: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: 'Powered by Hotel Management System',
        comment: 'Footer text for invoices and documents'
      },
      copyright_text: {
        type: Sequelize.STRING(500),
        allowNull: true,
        defaultValue: '© 2025 Hotel Management System. All rights reserved.',
        comment: 'Copyright notice'
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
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
    await queryInterface.addIndex('hotel_branding', ['is_active']);
    await queryInterface.addIndex('hotel_branding', ['hotel_name']);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('hotel_branding');
  }
};