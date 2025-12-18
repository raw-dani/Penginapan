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
  Card,
  CardContent,
  Stack,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  Divider,
} from '@mui/material';
import {
  Payment,
  Receipt,
  CheckCircle,
  Cancel,
  Refresh,
  Visibility,
  Print,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';
import { formatCurrency } from '../../utils/currency';

interface PaymentRecord {
  id: number;
  amount: number;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded' | 'refund_requested' | 'refund_rejected' | 'refund_processing';
  payment_method: string;
  refund_method?: string;
  transaction_id?: string;
  payment_date?: string;
  created_at: string;
  refund_reason?: string;
  refund_requested_at?: string;
  proof_of_transfer_url?: string;
  refund_completion_proof_url?: string;
  bank_account_id?: number;
  bank_account?: {
    id: number;
    bank_name: string;
    account_number: string;
    account_holder_name: string;
    qr_code_url?: string;
  };
  payment_period?: {
    check_in_date: string;
    check_out_date: string;
    type: 'booking' | 'extension';
  };
  extension_check_in_date?: string;
  extension_check_out_date?: string;
  reservation: {
    id: number;
    reservation_code: string;
    check_in_date: string;
    check_out_date: string;
    status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
    guest: {
      full_name: string;
      email: string;
    };
    room: {
      room_number: string;
      type: {
        name: string;
      };
    };
    voucher_usages?: Array<{
      id: number;
      voucher: {
        name: string;
        code: string;
      };
      discount_amount: number;
      applied_at: string;
    }>;
    discount_applied?: {
      id: number;
      name: string;
      discount_type: 'percentage' | 'fixed';
      discount_value: number;
      discount_amount: number;
      applied_at: string;
    };
  };
  // Extension payment indicator
  is_extension?: boolean;
}

const Payments: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState(0);

  // Filter states
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({
    start_date: '',
    end_date: '',
  });

  // Dialog states
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [processRefundDialogOpen, setProcessRefundDialogOpen] = useState(false);
  const [paymentConfirmationDialogOpen, setPaymentConfirmationDialogOpen] = useState(false);
  const [approvePaymentDialogOpen, setApprovePaymentDialogOpen] = useState(false);
  const [completeRefundDialogOpen, setCompleteRefundDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundAction, setRefundAction] = useState<'approve' | 'reject'>('approve');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('cash');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>('');
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [cancelExtensionDialogOpen, setCancelExtensionDialogOpen] = useState(false);
  const [errorDialogOpen, setErrorDialogOpen] = useState(false);
  const [proofOfTransferFile, setProofOfTransferFile] = useState<File | null>(null);

  useEffect(() => {
    fetchPayments();
  }, [activeTab]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();

      if (statusFilter) params.append('status', statusFilter);
      if (searchTerm) params.append('search', searchTerm);
      if (dateFilter.start_date) params.append('start_date', dateFilter.start_date);
      if (dateFilter.end_date) params.append('end_date', dateFilter.end_date);

      const response = await api.get(`/payments?${params.toString()}`);
      setPayments(response.data.data.payments || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setDetailsDialogOpen(true);
  };

  const handleRefundClick = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setRefundDialogOpen(true);
  };

  const handleProcessRefundRequest = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setProcessRefundDialogOpen(true);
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

  const handlePayNow = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setSelectedPaymentMethod('cash'); // Default to cash
    setSelectedBankAccountId(''); // Reset bank account selection
    setProofOfTransferFile(null); // Reset file

    // Fetch bank accounts for payment display
    fetchBankAccounts();

    setPaymentConfirmationDialogOpen(true);
  };

  const handlePaymentMethodClick = (paymentMethod: string) => {
    setSelectedPaymentMethod(paymentMethod);
    setSelectedBankAccountId(''); // Reset bank account when changing payment method
    setProofOfTransferFile(null); // Reset file when changing payment method
  };

  const handleConfirmPaymentMethod = async () => {
    // Validate bank account selection for bank transfer and QRIS
    if ((selectedPaymentMethod === 'bank_transfer' || selectedPaymentMethod === 'qris') && !selectedBankAccountId) {
      setError('Please select a bank account for this payment method.');
      setErrorDialogOpen(true);
      return;
    }

    if (!selectedPayment) return;

    try {
      if (selectedPaymentMethod === 'cash') {
        // For cash payment, mark as paid immediately
        await api.post('/payments/cash', {
          payment_id: selectedPayment.id
        });
        setSuccess('Payment completed successfully with cash.');
      } else if (selectedPaymentMethod === 'duitku') {
        // For Duitku payment, initiate gateway payment
        const response = await api.post('/payments/initiate', {
          payment_id: selectedPayment.id,
          payment_method: selectedPaymentMethod
        });

        const { payment_url } = response.data.data;
        window.open(payment_url, '_blank');
        setSuccess('Payment initiated successfully. Complete payment in the new window.');
      } else {
        // For transfer/QRIS, create pending payment with optional proof of transfer
        const formData = new FormData();
        formData.append('payment_id', selectedPayment.id.toString());
        formData.append('payment_method', selectedPaymentMethod);
        formData.append('bank_account_id', selectedBankAccountId || '');

        if (proofOfTransferFile) {
          formData.append('proof_of_transfer', proofOfTransferFile);
        }

        await api.post('/payments/initiate', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        setSuccess(`Payment initiated with ${selectedPaymentMethod.toUpperCase()}. ${proofOfTransferFile ? 'Proof of transfer uploaded.' : 'Please complete the payment and upload proof of transfer.'}`);
      }

      setPaymentConfirmationDialogOpen(false);
      setSelectedPayment(null);
      setSelectedPaymentMethod('cash');
      setSelectedBankAccountId('');
      setProofOfTransferFile(null);
      fetchPayments();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process payment');
    }
  };

  const handleCancelExtension = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setCancelExtensionDialogOpen(true);
  };

  const handleApprovePaymentClick = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setApprovePaymentDialogOpen(true);
  };

  const handleCompleteRefundClick = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setCompleteRefundDialogOpen(true);
  };

  const handleRequestRefund = async () => {
    if (!selectedPayment) return;

    try {
      await api.post(`/payments/${selectedPayment.id}/refund-request`, {
        reason: refundReason
      });

      setSuccess('Refund request submitted successfully. Waiting for admin approval.');
      setRefundDialogOpen(false);
      setSelectedPayment(null);
      setRefundReason('');
      fetchPayments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to request refund');
    }
  };

  const handleProcessRefundRequestAction = async () => {
    if (!selectedPayment) return;

    try {
      await api.post(`/payments/${selectedPayment.id}/process-refund`, {
        action: refundAction,
        reason: refundAction === 'reject' ? refundReason : undefined
      });

      setSuccess(`Refund ${refundAction}d successfully`);
      setProcessRefundDialogOpen(false);
      setSelectedPayment(null);
      setRefundReason('');
      setRefundAction('approve');
      fetchPayments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process refund request');
    }
  };


  const handleProcessCancelExtension = async () => {
    if (!selectedPayment) return;

    try {
      await api.post(`/payments/${selectedPayment.id}/cancel-extension`);
      setSuccess('Extension payment cancelled successfully. Check-out date reverted to original.');
      setCancelExtensionDialogOpen(false);
      setSelectedPayment(null);
      fetchPayments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to cancel extension payment');
    }
  };

  const handleApprovePayment = async () => {
    if (!selectedPayment) return;

    try {
      await api.post(`/payments/${selectedPayment.id}/approve`);
      setSuccess('Payment approved successfully.');
      setApprovePaymentDialogOpen(false);
      setSelectedPayment(null);
      fetchPayments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to approve payment');
    }
  };

  const handleCompleteRefund = async () => {
    if (!selectedPayment) return;

    try {
      const formData = new FormData();
      if (proofOfTransferFile) {
        formData.append('refund_completion_proof', proofOfTransferFile);
      }

      await api.post(`/payments/${selectedPayment.id}/complete-refund`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setSuccess('Refund completed successfully.');
      setCompleteRefundDialogOpen(false);
      setSelectedPayment(null);
      setProofOfTransferFile(null);
      fetchPayments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to complete refund');
    }
  };

  const handlePrintInvoice = async (payment: PaymentRecord) => {
    try {
      // Fetch the PDF invoice using axios (which includes auth headers)
      const response = await api.get(`/payments/${payment.id}/invoice`, {
        responseType: 'blob' // Important: responseType blob for PDF
      });

      // Create a blob URL and open it in a new window
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const newWindow = window.open(url, '_blank');

      // Clean up the blob URL after a delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

    } catch (err: any) {
      console.error('Error printing invoice:', err);
      setError(err.response?.data?.message || 'Failed to generate invoice');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'success';
      case 'pending': return 'warning';
      case 'failed': return 'error';
      case 'refunded': return 'info';
      case 'refund_requested': return 'secondary';
      case 'refund_rejected': return 'error';
      case 'refund_processing': return 'warning';
      default: return 'default';
    }
  };

  const canRequestRefund = (payment: PaymentRecord) => {
    return payment.payment_status === 'paid' &&
           payment.reservation &&
           !['checked_in', 'checked_out'].includes(payment.reservation.status || '') &&
           !['refund_requested', 'refunded', 'refund_rejected'].includes(payment.payment_status);
  };

  const canProcessRefundRequest = (payment: PaymentRecord) => {
    return payment.payment_status === 'refund_requested' &&
           ['admin', 'manager'].includes(user?.role || '');
  };

  const canPay = (payment: PaymentRecord) => {
    return payment.payment_status === 'pending' &&
            payment.reservation &&
            ['confirmed', 'checked_in'].includes(payment.reservation.status || '');
  };

  const canCancelExtension = (payment: PaymentRecord) => {
    return payment.payment_status === 'pending' &&
             payment.is_extension &&
             payment.reservation &&
             ['confirmed', 'checked_in'].includes(payment.reservation.status || '');
  };

  const canApprove = (payment: PaymentRecord) => {
    return payment.payment_status === 'pending' &&
              ['bank_transfer', 'qris'].includes(payment.payment_method) &&
              user && hasPermission('payments.approve');
  };

  const canCompleteRefund = (payment: PaymentRecord) => {
    return payment.payment_status === 'refund_processing' &&
              ['admin', 'manager', 'finance'].includes(user?.role || '');
  };

  const canPrintInvoice = (payment: PaymentRecord) => {
    return payment.payment_status === 'paid';
  };

  const filteredPayments = payments.filter(payment => {
    if (statusFilter && payment.payment_status !== statusFilter) {
      return false;
    }
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesGuest = payment.reservation?.guest?.full_name?.toLowerCase().includes(searchLower);
      const matchesCode = payment.reservation?.reservation_code?.toLowerCase().includes(searchLower);
      const matchesRoom = payment.reservation?.room?.room_number?.toLowerCase().includes(searchLower);
      if (!matchesGuest && !matchesCode && !matchesRoom) {
        return false;
      }
    }
    return true;
  });

  const renderPaymentsTable = () => (
    <Box>
      {/* Filters */}
      <Box mb={3} display="flex" gap={2} flexWrap="wrap">
        <TextField
          label="Search Guest/Code/Room"
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ minWidth: 200 }}
        />
        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          size="small"
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All Status</MenuItem>
          <MenuItem value="pending">Pending</MenuItem>
          <MenuItem value="paid">Paid</MenuItem>
          <MenuItem value="failed">Failed</MenuItem>
          <MenuItem value="refunded">Refunded</MenuItem>
          <MenuItem value="refund_requested">Refund Requested</MenuItem>
          <MenuItem value="refund_rejected">Refund Rejected</MenuItem>
          <MenuItem value="refund_processing">Refund Processing</MenuItem>
        </TextField>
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
        <Button variant="outlined" onClick={fetchPayments}>
          Apply Filters
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Reservation</TableCell>
              <TableCell>Guest</TableCell>
              <TableCell>Room</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Payment Date</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredPayments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => handleViewDetails(payment)}>
                        <Visibility />
                      </IconButton>
                    </Tooltip>
                    {canRequestRefund(payment) && (
                      <Tooltip title="Request Refund">
                        <IconButton size="small" onClick={() => handleRefundClick(payment)} color="warning">
                          <Receipt />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canPay(payment) && (
                      <Tooltip title={payment.is_extension ? "Pay Extension Fee" : "Pay Now"}>
                        <IconButton size="small" onClick={() => handlePayNow(payment)} color="success">
                          <Payment />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canCancelExtension(payment) && (
                      <Tooltip title="Cancel Extension">
                        <IconButton size="small" onClick={() => handleCancelExtension(payment)} color="warning">
                          <Cancel />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canProcessRefundRequest(payment) && (
                      <Tooltip title="Process Refund Request">
                        <IconButton size="small" onClick={() => handleProcessRefundRequest(payment)} color="error">
                          <Cancel />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canCompleteRefund(payment) && (
                      <Tooltip title="Complete Refund">
                        <IconButton size="small" onClick={() => handleCompleteRefundClick(payment)} color="success">
                          <CheckCircle />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canApprove(payment) && (
                      <Tooltip title="Approve Payment">
                        <IconButton size="small" onClick={() => handleApprovePaymentClick(payment)} color="success">
                          <CheckCircle />
                        </IconButton>
                      </Tooltip>
                    )}
                    {canPrintInvoice(payment) && (
                      <Tooltip title="Print Invoice">
                        <IconButton size="small" onClick={() => handlePrintInvoice(payment)} color="primary">
                          <Print />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </TableCell>
                <TableCell>{payment.reservation?.reservation_code}</TableCell>
                <TableCell>{payment.reservation?.guest?.full_name}</TableCell>
                <TableCell>{payment.reservation?.room?.room_number}</TableCell>
                <TableCell>
                  <Chip
                    label={payment.is_extension ? "Extension" : "Reservation"}
                    size="small"
                    color={payment.is_extension ? "secondary" : "primary"}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{formatCurrency(payment.amount)}</TableCell>
                <TableCell>
                  <Chip
                    label={payment.payment_status}
                    color={getStatusColor(payment.payment_status) as any}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {payment.payment_date ? new Date(payment.payment_date).toLocaleDateString() : 'N/A'}
                </TableCell>
              </TableRow>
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
        <Typography variant="h4">Payment Management</Typography>
        <Button
          variant="contained"
          startIcon={<Refresh />}
          onClick={fetchPayments}
        >
          Refresh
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

      {renderPaymentsTable()}

      {/* Payment Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Payment Details</DialogTitle>
        <DialogContent>
          {selectedPayment && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Payment Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Payment ID:</strong> {selectedPayment.id}</Typography>
                    <Typography><strong>Status:</strong>
                      <Chip
                        label={selectedPayment.payment_status}
                        color={getStatusColor(selectedPayment.payment_status) as any}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Typography><strong>Amount:</strong> {formatCurrency(selectedPayment.amount)}</Typography>
                    <Typography><strong>Method:</strong> {selectedPayment.payment_method}</Typography>
                    <Typography><strong>Transaction ID:</strong> {selectedPayment.transaction_id || 'N/A'}</Typography>
                    <Typography><strong>Payment Date:</strong> {selectedPayment.payment_date ? new Date(selectedPayment.payment_date).toLocaleString() : 'N/A'}</Typography>
                    <Typography><strong>Created:</strong> {new Date(selectedPayment.created_at).toLocaleString()}</Typography>
                    {selectedPayment.bank_account && (
                      <Typography><strong>Bank Account:</strong> {selectedPayment.bank_account.bank_name} - {selectedPayment.bank_account.account_number} ({selectedPayment.bank_account.account_holder_name})</Typography>
                    )}
                    <Typography><strong>Type:</strong>
                      <Chip
                        label={selectedPayment.is_extension ? 'Extension Payment' : 'Registration Payment'}
                        color={selectedPayment.is_extension ? 'secondary' : 'primary'}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    {selectedPayment.proof_of_transfer_url && (
                      <Typography><strong>Proof of Transfer:</strong> <a href={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${selectedPayment.proof_of_transfer_url}`} target="_blank" rel="noopener noreferrer">View Proof</a></Typography>
                    )}
                    {selectedPayment.refund_reason && (
                      <Typography><strong>Refund Reason:</strong> {selectedPayment.refund_reason}</Typography>
                    )}
                    {selectedPayment.refund_requested_at && (
                      <Typography><strong>Refund Requested:</strong> {new Date(selectedPayment.refund_requested_at).toLocaleString()}</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              {selectedPayment.payment_period && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Payment Period {selectedPayment.payment_period.type === 'extension' ? '(Extension)' : '(Booking)'}
                    </Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Check-in Date:</strong> {new Date(selectedPayment.payment_period.check_in_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Check-out Date:</strong> {new Date(selectedPayment.payment_period.check_out_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Duration:</strong> {Math.ceil((new Date(selectedPayment.payment_period.check_out_date).getTime() - new Date(selectedPayment.payment_period.check_in_date).getTime()) / (1000 * 60 * 60 * 24))} night(s)</Typography>
                      <Typography variant="body2" color="text.secondary">
                        This payment covers accommodation from {new Date(selectedPayment.payment_period.check_in_date).toLocaleDateString()} to {new Date(selectedPayment.payment_period.check_out_date).toLocaleDateString()}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              )}

              {(selectedPayment.reservation?.voucher_usages && selectedPayment.reservation.voucher_usages.length > 0) || selectedPayment.reservation?.discount_applied && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Informasi Voucher & Diskon</Typography>
                    <Stack spacing={1}>
                      {/* Voucher Information */}
                      {selectedPayment.reservation.voucher_usages && selectedPayment.reservation.voucher_usages.length > 0 && (
                        <>
                          {selectedPayment.reservation.voucher_usages.map((usage, index) => (
                            <Box key={usage.id}>
                              <Typography><strong>Voucher:</strong> {usage.voucher.name} ({usage.voucher.code})</Typography>
                              <Typography><strong>Nominal Diskon:</strong> {formatCurrency(usage.discount_amount)}</Typography>
                              <Typography><strong>Diterapkan Pada:</strong> {new Date(usage.applied_at).toLocaleString()}</Typography>
                              {index < selectedPayment.reservation!.voucher_usages!.length - 1 && <Divider sx={{ my: 1 }} />}
                            </Box>
                          ))}
                          {selectedPayment.reservation.discount_applied && <Divider sx={{ my: 1 }} />}
                        </>
                      )}

                      {/* Discount Information */}
                      {selectedPayment.reservation.discount_applied && (
                        <Box>
                          <Typography><strong>Diskon:</strong> {selectedPayment.reservation.discount_applied.name}</Typography>
                          <Typography><strong>Tipe Diskon:</strong> {selectedPayment.reservation.discount_applied.discount_type === 'percentage' ? `${selectedPayment.reservation.discount_applied.discount_value}%` : 'Tetap'}</Typography>
                          <Typography><strong>Nominal Diskon:</strong> {formatCurrency(selectedPayment.reservation.discount_applied.discount_amount)}</Typography>
                          <Typography><strong>Diterapkan Pada:</strong> {new Date(selectedPayment.reservation.discount_applied.applied_at).toLocaleString()}</Typography>
                        </Box>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              )}

              {selectedPayment.reservation && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Current Reservation Status</Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Code:</strong> {selectedPayment.reservation.reservation_code}</Typography>
                      <Typography><strong>Guest:</strong> {selectedPayment.reservation.guest.full_name}</Typography>
                      <Typography><strong>Email:</strong> {selectedPayment.reservation.guest.email}</Typography>
                      <Typography><strong>Room:</strong> {selectedPayment.reservation.room.room_number} ({selectedPayment.reservation.room.type.name})</Typography>
                      <Typography><strong>Current Check-in:</strong> {new Date(selectedPayment.reservation.check_in_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Current Check-out:</strong> {new Date(selectedPayment.reservation.check_out_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Duration:</strong> {Math.ceil((new Date(selectedPayment.reservation.check_out_date).getTime() - new Date(selectedPayment.reservation.check_in_date).getTime()) / (1000 * 60 * 60 * 24))} night(s)</Typography>
                      <Typography><strong>Reservation Status:</strong> {selectedPayment.reservation.status}</Typography>
                    </Stack>
                  </CardContent>
                </Card>
              )}

              {selectedPayment.refund_completion_proof_url && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Refund Completion Proof</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Proof that the refund has been processed and funds returned to the customer.
                    </Typography>
                    <Box sx={{ border: '1px solid #ddd', borderRadius: 1, p: 1, textAlign: 'center' }}>
                      <img
                        src={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${selectedPayment.refund_completion_proof_url}`}
                        alt="Refund Completion Proof"
                        style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      This proof confirms that the refund has been completed and can be used for complaint resolution.
                    </Typography>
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

      {/* Refund Request Dialog */}
      <Dialog open={refundDialogOpen} onClose={() => setRefundDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Request Refund</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedPayment && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Request refund for reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Amount: {formatCurrency(selectedPayment.amount)}
                </Typography>
                <TextField
                  label="Refund Reason"
                  multiline
                  rows={3}
                  fullWidth
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Enter reason for refund request..."
                />
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRefundDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleRequestRefund} variant="contained" color="warning">
            Submit Refund Request
          </Button>
        </DialogActions>
      </Dialog>

      {/* Process Refund Request Dialog (Admin Only) */}
      <Dialog open={processRefundDialogOpen} onClose={() => setProcessRefundDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Process Refund Request</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedPayment && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Process refund request for reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Amount: {formatCurrency(selectedPayment.amount)}
                </Typography>
                {selectedPayment.refund_reason && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Request Reason:</strong> {selectedPayment.refund_reason}
                  </Typography>
                )}
                <TextField
                  select
                  label="Action"
                  fullWidth
                  value={refundAction}
                  onChange={(e) => setRefundAction(e.target.value as 'approve' | 'reject')}
                >
                  <MenuItem value="approve">Approve Refund</MenuItem>
                  <MenuItem value="reject">Reject Refund</MenuItem>
                </TextField>
                {refundAction === 'reject' && (
                  <TextField
                    label="Rejection Reason"
                    multiline
                    rows={2}
                    fullWidth
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Enter reason for rejection..."
                  />
                )}
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProcessRefundDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleProcessRefundRequestAction}
            variant="contained"
            color={refundAction === 'approve' ? 'success' : 'error'}
          >
            {refundAction === 'approve' ? 'Approve Refund' : 'Reject Refund'}
          </Button>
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
            {selectedPayment && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Amount: {formatCurrency(selectedPayment.amount)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Type: {selectedPayment.is_extension ? 'Extension Payment' : 'Reservation Payment'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', mt: 1 }}>
                  {selectedPaymentMethod === 'cash' && 'Payment will be marked as completed immediately.'}
                  {selectedPaymentMethod === 'bank_transfer' && 'You will need to complete the bank transfer and upload proof of payment.'}
                  {selectedPaymentMethod === 'qris' && 'You will need to scan the QR code and upload proof of payment.'}
                  {selectedPaymentMethod === 'duitku' && 'You will be redirected to the payment gateway to complete the transaction.'}
                </Typography>

                {/* Payment Method Selection */}
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Choose Payment Method:
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  <Button
                    variant={selectedPaymentMethod === 'cash' ? 'contained' : 'outlined'}
                    onClick={() => handlePaymentMethodClick('cash')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    💰 Cash Payment
                  </Button>
                  <Button
                    variant={selectedPaymentMethod === 'bank_transfer' ? 'contained' : 'outlined'}
                    onClick={() => handlePaymentMethodClick('bank_transfer')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    🏦 Bank Transfer
                  </Button>
                  <Button
                    variant={selectedPaymentMethod === 'qris' ? 'contained' : 'outlined'}
                    onClick={() => handlePaymentMethodClick('qris')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    📱 QRIS
                  </Button>
                  <Button
                    variant={selectedPaymentMethod === 'duitku' ? 'contained' : 'outlined'}
                    onClick={() => handlePaymentMethodClick('duitku')}
                    startIcon={<Payment />}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    🌐 Duitku Online Payment
                  </Button>
                </Box>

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
                      onChange={(e) => setProofOfTransferFile(e.target.files?.[0] || null)}
                      style={{ display: 'none' }}
                      id="proof-of-payment-upload"
                    />
                    <label htmlFor="proof-of-payment-upload">
                      <Button variant="outlined" component="span" size="small">
                        Choose File
                      </Button>
                    </label>
                    {proofOfTransferFile && (
                      <Typography variant="body2" color="primary" sx={{ mt: 1, ml: 1 }}>
                        Selected: {proofOfTransferFile.name}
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


      {/* Cancel Extension Dialog */}
      <Dialog open={cancelExtensionDialogOpen} onClose={() => setCancelExtensionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Cancel Extension Payment</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedPayment && (
              <>
                <Typography variant="body1">
                  Are you sure you want to cancel this extension payment? This will revert the check-out date back to the original reservation date.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Current check-out: {new Date(selectedPayment.reservation?.check_out_date || '').toLocaleDateString()}
                </Typography>
                <Typography variant="body2" color="warning.main" fontWeight="bold">
                  This action cannot be undone.
                </Typography>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelExtensionDialogOpen(false)}>Keep Extension</Button>
          <Button onClick={handleProcessCancelExtension} variant="contained" color="warning">
            Cancel Extension
          </Button>
        </DialogActions>
      </Dialog>

      {/* Approve Payment Dialog */}
      <Dialog open={approvePaymentDialogOpen} onClose={() => setApprovePaymentDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Approve Payment</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedPayment && (
              <>
                <Typography variant="body1">
                  Review and approve this payment. Please verify the proof of transfer before approving.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Guest: {selectedPayment.reservation?.guest?.full_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Amount: {formatCurrency(selectedPayment.amount)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Method: {selectedPayment.payment_method.toUpperCase()}
                </Typography>
                {selectedPayment.bank_account && (
                  <Typography variant="body2" color="text.secondary">
                    Bank Account: {selectedPayment.bank_account.bank_name} - {selectedPayment.bank_account.account_number}
                  </Typography>
                )}

                {/* Display QR Code for QRIS payments */}
                {selectedPayment.payment_method === 'qris' && selectedPayment.bank_account?.qr_code_url && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      QR Code Used for Payment:
                    </Typography>
                    <Box sx={{ border: '1px solid #ddd', borderRadius: 1, p: 1, textAlign: 'center' }}>
                      <img
                        src={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${selectedPayment.bank_account.qr_code_url}`}
                        alt={`QRIS ${selectedPayment.bank_account.bank_name}`}
                        style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'contain' }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                        Original QR code displayed to customer
                      </Typography>
                    </Box>
                  </Box>
                )}

                {selectedPayment.proof_of_transfer_url && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Proof of Transfer:
                    </Typography>
                    <Box sx={{ border: '1px solid #ddd', borderRadius: 1, p: 1 }}>
                      <img
                        src={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${selectedPayment.proof_of_transfer_url}`}
                        alt="Proof of Transfer"
                        style={{ maxWidth: '100%', maxHeight: '400px', objectFit: 'contain' }}
                      />
                    </Box>
                  </Box>
                )}
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApprovePaymentDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleApprovePayment} variant="contained" color="success">
            Approve Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* Complete Refund Dialog */}
      <Dialog open={completeRefundDialogOpen} onClose={() => setCompleteRefundDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Complete Refund</DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            {selectedPayment && (
              <>
                <Typography variant="body1">
                  Confirm that the refund has been processed and funds have been returned to the customer.
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Reservation: {selectedPayment.reservation?.reservation_code}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Guest: {selectedPayment.reservation?.guest?.full_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Amount: {formatCurrency(selectedPayment.amount)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Refund Method: {selectedPayment.refund_method?.toUpperCase()}
                </Typography>

                {/* Upload proof of refund completion */}
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Upload Proof of Refund Completion (Optional):
                  </Typography>
                  <input
                    accept="image/*,application/pdf"
                    type="file"
                    onChange={(e) => setProofOfTransferFile(e.target.files?.[0] || null)}
                    style={{ display: 'none' }}
                    id="refund-completion-upload"
                  />
                  <label htmlFor="refund-completion-upload">
                    <Button variant="outlined" component="span" size="small">
                      Choose File
                    </Button>
                  </label>
                  {proofOfTransferFile && (
                    <Typography variant="body2" color="primary" sx={{ mt: 1, ml: 1 }}>
                      Selected: {proofOfTransferFile.name}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    Supported formats: JPG, PNG, PDF (Max 5MB)
                  </Typography>
                </Box>
              </>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCompleteRefundDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCompleteRefund} variant="contained" color="success">
            Complete Refund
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
    </Box>
  );
};

export default Payments;
