# Panduan Menjalankan Aplikasi Management Penginapan dengan WampServer

## 📋 **Persyaratan Sistem**

### Software yang Dibutuhkan:
- **WampServer** (versi terbaru) - untuk Apache, MySQL, dan PHP
- **Node.js** (versi 18+) - untuk menjalankan backend
- **Git** - untuk cloning repository (opsional)

### Hardware Requirements:
- RAM: Minimum 4GB, recommended 8GB+
- Storage: Minimum 2GB free space
- OS: Windows 10/11

## 🚀 **Langkah-langkah Instalasi**

### Step 1: Install WampServer

1. **Download WampServer** dari situs resmi: https://www.wampserver.com/
2. **Install WampServer** dengan mengikuti wizard instalasi
3. **Start WampServer** - Klik ikon WampServer di system tray
4. **Pastikan semua services aktif** (Apache, MySQL, PHP):
   - Icon WampServer harus berwarna hijau
   - Klik "Start All Services" jika belum aktif

### Step 2: Install Node.js

1. **Download Node.js** dari https://nodejs.org/ (versi LTS 18+)
2. **Install Node.js** dengan default settings
3. **Verifikasi instalasi**:
   ```bash
   node --version
   npm --version
   ```

### Step 3: Setup Database MySQL

1. **Buka phpMyAdmin**:
   - Klik ikon WampServer → phpMyAdmin
   - Atau buka browser: http://localhost/phpmyadmin

2. **Buat database baru**:
   - Klik "New" di sidebar kiri
   - Database name: `penginapan_db`
   - Collation: `utf8mb4_unicode_ci`
   - Klik "Create"

3. **Import schema database**:
   - Pilih database `penginapan_db`
   - Klik tab "Import"
   - Pilih file `production/database/schema.sql`
   - Klik "Go" untuk import

4. **Verifikasi data**:
   - Database harus berisi tabel: users, rooms, reservations, payments, dll.
   - User admin default: username `admin`, password `admin123`

## 📁 **Struktur Folder**

Buat struktur folder berikut di drive Anda (contoh: `D:\Projects`):

```
D:\Projects\
├── penginapan-backend\    # Backend Node.js
├── penginapan-frontend\   # Frontend Vue.js
└── wamp-setup\           # File konfigurasi WampServer (opsional)
```

## ⚙️ **Konfigurasi Backend**

### Step 1: Setup Backend

1. **Extract/copy backend files** ke folder `penginapan-backend`
2. **Buka Command Prompt** dan navigasi ke folder backend:
   ```bash
   cd D:\Projects\penginapan-backend
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Konfigurasi environment variables**:
   - Copy `.env.example` ke `.env`
   - Edit file `.env` dengan konfigurasi berikut:

   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=          # Kosongkan jika tidak ada password
   DB_NAME=penginapan_db
   DB_PORT=3306

   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here_change_this_in_production
   JWT_EXPIRE=15m
   JWT_REFRESH_EXPIRE=7d

   # Server Configuration
   NODE_ENV=development
   PORT=3000

   # Frontend URL
   FRONTEND_URL=http://localhost:8080

   # Email Configuration (untuk testing)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password

   # Duitku Payment (opsional untuk testing)
   DUITKU_MERCHANT_CODE=your_merchant_code
   DUITKU_API_KEY=your_api_key
   ```

### Step 2: Test Database Connection

1. **Jalankan backend** untuk test koneksi:
   ```bash
   npm run dev
   ```

2. **Cek output**:
   - Harus muncul: "Database connection established successfully"
   - Server running di: http://localhost:3000

3. **Stop server** dengan `Ctrl+C`

## 🎨 **Konfigurasi Frontend**

### Step 1: Setup Frontend

