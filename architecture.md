# Aplikasi Management Penginapan - Arsitektur Lengkap

## Overview Sistem

Aplikasi management penginapan berbasis web dengan arsitektur client-server yang dapat di-deploy di cPanel. Sistem terdiri dari backend Node.js dengan Express.js, frontend Vue.js, dan database MySQL.

## Arsitektur Tingkat Tinggi

```mermaid
graph TB
    A[Frontend Vue.js] --> B[Backend Node.js/Express]
    B --> C[Database MySQL]
    B --> D[Payment Gateway Duitku]
    B --> E[Email Service SMTP]
    F[Admin/Staf] --> A
    G[Tamu] --> A
```

## Komponen Utama

### 1. Frontend (Vue.js)
- **Framework**: Vue.js 3 dengan Composition API
- **Routing**: Vue Router
- **State Management**: Pinia
- **UI Library**: Vuetify atau Bootstrap Vue
- **HTTP Client**: Axios
- **Charts**: Chart.js untuk dashboard

### 2. Backend (Node.js)
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi atau express-validator
- **ORM**: Sequelize (untuk MySQL)
- **File Upload**: Multer (untuk upload gambar kamar)
- **CORS**: express-cors
- **Security**: Helmet, express-rate-limit

### 3. Database (MySQL)
- **Engine**: InnoDB
- **Connection Pooling**: mysql2 dengan connection pooling
- **Migrations**: Sequelize CLI

## Struktur Database

### Tabel Utama

1. **users** - Data pengguna (admin, staf, tamu)
2. **rooms** - Data kamar/unit
3. **room_types** - Tipe kamar
4. **room_facilities** - Fasilitas kamar
5. **reservations** - Data reservasi
6. **payments** - Data pembayaran
7. **notifications** - Log notifikasi
8. **reports** - Data laporan (opsional, bisa di-generate on-demand)

## API Endpoints & Data Flow

### Authentication Endpoints
```
POST /api/auth/login
- Body: { email, password }
- Response: { token, user: { id, name, role } }

POST /api/auth/register
- Body: { username, email, password, full_name, phone }
- Response: { message, user }

POST /api/auth/logout
- Headers: Authorization: Bearer {token}
- Response: { message }

GET /api/auth/me
- Headers: Authorization: Bearer {token}
- Response: { user }
```

### Room Management Endpoints
```
GET /api/rooms
- Query: ?status=available&type=deluxe&page=1&limit=10
- Response: { rooms: [], total, page, pages }

POST /api/rooms
- Headers: Authorization: Bearer {token}
- Body: { room_number, room_type_id, floor, facilities: [1,2,3] }
- Response: { room }

PUT /api/rooms/:id
- Headers: Authorization: Bearer {token}
- Body: { room_number, status, facilities }
- Response: { room }

DELETE /api/rooms/:id
- Headers: Authorization: Bearer {token}
- Response: { message }

GET /api/rooms/:id
- Response: { room: { ..., facilities: [], type: {} } }

GET /api/room-types
- Response: { types: [] }

GET /api/facilities
- Response: { facilities: [] }
```

### Reservation Endpoints
```
GET /api/reservations
- Query: ?status=confirmed&start_date=2024-01-01&end_date=2024-01-31
- Headers: Authorization: Bearer {token}
- Response: { reservations: [], total }

POST /api/reservations
- Headers: Authorization: Bearer {token}
- Body: { room_id, check_in_date, check_out_date, number_of_guests, special_requests }
- Response: { reservation, payment_url }

PUT /api/reservations/:id
- Headers: Authorization: Bearer {token}
- Body: { status, special_requests }
- Response: { reservation }

DELETE /api/reservations/:id
- Headers: Authorization: Bearer {token}
- Response: { message }

GET /api/reservations/:id
- Headers: Authorization: Bearer {token}
- Response: { reservation: { ..., room: {}, guest: {}, payments: [] } }

POST /api/reservations/:id/check-in
- Headers: Authorization: Bearer {token}
- Response: { message }

POST /api/reservations/:id/check-out
- Headers: Authorization: Bearer {token}
- Response: { message }
```

### Payment Endpoints
```
POST /api/payments/initiate
- Headers: Authorization: Bearer {token}
- Body: { reservation_id, payment_method }
- Response: { payment_url, payment_id }

POST /api/payments/callback
- Body: { merchant_code, amount, signature, result_code, ... }
- Response: { status }

GET /api/payments/:id
- Headers: Authorization: Bearer {token}
- Response: { payment: { ..., reservation: {} } }

GET /api/payments
- Query: ?reservation_id=123&status=paid
- Headers: Authorization: Bearer {token}
- Response: { payments: [] }
```

### Reporting Endpoints
```
GET /api/reports/dashboard
- Headers: Authorization: Bearer {token}
- Response: {
  total_rooms: 50,
  occupied_rooms: 35,
  total_revenue: 15000000,
  monthly_revenue: 5000000,
  active_reservations: 25
}

GET /api/reports/revenue
- Query: ?start_date=2024-01-01&end_date=2024-12-31&group_by=month
- Headers: Authorization: Bearer {token}
- Response: { data: [{ period, revenue, reservations }] }

GET /api/reports/occupancy
- Query: ?start_date=2024-01-01&end_date=2024-12-31
- Headers: Authorization: Bearer {token}
- Response: { data: [{ date, occupancy_rate, available_rooms }] }

GET /api/reports/guests
- Query: ?start_date=2024-01-01&end_date=2024-12-31
- Headers: Authorization: Bearer {token}
- Response: { data: [{ guest_name, total_stays, total_spent }] }
```

### Data Flow Diagrams

#### Reservation Flow
```mermaid
sequenceDiagram
    participant G as Guest
    participant F as Frontend
    participant B as Backend
    participant DB as Database
    participant P as Duitku

    G->>F: Select dates & room
    F->>B: POST /api/reservations
    B->>DB: Check availability
    DB-->>B: Available rooms
    B->>B: Calculate price
    B->>DB: Create reservation
    B->>P: Initiate payment
    P-->>B: Payment URL
    B-->>F: Reservation + payment URL
    F-->>G: Redirect to payment
    G->>P: Complete payment
    P->>B: Payment callback
    B->>DB: Update payment status
    B->>B: Send confirmation email
```

#### Check-in Flow
```mermaid
sequenceDiagram
    participant S as Staff
    participant F as Frontend
    participant B as Backend
    participant DB as Database

    S->>F: Access reservation
    F->>B: GET /api/reservations/:id
    B->>DB: Get reservation details
    DB-->>B: Reservation data
    B-->>F: Reservation details
    S->>F: Click check-in
    F->>B: POST /api/reservations/:id/check-in
    B->>DB: Update status to checked_in
    B->>DB: Update room status to occupied
    B->>B: Send check-in notification
    B-->>F: Success response
```

## Frontend Structure & Components

### Vue.js Application Structure

