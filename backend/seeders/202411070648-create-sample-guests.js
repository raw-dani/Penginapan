'use strict';
const bcrypt = require('bcrypt');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Create sample guests
    const sampleGuests = [
      {
        full_name: 'John Smith',
        email: 'john.smith@example.com',
        password: await bcrypt.hash('password123', 10),
        phone: '+1234567890',
        date_of_birth: '1990-01-15',
        address: '123 Main Street, New York, NY 10001',
        nationality: 'American',
        id_number: 'US123456789',
        role: 'guest',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        full_name: 'Emma Johnson',
        email: 'emma.johnson@example.com',
        password: await bcrypt.hash('password123', 10),
        phone: '+1234567891',
        date_of_birth: '1985-03-22',
        address: '456 Oak Avenue, Los Angeles, CA 90210',
        nationality: 'American',
        id_number: 'US987654321',
        role: 'guest',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        full_name: 'Carlos Rodriguez',
        email: 'carlos.rodriguez@example.com',
        password: await bcrypt.hash('password123', 10),
        phone: '+1234567892',
        date_of_birth: '1992-07-10',
        address: '789 Pine Street, Miami, FL 33101',
        nationality: 'Spanish',
        id_number: 'ESP123456',
        role: 'guest',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        full_name: 'Anna Mueller',
        email: 'anna.mueller@example.com',
        password: await bcrypt.hash('password123', 10),
        phone: '+1234567893',
        date_of_birth: '1988-12-05',
        address: '321 Elm Drive, Chicago, IL 60601',
        nationality: 'German',
        id_number: 'GER987654',
        role: 'guest',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        full_name: 'Yuki Tanaka',
        email: 'yuki.tanaka@example.com',
        password: await bcrypt.hash('password123', 10),
        phone: '+1234567894',
        date_of_birth: '1994-09-18',
        address: '654 Maple Lane, Seattle, WA 98101',
        nationality: 'Japanese',
        id_number: 'JPN456789',
        role: 'guest',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ];

    return queryInterface.bulkInsert('users', sampleGuests, {});
  },

  down: async (queryInterface, Sequelize) => {
    return queryInterface.bulkDelete('users', {
      email: {
        [Sequelize.Op.in]: [
          'john.smith@example.com',
          'emma.johnson@example.com',
          'carlos.rodriguez@example.com',
          'anna.mueller@example.com',
          'yuki.tanaka@example.com',
        ],
      },
    });
  },
};