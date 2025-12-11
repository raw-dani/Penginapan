const { Room, RoomType, Facility, RoomFacility } = require('../models')
const { Op } = require('sequelize')

// Get all rooms with filtering and pagination
exports.getRooms = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      type,
      search,
      min_price,
      max_price
    } = req.query

    const offset = (page - 1) * limit

    let whereClause = {}
    let includeClause = [
      {
        model: RoomType,
        as: 'type',
        attributes: ['id', 'name', 'description', 'base_price', 'max_occupancy']
      },
      {
        model: Facility,
        as: 'facilities',
        through: { attributes: [] },
        attributes: ['id', 'name', 'description', 'icon']
      }
    ]

    // Status filter
    if (status) {
      whereClause.status = status
    }

    // Room type filter
    if (type) {
      whereClause['$type.name$'] = { [Op.iLike]: `%${type}%` }
    }

    // Search filter (room number)
    if (search) {
      whereClause.room_number = { [Op.iLike]: `%${search}%` }
    }

    // Price range filter
    if (min_price || max_price) {
      whereClause['$type.base_price$'] = {}
      if (min_price) {
        whereClause['$type.base_price$'][Op.gte] = parseFloat(min_price)
      }
      if (max_price) {
        whereClause['$type.base_price$'][Op.lte] = parseFloat(max_price)
      }
    }

    const { count, rows: rooms } = await Room.findAndCountAll({
      where: whereClause,
      include: includeClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['room_number', 'ASC']]
    })

    res.json({
      success: true,
      data: {
        rooms,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      }
    })
  } catch (error) {
    console.error('Get rooms error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get rooms'
    })
  }
}

// Get single room by ID
exports.getRoom = async (req, res) => {
  try {
    const { id } = req.params

    const room = await Room.findByPk(id, {
      include: [
        {
          model: RoomType,
          as: 'type',
          attributes: ['id', 'name', 'description', 'base_price', 'max_occupancy']
        },
        {
          model: Facility,
          as: 'facilities',
          through: { attributes: [] },
          attributes: ['id', 'name', 'description', 'icon']
        }
      ]
    })

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      })
    }

    res.json({
      success: true,
      data: { room }
    })
  } catch (error) {
    console.error('Get room error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get room'
    })
  }
}

  // Create new room
  exports.createRoom = async (req, res) => {
    try {
      const { room_number, room_type_id, floor, description, status, facility_ids } = req.body

      // Check if room number already exists
      const existingRoom = await Room.findOne({
        where: { room_number }
      })

      if (existingRoom) {
        return res.status(400).json({
          success: false,
          message: 'Room number already exists'
        })
      }

      // Verify room type exists
      const roomType = await RoomType.findByPk(room_type_id)
      if (!roomType) {
        return res.status(400).json({
          success: false,
          message: 'Invalid room type'
        })
      }

      // Create room
      const room = await Room.create({
        room_number,
        room_type_id,
        floor,
        description,
        status: status || 'available'
      })

      // Assign facilities if provided
      if (facility_ids && facility_ids.length > 0) {
        const facilityAssignments = facility_ids.map(facility_id => ({
          room_id: room.id,
          facility_id: facility_id
        }))
        await RoomFacility.bulkCreate(facilityAssignments)
      }

      // Fetch complete room data
      const completeRoom = await Room.findByPk(room.id, {
        include: [
          {
            model: RoomType,
            as: 'type',
            attributes: ['id', 'name', 'description', 'base_price', 'max_occupancy']
          },
          {
            model: Facility,
            as: 'facilities',
            through: { attributes: [] },
            attributes: ['id', 'name', 'description', 'icon']
          }
        ]
      })

      res.status(201).json({
        success: true,
        message: 'Room created successfully',
        data: { room: completeRoom }
      })
    } catch (error) {
      console.error('Create room error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to create room'
      })
    }
  }

  // Update room
  exports.updateRoom = async (req, res) => {
    try {
      const { id } = req.params
      const { room_number, room_type_id, floor, status, description, facility_ids } = req.body

      const room = await Room.findByPk(id)

      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found'
        })
      }

      // Check room number uniqueness if changed
      if (room_number && room_number !== room.room_number) {
        const existingRoom = await Room.findOne({
          where: { room_number, id: { [Op.ne]: id } }
        })
        if (existingRoom) {
          return res.status(400).json({
            success: false,
            message: 'Room number already exists'
          })
        }
      }

      // Verify room type exists if changed
      if (room_type_id) {
        const roomType = await RoomType.findByPk(room_type_id)
        if (!roomType) {
          return res.status(400).json({
            success: false,
            message: 'Invalid room type'
          })
        }
      }

      // Update room
      await room.update({
        room_number,
        room_type_id,
        floor,
        status,
        description
      })

      // Update facilities if provided
      if (facility_ids !== undefined) {
        // Remove existing facility assignments
        await RoomFacility.destroy({
          where: { room_id: id }
        })

        // Add new facility assignments
        if (facility_ids.length > 0) {
          const facilityAssignments = facility_ids.map(facility_id => ({
            room_id: id,
            facility_id: facility_id
          }))
          await RoomFacility.bulkCreate(facilityAssignments)
        }
      }

      // Fetch updated room data
      const updatedRoom = await Room.findByPk(id, {
        include: [
          {
            model: RoomType,
            as: 'type',
            attributes: ['id', 'name', 'description', 'base_price', 'max_occupancy']
          },
          {
            model: Facility,
            as: 'facilities',
            through: { attributes: [] },
            attributes: ['id', 'name', 'description', 'icon']
          }
        ]
      })

      res.json({
        success: true,
        message: 'Room updated successfully',
        data: { room: updatedRoom }
      })
    } catch (error) {
      console.error('Update room error:', error)
      res.status(500).json({
        success: false,
        message: 'Failed to update room'
      })
    }
  }

