import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tabs,
  Tab,
  TextField,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  Download,
  TrendingUp,
  People,
  Hotel,
  AttachMoney,
  Assessment,
  BarChart,
  PieChart,
} from '@mui/icons-material';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';

interface RevenueData {
  period: string;
  revenue: number;
  transactions: number;
}

interface OccupancyData {
  date: string;
  occupancy_rate: number;
  occupied_rooms: number;
  available_rooms: number;
}

interface GuestData {
  guest_id: number;
  guest_name: string;
  email: string;
  phone: string;
  total_stays: number;
  total_spent: number;
  avg_spent_per_stay: number;
  last_visit: string;
  first_visit: string;
}

interface RoomPerformanceData {
  room_id: number;
  room_number: string;
  room_type: string;
  total_bookings: number;
  total_revenue: number;
  avg_revenue_per_booking: number;
  occupied_days: number;
  utilization_rate: number;
}

interface SummaryStats {
  total_users: number;
  total_reservations: number;
  total_revenue: number;
  monthly_revenue: number;
  pending_payments: number;
  today_check_ins: number;
  today_check_outs: number;
}

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [revenueData, setRevenueData] = useState<RevenueData[]>([]);
  const [occupancyData, setOccupancyData] = useState<OccupancyData[]>([]);
  const [guestData, setGuestData] = useState<GuestData[]>([]);
  const [roomPerformanceData, setRoomPerformanceData] = useState<RoomPerformanceData[]>([]);
  const [summaryStats, setSummaryStats] = useState<SummaryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date filters
  const [dateFilters, setDateFilters] = useState({
    start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });

  // Revenue grouping
  const [revenueGroupBy, setRevenueGroupBy] = useState<'month' | 'week' | 'day'>('month');

  useEffect(() => {
    fetchReports();
  }, [dateFilters, revenueGroupBy]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const promises = [
        api.get('/reports/revenue', {
          params: {
            start_date: dateFilters.start_date,
            end_date: dateFilters.end_date,
            group_by: revenueGroupBy
          }
        }),
        api.get('/reports/occupancy', {
          params: {
            start_date: dateFilters.start_date,
            end_date: dateFilters.end_date
          }
        }),
        api.get('/reports/guests', {
          params: {
            start_date: dateFilters.start_date,
            end_date: dateFilters.end_date
          }
        }),
        api.get('/reports/rooms/performance', {
          params: {
            start_date: dateFilters.start_date,
            end_date: dateFilters.end_date
          }
        }),
        api.get('/reports/summary')
      ];

      const [revenueRes, occupancyRes, guestRes, roomPerfRes, summaryRes] = await Promise.all(promises);

      setRevenueData(revenueRes.data.data || []);
      setOccupancyData(occupancyRes.data.data || []);
      setGuestData(guestRes.data.data || []);
      setRoomPerformanceData(roomPerfRes.data.data || []);
      setSummaryStats(summaryRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (reportType: string) => {
    try {
      let url = '';
      let filename = '';

      switch (reportType) {
        case 'revenue':
          url = `/reports/revenue/export?start_date=${dateFilters.start_date}&end_date=${dateFilters.end_date}&group_by=${revenueGroupBy}`;
          filename = `revenue-report-${dateFilters.start_date}-to-${dateFilters.end_date}.csv`;
          break;
        case 'occupancy':
          url = `/reports/occupancy/export?start_date=${dateFilters.start_date}&end_date=${dateFilters.end_date}`;
          filename = `occupancy-report-${dateFilters.start_date}-to-${dateFilters.end_date}.csv`;
          break;
        case 'guests':
          url = `/reports/guests/export?start_date=${dateFilters.start_date}&end_date=${dateFilters.end_date}`;
          filename = `guest-report-${dateFilters.start_date}-to-${dateFilters.end_date}.csv`;
          break;
        default:
          return;
      }

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      setError('Failed to export report');
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const renderSummaryCards = () => (
    <Box sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr 1fr' },
      gap: 3,
      mb: 4
    }}>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography color="text.secondary" gutterBottom>
                Total Revenue
              </Typography>
              <Typography variant="h4">
                {formatCurrency(summaryStats?.total_revenue || 0)}
              </Typography>
            </Box>
            <AttachMoney color="success" sx={{ fontSize: 40 }} />
          </Box>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography color="text.secondary" gutterBottom>
                Monthly Revenue
              </Typography>
              <Typography variant="h4">
                {formatCurrency(summaryStats?.monthly_revenue || 0)}
              </Typography>
            </Box>
            <TrendingUp color="primary" sx={{ fontSize: 40 }} />
          </Box>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography color="text.secondary" gutterBottom>
                Total Guests
              </Typography>
              <Typography variant="h4">
                {summaryStats?.total_users || 0}
              </Typography>
            </Box>
            <People color="info" sx={{ fontSize: 40 }} />
          </Box>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography color="text.secondary" gutterBottom>
                Active Reservations
              </Typography>
              <Typography variant="h4">
                {summaryStats?.total_reservations || 0}
              </Typography>
            </Box>
            <Assessment color="warning" sx={{ fontSize: 40 }} />
          </Box>
        </CardContent>
      </Card>
    </Box>
  );

  const renderFilters = () => (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Report Filters
        </Typography>
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr 1fr' },
          gap: 2,
          alignItems: 'center'
        }}>
          <TextField
            label="Start Date"
            type="date"
            fullWidth
            value={dateFilters.start_date}
            onChange={(e) => setDateFilters({ ...dateFilters, start_date: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="End Date"
            type="date"
            fullWidth
            value={dateFilters.end_date}
            onChange={(e) => setDateFilters({ ...dateFilters, end_date: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
          <FormControl fullWidth>
            <InputLabel>Revenue Grouping</InputLabel>
            <Select
              value={revenueGroupBy}
              onChange={(e) => setRevenueGroupBy(e.target.value as 'month' | 'week' | 'day')}
              label="Revenue Grouping"
            >
              <MenuItem value="month">Monthly</MenuItem>
              <MenuItem value="week">Weekly</MenuItem>
              <MenuItem value="day">Daily</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            onClick={fetchReports}
            fullWidth
            sx={{ height: 56 }}
          >
            Apply Filters
          </Button>
        </Box>
      </CardContent>
    </Card>
  );

  const renderRevenueReport = () => (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Revenue Report</Typography>
          <Button
            startIcon={<Download />}
            size="small"
            onClick={() => handleExport('revenue')}
          >
            Export CSV
          </Button>
        </Box>
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Period</TableCell>
                <TableCell align="right">Revenue</TableCell>
                <TableCell align="right">Transactions</TableCell>
                <TableCell align="right">Avg per Transaction</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {revenueData.map((row) => (
                <TableRow key={row.period}>
                  <TableCell>{row.period}</TableCell>
                  <TableCell align="right">{formatCurrency(row.revenue)}</TableCell>
                  <TableCell align="right">{row.transactions}</TableCell>
                  <TableCell align="right">
                    {row.transactions > 0 ? formatCurrency(row.revenue / row.transactions) : formatCurrency(0)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );

  const renderOccupancyReport = () => (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Occupancy Report</Typography>
          <Button
            startIcon={<Download />}
            size="small"
            onClick={() => handleExport('occupancy')}
          >
            Export CSV
          </Button>
        </Box>
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell align="right">Occupancy Rate</TableCell>
                <TableCell align="right">Occupied Rooms</TableCell>
                <TableCell align="right">Available Rooms</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {occupancyData.slice(0, 30).map((row) => (
                <TableRow key={row.date}>
                  <TableCell>{new Date(row.date).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={`${row.occupancy_rate.toFixed(1)}%`}
                      color={row.occupancy_rate > 80 ? 'success' : row.occupancy_rate > 50 ? 'warning' : 'error'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="right">{row.occupied_rooms}</TableCell>
                  <TableCell align="right">{row.available_rooms}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );

  const renderGuestReport = () => (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Guest Analytics</Typography>
          <Button
            startIcon={<Download />}
            size="small"
            onClick={() => handleExport('guests')}
          >
            Export CSV
          </Button>
        </Box>
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Guest Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell align="right">Total Stays</TableCell>
                <TableCell align="right">Total Spent</TableCell>
                <TableCell align="right">Avg per Stay</TableCell>
                <TableCell>Last Visit</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {guestData.slice(0, 20).map((guest) => (
                <TableRow key={guest.guest_id}>
                  <TableCell>{guest.guest_name}</TableCell>
                  <TableCell>{guest.email}</TableCell>
                  <TableCell align="right">{guest.total_stays}</TableCell>
                  <TableCell align="right">{formatCurrency(guest.total_spent)}</TableCell>
                  <TableCell align="right">{formatCurrency(guest.avg_spent_per_stay)}</TableCell>
                  <TableCell>{new Date(guest.last_visit).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );

  const renderRoomPerformanceReport = () => (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Room Performance</Typography>
          <Box display="flex" gap={1}>
            <BarChart color="primary" />
            <PieChart color="secondary" />
          </Box>
        </Box>
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell>Room</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Bookings</TableCell>
                <TableCell align="right">Revenue</TableCell>
                <TableCell align="right">Avg Revenue</TableCell>
                <TableCell align="right">Utilization</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {roomPerformanceData.slice(0, 20).map((room) => (
                <TableRow key={room.room_id}>
                  <TableCell>{room.room_number}</TableCell>
                  <TableCell>{room.room_type}</TableCell>
                  <TableCell align="right">{room.total_bookings}</TableCell>
                  <TableCell align="right">{formatCurrency(room.total_revenue)}</TableCell>
                  <TableCell align="right">{formatCurrency(room.avg_revenue_per_booking)}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={`${room.utilization_rate.toFixed(1)}%`}
                      color={room.utilization_rate > 70 ? 'success' : room.utilization_rate > 40 ? 'warning' : 'error'}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Business Reports & Analytics
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {renderSummaryCards()}
      {renderFilters()}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab icon={<AttachMoney />} label="Revenue" />
          <Tab icon={<Hotel />} label="Occupancy" />
          <Tab icon={<People />} label="Guests" />
          <Tab icon={<Assessment />} label="Room Performance" />
        </Tabs>
      </Box>

      {activeTab === 0 && renderRevenueReport()}
      {activeTab === 1 && renderOccupancyReport()}
      {activeTab === 2 && renderGuestReport()}
      {activeTab === 3 && renderRoomPerformanceReport()}
    </Box>
  );
};

export default Reports;