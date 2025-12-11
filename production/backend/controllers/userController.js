const { User } = require('../models')
const bcrypt = require('bcryptjs')
const { generateToken, generateRefreshToken } = require('../utils/jwt')

// Get all users (Admin only)
exports.getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query
    const offset = (page - 1) * limit

    let whereClause = {}

    if (role) {
      whereClause.role = role
    }

    if (search) {
      whereClause = {
        ...whereClause,
        [require('sequelize').Op.or]: [
          { username: { [require('sequelize').Op.like]: `%${search}%` } },
          { email: { [require('sequelize').Op.like]: `%${search}%` } },
          { full_name: { [require('sequelize').Op.like]: `%${search}%` } }
        ]
      }
    }

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password_hash'] },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']]
    })

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get users'
    })
  }
}

// Get user by ID
exports.getUser = async (req, res) => {
  try {
    const { id } = req.params

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password_hash'] }
    })

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Check permissions - users can only view their own profile unless admin
    if (req.user.role !== 'admin' && req.user.userId !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    res.json({
      success: true,
      data: { user }
    })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get user'
    })
  }
}

// Create new user (Admin only)
exports.createUser = async (req, res) => {
  try {
    const { username, email, password, full_name, phone, role = 'guest' } = req.body

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { email },
          { username }
        ]
      }
    })

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists'
      })
    }

    // Hash password
    const saltRounds = 12
    const password_hash = await bcrypt.hash(password, saltRounds)

    // Create user
    const user = await User.create({
      username,
      email,
      password_hash,
      full_name,
      phone,
      role
    })

    // Return user without password
    const userResponse = { ...user.toJSON() }
    delete userResponse.password_hash

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { user: userResponse }
    })
  } catch (error) {
    console.error('Create user error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    })
  }
}

// Update user
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params
    const { username, email, full_name, phone, role, is_active } = req.body

    const user = await User.findByPk(id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Check permissions
    if (req.user.role !== 'admin' && req.user.userId !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Only admin can change role and active status
    const updateData = { username, email, full_name, phone }
    if (req.user.role === 'admin') {
      updateData.role = role
      updateData.is_active = is_active
    }

    await user.update(updateData)

    // Return updated user without password
    const userResponse = { ...user.toJSON() }
    delete userResponse.password_hash

    res.json({
      success: true,
      message: 'User updated successfully',
      data: { user: userResponse }
    })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    })
  }
}

// Delete user (Admin only)
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params

    const user = await User.findByPk(id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Prevent deleting self
    if (req.user.userId === parseInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      })
    }

    await user.destroy()

    res.json({
      success: true,
      message: 'User deleted successfully'
    })
  } catch (error) {
    console.error('Delete user error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    })
  }
}

// Change password
exports.changePassword = async (req, res) => {
  try {
    const { id } = req.params
    const { current_password, new_password } = req.body

    const user = await User.findByPk(id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    // Check permissions - users can only change their own password unless admin
    if (req.user.role !== 'admin' && req.user.userId !== parseInt(id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Verify current password (skip for admin changing other users' passwords)
    if (req.user.role !== 'admin' || req.user.userId === parseInt(id)) {
      const isValidPassword = await bcrypt.compare(current_password, user.password_hash)
      if (!isValidPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        })
      }
    }

    // Hash new password
    const saltRounds = 12
    const newPasswordHash = await bcrypt.hash(new_password, saltRounds)

    await user.update({ password_hash: newPasswordHash })

    res.json({
      success: true,
      message: 'Password changed successfully'
    })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    })
  }
}

// Get user profile (current user)
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId, {
      attributes: { exclude: ['password_hash'] }
    })

    res.json({
      success: true,
      data: { user }
    })
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get profile'
    })
  }
}

// Update profile (current user)
exports.updateProfile = async (req, res) => {
  try {
    const { username, email, full_name, phone } = req.body

    const user = await User.findByPk(req.user.userId)

    await user.update({
      username,
      email,
      full_name,
      phone
    })

    // Return updated user without password
    const userResponse = { ...user.toJSON() }
    delete userResponse.password_hash

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: userResponse }
    })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    })
  }
}