```
penginapan-frontend/
├── public/
│   ├── index.html
│   └── assets/
│       └── images/
├── src/
│   ├── main.js
│   ├── App.vue
│   ├── components/
│   │   ├── common/
│   │   │   ├── AppHeader.vue
│   │   │   ├── AppSidebar.vue
│   │   │   ├── AppNotification.vue
│   │   │   ├── LoadingSpinner.vue
│   │   │   ├── ConfirmDialog.vue
│   │   │   └── DataTable.vue
│   │   ├── dashboard/
│   │   │   ├── DashboardStats.vue
│   │   │   ├── RevenueChart.vue
│   │   │   ├── OccupancyChart.vue
│   │   │   └── RecentReservations.vue
│   │   ├── rooms/
│   │   │   ├── RoomCard.vue
│   │   │   ├── RoomForm.vue
│   │   │   ├── RoomList.vue
│   │   │   ├── RoomDetails.vue
│   │   │   ├── RoomTypeSelector.vue
│   │   │   └── FacilitySelector.vue
│   │   ├── reservations/
│   │   │   ├── ReservationCalendar.vue
│   │   │   ├── ReservationForm.vue
│   │   │   ├── ReservationList.vue
│   │   │   ├── ReservationDetails.vue
│   │   │   ├── CheckInOutModal.vue
│   │   │   └── PaymentModal.vue
│   │   ├── users/
│   │   │   ├── UserProfile.vue
│   │   │   ├── UserForm.vue
│   │   │   ├── UserList.vue
│   │   │   └── RoleSelector.vue
│   │   └── reports/
│   │       ├── ReportFilters.vue
│   │       ├── RevenueReport.vue
│   │       ├── OccupancyReport.vue
│   │       └── GuestReport.vue
│   ├── views/
│   │   ├── Auth/
│   │   │   ├── Login.vue
│   │   │   └── Register.vue
│   │   ├── Dashboard/
│   │   │   └── Index.vue
│   │   ├── Rooms/
│   │   │   ├── Index.vue
│   │   │   ├── Create.vue
│   │   │   └── Edit.vue
│   │   ├── Reservations/
│   │   │   ├── Index.vue
│   │   │   ├── Create.vue
│   │   │   ├── Edit.vue
│   │   │   └── Calendar.vue
│   │   ├── Users/
│   │   │   ├── Index.vue
│   │   │   ├── Create.vue
│   │   │   └── Profile.vue
│   │   ├── Reports/
│   │   │   ├── Index.vue
│   │   │   ├── Revenue.vue
│   │   │   ├── Occupancy.vue
│   │   │   └── Guests.vue
│   │   └── NotFound.vue
│   ├── router/
│   │   └── index.js
│   ├── store/
│   │   ├── index.js
│   │   └── modules/
│   │       ├── auth.js
│   │       ├── rooms.js
│   │       ├── reservations.js
│   │       ├── users.js
│   │       └── notifications.js
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── roomService.js
│   │   ├── reservationService.js
│   │   ├── paymentService.js
│   │   └── reportService.js
│   ├── utils/
│   │   ├── helpers.js
│   │   ├── constants.js
│   │   ├── validators.js
│   │   └── dateUtils.js
│   ├── mixins/
│   │   ├── formMixin.js
│   │   └── authMixin.js
│   └── plugins/
│       └── vuetify.js
├── package.json
├── vue.config.js
└── .env
```

### Key Components Design

#### Dashboard Components
- **DashboardStats.vue**: Cards showing total rooms, occupancy rate, revenue, active reservations
- **RevenueChart.vue**: Monthly revenue chart using Chart.js
- **OccupancyChart.vue**: Daily occupancy rate visualization
- **RecentReservations.vue**: List of recent bookings with status

#### Room Management Components
- **RoomCard.vue**: Card display for room with image, number, type, status
- **RoomForm.vue**: Form for creating/editing rooms with facility selection
- **RoomList.vue**: Data table with filtering and pagination
- **RoomTypeSelector.vue**: Dropdown for room types with pricing
- **FacilitySelector.vue**: Multi-select checkboxes for room facilities

#### Reservation Components
- **ReservationCalendar.vue**: Calendar view showing booked dates
- **ReservationForm.vue**: Multi-step form for booking with date picker
- **CheckInOutModal.vue**: Modal for check-in/check-out process
- **PaymentModal.vue**: Integration with Duitku payment

#### User Interface Flow

```mermaid
stateDiagram-v2
    [*] --> Login
    Login --> Dashboard: Auth Success
    Dashboard --> Rooms: Manage Rooms
    Dashboard --> Reservations: Manage Bookings
    Dashboard --> Users: Manage Users
    Dashboard --> Reports: View Reports
    Rooms --> RoomDetails: View/Edit Room
    Reservations --> ReservationDetails: View/Edit Booking
    Users --> UserProfile: View/Edit User
    Reports --> RevenueReport: View Revenue
    Reports --> OccupancyReport: View Occupancy
    Reports --> GuestReport: View Guests
    Login --> [*]: Logout
```

### State Management (Pinia)

#### Auth Store
```javascript
// store/modules/auth.js
export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token'),
    isAuthenticated: false
  }),
  actions: {
    async login(credentials) {
      const response = await authService.login(credentials)
      this.token = response.token
      this.user = response.user
      this.isAuthenticated = true
    },
    logout() {
      this.token = null
      this.user = null
      this.isAuthenticated = false
    }
  }
})
```

#### Room Store
```javascript
// store/modules/rooms.js
export const useRoomStore = defineStore('rooms', {
  state: () => ({
    rooms: [],
    roomTypes: [],
    facilities: [],
    loading: false
  }),
  actions: {
    async fetchRooms(params) {
      this.loading = true
      const response = await roomService.getRooms(params)
      this.rooms = response.data
      this.loading = false
    }
  }
})
```

### Routing & Navigation Guards

#### Router Configuration
```javascript
// router/index.js
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Auth/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('../layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/Dashboard/Index.vue')
      },
      {
        path: 'rooms',
        name: 'Rooms',
        component: () => import('../views/Rooms/Index.vue'),
        meta: { roles: ['admin', 'manager'] }
      }
      // ... other routes
    ]
  }
]

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiredRoles = to.meta.roles

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if (requiredRoles && !requiredRoles.includes(authStore.user.role)) {
    next('/')
  } else {
    next()
  }
})
```

## Struktur Backend

```
server/
├── config/
│   ├── database.js
│   ├── config.js
│   └── duitku.js
├── controllers/
│   ├── authController.js
│   ├── roomController.js
│   ├── reservationController.js
│   ├── paymentController.js
│   └── reportController.js
├── middleware/
│   ├── auth.js
│   ├── validation.js
│   └── upload.js
├── models/
│   ├── User.js
│   ├── Room.js
│   ├── Reservation.js
│   └── Payment.js
├── routes/
│   ├── auth.js
│   ├── rooms.js
│   ├── reservations.js
│   ├── payments.js
│   └── reports.js
├── services/
│   ├── emailService.js
│   ├── paymentService.js
│   └── notificationService.js
├── utils/
│   ├── jwt.js
│   └── helpers.js
├── app.js
└── server.js
```

## Authentication & Authorization System

### User Roles & Permissions

#### Role Definitions
- **Admin**:
  - Full access to all features
  - User management (create, edit, delete users)
  - System configuration
  - All reports and analytics

- **Manager**:
  - Room management (create, edit, delete rooms)
  - Reservation management (view, edit, cancel)
  - Pricing management
  - Financial reports
  - Staff supervision

- **Staff** (Front Desk/Reception):
  - View room availability
  - Create and manage reservations
  - Check-in/check-out guests
  - Process payments
  - Basic guest information access

- **Guest**:
  - View available rooms
  - Make reservations
  - View own booking history
  - Update profile information
  - Cancel own reservations (with restrictions)

#### Permission Matrix

