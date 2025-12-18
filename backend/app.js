require('dotenv').config()
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const path = require('path')

// Import routes
const authRoutes = require('./routes/auth')
const userRoutes = require('./routes/users')
const roomRoutes = require('./routes/rooms')
const reservationRoutes = require('./routes/reservations')
const paymentRoutes = require('./routes/payments')
const bankAccountRoutes = require('./routes/bank-accounts')
const permissionRoutes = require('./routes/permissions')
const smtpRoutes = require('./routes/smtp')
const hotelBrandingRoutes = require('./routes/hotel-branding')
const voucherRoutes = require('./routes/vouchers')
const discountRoutes = require('./routes/discounts')

// Import cron jobs
require('./cron/notifications')

// Import middleware and models
const { connectDB } = require('./config/database')
const { sequelize, Permission, RolePermission } = require('./models')

const app = express()

// App Mode Detection
const appConfig = {
  isDemo: process.env.APP_MODE === 'demo',
  showWatermark: process.env.DEMO_WATERMARK === 'true',
  demoLimitEnabled: process.env.DEMO_LIMIT_ENABLED === 'true',
  maxRecords: parseInt(process.env.MAX_RECORDS_DEMO) || 10,
  expiryDays: parseInt(process.env.DEMO_EXPIRY_DAYS) || 30,
  mode: process.env.APP_MODE || 'development'
};

console.log('🚀 Starting in ' + appConfig.mode.toUpperCase() + ' mode');
if (appConfig.isDemo) {
  console.log('🎭 Demo mode active - some features may be limited');
  console.log(`📊 Max records per request: ${appConfig.maxRecords}`);
  console.log(`💡 Watermark: ${appConfig.showWatermark ? 'Enabled' : 'Disabled'}`);
}

// Make app config available globally
app.locals.appConfig = appConfig;
global.appConfig = appConfig;

