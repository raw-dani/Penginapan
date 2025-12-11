import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Email,
  Send,
  Science,
  Save,
  Refresh,
  CheckCircle,
  Error,
  ExpandMore,
  Settings,
  PowerSettingsNew,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';

interface SmtpSettings {
  id: number;
  smtp_host: string;
  smtp_port: number;
  smtp_user: string;
  smtp_from: string;
  smtp_from_name: string;
  encryption: 'none' | 'ssl' | 'tls';
  is_active: boolean;
  test_email?: string;
  last_test_date?: string;
  test_status?: 'pending' | 'success' | 'failed';
  test_message?: string;
}

const SmtpSettings: React.FC = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SmtpSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [setupTesting, setSetupTesting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [setupTestResult, setSetupTestResult] = useState<{
    status: 'success' | 'failed' | null;
    message: string;
    timestamp: Date | null;
  }>({ status: null, message: '', timestamp: null });

  // Form data
  const [formData, setFormData] = useState({
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_user: 'your_email@gmail.com',
    smtp_pass: 'your_app_password',
    smtp_from: 'your_email@gmail.com',
    smtp_from_name: 'Hotel Management System',
    encryption: 'tls' as 'none' | 'ssl' | 'tls',
    test_email: '',
    is_active: false,
  });

  useEffect(() => {
    fetchSmtpSettings();
  }, []);

  const fetchSmtpSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/smtp');
      const smtpSettings = response.data.data.settings;

      if (smtpSettings) {
        setSettings(smtpSettings);
        setFormData({
          smtp_host: smtpSettings.smtp_host,
          smtp_port: smtpSettings.smtp_port,
          smtp_user: smtpSettings.smtp_user,
          smtp_pass: '', // Don't populate password for security
          smtp_from: smtpSettings.smtp_from,
          smtp_from_name: smtpSettings.smtp_from_name,
          encryption: smtpSettings.encryption,
          test_email: smtpSettings.test_email || '',
          is_active: smtpSettings.is_active,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load SMTP settings');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear setup test result when form changes
    setSetupTestResult({ status: null, message: '', timestamp: null });
  };

  const handleSave = async () => {
    // Validate required fields only if email is enabled
    if (formData.is_active && (!formData.smtp_host || !formData.smtp_port || !formData.smtp_user || !formData.smtp_pass || !formData.smtp_from)) {
      setError('All SMTP fields are required when email is enabled');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const response = await api.post('/smtp', formData);
      setSuccess('SMTP settings saved successfully');
      setSettings(response.data.data.settings);

      // Clear password field for security
      setFormData(prev => ({ ...prev, smtp_pass: '' }));

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save SMTP settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTestSetup = async () => {
    // Validate required fields
    if (!formData.smtp_host || !formData.smtp_port || !formData.smtp_user || !formData.smtp_pass || !formData.smtp_from) {
      setError('All SMTP fields are required for testing');
      return;
    }

    try {
      setSetupTesting(true);
      setError('');
      setSetupTestResult({ status: null, message: '', timestamp: null });

      const response = await api.post('/smtp/test-setup', formData);

      setSetupTestResult({
        status: 'success',
        message: response.data.message,
        timestamp: new Date()
      });

      setSuccess(response.data.message);
      setTimeout(() => setSuccess(''), 5000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'SMTP setup test failed';
      setSetupTestResult({
        status: 'failed',
        message: errorMessage,
        timestamp: new Date()
      });
      setError(errorMessage);
    } finally {
      setSetupTesting(false);
    }
  };

  const handleTestConnection = async () => {
    if (!settings) {
      setError('Please save SMTP settings first');
      return;
    }

    if (!settings.is_active) {
      setError('Email is disabled. Cannot test connection.');
      return;
    }

    try {
      setTesting(true);
      setError('');

      const response = await api.post(`/smtp/${settings.id}/test`, {
        test_email: formData.test_email || undefined
      });

      setSuccess(response.data.message);
      // Refresh settings to get updated test status
      await fetchSmtpSettings();

      setTimeout(() => setSuccess(''), 5000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'SMTP test failed');
    } finally {
      setTesting(false);
      setTestDialogOpen(false);
    }
  };

  const getTestStatusColor = (status?: string) => {
    switch (status) {
      case 'success': return 'success';
      case 'failed': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const getTestStatusIcon = (status?: string) => {
    switch (status) {
      case 'success': return <CheckCircle />;
      case 'failed': return <Error />;
      case 'pending': return <CircularProgress size={16} />;
      default: return <Email />;
    }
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
        <Typography variant="h4">SMTP Settings</Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={fetchSmtpSettings}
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

      {/* Current Settings Status */}
      {settings && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Current SMTP Configuration
            </Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <Chip
                label={settings.is_active ? 'Active' : 'Inactive'}
                color={settings.is_active ? 'success' : 'default'}
                size="small"
              />
              {settings.test_status && (
                <Chip
                  label={`Test: ${settings.test_status}`}
                  color={getTestStatusColor(settings.test_status) as any}
                  size="small"
                  icon={getTestStatusIcon(settings.test_status)}
                />
              )}
              {settings.last_test_date && (
                <Typography variant="body2" color="text.secondary">
                  Last tested: {new Date(settings.last_test_date).toLocaleString()}
                </Typography>
              )}
            </Stack>
            {settings.test_message && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {settings.test_message}
              </Typography>
            )}
          </CardContent>
        </Card>
      )}

      {/* SMTP Configuration Form */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Settings />
            SMTP Configuration
          </Typography>

          {/* Email Enable/Disable Toggle */}
          <Box sx={{ mb: 3, p: 2, border: '1px solid #e0e0e0', borderRadius: 1, backgroundColor: '#f9f9f9' }}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.is_active}
                  onChange={(e) => handleInputChange('is_active', e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Box>
                  <Typography variant="body1" fontWeight="medium">
                    Enable Email Notifications
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Turn on/off email sending for booking confirmations, payment receipts, and notifications
                  </Typography>
                </Box>
              }
            />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="SMTP Host"
                value={formData.smtp_host}
                onChange={(e) => handleInputChange('smtp_host', e.target.value)}
                placeholder="smtp.gmail.com"
                required={formData.is_active}
                disabled={!formData.is_active}
              />
              <TextField
                sx={{ flex: 1, minWidth: '150px' }}
                label="SMTP Port"
                type="number"
                value={formData.smtp_port}
                onChange={(e) => handleInputChange('smtp_port', parseInt(e.target.value))}
                placeholder="587"
                required={formData.is_active}
                disabled={!formData.is_active}
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="SMTP Username"
                value={formData.smtp_user}
                onChange={(e) => handleInputChange('smtp_user', e.target.value)}
                placeholder="your_email@gmail.com"
                required={formData.is_active}
                disabled={!formData.is_active}
              />
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="SMTP Password"
                type="password"
                value={formData.smtp_pass}
                onChange={(e) => handleInputChange('smtp_pass', e.target.value)}
                placeholder="Enter your SMTP password"
                required={formData.is_active && !settings} // Required only for new settings when enabled
                disabled={!formData.is_active}
                helperText={settings ? "Leave empty to keep current password" : ""}
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="From Email Address"
                value={formData.smtp_from}
                onChange={(e) => handleInputChange('smtp_from', e.target.value)}
                placeholder="your_email@gmail.com"
                required
              />
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="From Name"
                value={formData.smtp_from_name}
                onChange={(e) => handleInputChange('smtp_from_name', e.target.value)}
                placeholder="Hotel Management System"
              />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <FormControl sx={{ flex: 1, minWidth: '200px' }}>
                <InputLabel>Encryption</InputLabel>
                <Select
                  value={formData.encryption}
                  onChange={(e) => handleInputChange('encryption', e.target.value)}
                  label="Encryption"
                  disabled={!formData.is_active}
                >
                  <MenuItem value="tls">TLS (Recommended)</MenuItem>
                  <MenuItem value="ssl">SSL</MenuItem>
                  <MenuItem value="none">None</MenuItem>
                </Select>
              </FormControl>
              <TextField
                sx={{ flex: 1, minWidth: '250px' }}
                label="Test Email Address"
                value={formData.test_email}
                onChange={(e) => handleInputChange('test_email', e.target.value)}
                placeholder="test@example.com"
                helperText="Optional: Email address to send test messages"
                disabled={!formData.is_active}
              />
            </Box>
          </Box>

          <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={setupTesting ? <CircularProgress size={20} /> : <Science />}
              onClick={handleTestSetup}
              disabled={setupTesting || saving || !formData.is_active}
              color="info"
            >
              {setupTesting ? 'Testing Setup...' : 'Test Setup'}
            </Button>

            <Button
              variant="contained"
              startIcon={saving ? <CircularProgress size={20} /> : <Save />}
              onClick={handleSave}
              disabled={saving || setupTesting}
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>

            {settings && formData.is_active && (
              <Button
                variant="outlined"
                startIcon={testing ? <CircularProgress size={20} /> : <Science />}
                onClick={() => setTestDialogOpen(true)}
                disabled={testing}
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </Button>
            )}
          </Box>

          {/* Setup Test Results */}
          {setupTestResult.status && (
            <Box sx={{ mt: 2 }}>
              <Alert
                severity={setupTestResult.status === 'success' ? 'success' : 'error'}
                sx={{ mb: 1 }}
              >
                <Typography variant="body2" fontWeight="bold">
                  Setup Test Result: {setupTestResult.status === 'success' ? 'PASSED' : 'FAILED'}
                </Typography>
                <Typography variant="body2">
                  {setupTestResult.message}
                </Typography>
                {setupTestResult.timestamp && (
                  <Typography variant="caption" color="text.secondary">
                    Tested at: {setupTestResult.timestamp.toLocaleString()}
                  </Typography>
                )}
              </Alert>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Test Connection Dialog */}
      <Dialog open={testDialogOpen} onClose={() => setTestDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Test SMTP Connection</DialogTitle>
        <DialogContent>
          <Typography variant="body1" gutterBottom>
            This will test your SMTP configuration by attempting to connect to the server.
          </Typography>
          {!formData.is_active && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Email is currently disabled. Enable email first to test the connection.
            </Alert>
          )}
          {formData.is_active && formData.test_email && (
            <Alert severity="info" sx={{ mt: 2 }}>
              A test email will be sent to: <strong>{formData.test_email}</strong>
            </Alert>
          )}
          {formData.is_active && !formData.test_email && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              No test email address configured. Only connection test will be performed.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTestDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleTestConnection}
            variant="contained"
            startIcon={<Send />}
            disabled={testing}
          >
            {testing ? 'Testing...' : 'Start Test'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SmtpSettings;