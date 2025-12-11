const { Facility } = require('../models');
const { Op } = require('sequelize');

// Get all facilities
exports.getFacilities = async (req, res) => {
  try {
    const facilities = await Facility.findAll({
      order: [['name', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        facilities: facilities
      }
    });
  } catch (error) {
    console.error('Get facilities error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get facilities'
    });
  }
};

// Get single facility
exports.getFacility = async (req, res) => {
  try {
    const { id } = req.params;

    const facility = await Facility.findByPk(id);

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    res.json({
      success: true,
      data: { facility }
    });
  } catch (error) {
    console.error('Get facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get facility'
    });
  }
};

// Create new facility
exports.createFacility = async (req, res) => {
  try {
    const { name, description, icon } = req.body;

    // Check if facility name already exists
    const existingFacility = await Facility.findOne({
      where: { name }
    });

    if (existingFacility) {
      return res.status(400).json({
        success: false,
        message: 'Facility name already exists'
      });
    }

    const facility = await Facility.create({
      name,
      description,
      icon
    });

    res.status(201).json({
      success: true,
      message: 'Facility created successfully',
      data: { facility }
    });
  } catch (error) {
    console.error('Create facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create facility'
    });
  }
};

// Update facility
exports.updateFacility = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon } = req.body;

    const facility = await Facility.findByPk(id);

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    // Check facility name uniqueness if changed
    if (name && name !== facility.name) {
      const existingFacility = await Facility.findOne({
        where: { name, id: { [Op.ne]: id } }
      });
      if (existingFacility) {
        return res.status(400).json({
          success: false,
          message: 'Facility name already exists'
        });
      }
    }

    await facility.update({
      name,
      description,
      icon
    });

    const updatedFacility = await Facility.findByPk(id);

    res.json({
      success: true,
      message: 'Facility updated successfully',
      data: { facility: updatedFacility }
    });
  } catch (error) {
    console.error('Update facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update facility'
    });
  }
};

// Delete facility
exports.deleteFacility = async (req, res) => {
  try {
    const { id } = req.params;

    const facility = await Facility.findByPk(id);

    if (!facility) {
      return res.status(404).json({
        success: false,
        message: 'Facility not found'
      });
    }

    await facility.destroy();

    res.json({
      success: true,
      message: 'Facility deleted successfully'
    });
  } catch (error) {
    console.error('Delete facility error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete facility'
    });
  }
};