| Feature | Admin | Manager | Staff | Guest |
|---------|-------|---------|-------|-------|
| View Dashboard | ✓ | ✓ | ✓ | ✗ |
| Manage Users | ✓ | ✗ | ✗ | ✗ |
| Manage Rooms | ✓ | ✓ | ✗ | ✗ |
| View Rooms | ✓ | ✓ | ✓ | ✓ |
| Create Reservations | ✓ | ✓ | ✓ | ✓ |
| Edit Reservations | ✓ | ✓ | ✓ | ✗ |
| Cancel Reservations | ✓ | ✓ | ✓ | ✓* |
| Check-in/out | ✓ | ✓ | ✓ | ✗ |
| Process Payments | ✓ | ✓ | ✓ | ✗ |
| View Reports | ✓ | ✓ | ✗ | ✗ |
| System Config | ✓ | ✗ | ✗ | ✗ |

*Guests can only cancel their own reservations within 24 hours

### JWT Authentication Implementation

#### Token Structure
```javascript
// Access Token Payload
{
  "userId": 123,
  "email": "admin@penginapan.com",
  "role": "admin",
  "iat": 1640995200,  // issued at
  "exp": 1640996100   // expires in 15 minutes
}

// Refresh Token Payload
{
  "userId": 123,
  "tokenVersion": 1,
  "iat": 1640995200,
  "exp": 1641600000   // expires in 7 days
}
```

#### Authentication Flow
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant DB as Database

    U->>F: Login Request
    F->>B: POST /api/auth/login
    B->>DB: Verify credentials
    DB-->>B: User data
    B->>B: Generate JWT tokens
    B-->>F: Access + Refresh tokens
    F->>F: Store tokens in localStorage
    F->>B: API request with Access token
    B->>B: Verify token
    B-->>F: Response

    Note over F,B: Token expired
    F->>B: POST /api/auth/refresh
    B->>B: Verify refresh token
    B->>B: Generate new access token
    B-->>F: New access token
```

#### Security Middleware
```javascript
// middleware/auth.js
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]

  if (!token) {
    return res.status(401).json({ message: 'Access token required' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' })
    }
    next()
  }
}

// Usage in routes
app.get('/api/rooms', authenticate, authorize('admin', 'manager', 'staff'), roomController.getRooms)
```

#### Password Security
- **Hashing**: bcrypt with salt rounds 12
- **Password Requirements**:
  - Minimum 8 characters
  - At least 1 uppercase, 1 lowercase, 1 number, 1 special character
- **Login Attempts**: Max 5 failed attempts, then temporary lockout
- **Session Management**: Automatic logout on inactivity

#### API Security
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS**: Configured for specific origins
- **Helmet**: Security headers
- **Input Validation**: Joi schemas for all inputs
- **SQL Injection Prevention**: Parameterized queries with Sequelize

### Authorization Guards (Frontend)

#### Vue Router Guards
```javascript
// router/index.js
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiredRoles = to.meta.roles

  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
    return
  }

  if (requiredRoles && !requiredRoles.includes(authStore.user?.role)) {
    next('/') // Redirect to dashboard
    return
  }

  next()
})
```

#### Component-Level Guards
```vue
<!-- RoomForm.vue -->
<template>
  <div v-if="canEditRooms">
    <!-- Room editing form -->
  </div>
  <div v-else>
    <p>You don't have permission to edit rooms.</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/store/auth'

const authStore = useAuthStore()

const canEditRooms = computed(() => {
  return ['admin', 'manager'].includes(authStore.user?.role)
})
</script>
```

### Password Reset Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant E as Email Service

    U->>F: Forgot Password
    F->>B: POST /api/auth/forgot-password
    B->>B: Generate reset token
    B->>DB: Store reset token
    B->>E: Send reset email
    E-->>U: Reset email sent
    U->>F: Click reset link
    F->>B: GET /api/auth/verify-reset-token
    B->>DB: Verify token
    B-->>F: Token valid
    U->>F: Enter new password
    F->>B: POST /api/auth/reset-password
    B->>B: Hash new password
    B->>DB: Update password
    B-->>F: Password updated
```

## Payment Integration (Duitku)

### Duitku API Integration

#### Configuration Setup
```javascript
// config/duitku.js
const crypto = require('crypto')

const duitkuConfig = {
  merchantCode: process.env.DUITKU_MERCHANT_CODE,
  apiKey: process.env.DUITKU_API_KEY,
  baseUrl: process.env.NODE_ENV === 'production'
    ? 'https://api.duitku.com/api/merchant/v2/inquiry'
    : 'https://sandbox.duitku.com/api/merchant/v2/inquiry',
  returnUrl: process.env.FRONTEND_URL + '/payment/success',
  callbackUrl: process.env.BACKEND_URL + '/api/payments/callback'
}

function generateSignature(params) {
  const stringToSign = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&')

  return crypto
    .createHmac('sha256', duitkuConfig.apiKey)
    .update(stringToSign)
    .digest('hex')
}

module.exports = { duitkuConfig, generateSignature }
```

#### Payment Flow Implementation

```mermaid
sequenceDiagram
    participant G as Guest
    participant F as Frontend
    participant B as Backend
    participant D as Duitku
    participant DB as Database

    G->>F: Complete booking
    F->>B: POST /api/payments/initiate
    B->>B: Calculate total amount
    B->>B: Generate payment reference
    B->>DB: Create payment record (pending)
    B->>D: POST inquiry request
    D-->>B: Payment URL + reference
    B->>DB: Update payment with Duitku ref
    B-->>F: Payment URL
    F-->>G: Redirect to Duitku
    G->>D: Complete payment
    D->>B: POST callback
    B->>B: Verify callback signature
    B->>DB: Update payment status
    B->>DB: Update reservation status
    B->>B: Send confirmation email
    D-->>G: Redirect to success page
```

