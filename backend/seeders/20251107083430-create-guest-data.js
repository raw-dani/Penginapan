const bcrypt = require('bcryptjs')

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const { QueryTypes } = require('sequelize')

    // Create guest users only (admin already exists)
    await queryInterface.bulkInsert('users', [{
      username: 'guest_john',
      email: 'john.doe@email.com',
      password_hash: await bcrypt.hash('password123', 10),
      full_name: 'John Doe',
      phone: '081234567891',
      role: 'guest',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    }], {})

    await queryInterface.bulkInsert('users', [{
      username: 'guest_jane',
      email: 'jane.smith@email.com',
      password_hash: await bcrypt.hash('password123', 10),
      full_name: 'Jane Smith',
      phone: '081234567892',
      role: 'guest',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    }], {})

    // Get the created guest IDs
    const johnUser = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE email = 'john.doe@email.com'", 
      { type: QueryTypes.SELECT }
    )
    
    const janeUser = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE email = 'jane.smith@email.com'", 
      { type: QueryTypes.SELECT }
    )

    if (johnUser[0] && janeUser[0]) {
      // Create guest profiles
      await queryInterface.bulkInsert('guest_profiles', [
        {
          user_id: johnUser[0].id,
          date_of_birth: '1990-05-15',
          gender: 'male',
          nationality: 'Indonesian',
          id_type: 'ktp',
          id_number: '1234567890123456',
          address: 'Jl. Sudirman No. 123',
          city: 'Jakarta',
          state: 'DKI Jakarta',
          country: 'Indonesia',
          postal_code: '10110',
          emergency_contact_name: 'Jane Doe',
          emergency_contact_phone: '081234567893',
          emergency_contact_relationship: 'Wife',
          preferred_language: 'id',
          dietary_restrictions: 'No seafood',
          special_requirements: 'High floor room',
          loyalty_tier: 'gold',
          loyalty_points: 500,
          vip_status: false,
          notes: 'Prefers room 501-505, frequent guest',
          profile_photo: null,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          user_id: janeUser[0].id,
          date_of_birth: '1985-08-22',
          gender: 'female',
          nationality: 'Indonesian',
          id_type: 'ktp',
          id_number: '2345678901234567',
          address: 'Jl. Thamrin No. 456',
          city: 'Jakarta',
          state: 'DKI Jakarta',
          country: 'Indonesia',
          postal_code: '10220',
          emergency_contact_name: 'Michael Smith',
          emergency_contact_phone: '081234567894',
          emergency_contact_relationship: 'Husband',
          preferred_language: 'en',
          dietary_restrictions: 'Vegetarian',
          special_requirements: 'Business center access',
          loyalty_tier: 'platinum',
          loyalty_points: 1500,
          vip_status: true,
          notes: 'VIP guest, always requests executive suite, very particular about service',
          profile_photo: null,
          created_at: new Date(),
          updated_at: new Date()
        }
      ], {})

      // Create some sample reservations
      await queryInterface.bulkInsert('reservations', [
        {
          reservation_code: 'RSV001',
          guest_id: johnUser[0].id,
          room_id: 1, // Assuming room 1 exists
          check_in_date: '2025-11-15',
          check_out_date: '2025-11-17',
          number_of_guests: 2,
          status: 'confirmed',
          total_amount: 500000,
          special_requests: 'Late check-in requested',
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          reservation_code: 'RSV002',
          guest_id: janeUser[0].id,
          room_id: 2, // Assuming room 2 exists
          check_in_date: '2025-11-20',
          check_out_date: '2025-11-22',
          number_of_guests: 1,
          status: 'confirmed',
          total_amount: 800000,
          special_requests: 'Executive suite preferred',
          created_at: new Date(),
          updated_at: new Date()
        }
      ], {})
    }

    console.log('Sample guest data created successfully')
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('reservations', null, {})
    await queryInterface.bulkDelete('guest_profiles', null, {})
    await queryInterface.bulkDelete('users', { role: 'guest' }, {})
  }
}