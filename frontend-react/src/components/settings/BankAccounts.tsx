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
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Upload,
  AccountBalance,
  QrCode,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';

interface BankAccount {
  id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  payment_methods: string[];
  qr_code_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const BankAccounts: React.FC = () => {
  const { user } = useAuth();
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null);

  // Form data
  const [formData, setFormData] = useState({
    bank_name: '',
    account_number: '',
    account_holder_name: '',
    payment_methods: ['bank_transfer'] as string[],
    qr_code_url: '',
    is_active: true,
  });

  const [qrCodeFile, setQrCodeFile] = useState<File | null>(null);

  useEffect(() => {
    fetchBankAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/bank-accounts');
      setBankAccounts(response.data.data.bank_accounts || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load bank accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (qrCodeFile) {
        // Use FormData when file is present
        const formDataToSend = new FormData();
        formDataToSend.append('bank_name', formData.bank_name);
        formDataToSend.append('account_number', formData.account_number);
        formDataToSend.append('account_holder_name', formData.account_holder_name);
        formDataToSend.append('payment_methods', JSON.stringify(formData.payment_methods));
        formDataToSend.append('qr_code', qrCodeFile);

        await api.post('/bank-accounts', formDataToSend, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // Use JSON when no file is present
        await api.post('/bank-accounts', {
          bank_name: formData.bank_name,
          account_number: formData.account_number,
          account_holder_name: formData.account_holder_name,
          payment_methods: formData.payment_methods,
        });
      }

      setSuccess('Bank account created successfully');
      setCreateDialogOpen(false);
      resetForm();
      fetchBankAccounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create bank account');
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;

    try {
      if (qrCodeFile) {
        // Use FormData when file is present
        const formDataToSend = new FormData();
        formDataToSend.append('bank_name', formData.bank_name);
        formDataToSend.append('account_number', formData.account_number);
        formDataToSend.append('account_holder_name', formData.account_holder_name);
        formDataToSend.append('payment_methods', JSON.stringify(formData.payment_methods));
        formDataToSend.append('is_active', formData.is_active ? 'true' : 'false');
        formDataToSend.append('qr_code', qrCodeFile);

        await api.put(`/bank-accounts/${selectedAccount.id}`, formDataToSend, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        // Use JSON when no file is present
        await api.put(`/bank-accounts/${selectedAccount.id}`, {
          bank_name: formData.bank_name,
          account_number: formData.account_number,
          account_holder_name: formData.account_holder_name,
          payment_methods: formData.payment_methods,
          is_active: formData.is_active,
        });
      }

      setSuccess('Bank account updated successfully');
      setEditDialogOpen(false);
      setSelectedAccount(null);
      resetForm();
      fetchBankAccounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update bank account');
    }
  };

  const handleDeleteAccount = async (account: BankAccount) => {
    if (!window.confirm('Are you sure you want to deactivate this bank account?')) {
      return;
    }

    try {
      await api.delete(`/bank-accounts/${account.id}`);
      setSuccess('Bank account deactivated successfully');
      fetchBankAccounts();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete bank account');
    }
  };

  const openEditDialog = (account: BankAccount) => {
    setSelectedAccount(account);
    setFormData({
      bank_name: account.bank_name,
      account_number: account.account_number,
      account_holder_name: account.account_holder_name,
      payment_methods: account.payment_methods,
      qr_code_url: account.qr_code_url || '',
      is_active: account.is_active,
    });
    setQrCodeFile(null);
    setEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      bank_name: '',
      account_number: '',
      account_holder_name: '',
      payment_methods: ['bank_transfer'],
      qr_code_url: '',
      is_active: true,
    });
    setQrCodeFile(null);
  };

  const handlePaymentMethodChange = (method: string) => {
    const currentMethods = [...formData.payment_methods];
    if (currentMethods.includes(method)) {
      setFormData({
        ...formData,
        payment_methods: currentMethods.filter(m => m !== method)
      });
    } else {
      setFormData({
        ...formData,
        payment_methods: [...currentMethods, method]
      });
    }
  };

  const renderBankAccountsTable = () => (
    <Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Bank Name</TableCell>
              <TableCell>Account Number</TableCell>
              <TableCell>Account Holder</TableCell>
              <TableCell>Payment Methods</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {bankAccounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AccountBalance />
                    <Typography>{account.bank_name}</Typography>
                  </Stack>
                </TableCell>
                <TableCell>{account.account_number}</TableCell>
                <TableCell>{account.account_holder_name}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    {account.payment_methods.map((method) => (
                      <Chip
                        key={method}
                        label={method === 'bank_transfer' ? 'Transfer' : method.toUpperCase()}
                        size="small"
                        color={method === 'qris' ? 'secondary' : 'primary'}
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    label={account.is_active ? 'Active' : 'Inactive'}
                    color={account.is_active ? 'success' : 'error'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <Tooltip title="Edit Account">
                      <IconButton size="small" onClick={() => openEditDialog(account)}>
                        <Edit />
                      </IconButton>
                    </Tooltip>
                    {account.is_active && (
                      <Tooltip title="Deactivate Account">
                        <IconButton size="small" onClick={() => handleDeleteAccount(account)} color="error">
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
        <Typography variant="h4">Bank Account Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreateDialogOpen(true)}
        >
          Add Bank Account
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

      {renderBankAccountsTable()}

      {/* Create Bank Account Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleCreateAccount}>
          <DialogTitle>Add New Bank Account</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Bank Name"
                fullWidth
                required
                value={formData.bank_name}
                onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                placeholder="e.g., BCA, Mandiri, BRI"
              />
              <TextField
                label="Account Number"
                fullWidth
                required
                value={formData.account_number}
                onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                placeholder="Enter account number"
              />
              <TextField
                label="Account Holder Name"
                fullWidth
                required
                value={formData.account_holder_name}
                onChange={(e) => setFormData({ ...formData, account_holder_name: e.target.value })}
                placeholder="Enter account holder name"
              />

              <Typography variant="subtitle1" sx={{ mt: 2 }}>Payment Methods</Typography>
              <Stack direction="row" spacing={2}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.payment_methods.includes('bank_transfer')}
                      onChange={() => handlePaymentMethodChange('bank_transfer')}
                    />
                  }
                  label="Bank Transfer"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.payment_methods.includes('qris')}
                      onChange={() => handlePaymentMethodChange('qris')}
                    />
                  }
                  label="QRIS"
                />
              </Stack>

              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Upload QR Code (optional - for QRIS payments):
                </Typography>
                <input
                  accept="image/*"
                  type="file"
                  onChange={(e) => setQrCodeFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                  id="qr-code-upload"
                />
                <label htmlFor="qr-code-upload">
                  <Button variant="outlined" component="span" fullWidth startIcon={<Upload />}>
                    Choose QR Code Image
                  </Button>
                </label>
                {qrCodeFile && (
                  <Typography variant="body2" color="primary" sx={{ mt: 1 }}>
                    Selected: {qrCodeFile.name}
                  </Typography>
                )}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create Account</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Bank Account Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <form onSubmit={handleUpdateAccount}>
          <DialogTitle>Edit Bank Account</DialogTitle>
          <DialogContent>
            <Box display="flex" flexDirection="column" gap={2} mt={1}>
              <TextField
                label="Bank Name"
                fullWidth
                required
                value={formData.bank_name}
                onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
              />
              <TextField
                label="Account Number"
                fullWidth
                required
                value={formData.account_number}
                onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
              />
              <TextField
                label="Account Holder Name"
                fullWidth
                required
                value={formData.account_holder_name}
                onChange={(e) => setFormData({ ...formData, account_holder_name: e.target.value })}
              />

              <Typography variant="subtitle1" sx={{ mt: 2 }}>Payment Methods</Typography>
              <Stack direction="row" spacing={2}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.payment_methods.includes('bank_transfer')}
                      onChange={() => handlePaymentMethodChange('bank_transfer')}
                    />
                  }
                  label="Bank Transfer"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.payment_methods.includes('qris')}
                      onChange={() => handlePaymentMethodChange('qris')}
                    />
                  }
                  label="QRIS"
                />
              </Stack>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={formData.is_active}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                }
                label="Account is Active"
              />

              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Upload New QR Code (optional):
                </Typography>
                <input
                  accept="image/*"
                  type="file"
                  onChange={(e) => setQrCodeFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                  id="qr-code-edit-upload"
                />
                <label htmlFor="qr-code-edit-upload">
                  <Button variant="outlined" component="span" fullWidth startIcon={<Upload />}>
                    Choose New QR Code
                  </Button>
                </label>
                {qrCodeFile && (
                  <Typography variant="body2" color="primary" sx={{ mt: 1 }}>
                    Selected: {qrCodeFile.name}
                  </Typography>
                )}
                {selectedAccount?.qr_code_url && !qrCodeFile && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Current QR Code: {selectedAccount.qr_code_url}
                  </Typography>
                )}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Account</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default BankAccounts;