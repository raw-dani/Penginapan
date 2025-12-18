const analyticsService = require('../services/analyticsService')

// Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const stats = await analyticsService.getDashboardStats()

    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get revenue reports
exports.getRevenueReport = async (req, res) => {
  try {
    const { start_date, end_date, group_by } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date,
      group_by: group_by || 'month'
    }

    const report = await analyticsService.getRevenueReport(filters)

    res.json({
      success: true,
      data: report,
      filters
    })
  } catch (error) {
    console.error('Revenue report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get revenue report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get occupancy reports
exports.getOccupancyReport = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const report = await analyticsService.getOccupancyReport(filters)

    res.json({
      success: true,
      data: report,
      filters
    })
  } catch (error) {
    console.error('Occupancy report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get occupancy report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get guest analytics
exports.getGuestReport = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const report = await analyticsService.getGuestReport(filters)

    res.json({
      success: true,
      data: report,
      filters
    })
  } catch (error) {
    console.error('Guest report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get guest report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get room performance analytics
exports.getRoomPerformanceReport = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const report = await analyticsService.getRoomPerformanceReport(filters)

    res.json({
      success: true,
      data: report,
      filters
    })
  } catch (error) {
    console.error('Room performance report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get room performance report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get room availability for calendar
exports.getRoomAvailability = async (req, res) => {
  try {
    const { start_date, end_date, room_id } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date,
      room_id: room_id ? parseInt(room_id) : null
    }

    const availability = await analyticsService.getRoomAvailability(filters)

    res.json({
      success: true,
      data: availability,
      filters
    })
  } catch (error) {
    console.error('Room availability error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get room availability',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get summary statistics for admin
exports.getSummaryStats = async (req, res) => {
  try {
    const stats = await analyticsService.getSummaryStats()

    res.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Summary stats error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get summary statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Export revenue report as CSV
exports.exportRevenueReport = async (req, res) => {
  try {
    const { start_date, end_date, group_by } = req.query

    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date,
      group_by: group_by || 'month'
    }

    const report = await analyticsService.getRevenueReport(filters)

    // Generate CSV content
    let csv = 'Period,Revenue,Transactions\n'
    report.forEach(item => {
      csv += `${item.period},${item.revenue},${item.transactions}\n`
    })

    // Set headers for file download
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename=revenue-report-${start_date}-to-${end_date}.csv`)

    res.send(csv)
  } catch (error) {
    console.error('Export revenue report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to export revenue report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Export occupancy report as CSV
exports.exportOccupancyReport = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const report = await analyticsService.getOccupancyReport(filters)

    // Generate CSV content
    let csv = 'Date,Occupancy Rate,Occupied Rooms,Available Rooms\n'
    report.forEach(item => {
      csv += `${item.date},${item.occupancy_rate.toFixed(2)},${item.occupied_rooms},${item.available_rooms}\n`
    })

    // Set headers for file download
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename=occupancy-report-${start_date}-to-${end_date}.csv`)

    res.send(csv)
  } catch (error) {
    console.error('Export occupancy report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to export occupancy report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Export guest report as CSV
exports.exportGuestReport = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const report = await analyticsService.getGuestReport(filters)

    // Generate CSV content
    let csv = 'Guest Name,Email,Phone,Total Stays,Total Spent,Avg Spent per Stay,First Visit,Last Visit\n'
    report.forEach(item => {
      csv += `"${item.guest_name}","${item.email}","${item.phone}",${item.total_stays},${item.total_spent},${item.avg_spent_per_stay},"${item.first_visit}","${item.last_visit}"\n`
    })

    // Set headers for file download
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename=guest-report-${start_date}-to-${end_date}.csv`)

    res.send(csv)
  } catch (error) {
    console.error('Export guest report error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to export guest report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get available rooms for a date range
exports.getAvailableRooms = async (req, res) => {
  try {
    const { start_date, end_date } = req.query

    // Validate required parameters
    if (!start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: 'start_date and end_date are required'
      })
    }

    const filters = {
      start_date,
      end_date
    }

    const availableRooms = await analyticsService.getAvailableRooms(filters)

    res.json({
      success: true,
      data: availableRooms,
      filters
    })
  } catch (error) {
    console.error('Available rooms error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get available rooms',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

// Get application information and mode
exports.getAppInfo = async (req, res) => {
  try {
    const appInfo = {
      mode: process.env.APP_MODE || 'development',
      version: '1.0.0',
      isDemo: process.env.APP_MODE === 'demo',
      demoFeatures: {
        maxRecords: process.env.MAX_RECORDS_DEMO ? parseInt(process.env.MAX_RECORDS_DEMO) : 10,
        showWatermark: process.env.DEMO_WATERMARK === 'true',
        expiryDays: process.env.DEMO_EXPIRY_DAYS ? parseInt(process.env.DEMO_EXPIRY_DAYS) : 30,
        limitEnabled: process.env.DEMO_LIMIT_ENABLED === 'true'
      },
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    };

    // Add demo watermark to response if in demo mode
    if (appInfo.isDemo && appInfo.demoFeatures.showWatermark) {
      appInfo.demoWatermark = "DEMO VERSION - Limited Features";
    }

    res.json({
      success: true,
      data: appInfo
    });
  } catch (error) {
    console.error('Error getting app info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get app information',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}