#### Payment Service Implementation
```javascript
// services/paymentService.js
const axios = require('axios')
const { duitkuConfig, generateSignature } = require('../config/duitku')

class PaymentService {
  async initiatePayment(reservationId, paymentMethod = 'duitku') {
    // Get reservation details
    const reservation = await Reservation.findByPk(reservationId, {
      include: ['guest', 'room']
    })

    if (!reservation) {
      throw new Error('Reservation not found')
    }

    // Calculate total amount (including any discounts/promotions)
    const totalAmount = await this.calculateTotalAmount(reservation)

    // Create payment record
    const payment = await Payment.create({
      reservation_id: reservationId,
      amount: totalAmount,
      payment_method: paymentMethod,
      payment_status: 'pending'
    })

    // Prepare Duitku request
    const paymentData = {
      merchantCode: duitkuConfig.merchantCode,
      paymentAmount: totalAmount,
      paymentMethod: paymentMethod,
      merchantOrderId: `RSV-${reservation.id}-${Date.now()}`,
      productDetails: `Room booking: ${reservation.room.room_number}`,
      customerVaName: reservation.guest.full_name,
      email: reservation.guest.email,
      phoneNumber: reservation.guest.phone,
      itemDetails: [{
        name: `Room ${reservation.room.room_number}`,
        price: totalAmount,
        quantity: 1
      }],
      returnUrl: duitkuConfig.returnUrl,
      callbackUrl: duitkuConfig.callbackUrl,
      signature: generateSignature({
        merchantCode: duitkuConfig.merchantCode,
        paymentAmount: totalAmount,
        merchantOrderId: `RSV-${reservation.id}-${Date.now()}`
      })
    }

    // Call Duitku API
    const response = await axios.post(duitkuConfig.baseUrl, paymentData, {
      headers: {
        'Content-Type': 'application/json'
      }
    })

    // Update payment with Duitku reference
    await payment.update({
      transaction_id: response.data.reference
    })

    return {
      payment_url: response.data.paymentUrl,
      payment_id: payment.id,
      reference: response.data.reference
    }
  }

  async handleCallback(callbackData) {
    // Verify callback signature
    const signature = generateSignature({
      merchantCode: callbackData.merchantCode,
      amount: callbackData.amount,
      merchantOrderId: callbackData.merchantOrderId,
      resultCode: callbackData.resultCode
    })

    if (signature !== callbackData.signature) {
      throw new Error('Invalid callback signature')
    }

    // Extract reservation ID from merchantOrderId
    const reservationId = callbackData.merchantOrderId.split('-')[1]

    // Update payment status
    const payment = await Payment.findOne({
      where: { reservation_id: reservationId }
    })

    if (!payment) {
      throw new Error('Payment record not found')
    }

    const newStatus = callbackData.resultCode === '00' ? 'paid' : 'failed'

    await payment.update({
      payment_status: newStatus,
      payment_date: new Date()
    })

    // Update reservation status if payment successful
    if (newStatus === 'paid') {
      await Reservation.update(
        { status: 'confirmed' },
        { where: { id: reservationId } }
      )

      // Send confirmation email
      await emailService.sendPaymentSuccess(
        payment.reservation.guest.email,
        payment
      )
    }

    return { status: 'success' }
  }

  async calculateTotalAmount(reservation) {
    const roomType = await RoomType.findByPk(reservation.room.room_type_id)
    const basePrice = roomType.base_price

    // Calculate number of nights
    const checkIn = new Date(reservation.check_in_date)
    const checkOut = new Date(reservation.check_out_date)
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))

    let totalAmount = basePrice * nights

    // Apply pricing rules (seasonal, discounts, etc.)
    const pricingRules = await PricingRule.findAll({
      where: {
        room_type_id: roomType.id,
        is_active: true,
        start_date: { [Op.lte]: reservation.check_in_date },
        end_date: { [Op.gte]: reservation.check_out_date }
      }
    })

    for (const rule of pricingRules) {
      if (rule.rule_type === 'discount' && rule.modifier_type === 'percentage') {
        totalAmount *= (1 - rule.price_modifier / 100)
      } else if (rule.rule_type === 'seasonal' && rule.modifier_type === 'percentage') {
        totalAmount *= (1 + rule.price_modifier / 100)
      }
      // Add more rule types as needed
    }

    return Math.round(totalAmount)
  }

  async getPaymentStatus(paymentId) {
    const payment = await Payment.findByPk(paymentId, {
      include: ['reservation']
    })

    return {
      id: payment.id,
      amount: payment.amount,
      status: payment.payment_status,
      method: payment.payment_method,
      transaction_id: payment.transaction_id,
      payment_date: payment.payment_date,
      reservation: {
        id: payment.reservation.id,
        code: payment.reservation.reservation_code,
        check_in_date: payment.reservation.check_in_date,
        check_out_date: payment.reservation.check_out_date
      }
    }
  }
}

module.exports = new PaymentService()
```

#### Payment Callback Handler
```javascript
// controllers/paymentController.js
const paymentService = require('../services/paymentService')

exports.handleCallback = async (req, res) => {
  try {
    const callbackData = req.body

    // Log callback for debugging
    console.log('Duitku callback received:', callbackData)

    await paymentService.handleCallback(callbackData)

    // Return success response to Duitku
    res.json({ status: 'success' })
  } catch (error) {
    console.error('Payment callback error:', error)
    res.status(400).json({ status: 'failed', message: error.message })
  }
}

exports.initiatePayment = async (req, res) => {
  try {
    const { reservation_id, payment_method } = req.body
    const userId = req.user.userId

    // Verify reservation belongs to user (for guest payments)
    const reservation = await Reservation.findByPk(reservation_id)
    if (reservation.guest_id !== userId && req.user.role === 'guest') {
      return res.status(403).json({ message: 'Unauthorized' })
    }

    const paymentResult = await paymentService.initiatePayment(
      reservation_id,
      payment_method
    )

    res.json(paymentResult)
  } catch (error) {
    console.error('Payment initiation error:', error)
    res.status(500).json({ message: 'Payment initiation failed' })
  }
}

exports.getPaymentStatus = async (req, res) => {
  try {
    const { id } = req.params
    const payment = await paymentService.getPaymentStatus(id)

    // Check permissions
    if (req.user.role === 'guest' && payment.reservation.guest_id !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized' })
    }

    res.json(payment)
  } catch (error) {
    console.error('Get payment status error:', error)
    res.status(500).json({ message: 'Failed to get payment status' })
  }
}
```

#### Payment Security Measures
- **Signature Verification**: All callbacks verified with HMAC-SHA256
- **Idempotency**: Prevent duplicate processing of same payment
- **Amount Validation**: Verify payment amount matches reservation total
- **Timeout Handling**: Handle payment timeouts and expired payments
- **Refund Handling**: Support for payment refunds through Duitku API

#### Supported Payment Methods
- **Bank Transfer**: BRI, BNI, BCA, Mandiri, etc.
- **E-Wallet**: OVO, DANA, LinkAja, GoPay
- **Credit Card**: Visa, Mastercard
- **Retail**: Alfamart, Indomaret

#### Error Handling & Edge Cases
- Payment timeout (auto-cancel after 24 hours)
- Failed payments (retry mechanism)
- Partial payments (not supported - full amount required)
- Currency handling (IDR only)
- Tax calculations (if required)

## Notification System Integration

### Email Notification System

#### SMTP Configuration
```javascript
// config/email.js
const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
})

module.exports = transporter
```

#### Email Templates
Using Handlebars for dynamic content:

```
templates/
├── booking-confirmation.hbs
├── payment-success.hbs
├── checkin-reminder.hbs
├── checkout-reminder.hbs
├── booking-cancelled.hbs
└── welcome-guest.hbs
```

#### Notification Events & Triggers

| Event | Trigger | Recipients | Template |
|-------|---------|------------|----------|
| Booking Created | Guest creates reservation | Guest | booking-confirmation |
| Payment Success | Payment completed via Duitku | Guest, Admin | payment-success |
| Check-in Reminder | 1 day before check-in | Guest | checkin-reminder |
| Check-out Reminder | Day of check-out | Guest | checkout-reminder |
| Booking Cancelled | Reservation cancelled | Guest, Admin | booking-cancelled |
| Welcome Email | Guest registration | Guest | welcome-guest |
| Room Status Change | Room maintenance/cleaning | Staff | room-status-update |

#### Email Service Implementation
```javascript
// services/emailService.js
class EmailService {
  async sendBookingConfirmation(guestEmail, bookingData) {
    const template = 'booking-confirmation'
    const subject = 'Booking Confirmation - Penginapan'
    const context = {
      guestName: bookingData.guest_name,
      roomNumber: bookingData.room_number,
      checkInDate: bookingData.check_in_date,
      checkOutDate: bookingData.check_out_date,
      totalAmount: bookingData.total_amount
    }

    await this.sendEmail(guestEmail, subject, template, context)
  }

  async sendPaymentSuccess(guestEmail, paymentData) {
    // Similar implementation
  }

  async sendCheckInReminder(guestEmail, bookingData) {
    // Send reminder 1 day before check-in
  }

  async sendCheckOutReminder(guestEmail, bookingData) {
    // Send reminder on check-out day
  }

  async sendEmail(to, subject, template, context) {
    const html = await this.renderTemplate(template, context)

    const mailOptions = {
      from: process.env.SMTP_FROM,
      to: to,
      subject: subject,
      html: html
    }

    await transporter.sendMail(mailOptions)

    // Log notification
    await this.logNotification({
      user_id: context.userId,
      type: 'email',
      title: subject,
      message: `Email sent to ${to}`,
      is_sent: true,
      sent_at: new Date()
    })
  }

  async renderTemplate(templateName, context) {
    const templatePath = path.join(__dirname, '../templates', `${templateName}.hbs`)
    const template = fs.readFileSync(templatePath, 'utf8')
    return handlebars.compile(template)(context)
  }

  async logNotification(notificationData) {
    // Save to notifications table
  }
}

module.exports = new EmailService()
```

