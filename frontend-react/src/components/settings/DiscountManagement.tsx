import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  IconButton,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  Card,
  CardContent,
  Stack,
  Checkbox,
  ListItemText,
  OutlinedInput,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  CheckCircle,
  Cancel,
  Search,
} from '@mui/icons-material';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';

interface Discount {
  id: number;
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  applicable_to: 'all' | 'room_type' | 'specific_room';
  applicable_ids: number[];
  min_stay_nights: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  creator?: {
    id: number;
    full_name: string;
    username: string;
  };
}

interface RoomType {
  id: number;
  name: string;
}

interface Room {
  id: number;
  room_number: string;
  type: {
    name: string;
  };
}

interface DiscountFormData {
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  applicable_to: 'all' | 'room_type' | 'specific_room';
  applicable_ids: number[];
  min_stay_nights: number;
  start_date: string;
  end_date: string;
}

const DiscountManagement: React.FC = () => {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedDiscount, setSelectedDiscount] = useState<Discount | null>(null);

  // Form data
  const [formData, setFormData] = useState<DiscountFormData>({
    name: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 0,
    applicable_to: 'all',
    applicable_ids: [],
    min_stay_nights: 0,
    start_date: '',
    end_date: '',
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchDiscounts();
    fetchRoomTypes();
    fetchRooms();
  }, []);

  const fetchDiscounts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);

      const response = await api.get(`/discounts?${params.toString()}`);
      setDiscounts(response.data.data.discounts || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load discounts');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoomTypes = async () => {
    try {
      const response = await api.get('/room-types');
      setRoomTypes(response.data.data?.types || []);
    } catch (err: any) {
      console.error('Failed to load room types:', err);
    }
  };

  const fetchRooms = async () => {
    try {
      const response = await api.get('/rooms');
      setRooms(response.data.data?.rooms || []);
    } catch (err: any) {
      console.error('Failed to load rooms:', err);
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/discounts', formData);
      setSuccess('Discount created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchDiscounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create discount');
    }
  };

  const handleUpdateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDiscount) return;

    try {
      await api.put(`/discounts/${selectedDiscount.id}`, formData);
      setSuccess('Discount updated successfully');
      setEditDialogOpen(false);
      setSelectedDiscount(null);
      resetForm();
      fetchDiscounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update discount');
    }
  };

  const handleDeleteDiscount = async () => {
    if (!selectedDiscount) return;

    try {
      await api.delete(`/discounts/${selectedDiscount.id}`);
      setSuccess('Discount deleted successfully');
      setDeleteDialogOpen(false);
      setSelectedDiscount(null);
      fetchDiscounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete discount');
    }
  };

  const openEditDialog = (discount: Discount) => {
    setSelectedDiscount(discount);
    setFormData({
      name: discount.name,
      description: discount.description || '',
      discount_type: discount.discount_type,
      discount_value: discount.discount_value,
      applicable_to: discount.applicable_to,
      applicable_ids: discount.applicable_ids || [],
      min_stay_nights: discount.min_stay_nights || 0,
      start_date: discount.start_date.split('T')[0],
      end_date: discount.end_date.split('T')[0],
    });
    setEditDialogOpen(true);
  };

  const openDetailsDialog = (discount: Discount) => {
    setSelectedDiscount(discount);
    setDetailsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      discount_type: 'percentage',
      discount_value: 0,
      applicable_to: 'all',
      applicable_ids: [],
      min_stay_nights: 0,
      start_date: '',
      end_date: '',
    });
  };

  const getStatusColor = (discount: Discount) => {
    const now = new Date();
    const start = new Date(discount.start_date);
    const end = new Date(discount.end_date);

    if (!discount.is_active) return 'default';
    if (now < start) return 'warning';
    if (now > end) return 'error';
    return 'success';
  };

  const getStatusLabel = (discount: Discount) => {
    const now = new Date();
    const start = new Date(discount.start_date);
    const end = new Date(discount.end_date);

    if (!discount.is_active) return 'Inactive';
    if (now < start) return 'Upcoming';
    if (now > end) return 'Expired';
    return 'Active';
  };

  const getApplicableItemsText = (discount: Discount) => {
    if (discount.applicable_to === 'all') {
      return 'All rooms';
    }

    if (!discount.applicable_ids || discount.applicable_ids.length === 0) {
      return 'None selected';
    }

    if (discount.applicable_to === 'room_type') {
      const names = discount.applicable_ids
        .map(id => roomTypes.find(rt => rt.id === id)?.name)
        .filter(Boolean);
      return names.join(', ') || 'Unknown types';
    }

    if (discount.applicable_to === 'specific_room') {
      const names = discount.applicable_ids
        .map(id => rooms.find(r => r.id === id)?.room_number)
        .filter(Boolean);
      return names.join(', ') || 'Unknown rooms';
    }

    return 'Unknown';
  };

  const filteredDiscounts = discounts.filter(discount => {
    if (statusFilter === 'active') {
      return discount.is_active &&
             new Date(discount.start_date) <= new Date() &&
             new Date(discount.end_date) >= new Date();
    }
    if (statusFilter === 'inactive') return !discount.is_active;
    if (statusFilter === 'expired') return new Date(discount.end_date) < new Date();
    if (statusFilter === 'upcoming') return new Date(discount.start_date) > new Date();
    return true;
  });

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Discount Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Create Discount
        </Button>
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

      {/* Filters */}
      <Box mb={3} display="flex" gap={2} flexWrap="wrap">
        <TextField
          label="Search"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && fetchDiscounts()}
          sx={{ minWidth: 200 }}
        />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Status"
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
            <MenuItem value="expired">Expired</MenuItem>
            <MenuItem value="upcoming">Upcoming</MenuItem>
          </Select>
        </FormControl>
        <Button variant="outlined" onClick={fetchDiscounts}>
          Apply Filters
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Discount</TableCell>
              <TableCell>Applicable To</TableCell>
              <TableCell>Valid Period</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredDiscounts.map((discount) => (
              <TableRow key={discount.id}>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => openDetailsDialog(discount)}>
                        <Search />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit Discount">
                      <IconButton size="small" onClick={() => openEditDialog(discount)}>
                        <Edit />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Discount">
                      <IconButton size="small" onClick={() => {
                        setSelectedDiscount(discount);
                        setDeleteDialogOpen(true);
                      }} color="error">
                        <Delete />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
                <TableCell>{discount.name}</TableCell>
                <TableCell>
                  {discount.discount_type === 'percentage'
                    ? `${discount.discount_value}%`
                    : formatCurrency(discount.discount_value)}
                </TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                    {discount.applicable_to.replace('_', ' ')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {getApplicableItemsText(discount)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {new Date(discount.start_date).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    to {new Date(discount.end_date).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={getStatusLabel(discount)}
                    color={getStatusColor(discount) as any}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create Discount Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleCreateDiscount}>
          <DialogTitle>Create New Discount</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Name"
                fullWidth
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <TextField
                label="Description"
                multiline
                rows={2}
                fullWidth
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <FormControl fullWidth required>
                <InputLabel>Discount Type</InputLabel>
                <Select
                  value={formData.discount_type}
                  onChange={(e) => setFormData({ ...formData, discount_type: e.target.value as 'percentage' | 'fixed' })}
                  label="Discount Type"
                >
                  <MenuItem value="percentage">Percentage</MenuItem>
                  <MenuItem value="fixed">Fixed Amount</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label={`Discount Value ${formData.discount_type === 'percentage' ? '(%)' : '(IDR)'}`}
                type="number"
                fullWidth
                required
                value={formData.discount_value}
                onChange={(e) => setFormData({ ...formData, discount_value: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0, max: formData.discount_type === 'percentage' ? 100 : undefined }}
              />
              <FormControl fullWidth required>
                <InputLabel>Applicable To</InputLabel>
                <Select
                  value={formData.applicable_to}
                  onChange={(e) => setFormData({ ...formData, applicable_to: e.target.value as 'all' | 'room_type' | 'specific_room', applicable_ids: [] })}
                  label="Applicable To"
                >
                  <MenuItem value="all">All Rooms</MenuItem>
                  <MenuItem value="room_type">Specific Room Types</MenuItem>
                  <MenuItem value="specific_room">Specific Rooms</MenuItem>
                </Select>
              </FormControl>
              {formData.applicable_to !== 'all' && (
                <FormControl fullWidth>
                  <InputLabel>
                    {formData.applicable_to === 'room_type' ? 'Room Types' : 'Rooms'}
                  </InputLabel>
                  <Select
                    multiple
                    value={formData.applicable_ids}
                    onChange={(e) => setFormData({ ...formData, applicable_ids: e.target.value as number[] })}
                    input={<OutlinedInput label={formData.applicable_to === 'room_type' ? 'Room Types' : 'Rooms'} />}
                    renderValue={(selected) => {
                      if (formData.applicable_to === 'room_type') {
                        return (selected as number[])
                          .map(id => roomTypes.find(rt => rt.id === id)?.name)
                          .filter(Boolean)
                          .join(', ');
                      } else {
                        return (selected as number[])
                          .map(id => rooms.find(r => r.id === id)?.room_number)
                          .filter(Boolean)
                          .join(', ');
                      }
                    }}
                  >
                    {formData.applicable_to === 'room_type' ? (
                      roomTypes.map((type) => (
                        <MenuItem key={type.id} value={type.id}>
                          <Checkbox checked={formData.applicable_ids.includes(type.id)} />
                          <ListItemText primary={type.name} />
                        </MenuItem>
                      ))
                    ) : (
                      rooms.map((room) => (
                        <MenuItem key={room.id} value={room.id}>
                          <Checkbox checked={formData.applicable_ids.includes(room.id)} />
                          <ListItemText primary={`${room.room_number} (${room.type.name})`} />
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              )}
              <TextField
                label="Minimum Stay (Nights)"
                type="number"
                fullWidth
                value={formData.min_stay_nights}
                onChange={(e) => setFormData({ ...formData, min_stay_nights: parseInt(e.target.value) || 0 })}
                helperText="Minimum number of nights required (0 = no minimum)"
              />
              <TextField
                label="Start Date"
                type="date"
                fullWidth
                required
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: new Date().toISOString().split('T')[0] }}
              />
              <TextField
                label="End Date"
                type="date"
                fullWidth
                required
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: formData.start_date }}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create Discount</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Discount Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleUpdateDiscount}>
          <DialogTitle>Edit Discount</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Name"
                fullWidth
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <TextField
                label="Description"
                multiline
                rows={2}
                fullWidth
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <FormControl fullWidth required>
                <InputLabel>Discount Type</InputLabel>
                <Select
                  value={formData.discount_type}
                  onChange={(e) => setFormData({ ...formData, discount_type: e.target.value as 'percentage' | 'fixed' })}
                  label="Discount Type"
                >
                  <MenuItem value="percentage">Percentage</MenuItem>
                  <MenuItem value="fixed">Fixed Amount</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label={`Discount Value ${formData.discount_type === 'percentage' ? '(%)' : '(IDR)'}`}
                type="number"
                fullWidth
                required
                value={formData.discount_value}
                onChange={(e) => setFormData({ ...formData, discount_value: parseFloat(e.target.value) || 0 })}
                inputProps={{ min: 0, max: formData.discount_type === 'percentage' ? 100 : undefined }}
              />
              <FormControl fullWidth required>
                <InputLabel>Applicable To</InputLabel>
                <Select
                  value={formData.applicable_to}
                  onChange={(e) => setFormData({ ...formData, applicable_to: e.target.value as 'all' | 'room_type' | 'specific_room', applicable_ids: [] })}
                  label="Applicable To"
                >
                  <MenuItem value="all">All Rooms</MenuItem>
                  <MenuItem value="room_type">Specific Room Types</MenuItem>
                  <MenuItem value="specific_room">Specific Rooms</MenuItem>
                </Select>
              </FormControl>
              {formData.applicable_to !== 'all' && (
                <FormControl fullWidth>
                  <InputLabel>
                    {formData.applicable_to === 'room_type' ? 'Room Types' : 'Rooms'}
                  </InputLabel>
                  <Select
                    multiple
                    value={formData.applicable_ids}
                    onChange={(e) => setFormData({ ...formData, applicable_ids: e.target.value as number[] })}
                    input={<OutlinedInput label={formData.applicable_to === 'room_type' ? 'Room Types' : 'Rooms'} />}
                    renderValue={(selected) => {
                      if (formData.applicable_to === 'room_type') {
                        return (selected as number[])
                          .map(id => roomTypes.find(rt => rt.id === id)?.name)
                          .filter(Boolean)
                          .join(', ');
                      } else {
                        return (selected as number[])
                          .map(id => rooms.find(r => r.id === id)?.room_number)
                          .filter(Boolean)
                          .join(', ');
                      }
                    }}
                  >
                    {formData.applicable_to === 'room_type' ? (
                      roomTypes.map((type) => (
                        <MenuItem key={type.id} value={type.id}>
                          <Checkbox checked={formData.applicable_ids.includes(type.id)} />
                          <ListItemText primary={type.name} />
                        </MenuItem>
                      ))
                    ) : (
                      rooms.map((room) => (
                        <MenuItem key={room.id} value={room.id}>
                          <Checkbox checked={formData.applicable_ids.includes(room.id)} />
                          <ListItemText primary={`${room.room_number} (${room.type.name})`} />
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              )}
              <TextField
                label="Minimum Stay (Nights)"
                type="number"
                fullWidth
                value={formData.min_stay_nights}
                onChange={(e) => setFormData({ ...formData, min_stay_nights: parseInt(e.target.value) || 0 })}
              />
              <TextField
                label="Start Date"
                type="date"
                fullWidth
                required
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="End Date"
                type="date"
                fullWidth
                required
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Discount</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Discount Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Discount Details</DialogTitle>
        <DialogContent>
          {selectedDiscount && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Discount Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Name:</strong> {selectedDiscount.name}</Typography>
                    <Typography><strong>Description:</strong> {selectedDiscount.description || 'No description'}</Typography>
                    <Typography><strong>Discount:</strong> {selectedDiscount.discount_type === 'percentage'
                      ? `${selectedDiscount.discount_value}%`
                      : formatCurrency(selectedDiscount.discount_value)}</Typography>
                    <Typography><strong>Applicable To:</strong> {selectedDiscount.applicable_to.replace('_', ' ')}</Typography>
                    <Typography><strong>Applicable Items:</strong> {getApplicableItemsText(selectedDiscount)}</Typography>
                    {selectedDiscount.min_stay_nights > 0 && (
                      <Typography><strong>Min Stay:</strong> {selectedDiscount.min_stay_nights} night(s)</Typography>
                    )}
                    <Typography><strong>Valid Period:</strong> {new Date(selectedDiscount.start_date).toLocaleDateString()} to {new Date(selectedDiscount.end_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Status:</strong>
                      <Chip
                        label={getStatusLabel(selectedDiscount)}
                        color={getStatusColor(selectedDiscount) as any}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Typography><strong>Created:</strong> {new Date(selectedDiscount.created_at).toLocaleString()}</Typography>
                    {selectedDiscount.creator && (
                      <Typography><strong>Created by:</strong> {selectedDiscount.creator.full_name}</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete discount "{selectedDiscount?.name}"?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteDiscount} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DiscountManagement;