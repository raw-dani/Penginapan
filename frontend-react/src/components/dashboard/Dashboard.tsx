import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Link,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  Chip,
  Divider,
} from '@mui/material';
import {
  Hotel,
  People,
  AttachMoney,
  EventNote,
  CalendarToday,
  Room,
} from '@mui/icons-material';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';

interface DashboardStats {
  total_rooms: number;
  occupied_rooms: number;
  occupancy_rate: number;
  monthly_revenue: number;
  active_reservations: number;
  recent_reservations: any[];
}

interface RoomBooking {
  id: number;
  title: string;
  start: string;
  end: string;
  room_id: number;
  room_number: string;
  room_type: string;
  guest_name: string;
  status: string;
  reservation_code: string;
  total_amount: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [guestDialogOpen, setGuestDialogOpen] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState<any>(null);

  // Calendar state
  const [activeTab, setActiveTab] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [bookedRooms, setBookedRooms] = useState<RoomBooking[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [availableRooms, setAvailableRooms] = useState<any[]>([]);
  const [availableRoomsLoading, setAvailableRoomsLoading] = useState(false);

  useEffect(() => {
    fetchDashboardStats();
    fetchAvailableRoomsToday();
  }, []);

  useEffect(() => {
    if (activeTab === 1) { // Calendar tab
      fetchRoomAvailability(selectedDate);
    }
  }, [selectedDate, activeTab]);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/reports/dashboard');
      setStats(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoomAvailability = async (date: Dayjs) => {
    try {
      setCalendarLoading(true);
      const startDate = date.format('YYYY-MM-DD');
      const endDate = date.add(1, 'day').format('YYYY-MM-DD');

      const response = await api.get(`/reports/rooms/availability?start_date=${startDate}&end_date=${endDate}`);
      setBookedRooms(response.data.data || []);
    } catch (err: any) {
      console.error('Failed to load room availability:', err);
      setBookedRooms([]);
    } finally {
      setCalendarLoading(false);
    }
  };

  const fetchAvailableRoomsToday = async () => {
    try {
      setAvailableRoomsLoading(true);
      const today = dayjs().format('YYYY-MM-DD');
      const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');

      const response = await api.get(`/reports/rooms/available?start_date=${today}&end_date=${tomorrow}`);
      setAvailableRooms(response.data.data || []);
    } catch (err: any) {
      console.error('Failed to load available rooms:', err);
      setAvailableRooms([]);
    } finally {
      setAvailableRoomsLoading(false);
    }
  };

  const handleGuestClick = (guest: any) => {
    setSelectedGuest(guest);
    setGuestDialogOpen(true);
  };

  const handleDateChange = (newDate: Dayjs | null) => {
    if (newDate) {
      setSelectedDate(newDate);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  const statCards = [
    {
      title: 'Total Rooms',
      value: stats?.total_rooms || 0,
      icon: <Hotel color="primary" />,
      color: 'primary.main',
    },
    {
      title: 'Occupied Rooms',
      value: stats?.occupied_rooms || 0,
      icon: <Hotel color="secondary" />,
      color: 'secondary.main',
    },
    {
      title: 'Occupancy Rate',
      value: `${stats?.occupancy_rate?.toFixed(1) || 0}%`,
      icon: <People color="success" />,
      color: 'success.main',
    },
    {
      title: 'Monthly Revenue',
      value: formatCurrency(stats?.monthly_revenue || 0),
      icon: <AttachMoney color="warning" />,
      color: 'warning.main',
    },
    {
      title: 'Active Reservations',
      value: stats?.active_reservations || 0,
      icon: <EventNote color="info" />,
      color: 'info.main',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab label="Overview" />
          <Tab label="Room Calendar" />
        </Tabs>
      </Box>

      {activeTab === 0 && (
        <>
          {/* Statistics Cards */}
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
            gap: 3,
            mb: 4
          }}>
            {statCards.map((card, index) => (
              <Card key={index}>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography color="text.secondary" gutterBottom>
                        {card.title}
                      </Typography>
                      <Typography variant="h4" component="div">
                        {card.value}
                      </Typography>
                    </Box>
                    <Box sx={{ fontSize: 48, color: card.color }}>
                      {card.icon}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>

          {/* Available Rooms Today Section */}
          <Box mt={4}>
            <Typography variant="h5" gutterBottom>
              <Room sx={{ mr: 1, verticalAlign: 'middle' }} />
              Available Rooms Today
            </Typography>
            {availableRoomsLoading ? (
              <Box display="flex" justifyContent="center" p={2}>
                <CircularProgress size={24} />
              </Box>
            ) : availableRooms.length > 0 ? (
              <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2
              }}>
                {availableRooms.map((room: any) => (
                  <Card key={room.id}>
                    <CardContent>
                      <Typography variant="h6">
                        Room {room.room_number}
                      </Typography>
                      <Typography color="text.secondary">
                        Type: {room.room_type?.name || 'N/A'}
                      </Typography>
                      <Typography color="text.secondary">
                        Status: {room.status}
                      </Typography>
                      <Box mt={1}>
                        {room.facilities?.map((facility: any) => (
                          <Chip
                            key={facility.id}
                            label={facility.name}
                            size="small"
                            sx={{ mr: 1, mb: 1 }}
                          />
                        ))}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            ) : (
              <Typography color="text.secondary">No available rooms for today</Typography>
            )}
          </Box>

          {/* Recent Reservations Section */}
          <Box mt={4}>
            <Typography variant="h5" gutterBottom>
              Recent Reservations
            </Typography>
            {stats?.recent_reservations?.length ? (
              <Box sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 2
              }}>
                {stats.recent_reservations.slice(0, 6).map((reservation: any) => (
                  <Card key={reservation.id}>
                    <CardContent>
                      <Typography variant="h6">
                        Reservation #{reservation.reservation_code}
                      </Typography>
                      <Typography color="text.secondary">
                        Guest: <Link
                          component="button"
                          variant="body2"
                          onClick={() => handleGuestClick(reservation.guest)}
                          sx={{ textDecoration: 'underline', cursor: 'pointer' }}
                        >
                          {reservation.guest?.full_name}
                        </Link>
                      </Typography>
                      <Typography color="text.secondary">
                        Room: {reservation.room?.room_number}
                      </Typography>
                      <Typography color="text.secondary">
                        Check-in: {new Date(reservation.check_in_date).toLocaleDateString()}
                      </Typography>
                      <Typography
                        sx={{
                          color: reservation.status === 'confirmed' ? 'success.main' :
                                 reservation.status === 'pending' ? 'warning.main' : 'error.main'
                        }}
                      >
                        Status: {reservation.status}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            ) : (
              <Typography color="text.secondary">No recent reservations</Typography>
            )}
          </Box>
        </>
      )}

      {activeTab === 1 && (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 3
          }}>
            {/* Calendar */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <CalendarToday sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Room Availability Calendar
                </Typography>
                <DateCalendar
                  value={selectedDate}
                  onChange={handleDateChange}
                  sx={{ width: '100%' }}
                />
              </CardContent>
            </Card>

            {/* Booked Rooms List */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <Room sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Booked Rooms - {selectedDate.format('MMM DD, YYYY')}
                </Typography>
                {calendarLoading ? (
                  <Box display="flex" justifyContent="center" p={2}>
                    <CircularProgress size={24} />
                  </Box>
                ) : bookedRooms.length > 0 ? (
                  <List>
                    {bookedRooms.map((booking, index) => (
                      <div key={booking.id}>
                        <ListItem>
                          <ListItemText
                            primary={
                              <Box display="flex" alignItems="center" gap={1}>
                                <Typography variant="subtitle2">
                                  Room {booking.room_number}
                                </Typography>
                                <Chip
                                  label={booking.room_type}
                                  size="small"
                                  color="primary"
                                  variant="outlined"
                                />
                              </Box>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" color="text.secondary">
                                  Guest: {booking.guest_name}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Reservation: {booking.reservation_code}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Check-in: {new Date(booking.start).toLocaleDateString()} - Check-out: {new Date(booking.end).toLocaleDateString()}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                  Amount: {formatCurrency(booking.total_amount)}
                                </Typography>
                              </Box>
                            }
                          />
                        </ListItem>
                        {index < bookedRooms.length - 1 && <Divider />}
                      </div>
                    ))}
                  </List>
                ) : (
                  <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                    No rooms booked on this date
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Box>
        </LocalizationProvider>
      )}

      {/* Guest Contact Details Dialog */}
      <Dialog open={guestDialogOpen} onClose={() => setGuestDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Guest Contact Details</DialogTitle>
        <DialogContent>
          {selectedGuest && (
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <Typography variant="h6">{selectedGuest.full_name}</Typography>
              <Typography color="text.secondary">
                <strong>Email:</strong> {selectedGuest.email || 'N/A'}
              </Typography>
              <Typography color="text.secondary">
                <strong>Phone:</strong> {selectedGuest.phone || 'N/A'}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGuestDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard;