#### Scheduled Notifications (Cron Jobs)

```javascript
// cron/notifications.js
const cron = require('node-cron')
const emailService = require('../services/emailService')
const Reservation = require('../models/Reservation')

// Daily check-in reminders (9 AM)
cron.schedule('0 9 * * *', async () => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)

  const upcomingCheckIns = await Reservation.findAll({
    where: {
      check_in_date: tomorrow.toISOString().split('T')[0],
      status: 'confirmed'
    },
    include: ['guest']
  })

  for (const reservation of upcomingCheckIns) {
    await emailService.sendCheckInReminder(
      reservation.guest.email,
      reservation
    )
  }
})

// Daily check-out reminders (6 AM on check-out day)
cron.schedule('0 6 * * *', async () => {
  const today = new Date().toISOString().split('T')[0]

  const todaysCheckOuts = await Reservation.findAll({
    where: {
      check_out_date: today,
      status: 'checked_in'
    },
    include: ['guest']
  })

  for (const reservation of todaysCheckOuts) {
    await emailService.sendCheckOutReminder(
      reservation.guest.email,
      reservation
    )
  }
})
```

### Notification Queue System

For high-volume notifications, implement a queue:

```javascript
// services/queueService.js
const Queue = require('bull')
const emailService = require('./emailService')

const emailQueue = new Queue('email-notifications', {
  redis: process.env.REDIS_URL
})

emailQueue.process(async (job) => {
  const { type, data } = job.data

  switch (type) {
    case 'booking-confirmation':
      await emailService.sendBookingConfirmation(data.email, data.booking)
      break
    case 'payment-success':
      await emailService.sendPaymentSuccess(data.email, data.payment)
      break
    // ... other notification types
  }
})

// Usage
emailQueue.add({
  type: 'booking-confirmation',
  data: { email: 'guest@example.com', booking: bookingData }
})
```

### Admin Notifications

#### Dashboard Notifications
- Low occupancy alerts (< 30%)
- Payment failures
- Overdue check-outs
- Maintenance reminders

#### Real-time Notifications (Future Enhancement)
Using WebSockets or Server-Sent Events for real-time updates:

```javascript
// services/notificationService.js
const WebSocket = require('ws')

class NotificationService {
  constructor() {
    this.clients = new Map() // userId -> WebSocket connection
  }

  addClient(userId, ws) {
    this.clients.set(userId, ws)

    ws.on('close', () => {
      this.clients.delete(userId)
    })
  }

  notifyUser(userId, notification) {
    const client = this.clients.get(userId)
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(notification))
    }
  }

  // Broadcast to admin users
  notifyAdmins(notification) {
    for (const [userId, client] of this.clients) {
      // Check if user is admin
      if (this.isAdmin(userId)) {
        this.notifyUser(userId, notification)
      }
    }
  }
}
```

### Notification Preferences

Allow users to customize notification settings:

```sql
CREATE TABLE user_notification_preferences (
    user_id INT PRIMARY KEY,
    email_booking_confirmations BOOLEAN DEFAULT TRUE,
    email_payment_notifications BOOLEAN DEFAULT TRUE,
    email_reminders BOOLEAN DEFAULT TRUE,
    sms_notifications BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Error Handling & Retry Logic

```javascript
// services/emailService.js - Enhanced
async sendEmail(to, subject, template, context, retryCount = 0) {
  try {
    // Send email logic
    await transporter.sendMail(mailOptions)

    // Log success
    await this.logNotification({
      user_id: context.userId,
      type: 'email',
      title: subject,
      message: `Email sent successfully to ${to}`,
      is_sent: true,
      sent_at: new Date()
    })
  } catch (error) {
    console.error('Email sending failed:', error)

    // Log failure
    await this.logNotification({
      user_id: context.userId,
      type: 'email',
      title: subject,
      message: `Failed to send email to ${to}: ${error.message}`,
      is_sent: false
    })

    // Retry logic (max 3 attempts)
    if (retryCount < 3) {
      setTimeout(() => {
        this.sendEmail(to, subject, template, context, retryCount + 1)
      }, Math.pow(2, retryCount) * 1000) // Exponential backoff
    }
  }
}
```

## Deployment Strategy for cPanel

### cPanel Compatibility Requirements

#### Hosting Requirements
- **Node.js Support**: cPanel dengan Node.js selector (versi 18+)
- **MySQL Database**: MySQL 8.0 atau MariaDB 10.5+
- **PHP Support**: Untuk cron job management (minimal 7.4)
- **SSL Certificate**: Let's Encrypt atau SSL berbayar
- **Disk Space**: Minimum 2GB untuk aplikasi + database
- **Memory**: Minimum 1GB RAM (recommended 2GB+)

#### File Structure for cPanel Deployment
```
public_html/
├── dist/                    # Vue.js build files
│   ├── index.html
│   ├── static/
│   └── assets/
├── server/                  # Node.js backend
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── node_modules/
├── .htaccess               # Apache configuration
└── application/            # Alternative backend location
```

### Step-by-Step Deployment Process

#### 1. Domain & SSL Setup
```bash
# Setup domain di cPanel
# 1. Add domain/subdomain
# 2. Install SSL certificate (Let's Encrypt recommended)
# 3. Configure DNS records
```

#### 2. Database Setup
```sql
-- Via cPanel phpMyAdmin atau MySQL Database Wizard
-- Create database and user
CREATE DATABASE penginapan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'cpaneluser_dbuser'@'localhost' IDENTIFIED BY 'strong_password';
GRANT ALL PRIVILEGES ON penginapan_db.* TO 'cpaneluser_dbuser'@'localhost';
FLUSH PRIVILEGES;
```

#### 3. Frontend Deployment
```bash
# Local build process
cd penginapan-frontend
npm install
npm run build

# Upload dist/ folder to public_html/
# Via FTP or cPanel File Manager
```

#### 4. Backend Deployment
```bash
# Setup Node.js application via cPanel
# 1. Go to cPanel > Software > Setup Node.js App
# 2. Create new application:
#    - Node.js version: 18+
#    - Application mode: Production
#    - Application root: public_html/server
#    - Application URL: yourdomain.com/api
#    - Startup file: server.js

# Upload backend files to public_html/server/
# Install dependencies via cPanel Node.js interface
```

#### 5. Environment Configuration
```bash
# Create .env file in server directory
DB_HOST=localhost
DB_USER=cpaneluser_dbuser
DB_PASS=strong_password
DB_NAME=penginapan_db
JWT_SECRET=your_secure_jwt_secret_here
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password
DUITKU_MERCHANT_CODE=D12345
DUITKU_API_KEY=your_duitku_api_key
NODE_ENV=production
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://yourdomain.com/api
```

#### 6. Apache Configuration (.htaccess)
```apache
# public_html/.htaccess
RewriteEngine On

# Handle API routes
RewriteRule ^api/(.*)$ server/$1 [L]

# Handle frontend routes (SPA)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]

