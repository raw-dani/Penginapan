import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './stores/authContext';
import Login from './components/auth/Login';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './components/dashboard/Dashboard';
import Rooms from './components/rooms/Rooms';
import Reservations from './components/reservations/Reservations';
import Guests from './components/guests/Guests';
import Reports from './components/reports/Reports';
import Payments from './components/payments/Payments';
import RefundManagement from './components/payments/RefundManagement';
import BankAccounts from './components/settings/BankAccounts';
import UserManagement from './components/settings/UserManagement';
import PermissionManagement from './components/settings/PermissionManagement';
import HotelBranding from './components/settings/HotelBranding';
import VoucherManagement from './components/settings/VoucherManagement';
import DiscountManagement from './components/settings/DiscountManagement';
import SmtpSettings from './components/settings/SmtpSettings';
import NotFound from './components/NotFound';
import api from './services/api';
import DemoWatermark from './components/common/DemoWatermark';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  // App configuration from environment variables
  const appConfig = {
    isDemo: process.env.VITE_APP_MODE === 'demo',
    showWatermark: process.env.VITE_DEMO_WATERMARK === 'true',
    maxRecords: parseInt(process.env.VITE_MAX_RECORDS_DEMO || '10'),
    mode: process.env.VITE_APP_MODE || 'development'
  };

  // Verify backend connectivity on app load
  React.useEffect(() => {
    // Attempt to fetch the health endpoint from the backend
    // The base URL is configured via REACT_APP_API_URL in .env
    api
      .get('/health')
      .then((response: any) => {
        console.log('Backend health check successful:', response.data);
      })
      .catch((error: any) => {
        console.error('Backend health check failed:', error);
      });

    // Log app mode information
    console.log('🚀 Starting in ' + appConfig.mode.toUpperCase() + ' mode');
    if (appConfig.isDemo) {
      console.log('🎭 Demo mode active - some features may be limited');
      console.log(`📊 Max records per request: ${appConfig.maxRecords}`);
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<DashboardLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="rooms" element={<Rooms />} />
              <Route path="reservations" element={<Reservations />} />
              <Route path="guests" element={<Guests />} />
              <Route path="payments" element={<Payments />} />
              <Route path="refunds" element={<RefundManagement />} />
              <Route path="bank-accounts" element={<BankAccounts />} />
              <Route path="reports" element={<Reports />} />
              <Route path="smtp-settings" element={<SmtpSettings />} />
              <Route path="user-management" element={<UserManagement />} />
              <Route path="permission-management" element={<PermissionManagement />} />
              <Route path="hotel-branding" element={<HotelBranding />} />
              <Route path="voucher-management" element={<VoucherManagement />} />
              <Route path="discount-management" element={<DiscountManagement />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
        {/* Demo Watermark - shown in demo mode */}
        <DemoWatermark visible={appConfig.isDemo && appConfig.showWatermark} />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
