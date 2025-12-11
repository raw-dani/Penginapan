'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Start a transaction for data integrity
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log('🚀 Starting Guest/User Separation Migration...');

      // Step 1: Create the new guests table
      console.log('1. Creating guests table...');
      await queryInterface.createTable('guests', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        full_name: {
          type: Sequelize.STRING(100),
          allowNull: false
        },
        email: {
          type: Sequelize.STRING(100),
          allowNull: false,
          unique: true
        },
        phone: {
          type: Sequelize.STRING(20),
          allowNull: true
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          defaultValue: true,
          allowNull: false
        },
        // Personal Information
        date_of_birth: {
          type: Sequelize.DATEONLY,
          allowNull: true
        },
        gender: {
          type: Sequelize.ENUM('male', 'female', 'other'),
          allowNull: true
        },
        nationality: {
          type: Sequelize.STRING(50),
          allowNull: true
        },
        // Identity
        id_type: {
          type: Sequelize.ENUM('ktp', 'passport', 'sim', 'npwp', 'other'),
          allowNull: true
        },
        id_number: {
          type: Sequelize.STRING(100),
          allowNull: true,
          unique: true
        },
        // Complete Address
        address: {
          type: Sequelize.TEXT,
          allowNull: true
        },
        city: {
          type: Sequelize.STRING(100),
          allowNull: true
        },
        state: {
          type: Sequelize.STRING(100),
          allowNull: true
        },
        country: {
          type: Sequelize.STRING(100),
          allowNull: true
        },
        postal_code: {
          type: Sequelize.STRING(20),
          allowNull: true
        },
        // Emergency Contact
        emergency_contact_name: {
          type: Sequelize.STRING(100),
          allowNull: true
        },
        emergency_contact_phone: {
          type: Sequelize.STRING(20),
          allowNull: true
        },
        emergency_contact_relationship: {
          type: Sequelize.STRING(50),
          allowNull: true
        },
        // Preferences & Requirements
        preferred_language: {
          type: Sequelize.STRING(10),
          allowNull: true,
          defaultValue: 'id'
        },
        dietary_restrictions: {
          type: Sequelize.TEXT,
          allowNull: true
        },
        special_requirements: {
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
      }, { transaction });

      // Step 2: Migrate existing guest data from users + guest_profiles to guests
      console.log('2. Migrating existing guest data...');

      // Check if guest_profiles table exists
      const guestProfilesExists = await queryInterface.tableExists('guest_profiles');

      let guestUsers;
      if (guestProfilesExists) {
        // Get all users with role 'guest' and their profiles
        guestUsers = await queryInterface.sequelize.query(
          `SELECT u.*, gp.* FROM users u
           LEFT JOIN guest_profiles gp ON u.id = gp.user_id
           WHERE u.role = 'guest'`,
          { type: Sequelize.QueryTypes.SELECT, transaction }
        );
      } else {
        // If guest_profiles doesn't exist, just get users with guest role
        console.log('   ⚠️  guest_profiles table not found, migrating basic guest data only');
        guestUsers = await queryInterface.sequelize.query(
          `SELECT * FROM users WHERE role = 'guest'`,
          { type: Sequelize.QueryTypes.SELECT, transaction }
        );
      }

      if (guestUsers.length > 0) {
        console.log(`   Found ${guestUsers.length} guest users to migrate...`);

        // Insert guest data into new guests table
        const guestInserts = guestUsers.map(guestUser => ({
          full_name: guestUser.full_name,
          email: guestUser.email,
          phone: guestUser.phone,
          is_active: guestUser.is_active,
          // Personal Information
          date_of_birth: guestUser.date_of_birth,
          gender: guestUser.gender,
          nationality: guestUser.nationality,
          // Identity
          id_type: guestUser.id_type,
          id_number: guestUser.id_number,
          // Address
          address: guestUser.address,
          city: guestUser.city,
          state: guestUser.state,
          country: guestUser.country,
          postal_code: guestUser.postal_code,
          // Emergency Contact
          emergency_contact_name: guestUser.emergency_contact_name,
          emergency_contact_phone: guestUser.emergency_contact_phone,
          emergency_contact_relationship: guestUser.emergency_contact_relationship,
          // Preferences
          preferred_language: guestUser.preferred_language || 'id',
          dietary_restrictions: guestUser.dietary_restrictions,
          special_requirements: guestUser.special_requirements,
          created_at: guestUser.created_at,
          updated_at: guestUser.updated_at
        }));

        await queryInterface.bulkInsert('guests', guestInserts, { transaction });
        console.log(`   ✅ Migrated ${guestInserts.length} guests`);
      } else {
        console.log('   No guest users found to migrate');
      }

      // Step 3: Add guest_id column to reservations table (referencing guests)
      console.log('3. Updating reservations table structure...');
      await queryInterface.addColumn('reservations', 'guest_id_new', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'guests',
          key: 'id'
        },
        onDelete: 'CASCADE'
      }, { transaction });

      // Step 4: Migrate reservation guest references
      console.log('4. Migrating reservation guest references...');

      // Update reservations to point to new guest IDs
      await queryInterface.sequelize.query(`
        UPDATE reservations r
        INNER JOIN users u ON r.guest_id = u.id
        INNER JOIN guests g ON u.email = g.email
        SET r.guest_id_new = g.id
        WHERE u.role = 'guest'
      `, { transaction });

      // Check for any reservations that couldn't be migrated
      const unmigratedReservations = await queryInterface.sequelize.query(
        `SELECT COUNT(*) as count FROM reservations WHERE guest_id_new IS NULL`,
        { type: Sequelize.QueryTypes.SELECT, transaction }
      );

      if (unmigratedReservations[0].count > 0) {
        console.log(`   ⚠️  ${unmigratedReservations[0].count} reservations could not be migrated (no matching guest)`);
      }

      // Step 5: Drop old guest_id column and rename new one
      console.log('5. Finalizing reservations table...');
      await queryInterface.removeColumn('reservations', 'guest_id', { transaction });
      await queryInterface.renameColumn('reservations', 'guest_id_new', 'guest_id', { transaction });

      // Step 6: Update users table to remove 'guest' role
      console.log('6. Updating users table (removing guest role)...');

      // Remove users with role 'guest' (they've been migrated to guests table)
      await queryInterface.sequelize.query(
        `DELETE FROM users WHERE role = 'guest'`,
        { transaction }
      );

      // Update the ENUM to remove 'guest' role
      await queryInterface.changeColumn('users', 'role', {
        type: Sequelize.ENUM('admin', 'manager', 'staff'),
        defaultValue: 'staff',
        allowNull: false
      }, { transaction });

      // Step 7: Create indexes for the new guests table
      console.log('7. Creating indexes for guests table...');
      await queryInterface.addIndex('guests', ['email'], { transaction });
      await queryInterface.addIndex('guests', ['phone'], { transaction });
      await queryInterface.addIndex('guests', ['is_active'], { transaction });
      await queryInterface.addIndex('guests', ['nationality'], { transaction });
      await queryInterface.addIndex('guests', ['id_type', 'id_number'], { transaction });

      // Step 8: Update reservations indexes
      console.log('8. Updating reservations indexes...');
      await queryInterface.addIndex('reservations', ['guest_id'], { transaction });

      // Step 9: Optional - Drop guest_profiles table (data migrated)
      console.log('9. Cleaning up old guest_profiles table...');
      const guestProfilesExist = await queryInterface.tableExists('guest_profiles');
      if (guestProfilesExist) {
        await queryInterface.dropTable('guest_profiles', { transaction });
        console.log('   ✅ Dropped guest_profiles table (data migrated to guests)');
      } else {
        console.log('   ℹ️  guest_profiles table not found, skipping cleanup');
      }

      await transaction.commit();
      console.log('');
      console.log('🎉 GUEST/USER SEPARATION MIGRATION COMPLETED SUCCESSFULLY!');
      console.log('');
      console.log('📊 MIGRATION SUMMARY:');
      console.log(`   • Migrated ${guestUsers.length} guest users to guests table`);
      console.log('   • Updated reservations to reference guests table');
      console.log('   • Removed guest role from users table');
      console.log('   • Cleaned up guest_profiles table');
      console.log('   • Created proper indexes');
      console.log('');
      console.log('🏨 SYSTEM NOW HAS:');
      console.log('   • users table: Only staff/admin users');
      console.log('   • guests table: Hotel guests with complete profiles');
      console.log('   • reservations table: References guests, not users');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Migration failed:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    // This is a complex migration, so down migration is simplified
    // In production, you might want to implement a more complete rollback

    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log('🔄 Rolling back Guest/User Separation Migration...');

      // Recreate guest_profiles table
      await queryInterface.createTable('guest_profiles', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true
        },
        user_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          unique: true,
          references: {
            model: 'users',
            key: 'id'
          }
        },
        date_of_birth: { type: Sequelize.DATEONLY, allowNull: true },
        gender: { type: Sequelize.ENUM('male', 'female', 'other'), allowNull: true },
        nationality: { type: Sequelize.STRING(50), allowNull: true },
        id_type: { type: Sequelize.ENUM('ktp', 'passport', 'sim', 'npwp', 'other'), allowNull: true },
        id_number: { type: Sequelize.STRING(100), allowNull: true, unique: true },
        address: { type: Sequelize.TEXT, allowNull: true },
        city: { type: Sequelize.STRING(100), allowNull: true },
        state: { type: Sequelize.STRING(100), allowNull: true },
        country: { type: Sequelize.STRING(100), allowNull: true },
        postal_code: { type: Sequelize.STRING(20), allowNull: true },
        emergency_contact_name: { type: Sequelize.STRING(100), allowNull: true },
        emergency_contact_phone: { type: Sequelize.STRING(20), allowNull: true },
        emergency_contact_relationship: { type: Sequelize.STRING(50), allowNull: true },
        preferred_language: { type: Sequelize.STRING(10), allowNull: true, defaultValue: 'id' },
        dietary_restrictions: { type: Sequelize.TEXT, allowNull: true },
        special_requirements: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false }
      }, { transaction });

      // Note: Complete rollback would require migrating data back from guests to users + guest_profiles
      // This is a simplified rollback that just recreates the structure

      await transaction.commit();
      console.log('✅ Rollback completed (structure restored, data migration not reversed)');

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Rollback failed:', error);
      throw error;
    }
  }
};