# Security headers
<IfModule mod_headers.c>
    Header always set X-Content-Type-Options nosniff
    Header always set X-Frame-Options DENY
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>

# Compression
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
</IfModule>
```

#### 7. Cron Jobs Setup
```bash
# Via cPanel > Advanced > Cron Jobs

# Daily check-in reminders (9 AM)
0 9 * * * /usr/local/bin/node /home/cpaneluser/public_html/server/cron/notifications.js checkin

# Daily check-out reminders (6 AM)
0 6 * * * /usr/local/bin/node /home/cpaneluser/public_html/server/cron/notifications.js checkout

# Monthly reports (1st of month, 9 AM)
0 9 1 * * /usr/local/bin/node /home/cpaneluser/public_html/server/cron/reports.js monthly

# Database backup (daily, 2 AM)
0 2 * * * mysqldump -u cpaneluser_dbuser -p'strong_password' penginapan_db > /home/cpaneluser/backups/db_$(date +\%Y\%m\%d).sql
```

### Alternative Deployment Strategies

#### Option 1: Subdomain for API
```
yourdomain.com (frontend)
api.yourdomain.com (backend)
```

#### Option 2: Port-based Deployment
```
yourdomain.com:3000 (backend API)
yourdomain.com (frontend)
```

#### Option 3: Proxy Configuration
```apache
# Advanced .htaccess with proxy
ProxyPass /api http://localhost:3000/api
ProxyPassReverse /api http://localhost:3000/api
```

### Performance Optimization for cPanel

#### Database Optimization
```sql
-- Enable query cache (if supported)
SET GLOBAL query_cache_size = 268435456;
SET GLOBAL query_cache_type = ON;

-- Optimize MySQL configuration
innodb_buffer_pool_size = 128M
innodb_log_file_size = 32M
query_cache_size = 64M
max_connections = 100
```

#### Node.js Optimization
```javascript
// server.js - Production optimizations
const cluster = require('cluster')
const numCPUs = require('os').cpus().length

if (cluster.isMaster && process.env.NODE_ENV === 'production') {
  // Fork workers
  for (let i = 0; i < Math.min(numCPUs, 4); i++) {
    cluster.fork()
  }

  cluster.on('exit', (worker, code, signal) => {
    console.log(`Worker ${worker.process.pid} died`)
    cluster.fork() // Restart worker
  })
} else {
  // Worker process
  const app = require('./app')
  const server = app.listen(process.env.PORT || 3000)

  // Graceful shutdown
  process.on('SIGTERM', () => {
    server.close(() => {
      console.log('Process terminated')
    })
  })
}
```

#### Caching Strategy
```javascript
// Redis for session storage (if available)
const redis = require('redis')
const session = require('express-session')
const RedisStore = require('connect-redis')(session)

const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
})

app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}))
```

### Monitoring & Maintenance

#### Error Logging
```javascript
// Winston logger configuration
const winston = require('winston')

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
})

// In production, also log to console
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }))
}
```

#### Health Check Endpoint
```javascript
// routes/health.js
router.get('/health', async (req, res) => {
  try {
    // Check database connection
    await sequelize.authenticate()

    // Check external services
    const emailHealth = await checkEmailService()
    const paymentHealth = await checkPaymentService()

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'ok',
        email: emailHealth ? 'ok' : 'error',
        payment: paymentHealth ? 'ok' : 'error'
      }
    })
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    })
  }
})
```

#### Backup Strategy
```bash
# Automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/cpaneluser/backups"

# Database backup
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME > $BACKUP_DIR/db_$DATE.sql

# Files backup
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /home/cpaneluser/public_html/

# Keep only last 30 days
find $BACKUP_DIR -name "*.sql" -mtime +30 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
```

### Security Hardening

#### File Permissions
```bash
# Set proper permissions
chmod 755 /home/cpaneluser/public_html
chmod 644 /home/cpaneluser/public_html/.htaccess
chmod 600 /home/cpaneluser/public_html/server/.env
```

#### Firewall Configuration
```bash
# Via cPanel > Security > Firewall
# Allow only necessary ports: 80, 443, 3306 (MySQL)
```

#### SSL/TLS Configuration
```apache
# Force HTTPS
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# HSTS Header
Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
```

### Troubleshooting Common Issues

#### Node.js Application Not Starting
- Check Node.js version compatibility
- Verify package.json dependencies
- Check server logs: `tail -f ~/logs/nodeapp.log`

#### Database Connection Issues
- Verify database credentials
- Check MySQL user privileges
- Ensure database exists and is accessible

#### Memory Issues
- Monitor memory usage with `htop` or `free -h`
- Implement memory limits in Node.js
- Consider upgrading hosting plan

#### Performance Issues
- Enable compression
- Implement caching
- Optimize database queries
- Use CDN for static assets

## Security Considerations

- Input validation dan sanitization
- SQL injection prevention dengan prepared statements
- XSS protection
- CSRF protection
- Rate limiting
- HTTPS enforcement
- Secure headers dengan Helmet

## Performance Optimization

- Database indexing pada kolom yang sering di-query
- Caching dengan Redis (jika tersedia)
- Image optimization untuk upload kamar
- Lazy loading pada frontend
- API response compression

## Monitoring & Logging

- Winston untuk logging
- Error tracking
- Performance monitoring
- Database query monitoring

## Database Schema Design

### Tabel Utama

#### 1. users
```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role ENUM('admin', 'manager', 'staff', 'guest') DEFAULT 'guest',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 2. room_types
```sql
CREATE TABLE room_types (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL, -- single, double, deluxe, family
    description TEXT,
    base_price DECIMAL(10,2) NOT NULL,
    max_occupancy INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 3. rooms
```sql
CREATE TABLE rooms (
    id INT PRIMARY KEY AUTO_INCREMENT,
    room_number VARCHAR(10) UNIQUE NOT NULL,
    room_type_id INT NOT NULL,
    floor INT,
    status ENUM('available', 'occupied', 'maintenance', 'cleaning') DEFAULT 'available',
    description TEXT,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE CASCADE
);
```

#### 4. room_facilities
```sql
CREATE TABLE room_facilities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL, -- AC, Wi-Fi, TV, Breakfast, etc.
    description TEXT,
    icon VARCHAR(50), -- untuk UI display
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE room_facility_assignments (
    room_id INT,
    facility_id INT,
    PRIMARY KEY (room_id, facility_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (facility_id) REFERENCES room_facilities(id) ON DELETE CASCADE
);
```

#### 5. pricing_rules
```sql
CREATE TABLE pricing_rules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    room_type_id INT,
    name VARCHAR(100) NOT NULL,
    rule_type ENUM('seasonal', 'discount', 'promo') DEFAULT 'seasonal',
    start_date DATE,
    end_date DATE,
    price_modifier DECIMAL(5,2), -- percentage or fixed amount
    modifier_type ENUM('percentage', 'fixed') DEFAULT 'percentage',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE CASCADE
);
```

#### 6. reservations
```sql
CREATE TABLE reservations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    reservation_code VARCHAR(20) UNIQUE NOT NULL,
    guest_id INT NOT NULL,
    room_id INT NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    number_of_guests INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled') DEFAULT 'pending',
    special_requests TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES users(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id)
);
```

#### 7. payments
```sql
CREATE TABLE payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    reservation_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('duitku', 'cash', 'bank_transfer') DEFAULT 'duitku',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    transaction_id VARCHAR(100), -- dari Duitku
    payment_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
);
```

#### 8. notifications
```sql
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('email', 'sms', 'push') DEFAULT 'email',
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Indexes untuk Performance
```sql
-- Indexes untuk reservations
CREATE INDEX idx_reservations_guest_id ON reservations(guest_id);
CREATE INDEX idx_reservations_room_id ON reservations(room_id);
CREATE INDEX idx_reservations_dates ON reservations(check_in_date, check_out_date);
CREATE INDEX idx_reservations_status ON reservations(status);

-- Indexes untuk rooms
CREATE INDEX idx_rooms_room_type ON rooms(room_type_id);
CREATE INDEX idx_rooms_status ON rooms(status);

-- Indexes untuk payments
CREATE INDEX idx_payments_reservation ON payments(reservation_id);
CREATE INDEX idx_payments_status ON payments(payment_status);

-- Indexes untuk notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_sent ON notifications(is_sent);
```

