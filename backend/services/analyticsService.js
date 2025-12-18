const { Reservation, Room, Payment, User, Guest, RoomType, Facility } = require('../models')
const { Op, Sequelize } = require('sequelize')

class AnalyticsService {
  /**
   * Get dashboard statistics
   */
  async getDashboardStats() {
    try {
      const today = new Date()
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)

      // Get total rooms and occupancy based on active reservations
      const totalRooms = await Room.count()

      // Count occupied rooms based on active reservations (confirmed + checked_in)
      const occupiedRoomIds = await Reservation.findAll({
        where: {
          status: { [Op.in]: ['confirmed', 'checked_in'] },
          check_in_date: { [Op.lte]: today },
          check_out_date: { [Op.gte]: today }
        },
        attributes: ['room_id'],
        group: ['room_id'],
        raw: true
      })

      const occupiedRooms = occupiedRoomIds.length
      const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0

      // Get monthly revenue
      const monthlyRevenueResult = await Payment.sum('amount', {
        where: {
          payment_status: 'paid',
          payment_date: {
            [Op.between]: [startOfMonth, endOfMonth]
          }
        }
      })
      const monthlyRevenue = monthlyRevenueResult || 0

      // Get active reservations (confirmed + checked_in)
      const activeReservationsResult = await Reservation.count({
        where: {
          status: { [Op.in]: ['confirmed', 'checked_in'] },
          check_out_date: { [Op.gte]: today }
        }
      })
      const activeReservations = activeReservationsResult

      // Get recent reservations (last 7 days)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const recentReservations = await Reservation.findAll({
        where: {
          created_at: {
            [Op.gte]: sevenDaysAgo
          }
        },
        include: [
          {
            model: Guest,
            as: 'guest',
            attributes: ['id', 'full_name', 'email']
          },
          {
            model: Room,
            as: 'room',
            attributes: ['id', 'room_number'],
            include: [{
              model: RoomType,
              as: 'type',
              attributes: ['name']
            }]
          }
        ],
        limit: 10,
        order: [['created_at', 'DESC']],
        attributes: ['id', 'reservation_code', 'check_in_date', 'check_out_date', 'status', 'total_amount', 'created_at']
      })

      return {
        total_rooms: totalRooms,
        occupied_rooms: occupiedRooms,
        occupancy_rate: Math.round(occupancyRate * 100) / 100, // Round to 2 decimal places
        monthly_revenue: monthlyRevenue,
        active_reservations: activeReservations,
        recent_reservations: recentReservations.map(reservation => ({
          id: reservation.id,
          reservation_code: reservation.reservation_code,
          guest: {
            full_name: reservation.guest?.full_name || 'N/A',
            email: reservation.guest?.email || 'N/A',
            phone: reservation.guest?.phone || 'N/A'
          },
          room: {
            room_number: reservation.room?.room_number || 'N/A',
            type: {
              name: reservation.room?.type?.name || 'N/A'
            }
          },
          check_in_date: reservation.check_in_date,
          check_out_date: reservation.check_out_date,
          status: reservation.status,
          total_amount: reservation.total_amount,
          created_at: reservation.created_at
        }))
      }
    } catch (error) {
      console.error('Error getting dashboard stats:', error)
      throw error
    }
  }

  /**
   * Get revenue reports
   */
  async getRevenueReport(filters = {}) {
    try {
      const { start_date, end_date, group_by = 'month' } = filters

      let dateTrunc, groupFormat

      switch (group_by) {
        case 'month':
          dateTrunc = Sequelize.fn('DATE_FORMAT', Sequelize.col('payment_date'), '%Y-%m')
          groupFormat = 'YYYY-MM'
          break
        case 'week':
          dateTrunc = Sequelize.fn('DATE_FORMAT', Sequelize.col('payment_date'), '%Y-%u')
          groupFormat = 'YYYY-WW'
          break
        case 'day':
          dateTrunc = Sequelize.fn('DATE_FORMAT', Sequelize.col('payment_date'), '%Y-%m-%d')
          groupFormat = 'YYYY-MM-DD'
          break
        default:
          dateTrunc = Sequelize.fn('DATE_FORMAT', Sequelize.col('payment_date'), '%Y-%m')
          groupFormat = 'YYYY-MM'
      }

      const revenueData = await Payment.findAll({
        attributes: [
          [dateTrunc, 'period'],
          [Sequelize.fn('SUM', Sequelize.col('amount')), 'revenue'],
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'transactions']
        ],
        where: {
          payment_status: 'paid',
          payment_date: {
            [Op.between]: [start_date, end_date]
          }
        },
        group: [dateTrunc],
        order: [[dateTrunc, 'ASC']],
        raw: true
      })

      return revenueData.map(item => ({
        period: item.period,
        revenue: parseFloat(item.revenue),
        transactions: parseInt(item.transactions)
      }))
    } catch (error) {
      console.error('Error getting revenue report:', error)
      throw error
    }
  }

  /**
   * Get occupancy reports
   */
  async getOccupancyReport(filters = {}) {
    try {
      const { start_date, end_date } = filters

      // Get all rooms
      const totalRooms = await Room.count()

      // Generate date range
      const dates = []
      const currentDate = new Date(start_date)
      const endDate = new Date(end_date)

      while (currentDate <= endDate) {
        dates.push(new Date(currentDate))
        currentDate.setDate(currentDate.getDate() + 1)
      }

      const occupancyData = []

      for (const date of dates) {
        const dateStr = date.toISOString().split('T')[0]

        // Count occupied rooms for this date
        const occupiedCount = await Reservation.count({
          where: {
            status: { [Op.in]: ['confirmed', 'checked_in'] },
            check_in_date: { [Op.lte]: dateStr },
            check_out_date: { [Op.gt]: dateStr }
          }
        })

        occupancyData.push({
          date: dateStr,
          occupancy_rate: totalRooms > 0 ? (occupiedCount / totalRooms) * 100 : 0,
          occupied_rooms: occupiedCount,
          available_rooms: totalRooms - occupiedCount
        })
      }

      return occupancyData
    } catch (error) {
      console.error('Error getting occupancy report:', error)
      throw error
    }
  }

  /**
   * Get guest analytics
   */
  async getGuestReport(filters = {}) {
    try {
      const { start_date, end_date } = filters

      const guestData = await Reservation.findAll({
        attributes: [
          'guest_id',
          [Sequelize.fn('COUNT', Sequelize.col('Reservation.id')), 'total_stays'],
          [Sequelize.fn('SUM', Sequelize.col('Reservation.total_amount')), 'total_spent'],
          [Sequelize.fn('AVG', Sequelize.col('Reservation.total_amount')), 'avg_spent_per_stay'],
          [Sequelize.fn('MAX', Sequelize.col('Reservation.created_at')), 'last_visit'],
          [Sequelize.fn('MIN', Sequelize.col('Reservation.created_at')), 'first_visit']
        ],
        include: [{
          model: Guest,
          as: 'guest',
          attributes: ['full_name', 'email', 'phone']
        }],
        where: {
          status: 'checked_out',
          check_out_date: {
            [Op.between]: [start_date, end_date]
          }
        },
        group: ['guest_id'],
        having: Sequelize.literal('COUNT(Reservation.id) > 0'),
        order: [[Sequelize.fn('SUM', Sequelize.col('Reservation.total_amount')), 'DESC']],
        raw: true
      })

      return guestData.map(item => ({
        guest_id: item.guest_id,
        guest_name: item['guest.full_name'],
        email: item['guest.email'],
        phone: item['guest.phone'],
        total_stays: parseInt(item.total_stays),
        total_spent: parseFloat(item.total_spent),
        avg_spent_per_stay: parseFloat(item.avg_spent_per_stay),
        last_visit: item.last_visit,
        first_visit: item.first_visit
      }))
    } catch (error) {
      console.error('Error getting guest report:', error)
      throw error
    }
  }

  /**
   * Get room performance analytics
   */
  async getRoomPerformanceReport(filters = {}) {
    try {
      const { start_date, end_date } = filters

      const roomStats = await Reservation.findAll({
        attributes: [
          'room_id',
          [Sequelize.fn('COUNT', Sequelize.col('Reservation.id')), 'total_bookings'],
          [Sequelize.fn('SUM', Sequelize.col('Reservation.total_amount')), 'total_revenue'],
          [Sequelize.fn('AVG', Sequelize.col('Reservation.total_amount')), 'avg_revenue_per_booking']
        ],
        include: [{
          model: Room,
          as: 'room',
          attributes: ['room_number', 'room_type_id'],
          include: [{
            model: RoomType,
            as: 'type',
            attributes: ['name', 'base_price']
          }]
        }],
        where: {
          status: 'checked_out',
          check_out_date: {
            [Op.between]: [start_date, end_date]
          }
        },
        group: ['room_id'],
        order: [[Sequelize.fn('SUM', Sequelize.col('Reservation.total_amount')), 'DESC']],
        raw: true
      })

      // Calculate total possible days in period
      const totalDays = Math.ceil(
        (new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24)
      )

      return roomStats.map(item => {
        // Calculate occupied days by summing all stay durations
        // This is a simplified calculation - in real system, you might want more precise date calculation
        const avgStayDuration = Math.ceil(
          (new Date(item.check_out_date) - new Date(item.check_in_date)) / (1000 * 60 * 60 * 24)
        )
        const occupiedDays = parseInt(item.total_bookings) * (avgStayDuration || 1)
        
        return {
          room_id: item.room_id,
          room_number: item['room.room_number'],
          room_type: item['room.type.name'],
          total_bookings: parseInt(item.total_bookings),
          total_revenue: parseFloat(item.total_revenue),
          avg_revenue_per_booking: parseFloat(item.avg_revenue_per_booking),
          occupied_days: occupiedDays,
          utilization_rate: totalDays > 0 ? (occupiedDays / totalDays) * 100 : 0
        }
      })
    } catch (error) {
      console.error('Error getting room performance report:', error)
      throw error
    }
  }

  /**
   * Get room availability for calendar
   */
  async getRoomAvailability(filters = {}) {
    try {
      const { start_date, end_date, room_id } = filters

      let whereClause = {
        status: { [Op.in]: ['confirmed', 'checked_in'] },
        check_in_date: { [Op.lt]: end_date },
        check_out_date: { [Op.gt]: start_date }
      }

      if (room_id) {
        whereClause.room_id = room_id
      }

      const bookings = await Reservation.findAll({
        where: whereClause,
        include: [
          {
            model: Room,
            as: 'room',
            attributes: ['id', 'room_number', 'floor'],
            include: [{
              model: RoomType,
              as: 'type',
              attributes: ['name', 'base_price']
            }]
          },
          {
            model: Guest,
            as: 'guest',
            attributes: ['full_name', 'email']
          }
        ],
        attributes: ['id', 'reservation_code', 'check_in_date', 'check_out_date', 'status', 'total_amount'],
        order: [['check_in_date', 'ASC']]
      })

      return bookings.map(booking => ({
        id: booking.id,
        title: `${booking.room.room_number} - ${booking.guest.full_name}`,
        start: booking.check_in_date,
        end: booking.check_out_date,
        room_id: booking.room.id,
        room_number: booking.room.room_number,
        room_type: booking.room.type.name,
        guest_name: booking.guest.full_name,
        status: booking.status,
        reservation_code: booking.reservation_code,
        total_amount: booking.total_amount
      }))
    } catch (error) {
      console.error('Error getting room availability:', error)
      throw error
    }
  }

  /**
   * Get summary statistics for admin
   */
  async getSummaryStats() {
    try {
      const today = new Date()
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

      const [
        totalUsers,
        totalReservations,
        totalRevenue,
        monthlyRevenue,
        pendingPayments,
        todayCheckIns,
        todayCheckOuts
      ] = await Promise.all([
        Guest.count(),
        Reservation.count(),
        Payment.sum('amount', { where: { payment_status: 'paid' } }),
        Payment.sum('amount', {
          where: {
            payment_status: 'paid',
            payment_date: { [Op.gte]: thisMonth }
          }
        }),
        Payment.count({ where: { payment_status: 'pending' } }),
        Reservation.count({
          where: {
            check_in_date: today.toISOString().split('T')[0],
            status: 'confirmed'
          }
        }),
        Reservation.count({
          where: {
            check_out_date: today.toISOString().split('T')[0],
            status: 'checked_in'
          }
        })
      ])

      return {
        total_users: totalUsers || 0,
        total_reservations: totalReservations || 0,
        total_revenue: totalRevenue || 0,
        monthly_revenue: monthlyRevenue || 0,
        pending_payments: pendingPayments || 0,
        today_check_ins: todayCheckIns || 0,
        today_check_outs: todayCheckOuts || 0
      }
    } catch (error) {
      console.error('Error getting summary stats:', error)
      throw error
    }
  }

  /**
   * Get available rooms for a date range
   */
  async getAvailableRooms(filters = {}) {
    try {
      const { start_date, end_date } = filters

      console.log('Getting available rooms for date range:', start_date, 'to', end_date)

      // Get all rooms
      const allRooms = await Room.findAll({
        include: [
          {
            model: RoomType,
            as: 'type',
            attributes: ['name', 'base_price']
          },
          {
            model: Facility,
            as: 'facilities',
            through: { attributes: [] },
            attributes: ['id', 'name']
          }
        ],
        attributes: ['id', 'room_number', 'floor', 'status']
      })

      console.log('Total rooms found:', allRooms.length)
      console.log('Rooms with available status:', allRooms.filter(r => r.status === 'available').length)

      // Get all booked rooms for the date range
      const bookedRoomIds = await Reservation.findAll({
        where: {
          status: { [Op.in]: ['confirmed', 'checked_in'] },
          check_in_date: { [Op.lt]: end_date },
          check_out_date: { [Op.gt]: start_date }
        },
        attributes: ['room_id'],
        group: ['room_id'],
        raw: true
      })

      console.log('Booked rooms for this date range:', bookedRoomIds.length)
      console.log('Booked room IDs:', bookedRoomIds.map(b => b.room_id))

      const bookedRoomIdSet = new Set(bookedRoomIds.map(b => b.room_id))

      // Filter available rooms
      const availableRooms = allRooms.filter(room => {
        const isAvailable = !bookedRoomIdSet.has(room.id) && room.status === 'available'
        console.log(`Room ${room.room_number} (ID: ${room.id}, Status: ${room.status}): ${isAvailable ? 'AVAILABLE' : 'NOT AVAILABLE'}`)
        return isAvailable
      })

      console.log('Final available rooms count:', availableRooms.length)

      return availableRooms.map(room => ({
        id: room.id,
        room_number: room.room_number,
        floor: room.floor,
        status: room.status,
        room_type: {
          name: room.type?.name || 'N/A',
          base_price: room.type?.base_price || 0
        },
        facilities: room.facilities || []
      }))
    } catch (error) {
      console.error('Error getting available rooms:', error)
      throw error
    }
  }
}

module.exports = new AnalyticsService()
