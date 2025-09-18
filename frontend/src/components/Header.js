import React from 'react';
import { AppBar, Toolbar, Typography, Box, Chip } from '@mui/material';
import { WaterDrop, LocationOn, Engineering, Nature, Water } from '@mui/icons-material';

const Header = () => {
  return (
    <AppBar position="static" elevation={0} sx={{ 
      background: 'linear-gradient(135deg, #0D47A1 0%, #00ACC1 50%, #2E7D32 100%)',
      borderBottom: '4px solid #fff',
      boxShadow: '0 4px 20px rgba(0, 172, 193, 0.3)'
    }}>
      <Toolbar sx={{ py: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
          <WaterDrop sx={{ fontSize: '2.5rem', color: 'white', mr: 1 }} />
          <Water sx={{ fontSize: '2rem', color: 'rgba(255,255,255,0.8)' }} />
        </Box>
        <Typography variant="h5" component="div" sx={{ flexGrow: 1, fontWeight: 700, color: 'white' }}>
          RWH-Erode
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mr: 2 }}>
          Smart Rainwater Harvesting Planner
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <Chip
            icon={<LocationOn />}
            label="Erode District"
            variant="outlined"
            sx={{ 
              color: 'white', 
              borderColor: 'rgba(255,255,255,0.8)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              fontWeight: 600,
              '& .MuiChip-icon': { color: 'white' },
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.2)'
              }
            }}
          />
          <Chip
            icon={<Engineering />}
            label="AI-Powered"
            variant="outlined"
            sx={{ 
              color: 'white', 
              borderColor: 'rgba(255,255,255,0.8)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              fontWeight: 600,
              '& .MuiChip-icon': { color: 'white' },
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.2)'
              }
            }}
          />
          <Chip
            icon={<Nature />}
            label="Eco-Friendly"
            variant="outlined"
            sx={{ 
              color: 'white', 
              borderColor: 'rgba(255,255,255,0.8)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              fontWeight: 600,
              '& .MuiChip-icon': { color: 'white' },
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.2)'
              }
            }}
          />
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
