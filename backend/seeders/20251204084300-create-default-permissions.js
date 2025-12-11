'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const { Permission, RolePermission } = require('../models');

    // Define default permissions
    const permissions = [
      // Dashboard
      { name: 'dashboard.view', display_name: 'View Dashboard', module: 'dashboard', action: 'view', description: 'Access to main dashboard' },

      // Rooms
      { name: 'rooms.view', display_name: 'View Rooms', module: 'rooms', action: 'view', description: 'View room listings and details' },
      { name: 'rooms.create', display_name: 'Create Rooms', module: 'rooms', action: 'create', description: 'Add new rooms' },
      { name: 'rooms.edit', display_name: 'Edit Rooms', module: 'rooms', action: 'edit', description: 'Modify room information' },
      { name: 'rooms.delete', display_name: 'Delete Rooms', module: 'rooms', action: 'delete', description: 'Remove rooms' },
      { name: 'rooms.manage', display_name: 'Manage Rooms', module: 'rooms', action: 'manage', description: 'Full room management access' },

      // Reservations
      { name: 'reservations.view', display_name: 'View Reservations', module: 'reservations', action: 'view', description: 'View reservation listings and details' },
      { name: 'reservations.create', display_name: 'Create Reservations', module: 'reservations', action: 'create', description: 'Create new reservations' },
      { name: 'reservations.edit', display_name: 'Edit Reservations', module: 'reservations', action: 'edit', description: 'Modify reservation details' },
      { name: 'reservations.delete', display_name: 'Cancel Reservations', module: 'reservations', action: 'delete', description: 'Cancel reservations' },
      { name: 'reservations.manage', display_name: 'Manage Reservations', module: 'reservations', action: 'manage', description: 'Full reservation management' },

      // Payments
      { name: 'payments.view', display_name: 'View Payments', module: 'payments', action: 'view', description: 'View payment records' },
      { name: 'payments.create', display_name: 'Process Payments', module: 'payments', action: 'create', description: 'Process new payments' },
      { name: 'payments.edit', display_name: 'Edit Payments', module: 'payments', action: 'edit', description: 'Modify payment details' },
      { name: 'payments.approve', display_name: 'Approve Payments', module: 'payments', action: 'approve', description: 'Approve bank transfer payments' },
      { name: 'payments.manage', display_name: 'Manage Payments', module: 'payments', action: 'manage', description: 'Full payment management' },

      // Bank Accounts
      { name: 'bank_accounts.view', display_name: 'View Bank Accounts', module: 'bank_accounts', action: 'view', description: 'View bank account information' },
      { name: 'bank_accounts.manage', display_name: 'Manage Bank Accounts', module: 'bank_accounts', action: 'manage', description: 'Manage bank account settings' },

      // Refunds
      { name: 'refunds.view', display_name: 'View Refunds', module: 'refunds', action: 'view', description: 'View refund requests' },
      { name: 'refunds.manage', display_name: 'Manage Refunds', module: 'refunds', action: 'manage', description: 'Process refund requests' },

      // Guests
      { name: 'guests.view', display_name: 'View Guests', module: 'guests', action: 'view', description: 'View guest information' },
      { name: 'guests.create', display_name: 'Create Guests', module: 'guests', action: 'create', description: 'Add new guest records' },
      { name: 'guests.edit', display_name: 'Edit Guests', module: 'guests', action: 'edit', description: 'Modify guest information' },
      { name: 'guests.manage', display_name: 'Manage Guests', module: 'guests', action: 'manage', description: 'Full guest management' },

      // Reports
      { name: 'reports.view', display_name: 'View Reports', module: 'reports', action: 'view', description: 'Access to reports and analytics' },
      { name: 'reports.export', display_name: 'Export Reports', module: 'reports', action: 'export', description: 'Export report data' },

      // User Management
      { name: 'user_management.view', display_name: 'View Users', module: 'user_management', action: 'view', description: 'View user accounts' },
      { name: 'user_management.create', display_name: 'Create Users', module: 'user_management', action: 'create', description: 'Create new user accounts' },
      { name: 'user_management.edit', display_name: 'Edit Users', module: 'user_management', action: 'edit', description: 'Modify user accounts' },
      { name: 'user_management.delete', display_name: 'Delete Users', module: 'user_management', action: 'delete', description: 'Remove user accounts' },
      { name: 'user_management.manage', display_name: 'Manage Users', module: 'user_management', action: 'manage', description: 'Full user management' },

      // Settings
      { name: 'settings.view', display_name: 'View Settings', module: 'settings', action: 'view', description: 'Access to system settings' },
      { name: 'settings.manage', display_name: 'Manage Settings', module: 'settings', action: 'manage', description: 'Modify system settings' },

      // System
      { name: 'system.admin', display_name: 'System Administration', module: 'system', action: 'manage', description: 'Full system administration access' }
    ];

    // Insert permissions
    const createdPermissions = await Permission.bulkCreate(permissions, { returning: true });

    // Define role permissions with comprehensive defaults
    const rolePermissions = [
      // ===== ADMINISTRATOR ROLE =====
      // Full access to all system features
      ...createdPermissions
        .filter(perm => perm.module === 'dashboard')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'rooms')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'reservations')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'payments')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'bank_accounts')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'refunds')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'guests')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'reports')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'user_management')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'settings')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      ...createdPermissions
        .filter(perm => perm.module === 'system')
        .map(perm => ({ role: 'admin', permission_id: perm.id })),

      // ===== MANAGER ROLE =====
      // Operational management with limited administrative access
      ...createdPermissions
        .filter(perm => perm.name === 'dashboard.view')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Full room management
      ...createdPermissions
        .filter(perm => perm.module === 'rooms')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Full reservation management
      ...createdPermissions
        .filter(perm => perm.module === 'reservations')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Full payment management including approvals
      ...createdPermissions
        .filter(perm => perm.module === 'payments')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Bank account viewing and management
      ...createdPermissions
        .filter(perm => perm.module === 'bank_accounts')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Refund processing
      ...createdPermissions
        .filter(perm => perm.module === 'refunds')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Full guest management
      ...createdPermissions
        .filter(perm => perm.module === 'guests')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Report access and export
      ...createdPermissions
        .filter(perm => perm.module === 'reports')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // Settings viewing (but not management)
      ...createdPermissions
        .filter(perm => perm.name === 'settings.view')
        .map(perm => ({ role: 'manager', permission_id: perm.id })),

      // ===== STAFF ROLE =====
      // Front-line operations with limited permissions
      ...createdPermissions
        .filter(perm => perm.name === 'dashboard.view')
        .map(perm => ({ role: 'staff', permission_id: perm.id })),

      // Room viewing only
      ...createdPermissions
        .filter(perm => perm.name === 'rooms.view')
        .map(perm => ({ role: 'staff', permission_id: perm.id })),

      // Reservation viewing, creation, and editing
      ...createdPermissions
        .filter(perm => ['reservations.view', 'reservations.create', 'reservations.edit'].includes(perm.name))
        .map(perm => ({ role: 'staff', permission_id: perm.id })),

      // Payment viewing and processing
      ...createdPermissions
        .filter(perm => ['payments.view', 'payments.create'].includes(perm.name))
        .map(perm => ({ role: 'staff', permission_id: perm.id })),

      // Guest viewing, creation, and editing
      ...createdPermissions
        .filter(perm => ['guests.view', 'guests.create', 'guests.edit'].includes(perm.name))
        .map(perm => ({ role: 'staff', permission_id: perm.id }))
    ];

    // Insert role permissions
    await RolePermission.bulkCreate(rolePermissions);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('role_permissions', null, {});
    await queryInterface.bulkDelete('permissions', null, {});
  }
};