// Delete room
exports.deleteRoom = async (req, res) => {
  try {
    const { id } = req.params

    const room = await Room.findByPk(id, {
      include: ['reservations'] // Check for active reservations
    })

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      })
    }

    // Check for active reservations
    const activeReservations = room.reservations?.filter(r =>
      ['confirmed', 'checked_in'].includes(r.status)
    ) || []

    if (activeReservations.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room with active reservations'
      })
    }

    // Delete room (facilities will be deleted automatically due to CASCADE)
    await room.destroy()

    res.json({
      success: true,
      message: 'Room deleted successfully'
    })
  } catch (error) {
    console.error('Delete room error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete room'
    })
  }
}

// Get room availability for date range
exports.getRoomAvailability = async (req, res) => {
  try {
    const { check_in_date, check_out_date, room_type_id } = req.query

    if (!check_in_date || !check_out_date) {
      return res.status(400).json({
        success: false,
        message: 'Check-in and check-out dates are required'
      })
    }

    let whereClause = {
      status: 'available' // Only show available rooms for booking
    }

    // Filter by room type if specified
    if (room_type_id) {
      whereClause.room_type_id = room_type_id
    }

    // Get all available rooms
    const availableRooms = await Room.findAll({
      where: whereClause,
      include: [
        {
          model: RoomType,
          as: 'type',
          attributes: ['id', 'name', 'base_price', 'max_occupancy']
        }
      ]
    })

    // Filter out rooms that have conflicting reservations
    const availableRoomIds = availableRooms.map(room => room.id)

    if (availableRoomIds.length > 0) {
      const conflictingReservations = await require('../models').Reservation.findAll({
        where: {
          room_id: { [Op.in]: availableRoomIds },
          status: { [Op.in]: ['pending', 'confirmed', 'checked_in'] },
          [Op.or]: [
            {
              check_in_date: { [Op.lt]: check_out_date },
              check_out_date: { [Op.gt]: check_in_date }
            }
          ]
        },
        attributes: ['room_id']
      })

      const conflictingRoomIds = conflictingReservations.map(r => r.room_id)
      const trulyAvailableRooms = availableRooms.filter(room =>
        !conflictingRoomIds.includes(room.id)
      )

      res.json({
        success: true,
        data: {
          available_rooms: trulyAvailableRooms,
          check_in_date,
          check_out_date
        }
      })
    } else {
      res.json({
        success: true,
        data: {
          available_rooms: [],
          check_in_date,
          check_out_date
        }
      })
    }
  } catch (error) {
    console.error('Get room availability error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get room availability'
    })
  }
}