// Connect to database and sync models
const initializeDatabase = async () => {
  try {
    // Connect to database
    await connectDB()
    
    // Sync all models to create tables (force recreate in development)
    await sequelize.sync({ force: process.env.NODE_ENV === 'development' })
    console.log('✅ Database tables synchronized successfully')
    
    // Create admin user if it doesn't exist
    const { User } = require('./models')
    const bcrypt = require('bcrypt')
    
    const adminEmail = 'admin@penginapan.com'
    const adminUser = await User.findOne({ where: { email: adminEmail } })
    
    if (!adminUser) {
      // Create with plain password - let the model hook handle hashing
      await User.create({
        username: 'admin',
        full_name: 'Administrator',
        email: adminEmail,
        password_hash: 'admin123', // Plain password, will be hashed by model hook
        phone: '+628123456789',
        role: 'admin',
        is_active: true
      })
      
      console.log('✅ Admin user created: admin@penginapan.com / admin123')
    } else {
      console.log('✅ Admin user already exists')
    }
    
    // Create sample data if database is empty
    const { RoomType, Room, Facility, Guest } = require('./models')
    
    const roomTypesCount = await RoomType.count()
    const facilitiesCount = await Facility.count()
    const roomsCount = await Room.count()
    
    if (roomTypesCount === 0) {
      console.log('📊 Creating sample room types...')
      await RoomType.bulkCreate([
        { name: 'Standard', description: 'Standard room with basic amenities', base_price: 150000, max_occupancy: 2 },
        { name: 'Deluxe', description: 'Deluxe room with premium amenities', base_price: 250000, max_occupancy: 2 },
        { name: 'Family', description: 'Family room for up to 4 people', base_price: 350000, max_occupancy: 4 },
        { name: 'Suite', description: 'Luxury suite with separate living area', base_price: 500000, max_occupancy: 4 }
      ])
      console.log('✅ Sample room types created')
    }

    if (facilitiesCount === 0) {
      console.log('🏨 Creating sample facilities...')
      await Facility.bulkCreate([
        { name: 'Wi-Fi', description: 'High-speed internet access', icon: 'wifi' },
        { name: 'AC', description: 'Air conditioning', icon: 'air-conditioner' },
        { name: 'TV', description: 'Television with cable channels', icon: 'television' },
        { name: 'Breakfast', description: 'Complimentary breakfast', icon: 'food' },
        { name: 'Mini Bar', description: 'In-room mini bar', icon: 'glass-cocktail' },
        { name: 'Safe', description: 'In-room safe', icon: 'safe' },
        { name: 'Balcony', description: 'Private balcony', icon: 'balcony' },
        { name: 'Jacuzzi', description: 'In-room jacuzzi', icon: 'hot-tub' }
      ])
      console.log('✅ Sample facilities created')
    }

    if (roomsCount === 0) {
      console.log('🛏️ Creating sample rooms...')
      const roomTypes = await RoomType.findAll()
      await Room.bulkCreate([
        { room_number: '101', room_type_id: roomTypes[0].id, floor: 1, status: 'available', description: 'Standard room with city view' },
        { room_number: '102', room_type_id: roomTypes[0].id, floor: 1, status: 'available', description: 'Standard room with garden view' },
        { room_number: '201', room_type_id: roomTypes[1].id, floor: 2, status: 'available', description: 'Deluxe room with balcony' },
        { room_number: '202', room_type_id: roomTypes[1].id, floor: 2, status: 'available', description: 'Deluxe room with mountain view' },
        { room_number: '301', room_type_id: roomTypes[2].id, floor: 3, status: 'available', description: 'Family room with connecting door' },
        { room_number: '401', room_type_id: roomTypes[3].id, floor: 4, status: 'available', description: 'Executive suite with jacuzzi' }
      ])
      console.log('✅ Sample rooms created')
    }

    const guestCount = await Guest.count()
    if (guestCount === 0) {
      console.log('👥 Creating sample guests...')
      await Guest.bulkCreate([
        {
          full_name: 'John Doe',
          email: 'john.doe@email.com',
          phone: '+628123456789',
          is_active: true
        },
        {
          full_name: 'Jane Smith',
          email: 'jane.smith@email.com',
          phone: '+628123456790',
          is_active: true
        }
      ])
      console.log('✅ Sample guests created')
    }

    // Populate original_check_out_date for existing reservations if needed
    const { Reservation } = require('./models')
    const reservationsWithoutOriginalDate = await Reservation.findAll({
      where: {
        original_check_out_date: null
      },
      attributes: ['id', 'check_in_date', 'check_out_date']
    })

    if (reservationsWithoutOriginalDate.length > 0) {
      console.log(`📅 Updating ${reservationsWithoutOriginalDate.length} reservations with original_check_out_date...`)
      for (const reservation of reservationsWithoutOriginalDate) {
        // For existing reservations, set original_check_out_date to current check_out_date
        // This assumes the current check_out_date is the original one
        await reservation.update({
          original_check_out_date: reservation.check_out_date
        })
      }
      console.log('✅ Original check-out dates populated')
    }

    // Create sample reservations if none exist (after rooms and guests are created)
    const reservationCount = await Reservation.count()
    if (reservationCount === 0) {
      console.log('📅 Creating sample reservations...')
      const guests = await Guest.findAll()
      const rooms = await Room.findAll({ include: [{ model: RoomType, as: 'type' }] })

      console.log('Guests:', guests.map(g => ({ id: g.id, name: g.full_name })))
      console.log('Rooms:', rooms.map(r => ({ id: r.id, number: r.room_number, type: r.type?.name })))

      if (guests.length > 0 && rooms.length > 0) {
        const today = new Date()
        const tomorrow = new Date(today)
        tomorrow.setDate(today.getDate() + 1)
        const dayAfter = new Date(today)
        dayAfter.setDate(today.getDate() + 2)

        await Reservation.bulkCreate([
          {
            reservation_code: 'RSV-001-ABC',
            guest_id: guests[0].id,
            room_id: rooms[0].id,
            check_in_date: tomorrow,
            check_out_date: dayAfter,
            number_of_guests: 2,
            total_amount: rooms[0].type.base_price,
            status: 'confirmed',
            special_requests: 'Late check-in requested'
          },
          {
            reservation_code: 'RSV-002-DEF',
            guest_id: guests[1].id,
            room_id: rooms[1].id,
            check_in_date: dayAfter,
            check_out_date: new Date(dayAfter.getTime() + 2 * 24 * 60 * 60 * 1000),
            number_of_guests: 1,
            total_amount: rooms[1].type.base_price * 2,
            status: 'pending',
            special_requests: 'Allergic to nuts'
          }
        ])
        console.log('✅ Sample reservations created')
      }
    }

    // Create default permissions if none exist
    const permissionCount = await Permission.count()
    if (permissionCount === 0) {
      console.log('🔐 Creating default permissions...')
      const { RolePermission } = require('./models')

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

        // Vouchers
        { name: 'vouchers.view', display_name: 'View Vouchers', module: 'vouchers', action: 'view', description: 'View voucher listings and details' },
        { name: 'vouchers.create', display_name: 'Create Vouchers', module: 'vouchers', action: 'create', description: 'Create new vouchers' },
        { name: 'vouchers.edit', display_name: 'Edit Vouchers', module: 'vouchers', action: 'edit', description: 'Modify voucher details' },
        { name: 'vouchers.delete', display_name: 'Delete Vouchers', module: 'vouchers', action: 'delete', description: 'Remove vouchers' },
        { name: 'vouchers.manage', display_name: 'Manage Vouchers', module: 'vouchers', action: 'manage', description: 'Full voucher management' },

        // Discounts
        { name: 'discounts.view', display_name: 'View Discounts', module: 'discounts', action: 'view', description: 'View discount listings and details' },
        { name: 'discounts.create', display_name: 'Create Discounts', module: 'discounts', action: 'create', description: 'Create new discounts' },
        { name: 'discounts.edit', display_name: 'Edit Discounts', module: 'discounts', action: 'edit', description: 'Modify discount details' },
        { name: 'discounts.delete', display_name: 'Delete Discounts', module: 'discounts', action: 'delete', description: 'Remove discounts' },
        { name: 'discounts.manage', display_name: 'Manage Discounts', module: 'discounts', action: 'manage', description: 'Full discount management' },

        // Settings
        { name: 'settings.view', display_name: 'View Settings', module: 'settings', action: 'view', description: 'Access to system settings' },
        { name: 'settings.manage', display_name: 'Manage Settings', module: 'settings', action: 'manage', description: 'Modify system settings' },

        // System
        { name: 'system.admin', display_name: 'System Administration', module: 'system', action: 'manage', description: 'Full system administration access' }
      ];

      const createdPermissions = await Permission.bulkCreate(permissions, { returning: true });

      // Define role permissions
      const rolePermissions = [
        // Administrator - all permissions
        ...createdPermissions.map(perm => ({ role: 'admin', permission_id: perm.id })),

        // Manager - operational permissions
        ...createdPermissions
          .filter(perm => perm.name === 'dashboard.view')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'rooms')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'reservations')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'payments')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'bank_accounts')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'refunds')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'guests')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'reports')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'vouchers')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.module === 'discounts')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.name === 'settings.view')
          .map(perm => ({ role: 'manager', permission_id: perm.id })),

        // Staff - basic permissions
        ...createdPermissions
          .filter(perm => perm.name === 'dashboard.view')
          .map(perm => ({ role: 'staff', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => perm.name === 'rooms.view')
          .map(perm => ({ role: 'staff', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => ['reservations.view', 'reservations.create', 'reservations.edit'].includes(perm.name))
          .map(perm => ({ role: 'staff', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => ['payments.view', 'payments.create'].includes(perm.name))
          .map(perm => ({ role: 'staff', permission_id: perm.id })),
        ...createdPermissions
          .filter(perm => ['guests.view', 'guests.create', 'guests.edit'].includes(perm.name))
          .map(perm => ({ role: 'staff', permission_id: perm.id }))
      ];

      await RolePermission.bulkCreate(rolePermissions);
      console.log('✅ Default permissions created')
    }
    
    // Log current data status
    const finalRoomTypesCount = await RoomType.count()
    const finalFacilitiesCount = await Facility.count()
    const finalRoomsCount = await Room.count()
    const finalGuestsCount = await Guest.count()

    console.log('')
    console.log('🏨 ============ DATABASE STATUS ============ 🏨')
    console.log('Room Types: ' + finalRoomTypesCount)
    console.log('Facilities: ' + finalFacilitiesCount)
    console.log('Rooms: ' + finalRoomsCount)
    console.log('Guests: ' + finalGuestsCount)
    console.log('==========================================')

    if (finalRoomTypesCount > 0 && finalFacilitiesCount > 0 && finalRoomsCount > 0 && finalGuestsCount > 0) {
      console.log('✅ All sample data ready!')
    } else {
      console.log('⚠️ Some sample data is missing')
    }
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error)
    process.exit(1)
  }
}

// Initialize database
initializeDatabase()

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}))

