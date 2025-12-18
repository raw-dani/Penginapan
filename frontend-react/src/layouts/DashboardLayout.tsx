import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Menu,
  MenuItem,
  Avatar,
  Collapse,
  ListSubheader,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Hotel,
  EventNote,
  People,
  Assessment,
  Payment,
  Undo,
  AccountBalance,
  Logout,
  AdminPanelSettings,
  Settings,
  ExpandLess,
  ExpandMore,
  BrandingWatermark,
} from '@mui/icons-material';
import { useAuth } from '../stores/authContext';
import api from '../services/api';
import AppFooter from '../components/common/AppFooter';

const drawerWidth = 240;

const DashboardLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hotelBranding, setHotelBranding] = useState<{ hotel_name: string } | null>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    handleProfileMenuClose();
  };

  const mainMenuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/', permission: 'dashboard.view' },
    { text: 'Rooms', icon: <Hotel />, path: '/rooms', permission: 'rooms.view' },
    { text: 'Reservations', icon: <EventNote />, path: '/reservations', permission: 'reservations.view' },
    { text: 'Payments', icon: <Payment />, path: '/payments', permission: 'payments.view' },
    { text: 'Refunds', icon: <Undo />, path: '/refunds', permission: 'refunds.view' },
    { text: 'Guests', icon: <People />, path: '/guests', permission: 'guests.view' },
    { text: 'Reports', icon: <Assessment />, path: '/reports', permission: 'reports.view' },
  ];

  const settingsMenuItems = [
    { text: 'Bank Accounts', icon: <AccountBalance />, path: '/bank-accounts', permission: 'bank_accounts.view' },
    { text: 'Voucher Management', icon: <Payment />, path: '/voucher-management', permission: 'vouchers.view' },
    { text: 'Discount Management', icon: <Payment />, path: '/discount-management', permission: 'discounts.view' },
    { text: 'Hotel Branding', icon: <BrandingWatermark />, path: '/hotel-branding', permission: 'system.admin' },
    { text: 'SMTP Settings', icon: <AdminPanelSettings />, path: '/smtp-settings', permission: 'system.admin' },
    { text: 'User Management', icon: <AdminPanelSettings />, path: '/user-management', permission: 'user_management.view' },
    { text: 'Permission Management', icon: <AdminPanelSettings />, path: '/permission-management', permission: 'system.admin' },
  ];

  const allMenuItems = [...mainMenuItems, ...settingsMenuItems];

  // Fetch user permissions and hotel branding
  useEffect(() => {
    const fetchUserPermissions = async () => {
      if (user?.id) {
        try {
          const response = await api.get(`/permissions/users/${user.id}`);
          const permissions = response.data.data.permissions.map((p: any) => p.name);
          setUserPermissions(permissions);
        } catch (error) {
          console.error('Failed to fetch user permissions:', error);
          // Fallback to role-based permissions for backward compatibility
          setUserPermissions([]);
        }
      }
    };

    const fetchHotelBranding = async () => {
      try {
        const response = await api.get('/hotel-branding');
        const branding = response.data.data.branding;
        if (branding) {
          setHotelBranding({ hotel_name: branding.hotel_name });
        }
      } catch (error) {
        console.error('Failed to fetch hotel branding:', error);
        // Keep default branding
      }
    };

    fetchUserPermissions();
    fetchHotelBranding();
  }, [user]);

  // Filter menu items based on permissions
  const filteredMainMenuItems = mainMenuItems.filter(item => {
    // If no permission is required, show the item
    if (!item.permission) return true;

    // If user is admin, show all items
    if (user?.role === 'admin') return true;

    // Check if user has the required permission
    return userPermissions.includes(item.permission);
  });

  const filteredSettingsMenuItems = settingsMenuItems.filter(item => {
    // If no permission is required, show the item
    if (!item.permission) return true;

    // If user is admin, show all items
    if (user?.role === 'admin') return true;

    // Check if user has the required permission
    return userPermissions.includes(item.permission);
  });

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6" noWrap component="div">
          {hotelBranding?.hotel_name || 'Hotel Management System'}
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {filteredMainMenuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              component={Link}
              to={item.path}
              selected={location.pathname === item.path}
            >
              <ListItemIcon>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}

        {/* Settings Submenu */}
        {filteredSettingsMenuItems.length > 0 && (
          <>
            <Divider />
            <ListItem disablePadding>
              <ListItemButton onClick={() => setSettingsOpen(!settingsOpen)}>
                <ListItemIcon>
                  <Settings />
                </ListItemIcon>
                <ListItemText primary="Settings" />
                {settingsOpen ? <ExpandLess /> : <ExpandMore />}
              </ListItemButton>
            </ListItem>
            <Collapse in={settingsOpen} timeout="auto" unmountOnExit>
              <List component="div" disablePadding>
                {filteredSettingsMenuItems.map((item) => (
                  <ListItem key={item.text} disablePadding>
                    <ListItemButton
                      component={Link}
                      to={item.path}
                      selected={location.pathname === item.path}
                      sx={{ pl: 4 }}
                    >
                      <ListItemIcon>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText primary={item.text} />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </Collapse>
          </>
        )}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {allMenuItems.find(item => item.path === location.pathname)?.text || 'Dashboard'}
          </Typography>
          <IconButton
            size="large"
            aria-label="account of current user"
            aria-controls="primary-search-account-menu"
            aria-haspopup="true"
            onClick={handleProfileMenuOpen}
            color="inherit"
          >
            <Avatar sx={{ width: 32, height: 32 }}>
              {user?.full_name?.charAt(0).toUpperCase()}
            </Avatar>
          </IconButton>
          <Menu
            id="primary-search-account-menu"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
          >
            <MenuItem onClick={handleProfileMenuClose}>
              <Typography variant="body2">{user?.full_name}</Typography>
            </MenuItem>
            <MenuItem onClick={handleProfileMenuClose}>
              <Typography variant="body2" color="text.secondary">
                Role: {user?.role}
              </Typography>
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <Logout fontSize="small" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh'
        }}
      >
        <Toolbar />
        <Box sx={{ flexGrow: 1 }}>
          <Outlet />
        </Box>
        <AppFooter />
      </Box>
    </Box>
  );
};

export default DashboardLayout;
