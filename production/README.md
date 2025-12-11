# Production Deployment Guide - Penginapan Management System

## Overview
Complete hotel management system with backend (Node.js/Express) and frontend (Vue.js/Vuetify) ready for cPanel deployment.

## Project Structure
```
production/
├── backend/          # Node.js API server
├── frontend/         # Vue.js SPA
├── database/         # SQL schema files
└── docs/            # Deployment documentation
```

## Quick Start

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database and email settings
npm run migrate
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with API URL
npm run build
```

### 3. Database Setup
- Import `database/schema.sql` to MySQL
- Configure database connection in backend/.env

## Features Included

### ✅ Core Features
- **User Management**: Multi-role authentication (Admin, Manager, Staff, Guest)
- **Room Management**: CRUD operations with status tracking
- **Reservation System**: Complete booking workflow
- **Payment Integration**: Duitku gateway with callbacks
- **Email Notifications**: Automated SMTP notifications
- **Analytics Dashboard**: KPIs and reporting

### ✅ Technical Features
- JWT authentication with role-based access
- RESTful API with proper error handling
- MySQL database with Sequelize ORM
- Vue.js 3 with Vuetify UI components
- Responsive design for mobile/desktop
- Cron jobs for automated tasks

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Guest registration
- `GET /api/auth/me` - Get current user

### Rooms
- `GET /api/rooms` - List rooms with filters
- `POST /api/rooms` - Create room (Manager+)
- `PUT /api/rooms/:id` - Update room (Manager+)
- `DELETE /api/rooms/:id` - Delete room (Manager+)

### Reservations
- `GET /api/reservations` - List reservations
- `POST /api/reservations` - Create reservation
- `PUT /api/reservations/:id` - Update reservation
- `POST /api/reservations/:id/check-in` - Check-in
- `POST /api/reservations/:id/check-out` - Check-out

### Payments
- `POST /api/payments/initiate` - Start payment
- `POST /api/payments/callback` - Payment callback
- `GET /api/payments` - Payment history

### Reports
- `GET /api/reports/dashboard` - Dashboard stats
- `GET /api/reports/revenue` - Revenue reports
- `GET /api/reports/occupancy` - Occupancy reports
- `GET /api/reports/guests` - Guest analytics

## Environment Variables

### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_USER=your_db_user
DB_PASS=your_db_password
DB_NAME=penginapan_db

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Duitku Payment
DUITKU_MERCHANT_CODE=your_merchant_code
DUITKU_API_KEY=your_api_key

# App
NODE_ENV=production
PORT=3000
FRONTEND_URL=http://localhost:8080
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:3000/api
VITE_APP_NAME=Penginapan Management
```

## Database Schema

### Tables
- `users` - User accounts and profiles
- `room_types` - Room categories (Standard, Deluxe, etc.)
- `rooms` - Individual room details
- `room_facilities` - Available amenities
- `reservations` - Booking records
- `payments` - Payment transactions
- `notifications` - Email notification logs

## Deployment Checklist

### Pre-deployment
- [ ] Database created and schema imported
- [ ] Environment variables configured
- [ ] Email service credentials set
- [ ] Duitku payment credentials configured
- [ ] Domain/SSL certificate ready

### Backend Deployment
- [ ] Node.js version 18+ available
- [ ] Dependencies installed (`npm install`)
- [ ] Database connection tested
- [ ] Email service tested
- [ ] Application started successfully

### Frontend Deployment
- [ ] Build process completed (`npm run build`)
- [ ] Static files uploaded to web server
- [ ] API endpoints accessible
- [ ] Responsive design tested

### Post-deployment
- [ ] User registration/login tested
- [ ] Room booking flow tested
- [ ] Payment integration tested
- [ ] Email notifications working
- [ ] Admin dashboard accessible

## Troubleshooting

### Common Issues
1. **Database Connection Failed**
   - Check database credentials
   - Verify database exists
   - Ensure user has proper permissions

2. **Email Not Sending**
   - Verify SMTP credentials
   - Check Gmail app password
   - Test SMTP connection

3. **Payment Integration Issues**
   - Verify Duitku credentials
   - Check callback URL configuration
   - Test payment flow in sandbox mode

4. **Frontend Build Issues**
   - Ensure Node.js version compatibility
   - Check environment variables
   - Verify API endpoints are accessible

## Support

For technical support or questions:
- Check the logs in `backend/logs/`
- Verify environment configuration
- Test API endpoints individually
- Review database connections

## Version
Current Version: 1.0.0
Last Updated: November 2025