## Reporting & Analytics System

### Dashboard Analytics

#### Key Performance Indicators (KPIs)
```javascript
// services/analyticsService.js
class AnalyticsService {
  async getDashboardStats() {
    const today = new Date()
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)

    // Total rooms and occupancy
    const totalRooms = await Room.count()
    const occupiedRooms = await Room.count({
      where: { status: 'occupied' }
    })

    // Revenue calculations
    const monthlyRevenue = await Payment.sum('amount', {
      where: {
        payment_status: 'paid',
        payment_date: {
          [Op.between]: [startOfMonth, endOfMonth]
        }
      }
    })

    // Active reservations
    const activeReservations = await Reservation.count({
      where: {
        status: ['confirmed', 'checked_in'],
        check_out_date: { [Op.gte]: today }
      }
    })

    // Recent reservations (last 7 days)
    const recentReservations = await Reservation.findAll({
      where: {
        created_at: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      },
      include: ['guest', 'room'],
      limit: 10,
      order: [['created_at', 'DESC']]
    })

    return {
      total_rooms: totalRooms,
      occupied_rooms: occupiedRooms,
      occupancy_rate: (occupiedRooms / totalRooms) * 100,
      monthly_revenue: monthlyRevenue || 0,
      active_reservations: activeReservations,
      recent_reservations: recentReservations
    }
  }
}
```

### Revenue Reports

#### Monthly Revenue Report
```javascript
async getRevenueReport(filters = {}) {
  const { start_date, end_date, group_by = 'month' } = filters

  let dateTrunc, groupFormat

  switch (group_by) {
    case 'month':
      dateTrunc = sequelize.fn('DATE_FORMAT', sequelize.col('payment_date'), '%Y-%m')
      groupFormat = 'YYYY-MM'
      break
    case 'week':
      dateTrunc = sequelize.fn('DATE_FORMAT', sequelize.col('payment_date'), '%Y-%U')
      groupFormat = 'YYYY-WW'
      break
    case 'day':
      dateTrunc = sequelize.fn('DATE_FORMAT', sequelize.col('payment_date'), '%Y-%m-%d')
      groupFormat = 'YYYY-MM-DD'
      break
  }

  const revenueData = await Payment.findAll({
    attributes: [
      [dateTrunc, 'period'],
      [sequelize.fn('SUM', sequelize.col('amount')), 'revenue'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'transactions']
    ],
    where: {
      payment_status: 'paid',
      payment_date: {
        [Op.between]: [start_date, end_date]
      }
    },
    group: [dateTrunc],
    order: [[dateTrunc, 'ASC']],
    raw: true
  })

  return revenueData.map(item => ({
    period: item.period,
    revenue: parseFloat(item.revenue),
    transactions: parseInt(item.transactions)
  }))
}
```

#### Occupancy Rate Report
```javascript
async getOccupancyReport(filters = {}) {
  const { start_date, end_date } = filters

  // Get all rooms
  const totalRooms = await Room.count()

  // Generate date range
  const dates = []
  const currentDate = new Date(start_date)
  const endDate = new Date(end_date)

  while (currentDate <= endDate) {
    dates.push(new Date(currentDate))
    currentDate.setDate(currentDate.getDate() + 1)
  }

  const occupancyData = []

  for (const date of dates) {
    const dateStr = date.toISOString().split('T')[0]

    // Count occupied rooms for this date
    const occupiedCount = await Reservation.count({
      where: {
        status: ['confirmed', 'checked_in'],
        check_in_date: { [Op.lte]: dateStr },
        check_out_date: { [Op.gt]: dateStr }
      }
    })

    occupancyData.push({
      date: dateStr,
      occupancy_rate: (occupiedCount / totalRooms) * 100,
      occupied_rooms: occupiedCount,
      available_rooms: totalRooms - occupiedCount
    })
  }

  return occupancyData
}
```

### Guest Analytics

#### Guest Behavior Report
```javascript
async getGuestReport(filters = {}) {
  const { start_date, end_date } = filters

  const guestData = await Reservation.findAll({
    attributes: [
      'guest_id',
      [sequelize.fn('COUNT', sequelize.col('id')), 'total_stays'],
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'total_spent'],
      [sequelize.fn('AVG', sequelize.col('total_amount')), 'avg_spent_per_stay'],
      [sequelize.fn('MAX', sequelize.col('created_at')), 'last_visit'],
      [sequelize.fn('MIN', sequelize.col('created_at')), 'first_visit']
    ],
    include: [{
      model: User,
      as: 'guest',
      attributes: ['full_name', 'email', 'phone']
    }],
    where: {
      status: 'checked_out',
      check_out_date: {
        [Op.between]: [start_date, end_date]
      }
    },
    group: ['guest_id'],
    having: sequelize.literal('COUNT(id) > 0'),
    order: [[sequelize.fn('SUM', sequelize.col('total_amount')), 'DESC']],
    raw: true
  })

  return guestData.map(item => ({
    guest_id: item.guest_id,
    guest_name: item['guest.full_name'],
    email: item['guest.email'],
    phone: item['guest.phone'],
    total_stays: parseInt(item.total_stays),
    total_spent: parseFloat(item.total_spent),
    avg_spent_per_stay: parseFloat(item.avg_spent_per_stay),
    last_visit: item.last_visit,
    first_visit: item.first_visit
  }))
}
```

### Room Performance Analytics

#### Room Utilization Report
```javascript
async getRoomPerformanceReport(filters = {}) {
  const { start_date, end_date } = filters

  const roomStats = await Reservation.findAll({
    attributes: [
      'room_id',
      [sequelize.fn('COUNT', sequelize.col('id')), 'total_bookings'],
      [sequelize.fn('SUM', sequelize.col('total_amount')), 'total_revenue'],
      [sequelize.fn('AVG', sequelize.col('total_amount')), 'avg_revenue_per_booking'],
      [sequelize.fn('DATEDIFF',
        sequelize.fn('MAX', sequelize.col('check_out_date')),
        sequelize.fn('MIN', sequelize.col('check_in_date'))
      ), 'total_occupied_days']
    ],
    include: [{
      model: Room,
      attributes: ['room_number', 'room_type_id'],
      include: [{
        model: RoomType,
        attributes: ['name', 'base_price']
      }]
    }],
    where: {
      status: 'checked_out',
      check_out_date: {
        [Op.between]: [start_date, end_date]
      }
    },
    group: ['room_id'],
    order: [[sequelize.fn('SUM', sequelize.col('total_amount')), 'DESC']],
    raw: true
  })

  // Calculate total possible days in period
  const totalDays = Math.ceil(
    (new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24)
  )

  return roomStats.map(item => ({
    room_id: item.room_id,
    room_number: item['room.room_number'],
    room_type: item['room.room_type.name'],
    total_bookings: parseInt(item.total_bookings),
    total_revenue: parseFloat(item.total_revenue),
    avg_revenue_per_booking: parseFloat(item.avg_revenue_per_booking),
    occupied_days: parseInt(item.total_occupied_days || 0),
    utilization_rate: ((parseInt(item.total_occupied_days || 0)) / totalDays) * 100
  }))
}
```

