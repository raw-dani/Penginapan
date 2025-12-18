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
  Tabs,
  Tab,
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

interface Voucher {
  id: number;
  code: string;
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase_amount: number;
  max_discount_amount: number;
  usage_limit: number;
  used_count: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  creator?: {
    id: number;
    full_name: string;
    username: string;
  };
  usages?: Array<{
    id: number;
    discount_amount: number;
    applied_at: string;
    reservation: {
      id: number;
      reservation_code: string;
      guest: {
        full_name: string;
      };
    };
  }>;
}

interface VoucherFormData {
  code: string;
  name: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_purchase_amount: number;
  max_discount_amount: number;
  usage_limit: number;
  start_date: string;
  end_date: string;
}

const VoucherManagement: React.FC = () => {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState(0);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<Voucher | null>(null);

  // Form data
  const [formData, setFormData] = useState<VoucherFormData>({
    code: '',
    name: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 0,
    min_purchase_amount: 0,
    max_discount_amount: 0,
    usage_limit: 0,
    start_date: '',
    end_date: '',
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchVouchers();
  }, [activeTab]);

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);

      const response = await api.get(`/vouchers?${params.toString()}`);
      setVouchers(response.data.data.vouchers || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load vouchers');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/vouchers', formData);
      setSuccess('Voucher created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchVouchers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create voucher');
    }
  };

  const handleUpdateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVoucher) return;

    try {
      await api.put(`/vouchers/${selectedVoucher.id}`, formData);
      setSuccess('Voucher updated successfully');
      setEditDialogOpen(false);
      setSelectedVoucher(null);
      resetForm();
      fetchVouchers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update voucher');
    }
  };

  const handleDeleteVoucher = async () => {
    if (!selectedVoucher) return;

    try {
      await api.delete(`/vouchers/${selectedVoucher.id}`);
      setSuccess('Voucher deleted successfully');
      setDeleteDialogOpen(false);
      setSelectedVoucher(null);
      fetchVouchers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete voucher');
    }
  };

  const openEditDialog = (voucher: Voucher) => {
    setSelectedVoucher(voucher);
    setFormData({
      code: voucher.code,
      name: voucher.name,
      description: voucher.description || '',
      discount_type: voucher.discount_type,
      discount_value: voucher.discount_value,
      min_purchase_amount: voucher.min_purchase_amount || 0,
      max_discount_amount: voucher.max_discount_amount || 0,
      usage_limit: voucher.usage_limit || 0,
      start_date: voucher.start_date.split('T')[0],
      end_date: voucher.end_date.split('T')[0],
    });
    setEditDialogOpen(true);
  };

  const openDetailsDialog = (voucher: Voucher) => {
    setSelectedVoucher(voucher);
    setDetailsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      description: '',
      discount_type: 'percentage',
      discount_value: 0,
      min_purchase_amount: 0,
      max_discount_amount: 0,
      usage_limit: 0,
      start_date: '',
      end_date: '',
    });
  };

  const getStatusColor = (voucher: Voucher) => {
    const now = new Date();
    const start = new Date(voucher.start_date);
    const end = new Date(voucher.end_date);

    if (!voucher.is_active) return 'default';
    if (now < start) return 'warning';
    if (now > end) return 'error';
    if (voucher.usage_limit && voucher.used_count >= voucher.usage_limit) return 'error';
    return 'success';
  };

  const getStatusLabel = (voucher: Voucher) => {
    const now = new Date();
    const start = new Date(voucher.start_date);
    const end = new Date(voucher.end_date);

    if (!voucher.is_active) return 'Inactive';
    if (now < start) return 'Upcoming';
    if (now > end) return 'Expired';
    if (voucher.usage_limit && voucher.used_count >= voucher.usage_limit) return 'Used Up';
    return 'Active';
  };

  const filteredVouchers = vouchers.filter(voucher => {
    if (statusFilter === 'active') {
      return voucher.is_active &&
             new Date(voucher.start_date) <= new Date() &&
             new Date(voucher.end_date) >= new Date() &&
             (!voucher.usage_limit || voucher.used_count < voucher.usage_limit);
    }
    if (statusFilter === 'inactive') return !voucher.is_active;
    if (statusFilter === 'expired') return new Date(voucher.end_date) < new Date();
    if (statusFilter === 'upcoming') return new Date(voucher.start_date) > new Date();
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
        <Typography variant="h4">Voucher Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Create Voucher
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
          onKeyPress={(e) => e.key === 'Enter' && fetchVouchers()}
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
        <Button variant="outlined" onClick={fetchVouchers}>
          Apply Filters
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Code</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Discount</TableCell>
              <TableCell>Usage</TableCell>
              <TableCell>Valid Period</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredVouchers.map((voucher) => (
              <TableRow key={voucher.id}>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => openDetailsDialog(voucher)}>
                        <Search />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit Voucher">
                      <IconButton size="small" onClick={() => openEditDialog(voucher)}>
                        <Edit />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Voucher">
                      <IconButton size="small" onClick={() => {
                        setSelectedVoucher(voucher);
                        setDeleteDialogOpen(true);
                      }} color="error">
                        <Delete />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontFamily="monospace" fontWeight="bold">
                    {voucher.code}
                  </Typography>
                </TableCell>
                <TableCell>{voucher.name}</TableCell>
                <TableCell>
                  {voucher.discount_type === 'percentage'
                    ? `${voucher.discount_value}%`
                    : formatCurrency(voucher.discount_value)}
                  {voucher.max_discount_amount && voucher.discount_type === 'percentage' && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Max: {formatCurrency(voucher.max_discount_amount)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  {voucher.used_count}
                  {voucher.usage_limit ? ` / ${voucher.usage_limit}` : ''}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {new Date(voucher.start_date).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    to {new Date(voucher.end_date).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={getStatusLabel(voucher)}
                    color={getStatusColor(voucher) as any}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create Voucher Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleCreateVoucher}>
          <DialogTitle>Create New Voucher</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Voucher Code"
                fullWidth
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                helperText="Unique code for the voucher"
              />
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
              <TextField
                label="Minimum Purchase Amount (IDR)"
                type="number"
                fullWidth
                value={formData.min_purchase_amount}
                onChange={(e) => setFormData({ ...formData, min_purchase_amount: parseFloat(e.target.value) || 0 })}
                helperText="Minimum amount required to use this voucher"
              />
              {formData.discount_type === 'percentage' && (
                <TextField
                  label="Maximum Discount Amount (IDR)"
                  type="number"
                  fullWidth
                  value={formData.max_discount_amount}
                  onChange={(e) => setFormData({ ...formData, max_discount_amount: parseFloat(e.target.value) || 0 })}
                  helperText="Maximum discount amount for percentage discounts"
                />
              )}
              <TextField
                label="Usage Limit"
                type="number"
                fullWidth
                value={formData.usage_limit}
                onChange={(e) => setFormData({ ...formData, usage_limit: parseInt(e.target.value) || 0 })}
                helperText="Maximum number of times this voucher can be used (0 = unlimited)"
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
            <Button type="submit" variant="contained">Create Voucher</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Voucher Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleUpdateVoucher}>
          <DialogTitle>Edit Voucher</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Voucher Code"
                fullWidth
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                helperText="Unique code for the voucher"
                disabled // Don't allow code changes
              />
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
              <TextField
                label="Minimum Purchase Amount (IDR)"
                type="number"
                fullWidth
                value={formData.min_purchase_amount}
                onChange={(e) => setFormData({ ...formData, min_purchase_amount: parseFloat(e.target.value) || 0 })}
              />
              {formData.discount_type === 'percentage' && (
                <TextField
                  label="Maximum Discount Amount (IDR)"
                  type="number"
                  fullWidth
                  value={formData.max_discount_amount}
                  onChange={(e) => setFormData({ ...formData, max_discount_amount: parseFloat(e.target.value) || 0 })}
                />
              )}
              <TextField
                label="Usage Limit"
                type="number"
                fullWidth
                value={formData.usage_limit}
                onChange={(e) => setFormData({ ...formData, usage_limit: parseInt(e.target.value) || 0 })}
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
            <Button type="submit" variant="contained">Update Voucher</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Voucher Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>Voucher Details</DialogTitle>
        <DialogContent>
          {selectedVoucher && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Voucher Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Code:</strong> <code>{selectedVoucher.code}</code></Typography>
                    <Typography><strong>Name:</strong> {selectedVoucher.name}</Typography>
                    <Typography><strong>Description:</strong> {selectedVoucher.description || 'No description'}</Typography>
                    <Typography><strong>Discount:</strong> {selectedVoucher.discount_type === 'percentage'
                      ? `${selectedVoucher.discount_value}%`
                      : formatCurrency(selectedVoucher.discount_value)}</Typography>
                    {selectedVoucher.min_purchase_amount > 0 && (
                      <Typography><strong>Min Purchase:</strong> {formatCurrency(selectedVoucher.min_purchase_amount)}</Typography>
                    )}
                    {selectedVoucher.max_discount_amount > 0 && (
                      <Typography><strong>Max Discount:</strong> {formatCurrency(selectedVoucher.max_discount_amount)}</Typography>
                    )}
                    <Typography><strong>Usage:</strong> {selectedVoucher.used_count}
                      {selectedVoucher.usage_limit ? ` / ${selectedVoucher.usage_limit}` : ' (unlimited)'}</Typography>
                    <Typography><strong>Valid Period:</strong> {new Date(selectedVoucher.start_date).toLocaleDateString()} to {new Date(selectedVoucher.end_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Status:</strong>
                      <Chip
                        label={getStatusLabel(selectedVoucher)}
                        color={getStatusColor(selectedVoucher) as any}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Typography><strong>Created:</strong> {new Date(selectedVoucher.created_at).toLocaleString()}</Typography>
                    {selectedVoucher.creator && (
                      <Typography><strong>Created by:</strong> {selectedVoucher.creator.full_name}</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              {selectedVoucher.usages && selectedVoucher.usages.length > 0 && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Usage History</Typography>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Reservation</TableCell>
                          <TableCell>Guest</TableCell>
                          <TableCell>Discount Amount</TableCell>
                          <TableCell>Applied At</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedVoucher.usages.map((usage) => (
                          <TableRow key={usage.id}>
                            <TableCell>{usage.reservation.reservation_code}</TableCell>
                            <TableCell>{usage.reservation.guest.full_name}</TableCell>
                            <TableCell>{formatCurrency(usage.discount_amount)}</TableCell>
                            <TableCell>{new Date(usage.applied_at).toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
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
            Are you sure you want to delete voucher "{selectedVoucher?.name}" ({selectedVoucher?.code})?
            This action cannot be undone.
          </Typography>
          {selectedVoucher?.usages && selectedVoucher.usages.length > 0 && (
            <Typography color="error" sx={{ mt: 1 }}>
              Warning: This voucher has been used {selectedVoucher.usages.length} time(s).
              Deleting it will not affect existing reservations.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteVoucher} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VoucherManagement;