const { Permission, RolePermission, User } = require('../models')
const { Op } = require('sequelize')

// Get all permissions
exports.getPermissions = async (req, res) => {
  try {
    const { module, action, search } = req.query

    let whereClause = {}

    if (module) {
      whereClause.module = module
    }

    if (action) {
      whereClause.action = action
    }

    if (search) {
      whereClause = {
        ...whereClause,
        [Op.or]: [
          { name: { [Op.like]: `%${search}%` } },
          { display_name: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } }
        ]
      }
    }

    const permissions = await Permission.findAll({
      where: whereClause,
      order: [['module', 'ASC'], ['action', 'ASC']]
    })

    res.json({
      success: true,
      data: { permissions }
    })
  } catch (error) {
    console.error('Get permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get permissions'
    })
  }
}

// Get permissions grouped by module
exports.getPermissionsGrouped = async (req, res) => {
  try {
    const permissions = await Permission.findAll({
      where: { is_active: true },
      order: [['module', 'ASC'], ['action', 'ASC']]
    })

    // Group permissions by module
    const groupedPermissions = permissions.reduce((acc, permission) => {
      if (!acc[permission.module]) {
        acc[permission.module] = []
      }
      acc[permission.module].push(permission)
      return acc
    }, {})

    res.json({
      success: true,
      data: { groupedPermissions }
    })
  } catch (error) {
    console.error('Get grouped permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get grouped permissions'
    })
  }
}

// Get role permissions
exports.getRolePermissions = async (req, res) => {
  try {
    const { role } = req.params

    if (!['admin', 'manager', 'staff'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role'
      })
    }

    const rolePermissions = await RolePermission.findAll({
      where: { role },
      include: [{
        model: Permission,
        as: 'permission',
        where: { is_active: true }
      }],
      order: [['permission', 'module', 'ASC'], ['permission', 'action', 'ASC']]
    })

    const permissions = rolePermissions.map(rp => rp.permission)

    res.json({
      success: true,
      data: { permissions }
    })
  } catch (error) {
    console.error('Get role permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get role permissions'
    })
  }
}

// Update role permissions
exports.updateRolePermissions = async (req, res) => {
  try {
    const { role } = req.params
    const { permissionIds } = req.body

    if (!['admin', 'manager', 'staff'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role'
      })
    }

    // Validate permission IDs exist
    if (permissionIds && permissionIds.length > 0) {
      const existingPermissions = await Permission.findAll({
        where: { id: permissionIds, is_active: true }
      })

      if (existingPermissions.length !== permissionIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Some permission IDs are invalid'
        })
      }
    }

    // Remove existing role permissions
    await RolePermission.destroy({
      where: { role }
    })

    // Add new role permissions
    if (permissionIds && permissionIds.length > 0) {
      const rolePermissions = permissionIds.map(permissionId => ({
        role,
        permission_id: permissionId
      }))

      await RolePermission.bulkCreate(rolePermissions)
    }

    res.json({
      success: true,
      message: `Permissions updated for ${role} role`
    })
  } catch (error) {
    console.error('Update role permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update role permissions'
    })
  }
}

// Get user permissions (based on role)
exports.getUserPermissions = async (req, res) => {
  try {
    const { userId } = req.params

    const user = await User.findByPk(userId)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Check permissions - users can only view their own permissions unless admin
    if (req.user.role !== 'admin' && req.user.userId !== parseInt(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const rolePermissions = await RolePermission.findAll({
      where: { role: user.role },
      include: [{
        model: Permission,
        as: 'permission',
        where: { is_active: true }
      }],
      order: [['permission', 'module', 'ASC'], ['permission', 'action', 'ASC']]
    })

    const permissions = rolePermissions.map(rp => rp.permission)

    res.json({
      success: true,
      data: { permissions }
    })
  } catch (error) {
    console.error('Get user permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get user permissions'
    })
  }
}

// Check if user has specific permission
exports.checkPermission = async (req, res) => {
  try {
    const { permission } = req.params
    const userRole = req.user.role

    const rolePermission = await RolePermission.findOne({
      where: { role: userRole },
      include: [{
        model: Permission,
        as: 'permission',
        where: {
          name: permission,
          is_active: true
        }
      }]
    })

    const hasPermission = !!rolePermission

    res.json({
      success: true,
      data: { hasPermission }
    })
  } catch (error) {
    console.error('Check permission error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to check permission'
    })
  }
}

// Get all roles with their permissions count
exports.getRolesWithPermissions = async (req, res) => {
  try {
    const roles = ['admin', 'manager', 'staff']
    const rolesData = []

    for (const role of roles) {
      const permissionCount = await RolePermission.count({
        where: { role },
        include: [{
          model: Permission,
          as: 'permission',
          where: { is_active: true }
        }]
      })

      rolesData.push({
        role,
        permissionCount
      })
    }

    res.json({
      success: true,
      data: { roles: rolesData }
    })
  } catch (error) {
    console.error('Get roles with permissions error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get roles with permissions'
    })
  }
}