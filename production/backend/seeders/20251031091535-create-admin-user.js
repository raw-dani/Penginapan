'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Create admin user
    await queryInterface.bulkInsert('users', [{
      username: 'admin',
      email: 'admin@penginapan.com',
      password_hash: '$2a$12$ht5JZvjoX/dUMTwLNE5COecynNKpa1tkfUKIzldxdVBGozdsYVGEK', // password: admin123
      full_name: 'Administrator',
      phone: '+6281234567890',
      role: 'admin',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    }], {});

    // Create sample room types
    await queryInterface.bulkInsert('room_types', [
      {
        name: 'Standard',
        description: 'Kamar standar dengan fasilitas dasar',
        base_price: 150000,
        max_occupancy: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Deluxe',
        description: 'Kamar deluxe dengan fasilitas lengkap',
        base_price: 250000,
        max_occupancy: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Family',
        description: 'Kamar keluarga untuk 4 orang',
        base_price: 350000,
        max_occupancy: 4,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});

    // Create sample facilities
    await queryInterface.bulkInsert('room_facilities', [
      {
        name: 'AC',
        description: 'Air conditioning',
        icon: 'ac_unit',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Wi-Fi',
        description: 'Free high-speed internet',
        icon: 'wifi',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'TV',
        description: 'Television with cable channels',
        icon: 'tv',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Breakfast',
        description: 'Complimentary breakfast',
        icon: 'restaurant',
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    // Remove seeded data
    await queryInterface.bulkDelete('room_facilities', null, {});
    await queryInterface.bulkDelete('room_types', null, {});
    await queryInterface.bulkDelete('users', { role: 'admin' }, {});
  }
};
