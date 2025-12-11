const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');
const { User } = require('./models');
const { sequelize, connectDB } = require('./config/database');

// Load environment variables
const envPath = path.resolve(__dirname, '.env');
console.log('Attempting to load environment variables from:', envPath);
dotenv.config({ path: envPath });

(async () => {
  try {
    console.log('Starting admin password reset process...');

    // Log environment variables
    console.log('Environment variables:');
    console.log('DB_HOST:', process.env.DB_HOST);
    console.log('DB_USER:', process.env.DB_USER);
    console.log('DB_PASS:', process.env.DB_PASS ? '*****' : 'empty');
    console.log('DB_NAME:', process.env.DB_NAME);
    console.log('NODE_ENV:', process.env.NODE_ENV);

    // Log database configuration
    console.log('Database configuration:');
    console.log('Host:', sequelize.config.host);
    console.log('Username:', sequelize.config.username);
    console.log('Password:', sequelize.config.password ? '*****' : 'empty');
    console.log('Database:', sequelize.config.database);
    console.log('Dialect:', sequelize.config.dialect);

    // Test database connection
    console.log('Testing database connection...');
    await connectDB();
    console.log('Database connection test successful.');

    const newPassword = 'admin123';
    console.log('Generating password hash...');
    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash(newPassword, salt);

    console.log('Updating admin password in database...');
    const [updated] = await User.update(
      { password_hash: hash },
      { where: { email: 'admin@penginapan.com' } }
    );

    if (updated) {
      console.log('Admin password reset successfully.');
    } else {
      console.log('Admin user not found. No changes made.');
    }
  } catch (err) {
    console.error('Error resetting admin password:', err);
    console.error('Full error details:', err);
  } finally {
    console.log('Process completed.');
    process.exit();
  }
})();