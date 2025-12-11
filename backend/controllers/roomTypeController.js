const { RoomType } = require('../models');
const { Op } = require('sequelize');

// Get all room types
exports.getRoomTypes = async (req, res) => {
  try {
    const roomTypes = await RoomType.findAll({
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        types: roomTypes
      }
    });
  } catch (error) {
    console.error('Get room types error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get room types'
    });
  }
};

// Get single room type
exports.getRoomType = async (req, res) => {
  try {
    const { id } = req.params;

    const roomType = await RoomType.findByPk(id);

    if (!roomType) {
      return res.status(404).json({
        success: false,
        message: 'Room type not found'
      });
    }

    res.json({
      success: true,
      data: { type: roomType }
    });
  } catch (error) {
    console.error('Get room type error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get room type'
    });
  }
};

// Create new room type
exports.createRoomType = async (req, res) => {
  try {
    const { name, description, base_price, max_occupancy } = req.body;

    // Check if room type name already exists
    const existingRoomType = await RoomType.findOne({
      where: { name }
    });

    if (existingRoomType) {
      return res.status(400).json({
        success: false,
        message: 'Room type name already exists'
      });
    }

    const roomType = await RoomType.create({
      name,
      description,
      base_price,
      max_occupancy
    });

    res.status(201).json({
      success: true,
      message: 'Room type created successfully',
      data: { type: roomType }
    });
  } catch (error) {
    console.error('Create room type error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create room type'
    });
  }
};

// Update room type
exports.updateRoomType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, base_price, max_occupancy } = req.body;

    const roomType = await RoomType.findByPk(id);

    if (!roomType) {
      return res.status(404).json({
        success: false,
        message: 'Room type not found'
      });
    }

    // Check room type name uniqueness if changed
    if (name && name !== roomType.name) {
      const existingRoomType = await RoomType.findOne({
        where: { name, id: { [Op.ne]: id } }
      });
      if (existingRoomType) {
        return res.status(400).json({
          success: false,
          message: 'Room type name already exists'
        });
      }
    }

    await roomType.update({
      name,
      description,
      base_price,
      max_occupancy
    });

    const updatedRoomType = await RoomType.findByPk(id);

    res.json({
      success: true,
      message: 'Room type updated successfully',
      data: { type: updatedRoomType }
    });
  } catch (error) {
    console.error('Update room type error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update room type'
    });
  }
};

// Delete room type
exports.deleteRoomType = async (req, res) => {
  try {
    const { id } = req.params;

    const roomType = await RoomType.findByPk(id, {
      include: ['rooms'] // Check for associated rooms
    });

    if (!roomType) {
      return res.status(404).json({
        success: false,
        message: 'Room type not found'
      });
    }

    // Check for associated rooms
    if (roomType.rooms && roomType.rooms.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room type with existing rooms'
      });
    }

    await roomType.destroy();

    res.json({
      success: true,
      message: 'Room type deleted successfully'
    });
  } catch (error) {
    console.error('Delete room type error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete room type'
    });
  }
};