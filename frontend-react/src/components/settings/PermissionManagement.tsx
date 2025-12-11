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
  Card,
  CardContent,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Security,
  ExpandMore,
  Save,
  Refresh,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';

interface Permission {
  id: number;
  name: string;
  display_name: string;
  description?: string;
  module: string;
  action: string;
  is_active: boolean;
}

interface RolePermissions {
  role: string;
  permissions: Permission[];
  permissionCount: number;
}

const PermissionManagement: React.FC = () => {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<{ [key: string]: Permission[] }>({});
  const [roles, setRoles] = useState<RolePermissions[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  const moduleLabels = {
    dashboard: 'Dashboard',
    rooms: 'Rooms',
    reservations: 'Reservations',
    payments: 'Payments',
    bank_accounts: 'Bank Accounts',
    refunds: 'Refunds',
    guests: 'Guests',
    reports: 'Reports',
    user_management: 'User Management',
    settings: 'Settings',
    system: 'System',
  };

  const actionLabels = {
    view: 'View',
    create: 'Create',
    edit: 'Edit',
    delete: 'Delete',
    manage: 'Manage',
    approve: 'Approve',
    export: 'Export',
  };

  useEffect(() => {
    fetchPermissions();
    fetchRoles();
  }, []);

  const fetchPermissions = async () => {
    try {
      const response = await api.get('/permissions/grouped');
      setPermissions(response.data.data.groupedPermissions);
    } catch (err: any) {
      console.error('Error fetching permissions:', err);
      setError(err.response?.data?.message || 'Failed to load permissions');
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get('/permissions/roles-summary');
      setRoles(response.data.data.roles);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load roles');
    }
  };

  const fetchRolePermissions = async (role: string) => {
    try {
      const response = await api.get(`/permissions/roles/${role}`);
      return response.data.data.permissions.map((p: Permission) => p.id);
    } catch (err: any) {
      console.error('Failed to fetch role permissions:', err);
      return [];
    }
  };

  const handleEditRole = async (role: string) => {
    setSelectedRole(role);
    setLoading(true);

    try {
      const permissionIds = await fetchRolePermissions(role);
      setSelectedPermissions(permissionIds);
      setEditDialogOpen(true);
    } catch (err: any) {
      setError('Failed to load role permissions');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedRole) return;

    try {
      setLoading(true);
      await api.put(`/permissions/roles/${selectedRole}`, {
        permissionIds: selectedPermissions
      });

      setSuccess(`Permissions updated for ${selectedRole} role`);
      setEditDialogOpen(false);
      setSelectedRole('');
      setSelectedPermissions([]);
      fetchRoles();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update permissions');
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionToggle = (permissionId: number, checked: boolean) => {
    if (checked) {
      setSelectedPermissions(prev => [...prev, permissionId]);
    } else {
      setSelectedPermissions(prev => prev.filter(id => id !== permissionId));
    }
  };

  const handleModuleToggle = (modulePermissions: Permission[], checked: boolean) => {
    const permissionIds = modulePermissions.map(p => p.id);

    if (checked) {
      setSelectedPermissions(prev => Array.from(new Set([...prev, ...permissionIds])));
    } else {
      setSelectedPermissions(prev => prev.filter(id => !permissionIds.includes(id)));
    }
  };

  const isModuleFullySelected = (modulePermissions: Permission[]) => {
    return modulePermissions.every(p => selectedPermissions.includes(p.id));
  };

  const isModulePartiallySelected = (modulePermissions: Permission[]) => {
    return modulePermissions.some(p => selectedPermissions.includes(p.id)) &&
           !isModuleFullySelected(modulePermissions);
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrator';
      case 'manager': return 'Manager';
      case 'staff': return 'Staff';
      default: return role;
    }
  };

  if (loading && Object.keys(permissions).length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Permission Management</Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={() => {
            fetchPermissions();
            fetchRoles();
          }}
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

      {/* Roles Overview */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Role Permissions Overview
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Role</TableCell>
                  <TableCell>Permissions Count</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {roles.map((roleData) => (
                  <TableRow key={roleData.role}>
                    <TableCell>
                      <Chip
                        label={getRoleLabel(roleData.role)}
                        color={roleData.role === 'admin' ? 'error' : roleData.role === 'manager' ? 'warning' : 'info'}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {roleData.permissionCount} permissions
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Security />}
                        onClick={() => handleEditRole(roleData.role)}
                      >
                        Manage Permissions
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Permission Edit Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          Manage Permissions for {getRoleLabel(selectedRole)}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            {Object.keys(permissions).length === 0 ? (
              <Typography>No permissions data available. Please refresh the page.</Typography>
            ) : (
              Object.entries(permissions).map(([module, modulePermissions]) => (
                <Accordion key={module} sx={{ mb: 1 }}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={isModuleFullySelected(modulePermissions)}
                            indeterminate={isModulePartiallySelected(modulePermissions)}
                            onChange={(e, checked) => handleModuleToggle(modulePermissions, checked)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        }
                        label={
                          <Typography variant="subtitle1" fontWeight="bold">
                            {moduleLabels[module as keyof typeof moduleLabels] || module}
                          </Typography>
                        }
                      />
                      <Chip
                        label={`${modulePermissions.length} permissions`}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(300px, 1fr))" gap={1}>
                      {modulePermissions.map((permission) => (
                        <FormControlLabel
                          key={permission.id}
                          control={
                            <Checkbox
                              checked={selectedPermissions.includes(permission.id)}
                              onChange={(e, checked) => handlePermissionToggle(permission.id, checked)}
                            />
                          }
                          label={
                            <Box>
                              <Typography variant="body2" fontWeight="medium">
                                {permission.display_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {permission.name}
                              </Typography>
                              {permission.description && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {permission.description}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                      ))}
                    </Box>
                  </AccordionDetails>
                </Accordion>
              ))
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSavePermissions}
            variant="contained"
            startIcon={<Save />}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Save Permissions'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PermissionManagement;