const { Room, RoomType, Facility, Guest, Reservation, Payment } = require('../models');
const { Op } = require('sequelize');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Only run this seeder if in demo mode
    if (process.env.APP_MODE !== 'demo') {
      console.log('Skipping demo data seeder - not in demo mode');
      return;
    }

    console.log('Running demo data seeder...');

    // Check if data already exists
    const roomCount = await Room.count();
    if (roomCount > 0) {
      console.log('Demo data already exists, skipping seeder');
      return;
    }

    // 1. Create Room Types
    const roomTypes = await RoomType.bulkCreate([
      {
        name: 'Standard',
        base_price: 500000,
        description: 'Kamar standar dengan fasilitas dasar',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Deluxe',
        base_price: 800000,
        description: 'Kamar deluxe dengan fasilitas premium',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Suite',
        base_price: 1200000,
        description: 'Kamar suite dengan fasilitas mewah',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    // 2. Create Facilities
    const facilities = await Facility.bulkCreate([
      { name: 'WiFi', description: 'Internet gratis', created_at: new Date(), updated_at: new Date() },
      { name: 'AC', description: 'Pendingin udara', created_at: new Date(), updated_at: new Date() },
      { name: 'TV', description: 'Televisi LED', created_at: new Date(), updated_at: new Date() },
      { name: 'Mini Bar', description: 'Mini bar', created_at: new Date(), updated_at: new Date() },
      { name: 'Breakfast', description: 'Sarapan gratis', created_at: new Date(), updated_at: new Date() }
    ]);

    // 3. Create Rooms with facilities
    const rooms = [];
    const roomFacilities = [];

    for (let i = 1; i <= 10; i++) {
      const floor = Math.floor((i - 1) / 5) + 1;
      const roomTypeId = i <= 5 ? 1 : (i <= 8 ? 2 : 3);

      const room = await Room.create({
        room_number: `${floor}0${i % 5 === 0 ? 5 : i % 5}`,
        room_type_id: roomTypeId,
        floor: floor,
        status: 'available',
        created_at: new Date(),
        updated_at: new Date()
      });

      // Add facilities based on room type
      if (roomTypeId === 1) { // Standard
        roomFacilities.push(
          { room_id: room.id, facility_id: 1 }, // WiFi
          { room_id: room.id, facility_id: 2 }, // AC
          { room_id: room.id, facility_id: 3 }  // TV
        );
      } else if (roomTypeId === 2) { // Deluxe
        roomFacilities.push(
          { room_id: room.id, facility_id: 1 }, // WiFi
          { room_id: room.id, facility_id: 2 }, // AC
          { room_id: room.id, facility_id: 3 }, // TV
          { room_id: room.id, facility_id: 4 }  // Mini Bar
        );
      } else { // Suite
        roomFacilities.push(
          { room_id: room.id, facility_id: 1 }, // WiFi
          { room_id: room.id, facility_id: 2 }, // AC
          { room_id: room.id, facility_id: 3 }, // TV
          { room_id: room.id, facility_id: 4 }, // Mini Bar
          { room_id: room.id, facility_id: 5 }  // Breakfast
        );
      }
    }

    // Insert room facilities
    await queryInterface.bulkInsert('room_facility_assignments', roomFacilities);

    // 4. Create Sample Guests
    const guests = await Guest.bulkCreate([
      {
        full_name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '081234567890',
        address: 'Jl. Sudirman No. 1, Jakarta',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        full_name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '081234567891',
        address: 'Jl. Thamrin No. 2, Jakarta',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        full_name: 'Robert Johnson',
        email: 'robert.j@example.com',
        phone: '081234567892',
        address: 'Jl. Gatot Subroto No. 3, Jakarta',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]);

    // 5. Create Sample Reservations
    const today = new Date();
    const reservations = [];

    for (let i = 0; i < 5; i++) {
      const checkInDate = new Date(today);
      checkInDate.setDate(today.getDate() + i);

      const checkOutDate = new Date(checkInDate);
      checkOutDate.setDate(checkInDate.getDate() + 2);

      const roomId = i + 1; // Use first 5 rooms
      const guestId = i % 3 + 1; // Rotate through guests

      const reservation = await Reservation.create({
        reservation_code: `RES-${1000 + i}`,
        guest_id: guestId,
        room_id: roomId,
        check_in_date: checkInDate,
        check_out_date: checkOutDate,
        total_amount: i < 2 ? 500000 : (i < 4 ? 800000 : 1200000),
        status: i % 2 === 0 ? 'confirmed' : 'checked_in',
        created_at: new Date(),
        updated_at: new Date()
      });

      // Update room status to occupied
      await Room.update(
        { status: 'occupied' },
        { where: { id: roomId } }
      );

      // Create payment for some reservations
      if (i % 2 === 0) {
        await Payment.create({
          reservation_id: reservation.id,
          amount: reservation.total_amount,
          payment_method: 'transfer',
          payment_status: 'paid',
          payment_date: new Date(),
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    }

    console.log('Demo data seeder completed successfully!');
    console.log('- Created 3 room types');
    console.log('- Created 5 facilities');
    console.log('- Created 10 rooms with facilities');
    console.log('- Created 3 sample guests');
    console.log('- Created 5 sample reservations');
    console.log('- Created payments for some reservations');
  },

  down: async (queryInterface, Sequelize) => {
    // Only run this if in demo mode
    if (process.env.APP_MODE !== 'demo') {
      console.log('Skipping demo data cleanup - not in demo mode');
      return;
    }

    console.log('Cleaning up demo data...');

    // Delete all demo data
    await queryInterface.bulkDelete('payments', {});
    await queryInterface.bulkDelete('reservations', {});
    await queryInterface.bulkDelete('guests', {});
    await queryInterface.bulkDelete('room_facility_assignments', {});
    await queryInterface.bulkDelete('rooms', {});
    await queryInterface.bulkDelete('facilities', {});
    await queryInterface.bulkDelete('room_types', {});

    console.log('Demo data cleanup completed!');
  }
};