// CORS configuration
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:8080',
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:3004',
    'http://localhost:3005'
  ],
  credentials: true
}))

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) * 60 * 1000 || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
})

app.use('/api/', limiter)

// Demo mode middleware
app.use((req, res, next) => {
  // Add demo info to response locals
  res.locals.demoInfo = {
    isDemo: appConfig.isDemo,
    watermark: appConfig.showWatermark ? "DEMO VERSION" : null,
    maxRecords: appConfig.demoLimitEnabled ? appConfig.maxRecords : null
  };

  // Add demo headers
  res.set('X-App-Mode', appConfig.mode);
  if (appConfig.isDemo) {
    res.set('X-Demo-Mode', 'true');
    res.set('X-Demo-Watermark', appConfig.showWatermark ? 'enabled' : 'disabled');
  }

  next();
});

// Body parsing middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  })
})

    // API routes
    app.use('/api/auth', authRoutes)
    app.use('/api/users', userRoutes)
    app.use('/api/rooms', roomRoutes)
    app.use('/api/room-types', require('./routes/room-types'))
    app.use('/api/facilities', require('./routes/facilities'))
    app.use('/api/reservations', reservationRoutes)
    app.use('/api/guests', require('./routes/guests'))
    app.use('/api/payments', paymentRoutes)
    app.use('/api/bank-accounts', bankAccountRoutes)
    app.use('/api/reports', require('./routes/reports'))
    app.use('/api/permissions', permissionRoutes)
    app.use('/api/smtp', smtpRoutes)
    app.use('/api/hotel-branding', hotelBrandingRoutes)
    app.use('/api/vouchers', voucherRoutes)
    app.use('/api/discounts', discountRoutes)

    console.log('API routes registered successfully')

// 404 handler
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  })
})

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error)

  // Sequelize validation errors
  if (error.name === 'SequelizeValidationError') {
    const messages = error.errors.map(err => err.message)
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: messages
    })
  }

  // Sequelize unique constraint errors
  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry',
      error: error.errors[0].message
    })
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    })
  }

  // Default error response
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  })
})

module.exports = app
