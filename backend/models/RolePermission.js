const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/database')

const RolePermission = sequelize.define('RolePermission', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  role: {
    type: DataTypes.ENUM('admin', 'manager', 'staff'),
    allowNull: false
  },
  permission_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'permissions',
      key: 'id'
    }
  }
}, {
  tableName: 'role_permissions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    { fields: ['role'] },
    { fields: ['permission_id'] },
    { fields: ['role', 'permission_id'], unique: true }
  ]
})

// Define associations
RolePermission.associate = (models) => {
  RolePermission.belongsTo(models.Permission, {
    foreignKey: 'permission_id',
    as: 'permission'
  })
}

module.exports = RolePermission