import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Stack,
  Avatar,
  Pagination,
  InputAdornment,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Search,
  Visibility,
  Person,
  Email,
  Phone,
  LocationOn,
  Business,
  CalendarToday,
  CreditCard,
  FilterList,
  Clear,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';

interface Guest {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Personal Information
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  nationality?: string;
  // Identity
  id_type?: 'ktp' | 'passport' | 'sim' | 'npwp' | 'other';
  id_number?: string;
  // Complete Address
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  // Emergency Contact
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  // Preferences & Requirements
  preferred_language?: string;
  dietary_restrictions?: string;
  special_requirements?: string;
  reservations?: any[];
}

interface GuestStats {
  total_guests: number;
  active_guests: number;
  guests_with_reservations: number;
  new_guests_this_month: number;
}

const Guests: React.FC = () => {
  const { user } = useAuth();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stats, setStats] = useState<GuestStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Form data
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    // Personal Information
    date_of_birth: '',
    gender: '',
    nationality: '',
    // Identity
    id_type: '',
    id_number: '',
    // Address
    address: '',
    city: '',
    state: '',
    country: '',
    postal_code: '',
    // Emergency Contact
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    // Preferences
    preferred_language: 'id',
    dietary_restrictions: '',
    special_requirements: '',
  });
  
  // Filters
  const [filters, setFilters] = useState({
    search: '',
    email: '',
    phone: '',
    has_reservations: '',
    sort_by: 'full_name',
    sort_order: 'ASC',
  });

  useEffect(() => {
    fetchGuests();
    fetchStats();
  }, [currentPage, filters]);

  const fetchGuests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '10');
      
      Object.keys(filters).forEach(key => {
        const value = filters[key as keyof typeof filters];
        if (value && value !== '') {
          params.append(key, value);
        }
      });
      
      const response = await api.get(`/guests?${params.toString()}`);
      setGuests(response.data.data.guests || []);
      setTotalPages(response.data.data.pagination.pages || 1);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load guests');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/guests/stats');
      setStats(response.data.data.overview);
    } catch (err: any) {
      console.error('Failed to load guest statistics:', err);
    }
  };

  const handleCreateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/guests', formData);
      
      setSuccess('Guest created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchGuests();
      fetchStats();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create guest');
    }
  };

  const handleUpdateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuest) return;

    try {
      await api.put(`/guests/${selectedGuest.id}`, formData);
      
      setSuccess('Guest updated successfully');
      setEditDialogOpen(false);
      setSelectedGuest(null);
      resetForm();
      fetchGuests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update guest');
    }
  };

  const handleDeleteGuest = async () => {
    if (!selectedGuest) return;
    
    try {
      await api.delete(`/guests/${selectedGuest.id}`);
      setSuccess('Guest deactivated successfully');
      setDeleteDialogOpen(false);
      setSelectedGuest(null);
      fetchGuests();
      fetchStats();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete guest');
    }
  };

  const openEditDialog = (guest: Guest) => {
    setSelectedGuest(guest);
    setFormData({
      full_name: guest.full_name,
      email: guest.email,
      phone: guest.phone || '',
      // Personal Information
      date_of_birth: guest.date_of_birth || '',
      gender: guest.gender || '',
      nationality: guest.nationality || '',
      // Identity
      id_type: guest.id_type || '',
      id_number: guest.id_number || '',
      // Address
      address: guest.address || '',
      city: guest.city || '',
      state: guest.state || '',
      country: guest.country || '',
      postal_code: guest.postal_code || '',
      // Emergency Contact
      emergency_contact_name: guest.emergency_contact_name || '',
      emergency_contact_phone: guest.emergency_contact_phone || '',
      emergency_contact_relationship: guest.emergency_contact_relationship || '',
      // Preferences
      preferred_language: guest.preferred_language || 'id',
      dietary_restrictions: guest.dietary_restrictions || '',
      special_requirements: guest.special_requirements || '',
    });
    setEditDialogOpen(true);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | { target: { name?: string; value: unknown } }) => {
    const { name, value } = e.target;
    if (name) {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const openDetailsDialog = (guest: Guest) => {
    setSelectedGuest(guest);
    setDetailsDialogOpen(true);
  };

  const openDeleteDialog = (guest: Guest) => {
    setSelectedGuest(guest);
    setDeleteDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      // Personal Information
      date_of_birth: '',
      gender: '',
      nationality: '',
      // Identity
      id_type: '',
      id_number: '',
      // Address
      address: '',
      city: '',
      state: '',
      country: '',
      postal_code: '',
      // Emergency Contact
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relationship: '',
      // Preferences
      preferred_language: 'id',
      dietary_restrictions: '',
      special_requirements: '',
    });
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      email: '',
      phone: '',
      has_reservations: '',
      sort_by: 'full_name',
      sort_order: 'ASC',
    });
    setCurrentPage(1);
  };

  const canEdit = (guest: Guest) => {
    return user?.role === 'guest' ? guest.id === user.id : 
           ['admin', 'manager', 'staff'].includes(user?.role || '');
  };

  const canDelete = (guest: Guest) => {
    return ['admin', 'manager'].includes(user?.role || '');
  };

  if (loading && guests.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Guest Management</Typography>
        {['admin', 'manager', 'staff'].includes(user?.role || '') && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreateDialogOpen(true)}
          >
            Add Guest
          </Button>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Statistics Cards */}
      {stats && (
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          <Card sx={{ flex: '1 1 200px' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Person color="primary" />
                <Box>
                  <Typography variant="h4">{stats.total_guests}</Typography>
                  <Typography color="text.secondary">Total Guests</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
          <Card sx={{ flex: '1 1 200px' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Person color="success" />
                <Box>
                  <Typography variant="h4">{stats.active_guests}</Typography>
                  <Typography color="text.secondary">Active Guests</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
          <Card sx={{ flex: '1 1 200px' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Business color="info" />
                <Box>
                  <Typography variant="h4">{stats.guests_with_reservations}</Typography>
                  <Typography color="text.secondary">With Reservations</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
          <Card sx={{ flex: '1 1 200px' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={2}>
                <CalendarToday color="warning" />
                <Box>
                  <Typography variant="h4">{stats.new_guests_this_month}</Typography>
                  <Typography color="text.secondary">New This Month</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={2} mb={2}>
            <FilterList />
            <Typography variant="h6">Filters</Typography>
            <Button
              size="small"
              startIcon={<Clear />}
              onClick={clearFilters}
            >
              Clear All
            </Button>
          </Stack>
          <Box display="flex" gap={2} flexWrap="wrap">
            <TextField
              label="Search"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 200 }}
            />
            <TextField
              label="Email"
              value={filters.email}
              onChange={(e) => setFilters({ ...filters, email: e.target.value })}
              sx={{ minWidth: 200 }}
            />
            <TextField
              label="Phone"
              value={filters.phone}
              onChange={(e) => setFilters({ ...filters, phone: e.target.value })}
              sx={{ minWidth: 150 }}
            />
            <FormControl sx={{ minWidth: 150 }}>
              <InputLabel>Has Reservations</InputLabel>
              <Select
                value={filters.has_reservations}
                onChange={(e) => setFilters({ ...filters, has_reservations: e.target.value })}
                label="Has Reservations"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="true">Yes</MenuItem>
                <MenuItem value="false">No</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 150 }}>
              <InputLabel>Sort By</InputLabel>
              <Select
                value={filters.sort_by}
                onChange={(e) => setFilters({ ...filters, sort_by: e.target.value })}
                label="Sort By"
              >
                <MenuItem value="full_name">Name</MenuItem>
                <MenuItem value="email">Email</MenuItem>
                <MenuItem value="created_at">Registration Date</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </CardContent>
      </Card>

      {/* Guests Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Guest</TableCell>
              <TableCell>Contact</TableCell>
              <TableCell>Registration Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {guests.map((guest) => (
              <TableRow key={guest.id} hover>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Avatar>
                      <Person />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1">{guest.full_name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Guest ID: {guest.id}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack spacing={0.5}>
                    <Typography variant="body2">
                      <Email fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                      {guest.email}
                    </Typography>
                    {guest.phone && (
                      <Typography variant="body2" color="text.secondary">
                        <Phone fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                        {guest.phone}
                      </Typography>
                    )}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {new Date(guest.created_at).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={guest.is_active ? 'Active' : 'Inactive'}
                    color={guest.is_active ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => openDetailsDialog(guest)}>
                        <Visibility />
                      </IconButton>
                    </Tooltip>
                    {canEdit(guest) && (
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEditDialog(guest)}>
                          <Edit />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canDelete(guest) && (
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => openDeleteDialog(guest)} color="error">
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {totalPages > 1 && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination
            count={totalPages}
            page={currentPage}
            onChange={(_, page) => setCurrentPage(page)}
            color="primary"
          />
        </Box>
      )}

      {/* Create Guest Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="lg" fullWidth>
        <form onSubmit={handleCreateGuest}>
          <DialogTitle>Add New Guest</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={3} mt={1}>
              
              {/* Basic Information */}
              <Typography variant="h6" color="primary">Basic Information</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Full Name"
                  name="full_name"
                  required
                  value={formData.full_name}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>

              {/* Personal Information */}
              <Typography variant="h6" color="primary">Personal Information (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Date of Birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleFormChange}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: '1 1 200px' }}
                />
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>Gender</InputLabel>
                  <Select
                    name="gender"
                    value={formData.gender}
                    onChange={handleFormChange}
                    label="Gender"
                  >
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Nationality"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 200px' }}
                />
              </Box>

              {/* Identity */}
              <Typography variant="h6" color="primary">Identity Documents (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>ID Type</InputLabel>
                  <Select
                    name="id_type"
                    value={formData.id_type}
                    onChange={handleFormChange}
                    label="ID Type"
                  >
                    <MenuItem value="ktp">KTP</MenuItem>
                    <MenuItem value="passport">Passport</MenuItem>
                    <MenuItem value="sim">SIM</MenuItem>
                    <MenuItem value="npwp">NPWP</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="ID Number"
                  name="id_number"
                  value={formData.id_number}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>

              {/* Complete Address */}
              <Typography variant="h6" color="primary">Complete Address (Optional)</Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                <TextField
                  label="Address"
                  name="address"
                  multiline
                  rows={2}
                  value={formData.address}
                  onChange={handleFormChange}
                  placeholder="Street address, building, etc."
                />
                <Box display="flex" gap={2} flexWrap="wrap">
                  <TextField
                    label="City"
                    name="city"
                    value={formData.city}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="State/Province"
                    name="state"
                    value={formData.state}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="Country"
                    name="country"
                    value={formData.country}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="Postal Code"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 150px' }}
                  />
                </Box>
              </Box>

              {/* Emergency Contact */}
              <Typography variant="h6" color="primary">Emergency Contact (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Emergency Contact Name"
                  name="emergency_contact_name"
                  value={formData.emergency_contact_name}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 250px' }}
                />
                <TextField
                  label="Emergency Contact Phone"
                  name="emergency_contact_phone"
                  value={formData.emergency_contact_phone}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 250px' }}
                />
                <TextField
                  label="Relationship"
                  name="emergency_contact_relationship"
                  value={formData.emergency_contact_relationship}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 200px' }}
                />
              </Box>

              {/* Preferences */}
              <Typography variant="h6" color="primary">Preferences (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>Preferred Language</InputLabel>
                  <Select
                    name="preferred_language"
                    value={formData.preferred_language}
                    onChange={handleFormChange}
                    label="Preferred Language"
                  >
                    <MenuItem value="id">Indonesian</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Dietary Restrictions"
                  name="dietary_restrictions"
                  value={formData.dietary_restrictions}
                  onChange={handleFormChange}
                  placeholder="e.g., vegetarian, no seafood, halal, etc."
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>
              <TextField
                label="Special Requirements"
                name="special_requirements"
                multiline
                rows={2}
                value={formData.special_requirements}
                onChange={handleFormChange}
                placeholder="e.g., wheelchair accessibility, high floor room, etc."
              />

            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create Guest</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Guest Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="lg" fullWidth>
        <form onSubmit={handleUpdateGuest}>
          <DialogTitle>Edit Guest</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={3} mt={1}>

              {/* Basic Information */}
              <Typography variant="h6" color="primary">Basic Information</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Full Name"
                  name="full_name"
                  required
                  value={formData.full_name}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>

              {/* Personal Information */}
              <Typography variant="h6" color="primary">Personal Information (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Date of Birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleFormChange}
                  InputLabelProps={{ shrink: true }}
                  sx={{ flex: '1 1 200px' }}
                />
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>Gender</InputLabel>
                  <Select
                    name="gender"
                    value={formData.gender}
                    onChange={handleFormChange}
                    label="Gender"
                  >
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Nationality"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 200px' }}
                />
              </Box>

              {/* Identity */}
              <Typography variant="h6" color="primary">Identity Documents (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>ID Type</InputLabel>
                  <Select
                    name="id_type"
                    value={formData.id_type}
                    onChange={handleFormChange}
                    label="ID Type"
                  >
                    <MenuItem value="ktp">KTP</MenuItem>
                    <MenuItem value="passport">Passport</MenuItem>
                    <MenuItem value="sim">SIM</MenuItem>
                    <MenuItem value="npwp">NPWP</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="ID Number"
                  name="id_number"
                  value={formData.id_number}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>

              {/* Complete Address */}
              <Typography variant="h6" color="primary">Complete Address (Optional)</Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                <TextField
                  label="Address"
                  name="address"
                  multiline
                  rows={2}
                  value={formData.address}
                  onChange={handleFormChange}
                  placeholder="Street address, building, etc."
                />
                <Box display="flex" gap={2} flexWrap="wrap">
                  <TextField
                    label="City"
                    name="city"
                    value={formData.city}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="State/Province"
                    name="state"
                    value={formData.state}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="Country"
                    name="country"
                    value={formData.country}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 200px' }}
                  />
                  <TextField
                    label="Postal Code"
                    name="postal_code"
                    value={formData.postal_code}
                    onChange={handleFormChange}
                    sx={{ flex: '1 1 150px' }}
                  />
                </Box>
              </Box>

              {/* Emergency Contact */}
              <Typography variant="h6" color="primary">Emergency Contact (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <TextField
                  label="Emergency Contact Name"
                  name="emergency_contact_name"
                  value={formData.emergency_contact_name}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 250px' }}
                />
                <TextField
                  label="Emergency Contact Phone"
                  name="emergency_contact_phone"
                  value={formData.emergency_contact_phone}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 250px' }}
                />
                <TextField
                  label="Relationship"
                  name="emergency_contact_relationship"
                  value={formData.emergency_contact_relationship}
                  onChange={handleFormChange}
                  sx={{ flex: '1 1 200px' }}
                />
              </Box>

              {/* Preferences */}
              <Typography variant="h6" color="primary">Preferences (Optional)</Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <FormControl sx={{ flex: '1 1 200px' }}>
                  <InputLabel>Preferred Language</InputLabel>
                  <Select
                    name="preferred_language"
                    value={formData.preferred_language}
                    onChange={handleFormChange}
                    label="Preferred Language"
                  >
                    <MenuItem value="id">Indonesian</MenuItem>
                    <MenuItem value="en">English</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Dietary Restrictions"
                  name="dietary_restrictions"
                  value={formData.dietary_restrictions}
                  onChange={handleFormChange}
                  placeholder="e.g., vegetarian, no seafood, halal, etc."
                  sx={{ flex: '1 1 300px' }}
                />
              </Box>
              <TextField
                label="Special Requirements"
                name="special_requirements"
                multiline
                rows={2}
                value={formData.special_requirements}
                onChange={handleFormChange}
                placeholder="e.g., wheelchair accessibility, high floor room, etc."
              />

            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Guest</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Guest Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="xl" fullWidth>
        <DialogTitle>Guest Details</DialogTitle>
        <DialogContent>
          {selectedGuest && (
            <Box>
              <Box display="flex" gap={3} flexWrap="wrap">
                {/* Basic Information */}
                <Card sx={{ flex: '1 1 300px' }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Basic Information</Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Name:</strong> {selectedGuest.full_name}</Typography>
                      <Typography><strong>Email:</strong> {selectedGuest.email}</Typography>
                      {selectedGuest.phone && (
                        <Typography><strong>Phone:</strong> {selectedGuest.phone}</Typography>
                      )}
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography><strong>Status:</strong></Typography>
                        <Chip
                          label={selectedGuest.is_active ? 'Active' : 'Inactive'}
                          color={selectedGuest.is_active ? 'success' : 'default'}
                          size="small"
                        />
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>

                {/* Personal Information */}
                {(selectedGuest.date_of_birth || selectedGuest.gender || selectedGuest.nationality || selectedGuest.id_type) && (
                  <Card sx={{ flex: '1 1 300px' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Personal Information</Typography>
                      <Stack spacing={1}>
                        {selectedGuest.date_of_birth && (
                          <Typography><strong>Date of Birth:</strong> {new Date(selectedGuest.date_of_birth).toLocaleDateString()}</Typography>
                        )}
                        {selectedGuest.gender && (
                          <Typography><strong>Gender:</strong> {selectedGuest.gender.charAt(0).toUpperCase() + selectedGuest.gender.slice(1)}</Typography>
                        )}
                        {selectedGuest.nationality && (
                          <Typography><strong>Nationality:</strong> {selectedGuest.nationality}</Typography>
                        )}
                        {selectedGuest.id_type && selectedGuest.id_number && (
                          <Typography><strong>ID:</strong> {selectedGuest.id_type.toUpperCase()} - {selectedGuest.id_number}</Typography>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                {/* Complete Address */}
                {(selectedGuest.address || selectedGuest.city) && (
                  <Card sx={{ flex: '1 1 300px' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Address Information</Typography>
                      <Stack spacing={1}>
                        {selectedGuest.address && (
                          <Typography><strong>Address:</strong> {selectedGuest.address}</Typography>
                        )}
                        {(selectedGuest.city || selectedGuest.state || selectedGuest.country) && (
                          <Typography>
                            <strong>Location:</strong> {selectedGuest.city || 'N/A'}, {selectedGuest.state || 'N/A'}, {selectedGuest.country || 'N/A'}
                          </Typography>
                        )}
                        {selectedGuest.postal_code && (
                          <Typography><strong>Postal Code:</strong> {selectedGuest.postal_code}</Typography>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                {/* Emergency Contact */}
                {selectedGuest.emergency_contact_name && (
                  <Card sx={{ flex: '1 1 300px' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Emergency Contact</Typography>
                      <Stack spacing={1}>
                        <Typography><strong>Name:</strong> {selectedGuest.emergency_contact_name}</Typography>
                        {selectedGuest.emergency_contact_phone && (
                          <Typography><strong>Phone:</strong> {selectedGuest.emergency_contact_phone}</Typography>
                        )}
                        {selectedGuest.emergency_contact_relationship && (
                          <Typography><strong>Relationship:</strong> {selectedGuest.emergency_contact_relationship}</Typography>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                {/* Preferences */}
                {(selectedGuest.preferred_language || selectedGuest.dietary_restrictions || selectedGuest.special_requirements) && (
                  <Card sx={{ flex: '1 1 300px' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Preferences & Requirements</Typography>
                      <Stack spacing={1}>
                        {selectedGuest.preferred_language && (
                          <Typography><strong>Language:</strong> {selectedGuest.preferred_language === 'id' ? 'Indonesian' : 'English'}</Typography>
                        )}
                        {selectedGuest.dietary_restrictions && (
                          <Typography><strong>Dietary:</strong> {selectedGuest.dietary_restrictions}</Typography>
                        )}
                        {selectedGuest.special_requirements && (
                          <Typography><strong>Special Needs:</strong> {selectedGuest.special_requirements}</Typography>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                {/* Account Information */}
                <Card sx={{ flex: '1 1 300px' }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Account Information</Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Member Since:</strong> {new Date(selectedGuest.created_at).toLocaleDateString()}</Typography>
                      <Typography><strong>Last Updated:</strong> {new Date(selectedGuest.updated_at).toLocaleDateString()}</Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Deactivation</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to deactivate guest {selectedGuest?.full_name}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteGuest} color="error" variant="contained">
            Deactivate
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Guests;