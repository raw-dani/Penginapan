import React from 'react';
import { Box, Typography } from '@mui/material';

interface DemoWatermarkProps {
  visible?: boolean;
}

const DemoWatermark: React.FC<DemoWatermarkProps> = ({ visible = true }) => {
  if (!visible) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 1000,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: '8px 16px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
        backdropFilter: 'blur(10px)'
      }}
    >
      <Typography
        variant="body2"
        sx={{
          color: 'error.main',
          fontWeight: 'bold',
          fontSize: '0.9rem',
          textTransform: 'uppercase'
        }}
      >
        Demo Version
      </Typography>
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
          fontSize: '0.7rem',
          display: 'block',
          textAlign: 'right'
        }}
      >
        Limited Features
      </Typography>
    </Box>
  );
};

export default DemoWatermark;
