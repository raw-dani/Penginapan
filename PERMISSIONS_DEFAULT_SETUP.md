# Default Permission Setup Guide

This document outlines the default permissions assigned to each user role in the Penginapan Management System. These permissions can be customized through the Permission Management interface according to your business needs.

## Role Overview

### 1. Administrator (admin)
**Full System Access** - Complete control over all system features and settings.

#### Default Permissions:
- **Dashboard**: Full access
- **Rooms**: Complete room management (view, create, edit, delete, manage)
- **Reservations**: Complete reservation management (view, create, edit, delete, manage)
- **Payments**: Full payment management including approvals (view, create, edit, approve, manage)
- **Bank Accounts**: Complete bank account management (view, manage)
- **Refunds**: Full refund processing (view, manage)
- **Guests**: Complete guest management (view, create, edit, manage)
- **Reports**: Full report access and export (view, export)
- **User Management**: Complete user administration (view, create, edit, delete, manage)
- **Settings**: Full system settings access (view, manage)
- **System**: Full system administration access

**Total Permissions**: 34 (All available permissions)

### 2. Manager (manager)
**Operational Management** - Day-to-day operations with limited administrative access.

#### Default Permissions:
- **Dashboard**: View access
- **Rooms**: Complete room management (view, create, edit, delete, manage)
- **Reservations**: Complete reservation management (view, create, edit, delete, manage)
- **Payments**: Full payment management including approvals (view, create, edit, approve, manage)
- **Bank Accounts**: Complete bank account management (view, manage)
- **Refunds**: Full refund processing (view, manage)
- **Guests**: Complete guest management (view, create, edit, manage)
- **Reports**: Full report access and export (view, export)
- **Settings**: View-only access (cannot modify settings)

**Total Permissions**: 26
**Excluded**: User management and system administration

### 3. Staff (staff)
**Front-line Operations** - Basic operational tasks for daily hotel operations.

#### Default Permissions:
- **Dashboard**: View access
- **Rooms**: View-only access
- **Reservations**: Operational access (view, create, edit)
- **Payments**: Basic payment processing (view, create)
- **Guests**: Operational access (view, create, edit)

**Total Permissions**: 10
**Focus**: Customer-facing operations and basic data entry

## Permission Categories

### Dashboard
- `dashboard.view`: Access to main dashboard and overview statistics

### Rooms Management
- `rooms.view`: View room listings and availability
- `rooms.create`: Add new rooms to the system
- `rooms.edit`: Modify room information and settings
- `rooms.delete`: Remove rooms from the system
- `rooms.manage`: Comprehensive room management access

### Reservations Management
- `reservations.view`: View reservation listings and details
- `reservations.create`: Create new reservations
- `reservations.edit`: Modify existing reservation details
- `reservations.delete`: Cancel reservations
- `reservations.manage`: Full reservation lifecycle management

### Payments Management
- `payments.view`: View payment records and history
- `payments.create`: Process new payments
- `payments.edit`: Modify payment details
- `payments.approve`: Approve bank transfer and QRIS payments
- `payments.manage`: Complete payment system management

### Bank Accounts
- `bank_accounts.view`: View bank account information
- `bank_accounts.manage`: Configure and manage bank accounts

### Refunds Management
- `refunds.view`: View refund requests
- `refunds.manage`: Process and manage refund requests

### Guest Management
- `guests.view`: View guest information and profiles
- `guests.create`: Add new guest records
- `guests.edit`: Modify guest information
- `guests.manage`: Complete guest database management

### Reports & Analytics
- `reports.view`: Access to reports and analytics
- `reports.export`: Export report data to various formats

### User Management
- `user_management.view`: View user accounts and roles
- `user_management.create`: Create new user accounts
- `user_management.edit`: Modify user account information
- `user_management.delete`: Remove user accounts
- `user_management.manage`: Complete user administration

### Settings Management
- `settings.view`: View system settings and configuration
- `settings.manage`: Modify system settings and configuration

### System Administration
- `system.admin`: Full system administration and maintenance access

## Customization Guidelines

### When to Modify Default Permissions

1. **Business Requirements**: Adjust permissions based on your hotel's operational structure
2. **Security Policies**: Implement principle of least privilege
3. **Role Separation**: Ensure clear separation between different operational roles
4. **Compliance**: Meet regulatory requirements for data access

### Best Practices

1. **Start Conservative**: Begin with minimal permissions and add as needed
2. **Regular Review**: Periodically review and update role permissions
3. **Audit Trail**: Maintain records of permission changes
4. **Training**: Ensure staff understand their access levels

### Common Customizations

#### For Large Hotels:
- Create specialized roles (e.g., Front Desk, Housekeeping, Maintenance)
- Separate financial roles (e.g., Finance Manager, Accounts Payable)
- Implement department-specific permissions

#### For Small Hotels:
- Combine roles (e.g., Manager handles both operations and basic admin)
- Simplify permissions structure
- Focus on essential operational permissions

#### For Chain Hotels:
- Implement corporate-level permissions
- Create regional manager roles
- Add property-specific access controls

## Implementation Notes

### Database Structure
- Permissions are stored in the `permissions` table
- Role-permission relationships are in the `role_permissions` table
- Changes are applied immediately and affect all users with that role

### Frontend Integration
- Permission Management interface allows granular control
- Changes are validated and applied transactionally
- Real-time updates ensure immediate effect

### Security Considerations
- All permission changes are logged
- Role-based access control (RBAC) implementation
- Permission checks at API and UI levels

## Support

For questions about permission setup or customization needs, refer to the Permission Management interface in the Settings section of the application.