#!/usr/bin/env node

/**
 * Database Migration Script for Hotel Management System
 *
 * This script runs all necessary migrations to update the database structure
 * to match the current application models and features.
 *
 * Run this script to:
 * 1. Migrate guest data from users table to separate guests table
 * 2. Update reservations to reference guests instead of users
 * 3. Rename room_facilities table to facilities
 * 4. Clean up old data structures
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🏨 HOTEL MANAGEMENT SYSTEM - DATABASE MIGRATION');
console.log('================================================\n');

// Check if we're in the backend directory
const backendDir = path.join(__dirname);
process.chdir(backendDir);

console.log('📍 Working directory:', process.cwd());
console.log('🔧 Running database migrations...\n');

try {
  // Run all pending migrations
  console.log('1. Running Sequelize migrations...');
  execSync('npx sequelize-cli db:migrate', {
    stdio: 'inherit',
    cwd: backendDir
  });

  console.log('\n✅ All migrations completed successfully!');
  console.log('\n📊 DATABASE STRUCTURE UPDATED:');
  console.log('   • Users table: Only staff/admin users (admin, manager, staff roles)');
  console.log('   • Guests table: Hotel guests with complete profile data');
  console.log('   • Facilities table: Room facilities (renamed from room_facilities)');
  console.log('   • Reservations: Now reference guests table');
  console.log('   • Room facility assignments: Updated foreign keys');

  console.log('\n🎯 MIGRATION RESULTS:');
  console.log('   • Guest data migrated from users + guest_profiles to guests table');
  console.log('   • Reservation references updated to point to guests');
  console.log('   • User table cleaned (guest role removed)');
  console.log('   • Facilities table renamed and updated');

  console.log('\n🚀 SYSTEM READY!');
  console.log('   Your database is now up-to-date with the application.');

} catch (error) {
  console.error('\n❌ Migration failed!');
  console.error('Error:', error.message);
  console.error('\n🔧 Troubleshooting:');
  console.error('   1. Make sure your database is running');
  console.error('   2. Check your database configuration in config/database.js');
  console.error('   3. Ensure you have proper database permissions');
  console.error('   4. Check the migration files for any syntax errors');

  process.exit(1);
}