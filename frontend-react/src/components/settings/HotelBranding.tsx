import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  Stack,
  Divider,
  Avatar,
  IconButton,
} from '@mui/material';
import {
  Business,
  Save,
  Refresh,
  PhotoCamera,
  Delete,
  BrandingWatermark,
} from '@mui/icons-material';
import api from '../../services/api';
import { useAuth } from '../../stores/authContext';

interface HotelBranding {
  id: number;
  hotel_name: string;
  logo_url?: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  tagline?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  footer_text: string;
  copyright_text: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const HotelBranding: React.FC = () => {
  const { user } = useAuth();
  const [branding, setBranding] = useState<HotelBranding | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    hotel_name: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    tagline: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    footer_text: 'Powered by Hotel Management System',
    copyright_text: '© 2025 Hotel Management System. All rights reserved.',
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchHotelBranding();
  }, []);

  const fetchHotelBranding = async () => {
    try {
      setLoading(true);
      const response = await api.get('/hotel-branding');
      const brandingData = response.data.data.branding;

      if (brandingData) {
        setBranding(brandingData);
        setFormData({
          hotel_name: brandingData.hotel_name,
          address: brandingData.address,
          phone: brandingData.phone,
          email: brandingData.email,
          website: brandingData.website || '',
          tagline: brandingData.tagline || '',
          instagram: brandingData.instagram || '',
          facebook: brandingData.facebook || '',
          tiktok: brandingData.tiktok || '',
          footer_text: brandingData.footer_text,
          copyright_text: brandingData.copyright_text,
        });

        if (brandingData.logo_url) {
          setLogoPreview(`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${brandingData.logo_url}`);
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load hotel branding');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview('');
    setRemoveLogo(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    // Validate required fields
    if (!formData.hotel_name || !formData.address || !formData.phone || !formData.email) {
      setError('Hotel name, address, phone, and email are required');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const submitData = new FormData();

      // Add form data
      Object.entries(formData).forEach(([key, value]) => {
        submitData.append(key, value);
      });

      // Handle logo changes
      if (logoFile) {
        // New logo selected
        submitData.append('logo', logoFile);
      } else if (removeLogo) {
        // Logo should be removed
        submitData.append('remove_logo', 'true');
      }
      // If neither logoFile nor removeLogo is set, don't include logo fields (preserve existing logo)

      const response = await api.post('/hotel-branding', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setSuccess('Hotel branding saved successfully');
      setBranding(response.data.data.branding);
      setLogoFile(null); // Clear the file after successful save
      setRemoveLogo(false); // Reset remove flag

      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save hotel branding');
    } finally {
      setSaving(false);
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
        <Typography variant="h4">Hotel Branding Setup</Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={fetchHotelBranding}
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

      {/* Current Branding Status */}
      {branding && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Current Branding Configuration
            </Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <Typography variant="body1" fontWeight="bold">
                {branding.hotel_name}
              </Typography>
              {branding.logo_url && (
                <Avatar
                  src={`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}${branding.logo_url}`}
                  sx={{ width: 40, height: 40 }}
                >
                  <Business />
                </Avatar>
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Last updated: {new Date(branding.updated_at).toLocaleString()}
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Branding Configuration Form */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <BrandingWatermark />
            Hotel Branding Configuration
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Logo Upload Section */}
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Hotel Logo
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Avatar
                  src={logoPreview}
                  sx={{ width: 80, height: 80 }}
                  variant="rounded"
                >
                  <Business sx={{ fontSize: 40 }} />
                </Avatar>
                <Box>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    style={{ display: 'none' }}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<PhotoCamera />}
                    onClick={() => fileInputRef.current?.click()}
                    size="small"
                  >
                    Upload Logo
                  </Button>
                  {(logoPreview || branding?.logo_url) && (
                    <IconButton
                      color="error"
                      onClick={handleRemoveLogo}
                      size="small"
                      sx={{ ml: 1 }}
                    >
                      <Delete />
                    </IconButton>
                  )}
                </Box>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Recommended: PNG or SVG format, high resolution (at least 200x200px)
              </Typography>
            </Box>

            <Divider />

            {/* Required Information */}
            <Box>
              <Typography variant="subtitle1" gutterBottom color="primary">
                Required Information
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  label="Hotel Name"
                  value={formData.hotel_name}
                  onChange={(e) => handleInputChange('hotel_name', e.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  required
                  fullWidth
                  multiline
                  rows={3}
                />
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <TextField
                    sx={{ flex: 1, minWidth: '250px' }}
                    label="Phone Number"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    required
                    placeholder="+628123456789"
                  />
                  <TextField
                    sx={{ flex: 1, minWidth: '250px' }}
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    placeholder="info@hotel.com"
                  />
                </Box>
              </Box>
            </Box>

            <Divider />

            {/* Optional Information */}
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Optional Information
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <TextField
                    sx={{ flex: 1, minWidth: '250px' }}
                    label="Website"
                    value={formData.website}
                    onChange={(e) => handleInputChange('website', e.target.value)}
                    placeholder="https://www.hotel.com"
                  />
                  <TextField
                    sx={{ flex: 1, minWidth: '250px' }}
                    label="Tagline"
                    value={formData.tagline}
                    onChange={(e) => handleInputChange('tagline', e.target.value)}
                    placeholder="Your comfort, our priority"
                  />
                </Box>

                <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                  Social Media
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <TextField
                    sx={{ flex: 1, minWidth: '200px' }}
                    label="Instagram"
                    value={formData.instagram}
                    onChange={(e) => handleInputChange('instagram', e.target.value)}
                    placeholder="@hotel_official"
                  />
                  <TextField
                    sx={{ flex: 1, minWidth: '200px' }}
                    label="Facebook"
                    value={formData.facebook}
                    onChange={(e) => handleInputChange('facebook', e.target.value)}
                    placeholder="https://facebook.com/hotel"
                  />
                  <TextField
                    sx={{ flex: 1, minWidth: '200px' }}
                    label="TikTok"
                    value={formData.tiktok}
                    onChange={(e) => handleInputChange('tiktok', e.target.value)}
                    placeholder="@hotel_tiktok"
                  />
                </Box>
              </Box>
            </Box>

            <Divider />

            {/* Footer Branding */}
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Footer Branding
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  label="Footer Text"
                  value={formData.footer_text}
                  onChange={(e) => handleInputChange('footer_text', e.target.value)}
                  fullWidth
                  helperText="Text displayed in invoice footers"
                />
                <TextField
                  label="Copyright Text"
                  value={formData.copyright_text}
                  onChange={(e) => handleInputChange('copyright_text', e.target.value)}
                  fullWidth
                  helperText="Copyright notice for documents"
                />
              </Box>
            </Box>
          </Box>

          <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              startIcon={saving ? <CircularProgress size={20} /> : <Save />}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Branding'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default HotelBranding;