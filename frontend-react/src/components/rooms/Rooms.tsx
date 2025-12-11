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
  MenuItem,
  IconButton,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  Checkbox,
  ListItemText,
  OutlinedInput,
  Collapse,
  Card,
  CardContent,
  Stack,
  Tabs,
  Tab,
} from '@mui/material';
import { Add, Edit, Delete, ExpandMore, ExpandLess } from '@mui/icons-material';
import api from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import ManageFacilities from './ManageFacilities';
import ManageRoomTypes from './ManageRoomTypes';

interface Facility {
  id: number;
  name: string;
  description: string;
  icon: string;
}

interface Room {
  id: number;
  room_number: string;
  floor: number;
  status: 'available' | 'maintenance';
  description?: string;
  room_type?: {
    id: number;
    name: string;
    description: string;
    base_price: number;
    max_occupancy: number;
  };
  type?: {
    id: number;
    name: string;
    description: string;
    base_price: number;
    max_occupancy: number;
  };
  facilities?: Facility[];
}

interface RoomType {
  id: number;
  name: string;
  description: string;
  base_price: number;
  max_occupancy: number;
}

const Rooms: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [open, setOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [initialLoad, setInitialLoad] = useState(true);
  const [formData, setFormData] = useState({
    room_number: '',
    room_type_id: '',
    floor: '',
    description: '',
    status: 'available' as Room['status'],
    facility_ids: [] as number[],
  });

  useEffect(() => {
    // Always fetch facilities and room types on mount (needed for forms)
    fetchFacilities();
    fetchRoomTypes();
    
    // Fetch rooms data if on Rooms tab or if this is the initial load
    if (activeTab === 2 || (activeTab === 0 && initialLoad)) {
      fetchRooms();
    }
  }, [activeTab]);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('type', typeFilter);
      
      const response = await api.get(`/rooms?${params.toString()}`);
      const roomList = response.data.data?.rooms || response.data.rooms || [];
      setRooms(roomList);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load rooms');
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  };

  const fetchRoomTypes = async () => {
    try {
      const response = await api.get('/room-types');
      const typeList = response.data.data?.types || response.data.types || response.data || [];
      setRoomTypes(typeList);
    } catch (err: any) {
      console.error('Failed to load room types:', err);
    }
  };

  const fetchFacilities = async () => {
    try {
      const response = await api.get('/facilities');
      const facilityList = response.data?.data?.facilities || response.data?.facilities || response.data || [];
      setFacilities(facilityList);
    } catch (err: any) {
      console.error('Failed to load facilities:', err);
      // Only set error if we're on a tab that needs facilities
      if (activeTab === 0) {
        setError('Failed to load facilities');
      }
    }
  };

  const handleOpenDialog = (room?: Room) => {
    if (room) {
      setEditingRoom(room);
      const roomType = room.room_type || room.type;
      setFormData({
        room_number: room.room_number,
        room_type_id: roomType?.id?.toString() || '',
        floor: room.floor?.toString() || '',
        description: room.description || '',
        status: room.status || 'available',
        facility_ids: room.facilities?.map(f => f.id) || [],
      });
    } else {
      setEditingRoom(null);
      setFormData({
        room_number: '',
        room_type_id: '',
        floor: '',
        description: '',
        status: 'available',
        facility_ids: [],
      });
    }
    setOpen(true);
    setError('');
  };

  const handleCloseDialog = () => {
    setOpen(false);
    setEditingRoom(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        room_number: formData.room_number,
        room_type_id: parseInt(formData.room_type_id),
        floor: parseInt(formData.floor),
        description: formData.description,
        status: formData.status,
        facility_ids: formData.facility_ids,
      };

      if (editingRoom) {
        await api.put(`/rooms/${editingRoom.id}`, payload);
        setSuccess('Room updated successfully');
      } else {
        await api.post('/rooms', payload);
        setSuccess('Room created successfully');
      }
      
      handleCloseDialog();
      fetchRooms();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || `Failed to ${editingRoom ? 'update' : 'create'} room`);
    }
  };

  const handleDeleteClick = (room: Room) => {
    setRoomToDelete(room);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!roomToDelete) return;
    
    try {
      await api.delete(`/rooms/${roomToDelete.id}`);
      setSuccess('Room deleted successfully');
      setDeleteDialogOpen(false);
      setRoomToDelete(null);
      fetchRooms();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete room');
    }
  };

  const toggleRowExpansion = (roomId: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(roomId)) {
      newExpanded.delete(roomId);
    } else {
      newExpanded.add(roomId);
    }
    setExpandedRows(newExpanded);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'success';
      case 'maintenance': return 'warning';
      default: return 'default';
    }
  };

  const getFacilityIcon = (iconName: string) => {
    // Simple icon mapping - in a real app you'd use an icon library
    const iconMap: { [key: string]: string } = {
      'wifi': '📶',
      'air-conditioner': '❄️',
      'television': '📺',
      'food': '🍳',
      'glass-cocktail': '🍸',
      'safe': '🔒',
      'balcony': '🏗️',
      'hot-tub': '🛁',
    };
    return iconMap[iconName] || '🏨';
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const filteredRooms = rooms.filter(room => {
    if (searchTerm && !room.room_number.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (statusFilter && room.status !== statusFilter) {
      return false;
    }
    const roomType = room.room_type || room.type;
    if (typeFilter && roomType?.name !== typeFilter) {
      return false;
    }
    return true;
  });

  // Only show loading spinner if we're on the rooms tab and actively loading
  if (activeTab === 2 && loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 0:
        return <ManageFacilities />;
      case 1:
        return <ManageRoomTypes />;
      case 2:
        return (
          <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h4">Room Management</Typography>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => handleOpenDialog()}
              >
                Add Room
              </Button>
            </Box>
            {renderRoomTable()}
          </Box>
        );
      default:
        return null;
    }
  };

  const renderRoomTable = () => (
    <>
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
      <Box mb={3} display="flex" gap={2}>
        <TextField
          label="Search Room Number"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && fetchRooms()}
        />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            label="Status"
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="available">Available</MenuItem>
            <MenuItem value="maintenance">Maintenance</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Type</InputLabel>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            label="Type"
          >
            <MenuItem value="">All Types</MenuItem>
            {roomTypes.map((type) => (
              <MenuItem key={type.id} value={type.name}>{type.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="outlined" onClick={fetchRooms}>Apply Filters</Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Room Number</TableCell>
              <TableCell>Floor</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Max Occupancy</TableCell>
              <TableCell>Price</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredRooms.map((room) => (
              <React.Fragment key={room.id}>
                <TableRow>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => toggleRowExpansion(room.id)}>
                          {expandedRows.has(room.id) ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Room">
                        <IconButton size="small" onClick={() => handleOpenDialog(room)}>
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete Room">
                        <IconButton size="small" onClick={() => handleDeleteClick(room)}>
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                  <TableCell>{room.room_number}</TableCell>
                  <TableCell>{room.floor}</TableCell>
                  <TableCell>{(room.room_type || room.type)?.name || 'N/A'}</TableCell>
                  <TableCell>{(room.room_type || room.type)?.max_occupancy ? `${(room.room_type || room.type)?.max_occupancy} guests` : 'N/A'}</TableCell>
                  <TableCell>{(room.room_type || room.type)?.base_price ? formatCurrency((room.room_type || room.type)!.base_price) : 'N/A'}</TableCell>
                  <TableCell>
                    <Chip
                      label={room.status}
                      color={getStatusColor(room.status) as any}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={7}>
                    <Collapse in={expandedRows.has(room.id)} timeout="auto" unmountOnExit>
                      <Box sx={{ margin: 1 }}>
                        <Typography variant="h6" gutterBottom component="div">
                          Room Details
                        </Typography>
                        <Card variant="outlined">
                          <CardContent>
                            <Typography variant="body2" color="text.secondary" paragraph>
                              <strong>Description:</strong> {room.description || 'No description provided'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" paragraph>
                              <strong>Room Type Description:</strong> {(room.room_type || room.type)?.description || 'N/A'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" paragraph>
                              <strong>Facilities:</strong>
                            </Typography>
                            <Stack direction="row" spacing={1} flexWrap="wrap">
                              {room.facilities && room.facilities.length > 0 ? (
                                room.facilities.map((facility) => (
                                  <Chip
                                    key={facility.id}
                                    icon={<span>{getFacilityIcon(facility.icon)}</span>}
                                    label={facility.name}
                                    size="small"
                                    variant="outlined"
                                    sx={{ m: 0.5 }}
                                  />
                                ))
                              ) : (
                                <Typography variant="body2" color="text.secondary">
                                  No facilities assigned
                                </Typography>
                              )}
                            </Stack>
                          </CardContent>
                        </Card>
                      </Box>
                    </Collapse>
                  </TableCell>
                </TableRow>
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );

  return (
    <Box>
      <Box mb={3}>
        <Typography variant="h4" mb={2}>Room Management</Typography>
        <Tabs value={activeTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Facilities" />
          <Tab label="Room Types" />
          <Tab label="Rooms" />
        </Tabs>
      </Box>

      <Box>
        {renderTabContent()}
      </Box>

      {/* Add/Edit Room Dialog */}
      <Dialog open={open} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingRoom ? 'Edit Room' : 'Add New Room'}</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                autoFocus
                label="Room Number"
                fullWidth
                variant="outlined"
                value={formData.room_number}
                onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                required
              />
              <TextField
                label="Floor"
                type="number"
                fullWidth
                variant="outlined"
                value={formData.floor}
                onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                required
              />
              <FormControl fullWidth variant="outlined">
                <InputLabel>Room Type</InputLabel>
                <Select
                  value={formData.room_type_id}
                  onChange={(e) => setFormData({ ...formData, room_type_id: e.target.value })}
                  label="Room Type"
                  required
                >
                  {roomTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.name} - {formatCurrency(type.base_price)} (Max {type.max_occupancy} guests)
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {editingRoom && (
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Room['status'] })}
                    label="Status"
                  >
                    <MenuItem value="available">Available</MenuItem>
                    <MenuItem value="maintenance">Maintenance</MenuItem>
                  </Select>
                </FormControl>
              )}
              <TextField
                label="Description"
                multiline
                rows={3}
                fullWidth
                variant="outlined"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              <FormControl fullWidth variant="outlined">
                <InputLabel>Facilities</InputLabel>
                <Select
                  multiple
                  value={formData.facility_ids}
                  onChange={(e) => setFormData({ ...formData, facility_ids: e.target.value as number[] })}
                  input={<OutlinedInput label="Facilities" />}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {(selected as number[]).map((value) => {
                        const facility = facilities.find(f => f.id === value);
                        return (
                          <Chip
                            key={value}
                            icon={<span>{facility ? getFacilityIcon(facility.icon) : '🏨'}</span>}
                            label={facility ? facility.name : 'Unknown'}
                            size="small"
                          />
                        );
                      })}
                    </Box>
                  )}
                >
                  {facilities.map((facility) => (
                    <MenuItem key={facility.id} value={facility.id}>
                      <Checkbox checked={formData.facility_ids.includes(facility.id)} />
                      <ListItemText 
                        primary={facility.name} 
                        secondary={facility.description}
                      />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingRoom ? 'Update Room' : 'Add Room'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete room {roomToDelete?.room_number}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Rooms;