### Advanced Analytics (Future Enhancements)

#### Predictive Analytics
- **Demand Forecasting**: Predict occupancy rates for future dates
- **Revenue Forecasting**: Estimate future revenue based on historical data
- **Price Optimization**: Suggest optimal pricing based on demand patterns

#### Customer Segmentation
- **VIP Guests**: High spenders (> certain threshold)
- **Frequent Visitors**: Multiple stays per year
- **Seasonal Guests**: Book during specific periods
- **Last-minute Bookers**: Short notice reservations

### Report Export Functionality

#### PDF Report Generation
```javascript
// services/reportService.js
const puppeteer = require('puppeteer')
const handlebars = require('handlebars')

class ReportService {
  async generateRevenueReportPDF(filters) {
    const data = await analyticsService.getRevenueReport(filters)

    const template = handlebars.compile(revenueReportTemplate)
    const html = template({
      data,
      filters,
      generatedAt: new Date().toLocaleString('id-ID')
    })

    const browser = await puppeteer.launch()
    const page = await browser.newPage()
    await page.setContent(html)
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true
    })

    await browser.close()
    return pdf
  }
}
```

#### Excel Export
```javascript
const ExcelJS = require('exceljs')

async generateRevenueReportExcel(filters) {
  const data = await analyticsService.getRevenueReport(filters)

  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Revenue Report')

  // Add headers
  worksheet.columns = [
    { header: 'Period', key: 'period' },
    { header: 'Revenue', key: 'revenue' },
    { header: 'Transactions', key: 'transactions' }
  ]

  // Add data
  worksheet.addRows(data)

  // Style the worksheet
  worksheet.getRow(1).font = { bold: true }

  return await workbook.xlsx.writeBuffer()
}
```

### Scheduled Reports

#### Automated Report Generation
```javascript
// cron/reports.js
const cron = require('node-cron')
const reportService = require('../services/reportService')

// Monthly report on the 1st of each month
cron.schedule('0 9 1 * *', async () => {
  const lastMonth = new Date()
  lastMonth.setMonth(lastMonth.getMonth() - 1)

  const startDate = new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1)
  const endDate = new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0)

  const filters = {
    start_date: startDate.toISOString().split('T')[0],
    end_date: endDate.toISOString().split('T')[0]
  }

  // Generate and email monthly report
  const pdfBuffer = await reportService.generateRevenueReportPDF(filters)

  await emailService.sendMonthlyReport(
    'admin@penginapan.com',
    pdfBuffer,
    lastMonth.toLocaleString('id-ID', { month: 'long', year: 'numeric' })
  )
})
```

## Implementation Roadmap & Next Steps

### Phase 1: Core Infrastructure (Week 1-2)
- [ ] Setup project structure (frontend + backend)
- [ ] Configure database schema and migrations
- [ ] Implement authentication system (JWT)
- [ ] Basic user management (CRUD operations)
- [ ] Setup API routing and middleware

### Phase 2: Room Management (Week 3-4)
- [ ] Room CRUD operations
- [ ] Room type management
- [ ] Facility management
- [ ] Image upload for rooms
- [ ] Room availability calendar

### Phase 3: Reservation System (Week 5-6)
- [ ] Reservation creation and management
- [ ] Date availability checking
- [ ] Pricing calculation with rules
- [ ] Reservation status workflow
- [ ] Guest profile management

### Phase 4: Payment Integration (Week 7-8)
- [ ] Duitku payment gateway integration
- [ ] Payment status tracking
- [ ] Callback handling
- [ ] Refund processing
- [ ] Payment history

### Phase 5: Notification System (Week 9-10)
- [ ] Email service setup (SMTP)
- [ ] Automated notifications (booking, payment, reminders)
- [ ] Cron job scheduling
- [ ] Notification templates
- [ ] Admin notifications

### Phase 6: Reporting & Analytics (Week 11-12)
- [ ] Dashboard with KPIs
- [ ] Revenue reports
- [ ] Occupancy reports
- [ ] Guest analytics
- [ ] Report export (PDF/Excel)

### Phase 7: Frontend Development (Week 13-16)
- [ ] Vue.js application setup
- [ ] Authentication UI
- [ ] Dashboard and navigation
- [ ] Room management interface
- [ ] Reservation booking system
- [ ] Admin panels and reports

### Phase 8: Testing & Deployment (Week 17-18)
- [ ] Unit and integration testing
- [ ] End-to-end testing
- [ ] Performance optimization
- [ ] cPanel deployment
- [ ] Production monitoring setup

### Phase 9: Launch & Maintenance (Week 19+)
- [ ] User acceptance testing
- [ ] Production deployment
- [ ] Monitoring and maintenance
- [ ] User training and documentation

## Technology Stack Summary

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MySQL 8.0
- **ORM**: Sequelize
- **Authentication**: JWT
- **Validation**: Joi
- **Email**: Nodemailer
- **Scheduling**: node-cron
- **Security**: Helmet, bcrypt, CORS

### Frontend
- **Framework**: Vue.js 3 (Composition API)
- **Routing**: Vue Router 4
- **State Management**: Pinia
- **UI Framework**: Vuetify 3
- **HTTP Client**: Axios
- **Charts**: Chart.js
- **Build Tool**: Vite

### External Services
- **Payment Gateway**: Duitku
- **Email Service**: Custom SMTP (Gmail, SendGrid, etc.)
- **Hosting**: cPanel shared hosting

## Development Best Practices

### Code Quality
- ESLint and Prettier configuration
- Pre-commit hooks with Husky
- Unit testing with Jest
- API testing with Supertest
- Code coverage reporting

### Security
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF protection
- Secure headers
- Rate limiting

### Performance
- Database query optimization
- Caching strategies
- Image optimization
- Lazy loading
- Bundle optimization

### Monitoring
- Error logging with Winston
- Performance monitoring
- Database query monitoring
- Health check endpoints
- Automated backups

## Risk Assessment & Mitigation

### Technical Risks
- **cPanel Compatibility**: Mitigated by choosing widely supported technologies
- **Payment Gateway Issues**: Comprehensive error handling and fallback mechanisms
- **Email Delivery**: Multiple SMTP providers and retry logic
- **Database Performance**: Proper indexing and query optimization

### Business Risks
- **Data Security**: Encryption, regular backups, access controls
- **System Downtime**: Redundant systems, monitoring, quick recovery procedures
- **Payment Failures**: Transaction monitoring, manual intervention capabilities
- **User Adoption**: Intuitive UI, comprehensive documentation, training

## Success Metrics

### Technical Metrics
- System uptime: >99.5%
- Response time: <2 seconds for API calls
- Error rate: <1%
- Payment success rate: >98%

### Business Metrics
- User registration rate
- Booking conversion rate
- Average booking value
- Customer satisfaction score
- Revenue growth

## Future Enhancements

- Mobile app dengan React Native
- Multi-language support
- Advanced analytics dengan machine learning
- Integration dengan channel manager (Booking.com, Agoda)
- Loyalty program
- Housekeeping management module
- Real-time chat support
- Integration dengan travel agencies
- Dynamic pricing engine
- Guest mobile check-in