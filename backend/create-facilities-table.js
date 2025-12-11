const mysql = require('mysql2/promise');
require('dotenv').config();

async function createFacilitiesTable() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASS || '',
      database: process.env.DB_NAME || 'penginapan_db'
    });

    console.log('Connected to database');

    // Create facilities table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS facilities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT NOT NULL,
        icon VARCHAR(50) NOT NULL
      )
    `);

    console.log('Facilities table created successfully');

    // Insert initial facilities
    const facilities = [
      { name: 'Wi-Fi', description: 'High-speed internet access', icon: 'wifi' },
      { name: 'AC', description: 'Air conditioning', icon: 'air-conditioner' },
      { name: 'TV', description: 'Television with cable channels', icon: 'television' },
      { name: 'Breakfast', description: 'Complimentary breakfast', icon: 'food' },
      { name: 'Mini Bar', description: 'In-room mini bar', icon: 'glass-cocktail' },
      { name: 'Safe', description: 'In-room safe', icon: 'safe' },
      { name: 'Balcony', description: 'Private balcony', icon: 'balcony' },
      { name: 'Jacuzzi', description: 'In-room jacuzzi', icon: 'hot-tub' }
    ];

    for (const facility of facilities) {
      await connection.execute(
        'INSERT IGNORE INTO facilities (name, description, icon) VALUES (?, ?, ?)',
        [facility.name, facility.description, facility.icon]
      );
    }

    console.log('Facilities data inserted successfully');

  } catch (error) {
    console.error('Error creating facilities table:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createFacilitiesTable();