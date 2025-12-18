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
  Card,
  CardContent,
  Stack,
  Collapse,
  FormControlLabel,
  Checkbox,
  Divider,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  CheckCircle,
  ExitToApp,
  ExpandMore,
  ExpandLess,
  Visibility,
  Schedule,
  Payment,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';
import { formatCurrency } from '../../utils/currency';

interface Reservation {
  id: number;
  reservation_code: string;
  check_in_date: string;
  check_out_date: string;
  number_of_guests: number;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'cancelled_pending_refund';
  total_amount: number;
  discount_amount?: number;
  special_requests?: string;
  guest: {
    id: number;
    full_name: string;
    email: string;
    phone?: string;
  };
  room: {
    id: number;
    room_number: string;
    floor: number;
    type: {
      name: string;
      base_price: number;
      max_occupancy: number;
    };
  };
  payments: Array<{
    id: number;
    amount: number;
    payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
    payment_method?: string;
    payment_date?: string;
  }>;
  voucher_usages?: Array<{
    id: number;
    discount_amount: number;
    voucher: {
      id: number;
      code: string;
      name: string;
      discount_type: 'percentage' | 'fixed';
      discount_value: number;
    };
  }>;
  discount_applied?: {
    id: number;
    name: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    discount_amount: number;
    applied_at: string;
  };
}

interface Room {
  id: number;
  room_number: string;
  floor: number;
  status: 'available' | 'occupied' | 'maintenance' | 'cleaning';
  type: {
    id: number;
    name: string;
    base_price: number;
    max_occupancy: number;
  };
}

interface Guest {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
}

interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  payment_methods: string[];
  qr_code_url?: string;
  is_active: boolean;
}

