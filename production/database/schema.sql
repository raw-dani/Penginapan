-- Penginapan Management System Database Schema
-- MySQL 8.0+ Compatible
-- Run this script to initialize the database

-- Create database
CREATE DATABASE IF NOT EXISTS penginapan_db
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE penginapan_db;

-- Users table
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

-- Room types table
CREATE TABLE room_types (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    base_price DECIMAL(10,2) NOT NULL,
    max_occupancy INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Rooms table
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

-- Room facilities table
CREATE TABLE room_facilities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Room facility assignments (many-to-many)
CREATE TABLE room_facility_assignments (
    room_id INT,
    facility_id INT,
    PRIMARY KEY (room_id, facility_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (facility_id) REFERENCES room_facilities(id) ON DELETE CASCADE
);

-- Pricing rules table
CREATE TABLE pricing_rules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    room_type_id INT,
    name VARCHAR(100) NOT NULL,
    rule_type ENUM('seasonal', 'discount', 'promo') DEFAULT 'seasonal',
    start_date DATE,
    end_date DATE,
    price_modifier DECIMAL(5,2),
    modifier_type ENUM('percentage', 'fixed') DEFAULT 'percentage',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE CASCADE
);

-- Reservations table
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

-- Payments table
CREATE TABLE payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    reservation_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('duitku', 'cash', 'bank_transfer') DEFAULT 'duitku',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    transaction_id VARCHAR(100),
    payment_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE
);

-- Notifications table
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

-- Indexes for performance
CREATE INDEX idx_reservations_guest_id ON reservations(guest_id);
CREATE INDEX idx_reservations_room_id ON reservations(room_id);
CREATE INDEX idx_reservations_dates ON reservations(check_in_date, check_out_date);
CREATE INDEX idx_reservations_status ON reservations(status);

CREATE INDEX idx_rooms_room_type ON rooms(room_type_id);
CREATE INDEX idx_rooms_status ON rooms(status);

CREATE INDEX idx_payments_reservation ON payments(reservation_id);
CREATE INDEX idx_payments_status ON payments(payment_status);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_sent ON notifications(is_sent);

-- Insert default data

-- Default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@penginapan.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6fYzYXtqO', 'Administrator', 'admin');

-- Room types
INSERT INTO room_types (name, description, base_price, max_occupancy) VALUES
('Standard', 'Standard room with basic amenities', 150000.00, 2),
('Deluxe', 'Deluxe room with premium amenities', 250000.00, 2),
('Family', 'Family room for up to 4 people', 350000.00, 4),
('Suite', 'Luxury suite with separate living area', 500000.00, 4);

-- Sample rooms
INSERT INTO rooms (room_number, room_type_id, floor, description) VALUES
('101', 1, 1, 'Standard room with city view'),
('102', 1, 1, 'Standard room with garden view'),
('201', 2, 2, 'Deluxe room with balcony'),
('202', 2, 2, 'Deluxe room with mountain view'),
('301', 3, 3, 'Family room with connecting door'),
('401', 4, 4, 'Executive suite with jacuzzi');

-- Room facilities
INSERT INTO room_facilities (name, description, icon) VALUES
('Wi-Fi', 'High-speed internet access', 'wifi'),
('AC', 'Air conditioning', 'air-conditioner'),
('TV', 'Television with cable channels', 'television'),
('Breakfast', 'Complimentary breakfast', 'food'),
('Mini Bar', 'In-room mini bar', 'glass-cocktail'),
('Safe', 'In-room safe', 'safe'),
('Balcony', 'Private balcony', 'balcony'),
('Jacuzzi', 'In-room jacuzzi', 'hot-tub');

-- Assign facilities to rooms
INSERT INTO room_facility_assignments (room_id, facility_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), -- Room 101
(2, 1), (2, 2), (2, 3), (2, 4), -- Room 102
(3, 1), (3, 2), (3, 3), (3, 4), (3, 5), (3, 7), -- Room 201
(4, 1), (4, 2), (4, 3), (4, 4), (4, 5), (4, 7), -- Room 202
(5, 1), (5, 2), (5, 3), (5, 4), (5, 5), (5, 6), -- Room 301
(6, 1), (6, 2), (6, 3), (6, 4), (6, 5), (6, 6), (6, 7), (6, 8); -- Room 401