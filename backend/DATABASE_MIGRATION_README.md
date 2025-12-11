# 🗄️ Database Migration Guide

## Overview

This guide explains how to update your existing database structure to match the current application models and features. The system has been updated to separate guest data from staff/admin user data for better organization and security.

## What Changed

### Before Migration
- **Users table**: Mixed staff/admin users and hotel guests (role: 'guest')
- **Guest Profiles table**: Additional profile data for guests
- **Reservations table**: Referenced users table for guest information
- **Room Facilities table**: Facilities data

### After Migration
- **Users table**: Only staff/admin users (admin, manager, staff roles)
- **Guests table**: Dedicated table for hotel guests with complete profile data
- **Reservations table**: References guests table for guest information
- **Facilities table**: Renamed from room_facilities for consistency

## Migration Steps

### 1. Backup Your Database (IMPORTANT!)

```bash
# Create a backup before running migrations
mysqldump -u [username] -p [database_name] > backup_before_migration.sql
# OR for SQLite:
cp database.sqlite database_backup.sqlite
```

### 2. Run the Migration Script

Navigate to the backend directory and run:

```bash
cd backend
node migrate-database.js
```

Or run migrations manually:

```bash
# Run all pending migrations
npx sequelize-cli db:migrate

# Check migration status
npx sequelize-cli db:migrate:status
```

### 3. Verify Migration Success

After migration, check that:

```bash
# Check table structures
mysql -u [username] -p [database_name] -e "SHOW TABLES;"
mysql -u [username] -p [database_name] -e "DESCRIBE users;"
mysql -u [username] -p [database_name] -e "DESCRIBE guests;"
mysql -u [username] -p [database_name] -e "DESCRIBE reservations;"
mysql -u [username] -p [database_name] -e "DESCRIBE facilities;"
```

## Migration Details

### Migration Files Created

1. **`20251113030542-migrate-guest-separation.js`**
   - Creates `guests` table with complete profile fields
   - Migrates existing guest data from `users` + `guest_profiles` to `guests`
   - Updates `reservations` table to reference `guests` instead of `users`
   - Removes 'guest' role from `users` table
   - Drops `guest_profiles` table (data migrated)

2. **`20251113030656-create-facilities-table.js`**
   - Renames `room_facilities` table to `facilities`
   - Updates foreign key references in `room_facility_assignments`

### Data Migration Process

1. **Guest Data Migration**:
   - Identifies all users with `role = 'guest'`
   - Combines user data with guest profile data
   - Creates new records in `guests` table
   - Updates reservation references

2. **User Table Cleanup**:
   - Removes users with guest role
   - Updates ENUM to only include staff roles

3. **Table Structure Updates**:
   - Reservations now reference `guests.id` instead of `users.id`
   - Facilities table renamed for consistency

## Troubleshooting

### Migration Fails

**Error**: `Table 'guests' already exists`
- **Solution**: Check if migration was partially run. Use `db:migrate:undo` to rollback

**Error**: `Foreign key constraint fails`
- **Solution**: Ensure all data dependencies are satisfied before migration

**Error**: `Duplicate entry for key 'email'`
- **Solution**: Check for duplicate emails in guest data before migration

### Rollback Migration

If you need to rollback:

```bash
# Rollback last migration
npx sequelize-cli db:migrate:undo

# Rollback specific migration
npx sequelize-cli db:migrate:undo --name migrate-guest-separation

# Rollback all migrations
npx sequelize-cli db:migrate:undo:all
```

### Manual Data Verification

After migration, verify data integrity:

```sql
-- Check user count (should only have staff/admin)
SELECT role, COUNT(*) FROM users GROUP BY role;

-- Check guest count
SELECT COUNT(*) FROM guests;

-- Check reservations have valid guest references
SELECT COUNT(*) FROM reservations r
LEFT JOIN guests g ON r.guest_id = g.id
WHERE g.id IS NULL;

-- Check facilities table exists
SELECT COUNT(*) FROM facilities;
```

## Post-Migration Steps

1. **Update Application**:
   - Ensure all model imports are correct
   - Update any hardcoded table references
   - Test all CRUD operations

2. **Update API Documentation**:
   - `/api/users` now only returns staff/admin users
   - `/api/guests` returns hotel guest data
   - Update API documentation accordingly

3. **Test Application Features**:
   - Guest management functionality
   - Reservation creation/editing
   - User authentication (staff only)
   - Room facility assignments

## Support

If you encounter issues during migration:

1. Check the migration logs for specific error messages
2. Verify your database configuration
3. Ensure you have proper database permissions
4. Check that all required Node.js dependencies are installed

## Migration Checklist

- [ ] Database backup created
- [ ] Migration script run successfully
- [ ] Table structures verified
- [ ] Data integrity checked
- [ ] Application tested with new structure
- [ ] API endpoints working correctly
- [ ] User authentication still works
- [ ] Guest management features functional