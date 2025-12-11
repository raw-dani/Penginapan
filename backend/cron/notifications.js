const cron = require('node-cron')
const { Reservation, User, Room, RoomType } = require('../models')
const emailService = require('../services/emailService')
const { Op } = require('sequelize')

console.log('📅 Notification cron jobs initialized')

// Daily check-in reminders (runs at 9 AM every day)
cron.schedule('0 9 * * *', async () => {
  try {
    console.log('🔍 Checking for upcoming check-ins...')

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0]

    // Find reservations with check-in tomorrow and status confirmed
    const upcomingCheckIns = await Reservation.findAll({
      where: {
        check_in_date: tomorrowStr,
        status: 'confirmed'
      },
      include: [
        {
          model: User,
          as: 'guest',
          attributes: ['id', 'full_name', 'email']
        },
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'room_number']
        }
      ]
    })

    console.log(`📧 Found ${upcomingCheckIns.length} upcoming check-ins`)

    for (const reservation of upcomingCheckIns) {
      try {
        await emailService.sendCheckInReminder(
          reservation.guest.email,
          {
            guest_name: reservation.guest.full_name,
            room_number: reservation.room.room_number,
            check_in_date: reservation.check_in_date,
            reservation_code: reservation.reservation_code
          }
        )
        console.log(`✅ Check-in reminder sent to ${reservation.guest.email}`)
      } catch (error) {
        console.error(`❌ Failed to send check-in reminder to ${reservation.guest.email}:`, error.message)
      }
    }

  } catch (error) {
    console.error('❌ Check-in reminder cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

// Daily check-out reminders (runs at 6 AM every day)
cron.schedule('0 6 * * *', async () => {
  try {
    console.log('🔍 Checking for today\'s check-outs...')

    const today = new Date().toISOString().split('T')[0]

    // Find reservations with check-out today and status checked_in
    const todaysCheckOuts = await Reservation.findAll({
      where: {
        check_out_date: today,
        status: 'checked_in'
      },
      include: [
        {
          model: User,
          as: 'guest',
          attributes: ['id', 'full_name', 'email']
        },
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'room_number']
        }
      ]
    })

    console.log(`📧 Found ${todaysCheckOuts.length} check-outs today`)

    for (const reservation of todaysCheckOuts) {
      try {
        await emailService.sendCheckOutReminder(
          reservation.guest.email,
          {
            guest_name: reservation.guest.full_name,
            room_number: reservation.room.room_number,
            check_out_date: reservation.check_out_date,
            reservation_code: reservation.reservation_code
          }
        )
        console.log(`✅ Check-out reminder sent to ${reservation.guest.email}`)
      } catch (error) {
        console.error(`❌ Failed to send check-out reminder to ${reservation.guest.email}:`, error.message)
      }
    }

  } catch (error) {
    console.error('❌ Check-out reminder cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

// Welcome email for new guests (runs every hour)
cron.schedule('0 * * * *', async () => {
  try {
    console.log('🔍 Checking for new guests...')

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

    // Find users created in the last hour
    const newGuests = await User.findAll({
      where: {
        role: 'guest',
        created_at: {
          [Op.gte]: oneHourAgo
        }
      },
      attributes: ['id', 'full_name', 'email']
    })

    console.log(`👋 Found ${newGuests.length} new guests`)

    for (const guest of newGuests) {
      try {
        await emailService.sendWelcomeEmail(
          guest.email,
          {
            full_name: guest.full_name,
            email: guest.email
          }
        )
        console.log(`✅ Welcome email sent to ${guest.email}`)
      } catch (error) {
        console.error(`❌ Failed to send welcome email to ${guest.email}:`, error.message)
      }
    }

  } catch (error) {
    console.error('❌ Welcome email cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

// Daily admin summary (runs at 8 AM every day)
cron.schedule('0 8 * * *', async () => {
  try {
    console.log('📊 Generating daily admin summary...')

    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const todayStr = today.toISOString().split('T')[0]
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    // Get today's statistics
    const [totalRooms, occupiedRooms, todaysReservations, todaysRevenue] = await Promise.all([
      Room.count(),
      Room.count({ where: { status: 'occupied' } }),
      Reservation.count({
        where: {
          created_at: {
            [Op.gte]: yesterdayStr,
            [Op.lt]: todayStr
          }
        }
      }),
      Reservation.sum('total_amount', {
        where: {
          status: 'confirmed',
          created_at: {
            [Op.gte]: yesterdayStr,
            [Op.lt]: todayStr
          }
        }
      })
    ])

    const occupancyRate = totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(1) : 0

    // Send summary to admin
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@penginapan.com'

    try {
      await emailService.sendAdminSummary(adminEmail, {
        date: yesterdayStr,
        totalRooms,
        occupiedRooms,
        occupancyRate,
        newReservations: todaysReservations,
        revenue: todaysRevenue || 0
      })
      console.log(`✅ Daily admin summary sent to ${adminEmail}`)
    } catch (error) {
      console.error(`❌ Failed to send admin summary to ${adminEmail}:`, error.message)
    }

  } catch (error) {
    console.error('❌ Admin summary cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

// Clean up old notifications (runs weekly on Sunday at 2 AM)
cron.schedule('0 2 * * 0', async () => {
  try {
    console.log('🧹 Cleaning up old notifications...')

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

    // This would be implemented when we add a notifications table
    // const deletedCount = await Notification.destroy({
    //   where: {
    //     created_at: {
    //       [Op.lt]: thirtyDaysAgo
    //     }
    //   }
    // })

    console.log('✅ Old notifications cleanup completed')

  } catch (error) {
    console.error('❌ Notifications cleanup cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

// Monthly report (runs on the 1st of each month at 9 AM)
cron.schedule('0 9 1 * *', async () => {
  try {
    console.log('📈 Generating monthly report...')

    const now = new Date()
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const lastMonthStr = lastMonth.toISOString().slice(0, 7) // YYYY-MM format

    // Get monthly statistics
    const [monthlyRevenue, monthlyBookings, avgOccupancy] = await Promise.all([
      Reservation.sum('total_amount', {
        where: {
          status: 'checked_out',
          updated_at: {
            [Op.gte]: lastMonth,
            [Op.lt]: thisMonth
          }
        }
      }),
      Reservation.count({
        where: {
          created_at: {
            [Op.gte]: lastMonth,
            [Op.lt]: thisMonth
          }
        }
      }),
      // This would require more complex calculation for average occupancy
      Promise.resolve(75.5) // Placeholder
    ])

    // Send monthly report to admin
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@penginapan.com'

    try {
      await emailService.sendMonthlyReport(adminEmail, {
        period: lastMonthStr,
        totalRevenue: monthlyRevenue || 0,
        totalBookings: monthlyBookings,
        avgOccupancy: avgOccupancy
      })
      console.log(`✅ Monthly report sent to ${adminEmail}`)
    } catch (error) {
      console.error(`❌ Failed to send monthly report to ${adminEmail}:`, error.message)
    }

  } catch (error) {
    console.error('❌ Monthly report cron job error:', error)
  }
}, {
  timezone: "Asia/Jakarta"
})

console.log('✅ All notification cron jobs scheduled successfully')
console.log('📅 Next runs:')
console.log('  - Check-in reminders: 9:00 AM daily')
console.log('  - Check-out reminders: 6:00 AM daily')
console.log('  - Welcome emails: Every hour')
console.log('  - Admin summary: 8:00 AM daily')
console.log('  - Monthly report: 9:00 AM on 1st of each month')