const Reservations: React.FC = () => {
  const { user } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentConfirmationDialogOpen, setPaymentConfirmationDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [extensionPayment, setExtensionPayment] = useState<any>(null);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>('');
  const [proofOfPaymentFile, setProofOfPaymentFile] = useState<File | null>(null);
  
  // Form data
  const [formData, setFormData] = useState({
    room_id: '',
    check_in_date: '',
    check_out_date: '',
    number_of_guests: 1,
    special_requests: '',
    guest_id: '',
    voucher_code: '',
  });

  // Extend stay form data
  const [extendFormData, setExtendFormData] = useState({
    new_check_out_date: '',
  });

  // Cancel reservation form data
  const [cancelFormData, setCancelFormData] = useState({
    reason: '',
    request_refund: false,
  });

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState({
    start_date: '',
    end_date: '',
  });
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [errorDialogOpen, setErrorDialogOpen] = useState(false);

  // Cost calculation states
  const [costCalculation, setCostCalculation] = useState<any>(null);
  const [voucherValidation, setVoucherValidation] = useState<any>(null);
  const [isCalculatingCost, setIsCalculatingCost] = useState(false);

  useEffect(() => {
    fetchReservations();
    fetchRooms();
    fetchGuests();
  }, []);

  // Auto-calculate cost when relevant form fields change
  useEffect(() => {
    if (formData.room_id && formData.check_in_date && formData.check_out_date) {
      calculateCost();
    } else {
      setCostCalculation(null);
    }
  }, [formData.room_id, formData.check_in_date, formData.check_out_date, formData.number_of_guests, formData.voucher_code]);

  const fetchReservations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      if (dateFilter.start_date) params.append('start_date', dateFilter.start_date);
      if (dateFilter.end_date) params.append('end_date', dateFilter.end_date);
      
      const response = await api.get(`/reservations?${params.toString()}`);
      setReservations(response.data.data.reservations || []);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to load reservations';
      setError(errorMessage);
      setErrorDialogOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchRooms = async () => {
    try {
      const response = await api.get('/rooms');
      setRooms(response.data.data.rooms || []);
    } catch (err: any) {
      console.error('Failed to load rooms:', err);
    }
  };

  const fetchGuests = async () => {
    try {
      const response = await api.get('/guests');
      setGuests(response.data.data.guests || []);
    } catch (err: any) {
      console.error('Failed to load guests:', err);
      // Guests API is only for staff, so ignore error for guests
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const response = await api.get('/bank-accounts');
      setBankAccounts(response.data.data.bank_accounts || []);
    } catch (err: any) {
      console.error('Failed to load bank accounts:', err);
      // Bank accounts are optional for payment display
    }
  };

  const fetchAvailableRooms = async (checkInDate: string, checkOutDate: string) => {
    if (!checkInDate || !checkOutDate) {
      setAvailableRooms([]);
      return;
    }

    try {
      const response = await api.get(`/rooms/availability?check_in_date=${checkInDate}&check_out_date=${checkOutDate}`);
      setAvailableRooms(response.data.data.available_rooms || []);
    } catch (err: any) {
      console.error('Failed to load available rooms:', err);
      setAvailableRooms([]);
    }
  };

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        room_id: parseInt(formData.room_id),
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        number_of_guests: formData.number_of_guests,
        special_requests: formData.special_requests,
        voucher_code: formData.voucher_code || undefined,
      };

      // For staff, include guest_id; for guests, it will be their own ID
      if (user?.role !== 'guest' && formData.guest_id) {
        payload.guest_id = parseInt(formData.guest_id);
      }

      await api.post('/reservations', payload);
      
      setSuccess('Reservation created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchReservations();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to create reservation';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handleUpdateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReservation) return;
    
    try {
      await api.put(`/reservations/${selectedReservation.id}`, {
        special_requests: formData.special_requests,
      });
      
      setSuccess('Reservation updated successfully');
      setEditDialogOpen(false);
      setSelectedReservation(null);
      resetForm();
      fetchReservations();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update reservation';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handleCancelReservation = async (reservation: Reservation) => {
    setSelectedReservation(reservation);

    if (reservation.status === 'confirmed') {
      // Show refund option dialog
      setCancelFormData({ reason: '', request_refund: false });
      setRefundDialogOpen(true);
    } else if (reservation.status === 'checked_in') {
      // Show cancellation note dialog (no refund)
      setCancelFormData({ reason: '', request_refund: false });
      setCancelDialogOpen(true);
    } else {
      // For other statuses, proceed with direct cancellation
      await performCancellation(reservation, '', false);
    }
  };

  const performCancellation = async (reservation: Reservation, reason: string, requestRefund: boolean) => {
    try {
      const payload: any = {};
      if (reason) payload.reason = reason;
      if (requestRefund) payload.request_refund = true;

      await api.delete(`/reservations/${reservation.id}`, { data: payload });
      setSuccess('Reservation cancelled successfully');
      fetchReservations();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to cancel reservation';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handleRefundCancel = async () => {
    if (!selectedReservation) return;
    await performCancellation(selectedReservation, cancelFormData.reason, cancelFormData.request_refund);
    setRefundDialogOpen(false);
    setSelectedReservation(null);
    setCancelFormData({ reason: '', request_refund: false });
  };

  const handleNoteCancel = async () => {
    if (!selectedReservation) return;
    await performCancellation(selectedReservation, cancelFormData.reason, false);
    setCancelDialogOpen(false);
    setSelectedReservation(null);
    setCancelFormData({ reason: '', request_refund: false });
  };

  const handleCheckIn = async (reservation: Reservation) => {
    try {
      await api.post(`/reservations/${reservation.id}/check-in`);
      setSuccess('Guest checked in successfully');
      fetchReservations();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to check in guest';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handleCheckOut = async (reservation: Reservation) => {
    try {
      await api.post(`/reservations/${reservation.id}/check-out`);
      setSuccess('Guest checked out successfully');
      fetchReservations();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to check out guest';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handleExtendStay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReservation) return;

    try {
      const response = await api.post(`/reservations/${selectedReservation.id}/extend`, {
        new_check_out_date: extendFormData.new_check_out_date,
      });

      const {
        additional_nights,
        additional_amount,
        new_total_amount,
        extension_payment_required,
        extension_payment
      } = response.data.data;

      setSuccess(`Stay extended successfully! Added ${additional_nights} night(s) for ${formatCurrency(additional_amount)}. New total: ${formatCurrency(new_total_amount)}`);
      setExtendDialogOpen(false);
      setSelectedReservation(null);
      setExtendFormData({ new_check_out_date: '' });
      fetchReservations();

      // If extension payment is required, show payment dialog
      if (extension_payment_required && extension_payment) {
        setTimeout(() => {
          setSuccess(`Extension completed! Please pay ${formatCurrency(additional_amount)} for the additional ${additional_nights} night(s).`);
          // Here we could trigger payment for the extension
          // For now, just show the message
        }, 1000);
      }

      setTimeout(() => setSuccess(''), extension_payment_required ? 8000 : 5000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to extend stay';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const handlePayNow = async (reservation: Reservation, extensionPayment?: any) => {
    setSelectedReservation(reservation);
    setExtensionPayment(extensionPayment);

    // Fetch bank accounts for payment display
    await fetchBankAccounts();

    setPaymentDialogOpen(true);
  };

  const handlePaymentMethodClick = (paymentMethod: string) => {
    setSelectedPaymentMethod(paymentMethod);
    setSelectedBankAccountId(''); // Reset selected bank account
    setProofOfPaymentFile(null); // Reset file when changing payment method
    setPaymentConfirmationDialogOpen(true);
  };

  const handleConfirmPaymentMethod = () => {
    // Validate bank account selection for bank transfer and QRIS
    if ((selectedPaymentMethod === 'bank_transfer' || selectedPaymentMethod === 'qris') && !selectedBankAccountId) {
      setError('Please select a bank account for this payment method.');
      setErrorDialogOpen(true);
      return;
    }

    setPaymentConfirmationDialogOpen(false);
    handlePaymentMethodSelect(selectedPaymentMethod, proofOfPaymentFile, selectedBankAccountId);
  };

  const handlePaymentMethodSelect = async (paymentMethod: string, proofOfPaymentFile?: File | null, bankAccountId?: string) => {
    if (!selectedReservation) return;

    try {
      const paymentData = extensionPayment ? {
        payment_id: extensionPayment.id,
        payment_method: paymentMethod,
        bank_account_id: bankAccountId || null
      } : {
        reservation_id: selectedReservation.id,
        payment_method: paymentMethod,
        bank_account_id: bankAccountId || null
      };

      if (paymentMethod === 'cash') {
        // For cash payment, mark as paid immediately
        const endpoint = extensionPayment ? '/payments/cash' : '/payments/cash';
        await api.post(endpoint, paymentData);
        setSuccess(extensionPayment ?
          'Extension payment completed successfully with cash.' :
          'Payment completed successfully with cash.');
      } else if (paymentMethod === 'duitku') {
        // For Duitku payment, initiate gateway payment
        const response = await api.post('/payments/initiate', paymentData);

        const { payment_url } = response.data.data;
        window.open(payment_url, '_blank');
        setSuccess(extensionPayment ?
          'Extension payment initiated successfully. Complete payment in the new window.' :
          'Payment initiated successfully. Complete payment in the new window.');
      } else {
        // For transfer/QRIS, create pending payment with optional proof of payment
        if (proofOfPaymentFile) {
          // Use FormData for file upload
          const formDataObj = new FormData();
          Object.entries(paymentData).forEach(([key, value]) => {
            formDataObj.append(key, String(value));
          });
          formDataObj.append('proof_of_transfer', proofOfPaymentFile);

          await api.post('/payments/initiate', formDataObj, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          setSuccess(extensionPayment ?
            `Extension payment initiated with ${paymentMethod.toUpperCase()}. Proof of payment uploaded.` :
            `Payment initiated with ${paymentMethod.toUpperCase()}. Proof of payment uploaded.`);
        } else {
          // No file uploaded
          await api.post('/payments/initiate', paymentData);
          setSuccess(extensionPayment ?
            `Extension payment initiated with ${paymentMethod.toUpperCase()}. Please complete the payment and upload proof.` :
            `Payment initiated with ${paymentMethod.toUpperCase()}. Please complete the payment and upload proof.`);
        }
      }

      setPaymentDialogOpen(false);
      setSelectedReservation(null);
      setExtensionPayment(null);
      fetchReservations();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to process payment';
      setError(errorMessage);
      setErrorDialogOpen(true);
    }
  };

  const openEditDialog = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setFormData({
      ...formData,
      special_requests: reservation.special_requests || '',
    });
    setEditDialogOpen(true);
  };

  const openDetailsDialog = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setDetailsDialogOpen(true);
  };

  const openExtendDialog = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setExtendFormData({ new_check_out_date: '' });
    setExtendDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      room_id: '',
      check_in_date: '',
      check_out_date: '',
      number_of_guests: 1,
      special_requests: '',
      guest_id: '',
      voucher_code: '',
    });
    setAvailableRooms([]);
  };

  const toggleRowExpansion = (reservationId: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(reservationId)) {
      newExpanded.delete(reservationId);
    } else {
      newExpanded.add(reservationId);
    }
    setExpandedRows(newExpanded);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'checked_in': return 'info';
      case 'checked_out': return 'default';
      case 'cancelled': return 'error';
      case 'cancelled_pending_refund': return 'warning';
      default: return 'default';
    }
  };

  const canCheckIn = (reservation: Reservation) => {
    return ['confirmed'].includes(reservation.status) &&
           new Date(reservation.check_in_date) <= new Date();
  };

  const canCheckOut = (reservation: Reservation) => {
    return reservation.status === 'checked_in';
  };

  const canCancel = (reservation: Reservation) => {
    return !['checked_out', 'cancelled', 'cancelled_pending_refund'].includes(reservation.status);
  };

  const canExtendStay = (reservation: Reservation) => {
    return ['confirmed', 'checked_in'].includes(reservation.status);
  };

  // Calculate reservation cost
  const calculateCost = async () => {
    if (!formData.room_id || !formData.check_in_date || !formData.check_out_date) {
      return;
    }

    setIsCalculatingCost(true);
    try {
      const response = await api.post('/reservations/calculate-cost', {
        room_id: formData.room_id,
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        number_of_guests: formData.number_of_guests,
        voucher_code: formData.voucher_code || undefined,
        guest_id: user?.role !== 'guest' ? formData.guest_id : undefined
      });

      setCostCalculation(response.data.data);
    } catch (error) {
      console.error('Failed to calculate cost:', error);
      setCostCalculation(null);
    } finally {
      setIsCalculatingCost(false);
    }
  };

  // Validate voucher code
  const validateVoucher = async (voucherCode: string) => {
    if (!voucherCode || !formData.room_id || !formData.check_in_date || !formData.check_out_date) {
      setVoucherValidation(null);
      return;
    }

    try {
      const response = await api.post('/reservations/validate-voucher', {
        voucher_code: voucherCode,
        room_id: formData.room_id,
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        guest_id: user?.role !== 'guest' ? formData.guest_id : undefined
      });

      setVoucherValidation(response.data.data);
    } catch (error) {
      console.error('Failed to validate voucher:', error);
      setVoucherValidation(null);
    }
  };

  const renderReservationTable = () => (
    <Box>
      {/* Filters */}
      <Box mb={3} display="flex" gap={2} flexWrap="wrap">
        <TextField
          label="Search Guest or Code"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && fetchReservations()}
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
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="confirmed">Confirmed</MenuItem>
            <MenuItem value="checked_in">Checked In</MenuItem>
            <MenuItem value="checked_out">Checked Out</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
            <MenuItem value="cancelled_pending_refund">Pending Refund</MenuItem>
          </Select>
        </FormControl>
        <TextField
          label="Start Date"
          type="date"
          size="small"
          value={dateFilter.start_date}
          onChange={(e) => setDateFilter({ ...dateFilter, start_date: e.target.value })}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="End Date"
          type="date"
          size="small"
          value={dateFilter.end_date}
          onChange={(e) => setDateFilter({ ...dateFilter, end_date: e.target.value })}
          InputLabelProps={{ shrink: true }}
        />
        <Button variant="outlined" onClick={fetchReservations}>
          Apply Filters
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Code</TableCell>
              <TableCell>Guest</TableCell>
              <TableCell>Room</TableCell>
              <TableCell>Check-in</TableCell>
              <TableCell>Check-out</TableCell>
              <TableCell>Guests</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reservations.map((reservation) => (
              <React.Fragment key={reservation.id}>
                <TableRow>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => toggleRowExpansion(reservation.id)}>
                          {expandedRows.has(reservation.id) ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="View Full Details">
                        <IconButton size="small" onClick={() => openDetailsDialog(reservation)}>
                          <Visibility />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Reservation">
                        <IconButton size="small" onClick={() => openEditDialog(reservation)}>
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      {canExtendStay(reservation) && (
                        <Tooltip title="Extend Stay">
                          <IconButton size="small" onClick={() => openExtendDialog(reservation)} color="primary">
                            <Schedule />
                          </IconButton>
                        </Tooltip>
                      )}
                      {reservation.status === 'pending' && (
                        <Tooltip title="Pay Now">
                          <IconButton size="small" onClick={() => handlePayNow(reservation)} color="success">
                            <Payment />
                          </IconButton>
                        </Tooltip>
                      )}
                      {canCancel(reservation) && (
                        <Tooltip title="Cancel Reservation">
                          <IconButton size="small" onClick={() => handleCancelReservation(reservation)} color="error">
                            <Delete />
                          </IconButton>
                        </Tooltip>
                      )}
                      {canCheckIn(reservation) && (
                        <Tooltip title="Check In">
                          <IconButton size="small" onClick={() => handleCheckIn(reservation)} color="success">
                            <CheckCircle />
                          </IconButton>
                        </Tooltip>
                      )}
                      {canCheckOut(reservation) && (
                        <Tooltip title="Check Out">
                          <IconButton size="small" onClick={() => handleCheckOut(reservation)} color="info">
                            <ExitToApp />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>{reservation.reservation_code}</TableCell>
                  <TableCell>{reservation.guest?.full_name || 'Guest data unavailable'}</TableCell>
                  <TableCell>{reservation.room?.room_number || 'Room data unavailable'}</TableCell>
                  <TableCell>{new Date(reservation.check_in_date).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(reservation.check_out_date).toLocaleDateString()}</TableCell>
                  <TableCell>{reservation.number_of_guests}</TableCell>
                  <TableCell>{formatCurrency(reservation.total_amount)}</TableCell>
                  <TableCell>
                    <Chip
                      label={reservation.status}
                      color={getStatusColor(reservation.status) as any}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={9}>
                    <Collapse in={expandedRows.has(reservation.id)} timeout="auto" unmountOnExit>
                      <Box sx={{ margin: 1 }}>
                        <Typography variant="h6" gutterBottom component="div">
                          Reservation Details
                        </Typography>
                        <Card variant="outlined">
                          <CardContent>
                            <Stack spacing={1}>
                              <Typography variant="body2" color="text.secondary">
                                <strong>Guest Email:</strong> {reservation.guest?.email || 'N/A'}
                              </Typography>
                              {reservation.guest?.phone && (
                                <Typography variant="body2" color="text.secondary">
                                  <strong>Guest Phone:</strong> {reservation.guest.phone}
                                </Typography>
                              )}
                              <Typography variant="body2" color="text.secondary">
                                <strong>Room Type:</strong> {reservation.room?.type?.name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                <strong>Floor:</strong> {reservation.room?.floor}
                              </Typography>
                              {reservation.special_requests && (
                                <Typography variant="body2" color="text.secondary">
                                  <strong>Special Requests:</strong> {reservation.special_requests}
                                </Typography>
                              )}
                              <Typography variant="body2" color="text.secondary">
                                <strong>Payment Status:</strong> {reservation.payments?.length > 0 ?
                                  reservation.payments[0].payment_status : 'No payment'}
                              </Typography>
                              {reservation.voucher_usages && reservation.voucher_usages.length > 0 && (
                                <Typography variant="body2" color="text.secondary">
                                  <strong>Applied Voucher:</strong> {reservation.voucher_usages[0].voucher.code} ({reservation.voucher_usages[0].voucher.name})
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
    </Box>
  );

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
        <Typography variant="h4">Reservation Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          New Reservation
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

      {renderReservationTable()}

      {/* Create Reservation Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleCreateReservation}>
          <DialogTitle>Create New Reservation</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              {user?.role !== 'guest' && (
                <FormControl fullWidth required>
                  <InputLabel>Guest</InputLabel>
                  <Select
                    value={formData.guest_id}
                    onChange={(e) => setFormData({ ...formData, guest_id: e.target.value })}
                    label="Guest"
                  >
                    {guests.map((guest) => (
                      <MenuItem key={guest.id} value={guest.id}>
                        {guest.full_name} - {guest.email}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              
              <TextField
                label="Check-in Date"
                type="date"
                fullWidth
                required
                value={formData.check_in_date}
                onChange={(e) => {
                  const newCheckIn = e.target.value;
                  setFormData({ ...formData, check_in_date: newCheckIn, room_id: '' });
                  if (newCheckIn && formData.check_out_date) {
                    fetchAvailableRooms(newCheckIn, formData.check_out_date);
                  } else {
                    setAvailableRooms([]);
                  }
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{
                  min: new Date().toISOString().split('T')[0] // Today's date in YYYY-MM-DD format
                }}
              />
              <TextField
                label="Check-out Date"
                type="date"
                fullWidth
                required
                value={formData.check_out_date}
                onChange={(e) => {
                  const newCheckOut = e.target.value;
                  setFormData({ ...formData, check_out_date: newCheckOut, room_id: '' });
                  if (formData.check_in_date && newCheckOut) {
                    fetchAvailableRooms(formData.check_in_date, newCheckOut);
                  } else {
                    setAvailableRooms([]);
                  }
                }}
                InputLabelProps={{ shrink: true }}
                inputProps={{
                  min: formData.check_in_date ? new Date(new Date(formData.check_in_date).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0] : undefined
                }}
              />
              <FormControl fullWidth required disabled={!formData.check_in_date || !formData.check_out_date}>
                <InputLabel>Room</InputLabel>
                <Select
                  value={formData.room_id}
                  onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
                  label="Room"
                >
                  {availableRooms.map((room) => (
                    <MenuItem key={room.id} value={room.id}>
                      {room.room_number} - {room.type.name} (Max {room.type.max_occupancy} guests)
                    </MenuItem>
                  ))}
                </Select>
                {(!formData.check_in_date || !formData.check_out_date) && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                    Please select check-in and check-out dates first
                  </Typography>
                )}
              </FormControl>
              <TextField
                label="Number of Guests"
                type="number"
                fullWidth
                required
                value={formData.number_of_guests}
                onChange={(e) => setFormData({ ...formData, number_of_guests: parseInt(e.target.value) })}
                inputProps={{ min: 1, max: 10 }}
              />
              <TextField
                label="Voucher Code (Optional)"
                fullWidth
                value={formData.voucher_code}
                onChange={(e) => {
                  const voucherCode = e.target.value.toUpperCase();
                  setFormData({ ...formData, voucher_code: voucherCode });
                  // Clear voucher validation when code changes
                  setVoucherValidation(null);
                  // Recalculate cost when voucher changes
                  if (voucherCode) {
                    validateVoucher(voucherCode);
                  }
                  // Recalculate cost after voucher change
                  setTimeout(() => calculateCost(), 100);
                }}
                onBlur={(e) => {
                  // Validate voucher when field loses focus
                  const voucherCode = e.target.value.toUpperCase();
                  if (voucherCode) {
                    validateVoucher(voucherCode);
                  }
                }}
                helperText={voucherValidation ? (
                  voucherValidation.is_valid ? (
                    <span style={{ color: '#2e7d32' }}>
                      ✅ Valid voucher: {voucherValidation.voucher.name} - Save {formatCurrency(voucherValidation.voucher.discount_amount)}
                    </span>
                  ) : (
                    <span style={{ color: '#d32f2f' }}>
                      ❌ {voucherValidation.message}
                    </span>
                  )
                ) : "Enter voucher code to apply discount"}
                placeholder="e.g., WELCOME10"
                error={voucherValidation && !voucherValidation.is_valid}
              />
              <TextField
                label="Special Requests"
                multiline
                rows={3}
                fullWidth
                value={formData.special_requests}
                onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
              />

              {/* Cost Calculation Display */}
              {formData.room_id && formData.check_in_date && formData.check_out_date && (
                <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200' }}>
                  <Typography variant="h6" gutterBottom color="primary">
                    Cost Breakdown
                  </Typography>

                  {isCalculatingCost ? (
                    <Box display="flex" justifyContent="center" py={2}>
                      <CircularProgress size={24} />
                    </Box>
                  ) : costCalculation ? (
                    <Stack spacing={1}>
                      <Box display="flex" justifyContent="space-between">
                        <Typography variant="body2">Room Rate:</Typography>
                        <Typography variant="body2">{formatCurrency(costCalculation.pricing.base_price)} × {costCalculation.pricing.nights} nights</Typography>
                      </Box>

                      <Box display="flex" justifyContent="space-between">
                        <Typography variant="body2">Base Amount:</Typography>
                        <Typography variant="body2">{formatCurrency(costCalculation.pricing.base_amount)}</Typography>
                      </Box>

                      {costCalculation.applied_discount && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="success.main">
                            {costCalculation.applied_discount.name} Discount ({costCalculation.applied_discount.discount_type === 'percentage' ? `${costCalculation.applied_discount.discount_value}%` : formatCurrency(costCalculation.applied_discount.discount_value)}):
                          </Typography>
                          <Typography variant="body2" color="success.main">
                            -{formatCurrency(costCalculation.pricing.discount_amount)}
                          </Typography>
                        </Box>
                      )}

                      {costCalculation.applied_voucher && (
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="success.main">
                            Voucher: {costCalculation.applied_voucher.code} ({costCalculation.applied_voucher.name}):
                          </Typography>
                          <Typography variant="body2" color="success.main">
                            -{formatCurrency(costCalculation.pricing.voucher_discount)}
                          </Typography>
                        </Box>
                      )}

                      {costCalculation.applied_voucher && costCalculation.applied_voucher.discount_type === 'percentage' && (
                        <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic', ml: 2 }}>
                          ({costCalculation.applied_voucher.discount_value}% of base amount after discount)
                        </Typography>
                      )}

                      <Divider sx={{ my: 1 }} />

                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6" color="primary">
                          Total Amount:
                        </Typography>
                        <Typography variant="h6" color="primary" fontWeight="bold">
                          {formatCurrency(costCalculation.pricing.total_amount)}
                        </Typography>
                      </Box>
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Unable to calculate cost. Please check your inputs.
                    </Typography>
                  )}
                </Box>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create Reservation</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Reservation Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleUpdateReservation}>
          <DialogTitle>Edit Reservation</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <Typography variant="body2" color="text.secondary">
                Reservation Code: {selectedReservation?.reservation_code}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Guest: {selectedReservation?.guest?.full_name || 'Guest data unavailable'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Room: {selectedReservation?.room?.room_number}
              </Typography>
              <TextField
                label="Special Requests"
                multiline
                rows={3}
                fullWidth
                value={formData.special_requests}
                onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Reservation</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Reservation Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>Reservation Details</DialogTitle>
        <DialogContent>
          {selectedReservation && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Reservation Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Code:</strong> {selectedReservation.reservation_code}</Typography>
                    <Typography><strong>Status:</strong>
                      <Chip
                        label={selectedReservation.status}
                        color={getStatusColor(selectedReservation.status) as any}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Typography><strong>Check-in:</strong> {new Date(selectedReservation.check_in_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Check-out:</strong> {new Date(selectedReservation.check_out_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Number of Guests:</strong> {selectedReservation.number_of_guests}</Typography>
                    <Typography><strong>Total Amount:</strong> {formatCurrency(selectedReservation.total_amount)}</Typography>
                    {selectedReservation.voucher_usages && selectedReservation.voucher_usages.length > 0 && (
                      <Typography><strong>Applied Voucher:</strong> {selectedReservation.voucher_usages[0].voucher.code} - {selectedReservation.voucher_usages[0].voucher.name} ({formatCurrency(selectedReservation.voucher_usages[0].discount_amount)})</Typography>
                    )}
                    {selectedReservation.discount_applied && (
                      <Typography><strong>Applied Discount:</strong> {selectedReservation.discount_applied.name} ({selectedReservation.discount_applied.discount_type === 'percentage' ? `${selectedReservation.discount_applied.discount_value}%` : formatCurrency(selectedReservation.discount_applied.discount_value)})</Typography>
                    )}
                    {selectedReservation.special_requests && (
                      <Typography><strong>Special Requests:</strong> {selectedReservation.special_requests}</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Guest Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Name:</strong> {selectedReservation.guest?.full_name || 'Guest data unavailable'}</Typography>
                    <Typography><strong>Email:</strong> {selectedReservation.guest?.email || 'N/A'}</Typography>
                    {selectedReservation.guest?.phone && (
                      <Typography><strong>Phone:</strong> {selectedReservation.guest.phone}</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Room Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Room Number:</strong> {selectedReservation.room.room_number}</Typography>
                    <Typography><strong>Floor:</strong> {selectedReservation.room.floor}</Typography>
                    <Typography><strong>Type:</strong> {selectedReservation.room.type.name}</Typography>
                    <Typography><strong>Base Price:</strong> {formatCurrency(selectedReservation.room.type.base_price)}</Typography>
                    <Typography><strong>Max Occupancy:</strong> {selectedReservation.room.type.max_occupancy} guests</Typography>
                  </Stack>
                </CardContent>
              </Card>

              {selectedReservation.payments && selectedReservation.payments.length > 0 && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Payment Information</Typography>
                    <Stack spacing={1}>
                      {selectedReservation.payments.map((payment) => (
                        <Typography key={payment.id}>
                          <strong>Amount:</strong> {formatCurrency(payment.amount)} -
                          <strong> Status:</strong> {payment.payment_status}
                          {payment.payment_method && <> - <strong>Method:</strong> {payment.payment_method}</>}
                        </Typography>
                      ))}
                    </Stack>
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

      {/* Extend Stay Dialog */}
      <Dialog open={extendDialogOpen} onClose={() => setExtendDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleExtendStay}>
          <DialogTitle>Extend Stay</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              {selectedReservation && (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Current Check-out: {new Date(selectedReservation.check_out_date).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Room: {selectedReservation.room.room_number} - {selectedReservation.room.type.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Current Total: {formatCurrency(selectedReservation.total_amount)}
                  </Typography>
                  <TextField
                    label="New Check-out Date"
                    type="date"
                    fullWidth
                    required
                    value={extendFormData.new_check_out_date}
                    onChange={(e) => setExtendFormData({ ...extendFormData, new_check_out_date: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                    inputProps={{
                      min: new Date(new Date(selectedReservation.check_out_date).getTime() + 24 * 60 * 60 * 1000)
                        .toISOString().split('T')[0]
                    }}
                  />
                </>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setExtendDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Extend Stay</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Payment Method Selection Dialog */}
      <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {extensionPayment ? 'Pay Extension Fee' : 'Select Payment Method'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedReservation && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedReservation.reservation_code}
                </Typography>
                {extensionPayment ? (
                  <>
                    <Typography variant="body2" color="text.secondary">
                      Extension Amount: {formatCurrency(extensionPayment.amount)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                      This payment is for the additional nights added to your reservation.
                    </Typography>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Amount: {formatCurrency(selectedReservation.total_amount)}
                  </Typography>
                )}
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Choose Payment Method:
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  <Button
                    variant="outlined"
                    onClick={() => handlePaymentMethodClick('cash')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    💰 Cash Payment
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => handlePaymentMethodClick('bank_transfer')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    🏦 Bank Transfer
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => handlePaymentMethodClick('qris')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    📱 QRIS
                  </Button>
                  {/* <Button
                    variant="outlined"
                    onClick={() => handlePaymentMethodClick('duitku')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    🌐 Duitku Online Payment
                  </Button> */}
                </Box>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setPaymentDialogOpen(false);
            setExtensionPayment(null);
          }}>Cancel</Button>
        </DialogActions>
      </Dialog>

      {/* Payment Confirmation Dialog */}
      <Dialog open={paymentConfirmationDialogOpen} onClose={() => setPaymentConfirmationDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Payment Method</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Typography variant="body1">
              Are you sure you want to proceed with payment using <strong>{selectedPaymentMethod === 'cash' ? 'Cash Payment' :
                selectedPaymentMethod === 'bank_transfer' ? 'Bank Transfer' :
                selectedPaymentMethod === 'qris' ? 'QRIS' :
                selectedPaymentMethod === 'duitku' ? 'Duitku Online Payment' : selectedPaymentMethod.toUpperCase()}</strong>?
            </Typography>
            {selectedReservation && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedReservation.reservation_code}
                </Typography>

                {/* Detailed Pricing Breakdown */}
                {selectedReservation && !extensionPayment && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.200' }}>
                    <Typography variant="subtitle2" gutterBottom color="primary" fontWeight="bold">
                      💰 Payment Summary
                    </Typography>
                    <Stack spacing={0.5}>
                      {/* Calculate base amount and discounts */}
                      {(() => {
                        const baseAmount = selectedReservation.room.type.base_price *
                          Math.ceil((new Date(selectedReservation.check_out_date).getTime() -
                            new Date(selectedReservation.check_in_date).getTime()) / (1000 * 60 * 60 * 24));

                        const discountAmount = selectedReservation.discount_amount || 0;
                        const voucherAmount = selectedReservation.voucher_usages?.[0]?.discount_amount || 0;
                        const finalAmount = selectedReservation.total_amount;

                        return (
                          <>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2">Original Price:</Typography>
                              <Typography variant="body2">{formatCurrency(baseAmount)}</Typography>
                            </Box>

                            {discountAmount > 0 && (
                              <Box display="flex" justifyContent="space-between">
                                <Typography variant="body2" color="success.main">
                                  {selectedReservation.discount_applied?.name} Discount:
                                </Typography>
                                <Typography variant="body2" color="success.main">
                                  -{formatCurrency(discountAmount)}
                                </Typography>
                              </Box>
                            )}

                            {voucherAmount > 0 && (
                              <Box display="flex" justifyContent="space-between">
                                <Typography variant="body2" color="success.main">
                                  Voucher ({selectedReservation.voucher_usages?.[0]?.voucher.code}):
                                </Typography>
                                <Typography variant="body2" color="success.main">
                                  -{formatCurrency(voucherAmount)}
                                </Typography>
                              </Box>
                            )}

                            <Divider sx={{ my: 0.5 }} />

                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="h6" color="primary" fontWeight="bold">
                                Total Amount to Pay:
                              </Typography>
                              <Typography variant="h6" color="primary" fontWeight="bold" sx={{
                                bgcolor: 'primary.main',
                                color: 'white',
                                px: 2,
                                py: 0.5,
                                borderRadius: 1,
                                fontSize: '1.1rem'
                              }}>
                                {formatCurrency(finalAmount)}
                              </Typography>
                            </Box>
                          </>
                        );
                      })()}
                    </Stack>
                  </Box>
                )}

                {extensionPayment && (
                  <Typography variant="body2" color="text.secondary">
                    Extension Amount: {formatCurrency(extensionPayment.amount)}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mt: 1 }}>
                  {selectedPaymentMethod === 'cash' && 'Payment will be marked as completed immediately.'}
                  {selectedPaymentMethod === 'bank_transfer' && 'You will need to complete the bank transfer and upload proof of payment.'}
                  {selectedPaymentMethod === 'qris' && 'You will need to scan the QR code and upload proof of payment.'}
                  {selectedPaymentMethod === 'duitku' && 'You will be redirected to the payment gateway to complete the transaction.'}
                </Typography>

                {/* Bank Account Selection for Bank Transfer and QRIS */}
                {(selectedPaymentMethod === 'bank_transfer' || selectedPaymentMethod === 'qris') && bankAccounts.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                      Select Bank Account:
                    </Typography>
                    <FormControl fullWidth required sx={{ mb: 2 }}>
                      <InputLabel>Bank Account</InputLabel>
                      <Select
                        value={selectedBankAccountId}
                        onChange={(e) => setSelectedBankAccountId(e.target.value)}
                        label="Bank Account"
                      >
                        {bankAccounts
                          .filter(account => account.is_active && account.payment_methods.includes(selectedPaymentMethod))
                          .map((account) => (
                            <MenuItem key={account.id} value={account.id}>
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  {account.bank_name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {account.account_number} - {account.account_holder_name}
                                </Typography>
                              </Box>
                            </MenuItem>
                          ))}
                      </Select>
                    </FormControl>

                    {/* Display QR Code for QRIS payments */}
                    {selectedPaymentMethod === 'qris' && selectedBankAccountId && (
                      <Box sx={{ mt: 2, mb: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                          QR Code for Payment:
                        </Typography>
                        {(() => {
                          const selectedAccount = bankAccounts.find(account => account.id === parseInt(selectedBankAccountId));
                          if (selectedAccount?.qr_code_url) {
                            return (
                              <Box sx={{ border: '1px solid #ddd', borderRadius: 1, p: 1, textAlign: 'center' }}>
                                <img
                                  src={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${selectedAccount.qr_code_url}`}
                                  alt={`QRIS ${selectedAccount.bank_name}`}
                                  style={{
                                    maxWidth: '200px',
                                    maxHeight: '200px',
                                    objectFit: 'contain',
                                    borderRadius: '4px'
                                  }}
                                />
                                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                  Scan this QR code with your e-wallet to complete payment
                                </Typography>
                              </Box>
                            );
                          } else {
                            return (
                              <Typography variant="body2" color="warning.main">
                                No QR code available for this bank account. Please contact administrator.
                              </Typography>
                            );
                          }
                        })()}
                      </Box>
                    )}

                    {bankAccounts.filter(account => account.is_active && account.payment_methods.includes(selectedPaymentMethod)).length === 0 && (
                      <Typography variant="body2" color="warning.main">
                        No active bank accounts configured for {selectedPaymentMethod.toUpperCase()}. Please contact administrator.
                      </Typography>
                    )}
                  </Box>
                )}

                {/* Optional proof of payment upload for bank transfer and QRIS */}
                {(selectedPaymentMethod === 'bank_transfer' || selectedPaymentMethod === 'qris') && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Upload Proof of Payment (Optional):
                    </Typography>
                    <input
                      accept="image/*,application/pdf"
                      type="file"
                      onChange={(e) => setProofOfPaymentFile(e.target.files?.[0] || null)}
                      style={{ display: 'none' }}
                      id="proof-of-payment-upload"
                    />
                    <label htmlFor="proof-of-payment-upload">
                      <Button variant="outlined" component="span" size="small">
                        Choose File
                      </Button>
                    </label>
                    {proofOfPaymentFile && (
                      <Typography variant="body2" color="primary" sx={{ mt: 1, ml: 1 }}>
                        Selected: {proofOfPaymentFile.name}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      Supported formats: JPG, PNG, PDF (Max 5MB)
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPaymentConfirmationDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleConfirmPaymentMethod} variant="contained" color="primary">
            Yes, Proceed with Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={errorDialogOpen} onClose={() => setErrorDialogOpen(false)}>
        <DialogTitle>Error</DialogTitle>
        <DialogContent>
          <Typography>{error}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setErrorDialogOpen(false)}>OK</Button>
        </DialogActions>
      </Dialog>

      {/* Refund Confirmation Dialog */}
      <Dialog open={refundDialogOpen} onClose={() => setRefundDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Cancel Reservation & Refund</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Typography variant="body1">
              Are you sure you want to cancel this reservation? Since the reservation is confirmed, you can request a refund.
            </Typography>
            {selectedReservation && (
              <Typography variant="body2" color="text.secondary">
                Reservation: {selectedReservation.reservation_code} - {selectedReservation.guest?.full_name || 'N/A'}
              </Typography>
            )}
            <FormControlLabel
              control={
                <Checkbox
                  checked={cancelFormData.request_refund}
                  onChange={(e) => setCancelFormData({ ...cancelFormData, request_refund: e.target.checked })}
                />
              }
              label="Request refund for this reservation"
            />
            <TextField
              label="Cancellation Reason (Optional)"
              multiline
              rows={3}
              fullWidth
              value={cancelFormData.reason}
              onChange={(e) => setCancelFormData({ ...cancelFormData, reason: e.target.value })}
              placeholder="Please provide a reason for cancellation..."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRefundDialogOpen(false)}>Keep Reservation</Button>
          <Button onClick={handleRefundCancel} variant="contained" color="error">
            Cancel & {cancelFormData.request_refund ? 'Request Refund' : 'No Refund'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancellation Note Dialog */}
      <Dialog open={cancelDialogOpen} onClose={() => setCancelDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Cancel Reservation</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Typography variant="body1">
              This reservation is already checked in. Cancellation will not include a refund.
            </Typography>
            {selectedReservation && (
              <Typography variant="body2" color="text.secondary">
                Reservation: {selectedReservation.reservation_code} - {selectedReservation.guest?.full_name || 'N/A'}
              </Typography>
            )}
            <TextField
              label="Cancellation Reason (Required)"
              multiline
              rows={3}
              fullWidth
              required
              value={cancelFormData.reason}
              onChange={(e) => setCancelFormData({ ...cancelFormData, reason: e.target.value })}
              placeholder="Please provide the reason for cancellation..."
              helperText="This information will be recorded for audit purposes"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialogOpen(false)}>Keep Reservation</Button>
          <Button
            onClick={handleNoteCancel}
            variant="contained"
            color="error"
            disabled={!cancelFormData.reason.trim()}
          >
            Cancel Reservation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Reservations;