1. **Extract/copy frontend files** ke folder `penginapan-frontend`
2. **Buka Command Prompt** baru dan navigasi ke folder frontend:
   ```bash
   cd D:\Projects\penginapan-frontend
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Konfigurasi environment**:
   - Edit file `.env` (jika ada) atau buat baru:

   ```env
   VITE_API_URL=http://localhost:3000/api
   VITE_APP_NAME=Penginapan Management
   ```

### Step 2: Build Frontend

1. **Build aplikasi**:
   ```bash
   npm run build
   ```

2. **Copy hasil build** ke folder WampServer:
   - Copy isi folder `dist/` ke `C:\wamp64\www\penginapan\`
   - Atau buat folder baru di `www`: `C:\wamp64\www\penginapan\`

## 🌐 **Konfigurasi WampServer untuk Frontend**

### Step 1: Setup Virtual Host (Opsional tapi Recommended)

1. **Buka file hosts**:
   - Lokasi: `C:\Windows\System32\drivers\etc\hosts`
   - Tambahkan baris: `127.0.0.1 penginapan.local`

2. **Konfigurasi Apache**:
   - Buka: `C:\wamp64\bin\apache\apache2.4.XX\conf\extra\httpd-vhosts.conf`
   - Tambahkan konfigurasi:

   ```apache
   <VirtualHost *:80>
       ServerName penginapan.local
       DocumentRoot "C:/wamp64/www/penginapan"
       DirectoryIndex index.html

       <Directory "C:/wamp64/www/penginapan">
           Options Indexes FollowSymLinks
           AllowOverride All
           Require all granted
       </Directory>
   </VirtualHost>
   ```

3. **Restart WampServer**:
   - Klik ikon WampServer → Restart All Services

## 🚀 **Menjalankan Aplikasi**

### Step 1: Start Backend

1. **Buka Command Prompt** di folder backend:
   ```bash
   cd D:\Projects\penginapan-backend
   npm run dev
   ```

2. **Verifikasi backend running**:
   - Buka browser: http://localhost:3000
   - Harus muncul: "API Server Running"

### Step 2: Start Frontend

1. **Buka browser** dan akses:
   - Dengan virtual host: http://penginapan.local
   - Tanpa virtual host: http://localhost/penginapan/

2. **Login ke aplikasi**:
   - Username: `admin`
   - Password: `admin123`

## 🔧 **Troubleshooting**

### Problem 1: Port 3000 Conflict

**Error**: "Port 3000 already in use"

**Solution**:
- Ganti port di file `.env` backend: `PORT=3001`
- Update frontend `.env`: `VITE_API_URL=http://localhost:3001/api`

### Problem 2: MySQL Connection Failed

**Error**: "Database connection failed"

**Solutions**:
1. Pastikan WampServer MySQL running (ikon hijau)
2. Cek credentials di `.env`:
   - `DB_HOST=localhost`
   - `DB_USER=root`
   - `DB_PASS=` (kosong)
   - `DB_NAME=penginapan_db`
3. Cek port MySQL (default: 3306)

### Problem 3: Frontend Not Loading

**Error**: "Cannot connect to API"

**Solutions**:
1. Pastikan backend running di port 3000
2. Cek CORS settings di backend
3. Verifikasi API URL di frontend `.env`

### Problem 4: Email Not Working

**Solution**:
- Untuk testing, email bisa dinonaktifkan sementara
- Atau setup Gmail SMTP dengan app password

### Problem 5: Build Failed

**Solutions**:
1. Clear npm cache: `npm cache clean --force`
2. Delete node_modules: `rmdir /s node_modules`
3. Reinstall: `npm install`
4. Pastikan Node.js versi 18+

## 📊 **Testing Aplikasi**

### Test Cases Utama:

1. **Login System**:
   - Login dengan admin credentials
   - Cek role-based access

2. **Room Management**:
   - View daftar kamar
   - Add/Edit/Delete kamar

3. **Reservation System**:
   - Buat reservasi baru
   - Cek availability calendar
   - Update reservation status

4. **Payment Integration**:
   - Test payment flow (jika Duitku configured)
   - Check payment status

5. **Reports & Analytics**:
   - View dashboard KPIs
   - Generate revenue reports
   - Check occupancy rates

## 🔄 **Development Workflow**

### Untuk Development:

1. **Backend**: `npm run dev` (auto-restart dengan nodemon)
2. **Frontend**: `npm run dev` (hot reload dengan Vite)
3. **Database**: Gunakan phpMyAdmin untuk view/edit data

### Untuk Production:

1. **Build frontend**: `npm run build`
2. **Copy dist/** ke WampServer www folder
3. **Start backend**: `npm start`
4. **Configure Apache virtual host**

## 📞 **Support**

Jika mengalami masalah:

1. **Cek logs**:
   - Backend: Terminal output
   - Frontend: Browser developer tools
   - Apache: `C:\wamp64\logs\apache_error.log`

2. **Common Issues**:
   - Port conflicts
   - Database connection
   - File permissions
   - Node.js version compatibility

3. **Reset Setup**:
   - Stop all services
   - Clear databases
   - Re-import schema
   - Restart services

## ✅ **Checklist Setup Berhasil**

- [ ] WampServer installed dan running
- [ ] Node.js installed (versi 18+)
- [ ] Database `penginapan_db` created dan schema imported
- [ ] Backend dependencies installed
- [ ] Backend `.env` configured
- [ ] Backend running di port 3000
- [ ] Frontend built dan copied ke WampServer
- [ ] Frontend accessible via browser
- [ ] Login berhasil dengan admin credentials
- [ ] Dashboard dan menu utama berfungsi

**Selamat! Aplikasi Management Penginapan Anda sudah siap digunakan!** 🎉🏨