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
  Card,
  CardContent,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Visibility,
  Schedule,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';
import { formatCurrency } from '../../utils/currency';

interface RefundRequest {
  id: number;
  reservation_id: number;
  amount: number;
  payment_method: string;
  refund_method?: string;
  payment_status: 'refund_requested' | 'refunded' | 'refund_rejected';
  transaction_id: string;
  payment_date: string;
  refund_reason: string;
  refund_requested_by: number;
  refund_requested_at: string;
  refund_processed_by?: number;
  refund_processed_at?: string;
  is_extension: boolean;
  total_refund_amount?: number;
  refund_breakdown?: {
    original_booking: number;
    extensions: number;
    extension_count: number;
    total: number;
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
    number_of_guests: number;
    status: string;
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
  };
}

const RefundManagement: React.FC = () => {
  const { user } = useAuth();
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [processDialogOpen, setProcessDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RefundRequest | null>(null);

  // Process form data
  const [processFormData, setProcessFormData] = useState({
    action: 'approve', // 'approve' or 'reject'
    reason: '',
    refund_method: 'bank_transfer', // Default refund method
  });

  useEffect(() => {
    fetchRefundRequests();
  }, []);

  const fetchRefundRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/payments?status=refund_requested');
      setRefundRequests(response.data.data.payments || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load refund requests');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessRefund = async () => {
    if (!selectedRequest) return;

    try {
      await api.post(`/payments/${selectedRequest.id}/process-refund`, {
        action: processFormData.action,
        reason: processFormData.reason,
        refund_method: processFormData.refund_method,
      });

      setSuccess(`Refund ${processFormData.action}d successfully`);
      setProcessDialogOpen(false);
      setSelectedRequest(null);
      setProcessFormData({ action: 'approve', reason: '', refund_method: 'bank_transfer' });
      fetchRefundRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process refund request');
    }
  };

  const openDetailsDialog = (request: RefundRequest) => {
    setSelectedRequest(request);
    setDetailsDialogOpen(true);
  };

  const openProcessDialog = (request: RefundRequest, action: 'approve' | 'reject') => {
    setSelectedRequest(request);
    setProcessFormData({ action, reason: '', refund_method: 'bank_transfer' });
    setProcessDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'refund_requested': return 'warning';
      case 'refunded': return 'success';
      case 'refund_rejected': return 'error';
      default: return 'default';
    }
  };

  const canProcessRefund = () => {
    return user?.role === 'admin' || user?.role === 'manager';
  };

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
        <Typography variant="h4">Refund Management</Typography>
        <Button
          variant="outlined"
          onClick={fetchRefundRequests}
          disabled={loading}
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

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Actions</TableCell>
              <TableCell>Reservation Code</TableCell>
              <TableCell>Guest</TableCell>
              <TableCell>Room</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Requested Date</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {refundRequests.map((request) => (
              <TableRow key={request.id}>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => openDetailsDialog(request)}>
                        <Visibility />
                      </IconButton>
                    </Tooltip>
                    {canProcessRefund() && (
                      <>
                        <Tooltip title="Approve Refund">
                          <IconButton
                            size="small"
                            onClick={() => openProcessDialog(request, 'approve')}
                            color="success"
                          >
                            <CheckCircle />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Reject Refund">
                          <IconButton
                            size="small"
                            onClick={() => openProcessDialog(request, 'reject')}
                            color="error"
                          >
                            <Cancel />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </Stack>
                </TableCell>
                <TableCell>{request.reservation.reservation_code}</TableCell>
                <TableCell>{request.reservation.guest?.full_name}</TableCell>
                <TableCell>{request.reservation.room?.room_number} - {request.reservation.room?.type?.name}</TableCell>
                <TableCell>
                  {formatCurrency(request.total_refund_amount || request.amount)}
                  {request.total_refund_amount && request.total_refund_amount > request.amount && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      (includes {request.refund_breakdown?.extension_count || 0} extension{request.refund_breakdown?.extension_count !== 1 ? 's' : ''})
                    </Typography>
                  )}
                </TableCell>
                <TableCell>{new Date(request.refund_requested_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Chip
                    label={request.payment_status.replace('_', ' ')}
                    color={getStatusColor(request.payment_status) as any}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {refundRequests.length === 0 && !loading && (
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            No refund requests found
          </Typography>
        </Box>
      )}

      {/* Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Refund Request Details</DialogTitle>
        <DialogContent>
          {selectedRequest && (
            <Box display="flex" flexDirection="column" gap={2}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Payment Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Individual Amount:</strong> {formatCurrency(selectedRequest.amount)}</Typography>
                    {selectedRequest.total_refund_amount && selectedRequest.total_refund_amount > selectedRequest.amount && (
                      <Typography><strong>Total Refund Amount:</strong> {formatCurrency(selectedRequest.total_refund_amount)}</Typography>
                    )}
                    <Typography><strong>Method:</strong> {selectedRequest.payment_method}</Typography>
                    <Typography><strong>Transaction ID:</strong> {selectedRequest.transaction_id}</Typography>
                    <Typography><strong>Payment Date:</strong> {new Date(selectedRequest.payment_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Status:</strong>
                      <Chip
                        label={selectedRequest.payment_status.replace('_', ' ')}
                        color={getStatusColor(selectedRequest.payment_status) as any}
                        size="small"
                        sx={{ ml: 1 }}
                      />
                    </Typography>
                    <Typography><strong>Type:</strong> {selectedRequest.is_extension ? 'Extension Payment' : 'Booking Payment'}</Typography>
                  </Stack>
                </CardContent>
              </Card>

              {selectedRequest.payment_period && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Payment Period {selectedRequest.payment_period.type === 'extension' ? '(Extension)' : '(Booking)'}
                    </Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Check-in Date:</strong> {new Date(selectedRequest.payment_period.check_in_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Check-out Date:</strong> {new Date(selectedRequest.payment_period.check_out_date).toLocaleDateString()}</Typography>
                      <Typography><strong>Duration:</strong> {Math.ceil((new Date(selectedRequest.payment_period.check_out_date).getTime() - new Date(selectedRequest.payment_period.check_in_date).getTime()) / (1000 * 60 * 60 * 24))} night(s)</Typography>
                    </Stack>
                  </CardContent>
                </Card>
              )}

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Current Reservation Status</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Code:</strong> {selectedRequest.reservation.reservation_code}</Typography>
                    <Typography><strong>Guest:</strong> {selectedRequest.reservation.guest?.full_name}</Typography>
                    <Typography><strong>Email:</strong> {selectedRequest.reservation.guest?.email}</Typography>
                    <Typography><strong>Room:</strong> {selectedRequest.reservation.room?.room_number} - {selectedRequest.reservation.room?.type?.name}</Typography>
                    <Typography><strong>Current Check-in:</strong> {new Date(selectedRequest.reservation.check_in_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Current Check-out:</strong> {new Date(selectedRequest.reservation.check_out_date).toLocaleDateString()}</Typography>
                    <Typography><strong>Duration:</strong> {Math.ceil((new Date(selectedRequest.reservation.check_out_date).getTime() - new Date(selectedRequest.reservation.check_in_date).getTime()) / (1000 * 60 * 60 * 24))} night(s)</Typography>
                    <Typography><strong>Number of Guests:</strong> {selectedRequest.reservation.number_of_guests}</Typography>
                    <Typography><strong>Reservation Status:</strong> {selectedRequest.reservation.status}</Typography>
                  </Stack>
                </CardContent>
              </Card>

              {selectedRequest.refund_breakdown && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" gutterBottom>Refund Breakdown</Typography>
                    <Stack spacing={1}>
                      <Typography><strong>Original Booking:</strong> {formatCurrency(selectedRequest.refund_breakdown.original_booking)}</Typography>
                      <Typography><strong>Extensions:</strong> {formatCurrency(selectedRequest.refund_breakdown.extensions)} ({selectedRequest.refund_breakdown.extension_count} extension{selectedRequest.refund_breakdown.extension_count !== 1 ? 's' : ''})</Typography>
                      <Typography variant="h6" color="primary"><strong>Total Refund:</strong> {formatCurrency(selectedRequest.refund_breakdown.total)}</Typography>
                    </Stack>
                  </CardContent>
                </Card>
              )}

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>Refund Information</Typography>
                  <Stack spacing={1}>
                    <Typography><strong>Reason:</strong> {selectedRequest.refund_reason}</Typography>
                    <Typography><strong>Requested At:</strong> {new Date(selectedRequest.refund_requested_at).toLocaleString()}</Typography>
                    {selectedRequest.refund_processed_at && (
                      <Typography><strong>Processed At:</strong> {new Date(selectedRequest.refund_processed_at).toLocaleString()}</Typography>
                    )}
                    {selectedRequest.payment_status === 'refunded' && (
                      <Typography><strong>Refund Method:</strong> {selectedRequest.refund_method || 'Original method'}</Typography>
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

      {/* Process Refund Dialog */}
      <Dialog open={processDialogOpen} onClose={() => setProcessDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {processFormData.action === 'approve' ? 'Approve Refund' : 'Reject Refund'}
        </DialogTitle>
        <DialogContent>
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Typography variant="body1">
              {processFormData.action === 'approve'
                ? 'Are you sure you want to approve this refund request? This will process the refund through the selected method.'
                : 'Are you sure you want to reject this refund request? The payment will remain as paid.'
              }
            </Typography>
            {selectedRequest && (
              <Typography variant="body2" color="text.secondary">
                Refund for reservation {selectedRequest.reservation.reservation_code} - {formatCurrency(selectedRequest.total_refund_amount || selectedRequest.amount)}
                {selectedRequest.total_refund_amount && selectedRequest.total_refund_amount > selectedRequest.amount && (
                  <span> (includes {selectedRequest.refund_breakdown?.extension_count || 0} extension{selectedRequest.refund_breakdown?.extension_count !== 1 ? 's' : ''})</span>
                )}
              </Typography>
            )}
            {processFormData.action === 'approve' && (
              <FormControl fullWidth>
                <InputLabel>Refund Method</InputLabel>
                <Select
                  value={processFormData.refund_method}
                  onChange={(e) => setProcessFormData({ ...processFormData, refund_method: e.target.value })}
                  label="Refund Method"
                >
                  <MenuItem value="bank_transfer">🏦 Bank Transfer</MenuItem>
                  <MenuItem value="cash">💰 Cash</MenuItem>
                </Select>
              </FormControl>
            )}
            <TextField
              label={processFormData.action === 'approve' ? 'Approval Notes (Optional)' : 'Rejection Reason (Required)'}
              multiline
              rows={3}
              fullWidth
              required={processFormData.action === 'reject'}
              value={processFormData.reason}
              onChange={(e) => setProcessFormData({ ...processFormData, reason: e.target.value })}
              placeholder={processFormData.action === 'approve' ? 'Add any notes for approval...' : 'Please provide the reason for rejection...'}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProcessDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleProcessRefund}
            variant="contained"
            color={processFormData.action === 'approve' ? 'success' : 'error'}
            disabled={processFormData.action === 'reject' && !processFormData.reason.trim()}
          >
            {processFormData.action === 'approve' ? 'Approve Refund' : 'Reject Refund'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RefundManagement;