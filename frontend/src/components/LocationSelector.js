import React, { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  TextField,
  InputAdornment,
  Alert,
  AlertTitle
} from '@mui/material';
import { Search, LocationOn, CheckCircle, WaterDrop, Landscape, Terrain } from '@mui/icons-material';

// Erode district locations with their characteristics
const erodeLocations = [
  {
    id: 'erode',
    name: 'Erode',
    type: 'City',
    population: 'Large',
    groundwater: 'Medium',
    soil: 'Loamy',
    coordinates: [11.3410, 77.7172],
    description: 'District headquarters with mixed urban-rural areas'
  },
  {
    id: 'gobichettipalayam',
    name: 'Gobichettipalayam',
    type: 'Town',
    population: 'Medium',
    groundwater: 'Deep',
    soil: 'Clayey',
    coordinates: [11.4564, 77.4426],
    description: 'Industrial town with textile manufacturing'
  },
  {
    id: 'bhavani',
    name: 'Bhavani',
    type: 'Town',
    population: 'Medium',
    groundwater: 'Medium',
    soil: 'Mixed',
    coordinates: [11.4481, 77.6814],
    description: 'Historic town at river confluence'
  },
  {
    id: 'sathyamangalam',
    name: 'Sathyamangalam',
    type: 'Town',
    population: 'Medium',
    groundwater: 'Deep',
    soil: 'Rocky',
    coordinates: [11.5051, 77.2378],
    description: 'Forest border town with wildlife sanctuary'
  },
  {
    id: 'anthiyur',
    name: 'Anthiyur',
    type: 'Village',
    population: 'Small',
    groundwater: 'Shallow',
    soil: 'Loamy',
    coordinates: [11.5751, 77.5901],
    description: 'Agricultural village with good water table'
  },
  {
    id: 'chennimalai',
    name: 'Chennimalai',
    type: 'Town',
    population: 'Small',
    groundwater: 'Medium',
    soil: 'Sandy',
    coordinates: [11.1694, 77.6047],
    description: 'Handloom weaving center'
  },
  {
    id: 'perundurai',
    name: 'Perundurai',
    type: 'Town',
    population: 'Medium',
    groundwater: 'Medium',
    soil: 'Sandy',
    coordinates: [11.2761, 77.5831],
    description: 'Railway junction town'
  },
  {
    id: 'kodumudi',
    name: 'Kodumudi',
    type: 'Village',
    population: 'Small',
    groundwater: 'Shallow',
    soil: 'Sandy',
    coordinates: [11.0789, 77.8856],
    description: 'Riverside village with good infiltration'
  }
];

const LocationSelector = ({ onLocationSelect, selectedLocation }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredLocations, setFilteredLocations] = useState(erodeLocations);

  const handleSearch = (event) => {
    const term = event.target.value.toLowerCase();
    setSearchTerm(term);
    
    const filtered = erodeLocations.filter(location =>
      location.name.toLowerCase().includes(term) ||
      location.type.toLowerCase().includes(term) ||
      location.description.toLowerCase().includes(term)
    );
    setFilteredLocations(filtered);
  };

  const handleLocationClick = (location) => {
    onLocationSelect(location.id, location.name, location.coordinates);
  };

  const getGroundwaterColor = (level) => {
    switch (level) {
      case 'Shallow': return '#2E7D32'; // Dark green
      case 'Medium': return '#0288D1'; // Medium blue
      case 'Deep': return '#01579B'; // Dark blue
      default: return '#9e9e9e';
    }
  };

  const getSoilColor = (soil) => {
    switch (soil) {
      case 'Sandy': return '#FFB74D';
      case 'Loamy': return '#8BC34A';
      case 'Clayey': return '#795548';
      case 'Rocky': return '#78909C';
      case 'Mixed': return '#9E9E9E';
      default: return '#9e9e9e';
    }
  };

  return (
    <Box className="step-content" sx={{ p: 2, background: 'linear-gradient(to bottom, #F5FAFF, #EAF4FF)' }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <WaterDrop sx={{ fontSize: 48, color: '#0D47A1', mb: 2 }} />
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#0D47A1' }}>
          Select Your Location
        </Typography>
        <Typography variant="h6" sx={{ color: '#415A77' }}>
          Choose your area in Erode District for personalized analysis
        </Typography>
      </Box>
      
      <Alert 
        severity="info" 
        sx={{ 
          mb: 3, 
          background: 'linear-gradient(135deg, #E3F2FD 0%, #E1F5FE 100%)',
          border: '2px solid #00ACC1',
          color: '#0D47A1'
        }}
        icon={<WaterDrop sx={{ color: '#00ACC1' }} />}
      >
        <AlertTitle sx={{ color: '#0D47A1' }}>Location-Specific Analysis</AlertTitle>
        Each location in Erode has unique groundwater levels and soil conditions. 
        Select your area for personalized recommendations.
      </Alert>

      <TextField
        fullWidth
        placeholder="Search locations in Erode district..."
        value={searchTerm}
        onChange={handleSearch}
        sx={{ 
          mb: 3,
          '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            backgroundColor: 'white',
            '&:hover': {
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#0288D1',
                borderWidth: 2
              }
            }
          }
        }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search sx={{ color: '#0288D1' }} />
            </InputAdornment>
          ),
        }}
      />

      <Grid container spacing={3}>
        {filteredLocations.map((location) => (
          <Grid item xs={12} sm={6} md={4} key={location.id}>
            <Card 
              className={`location-card ${selectedLocation === location.id ? 'selected' : ''}`}
              elevation={selectedLocation === location.id ? 8 : 3}
              sx={{
                background: selectedLocation === location.id 
                  ? 'linear-gradient(135deg, #F5FAFF 0%, #EAF4FF 100%)'
                  : 'white',
                border: selectedLocation === location.id 
                  ? '3px solid #00ACC1' 
                  : '2px solid #E0E0E0',
                borderRadius: 2,
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 8px 16px rgba(0, 172, 193, 0.2)',
                  border: '2px solid #00ACC1'
                }
              }}
            >
              <CardActionArea onClick={() => handleLocationClick(location)}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <LocationOn sx={{ mr: 1, fontSize: 28, color: '#0288D1' }} />
                    <Typography variant="h6" component="h3" sx={{ fontWeight: 600, flex: 1, color: '#01579B' }}>
                      {location.name}
                    </Typography>
                    {selectedLocation === location.id && (
                      <CheckCircle sx={{ ml: 'auto', fontSize: 28, color: '#00ACC1' }} />
                    )}
                  </Box>
                  
                  <Typography variant="body2" sx={{ mb: 2, minHeight: 40, color: '#415A77' }}>
                    {location.description}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    <Chip 
                      label={location.type} 
                      size="small" 
                      sx={{ 
                        fontWeight: 600, 
                        backgroundColor: '#E1F5FE', 
                        color: '#0288D1',
                        border: '1px solid #81D4FA'
                      }}
                    />
                    <Chip 
                      label={`${location.population} Population`} 
                      size="small" 
                      sx={{ 
                        fontWeight: 600, 
                        backgroundColor: '#E1F5FE', 
                        color: '#0D47A1',
                        border: '1px solid #81D4FA'
                      }}
                    />
                  </Box>
                  
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    <Chip 
                      label={`${location.groundwater} Groundwater`}
                      size="small"
                      icon={<WaterDrop />}
                      sx={{ 
                        backgroundColor: '#E1F5FE',
                        color: '#0D47A1',
                        fontWeight: 600,
                        border: '1px solid #81D4FA'
                      }}
                    />
                    <Chip 
                      label={`${location.soil} Soil`}
                      size="small"
                      icon={<Landscape />}
                      sx={{ 
                        backgroundColor: '#E1F5FE',
                        color: '#0D47A1',
                        fontWeight: 600,
                        border: '1px solid #81D4FA'
                      }}
                    />
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredLocations.length === 0 && (
        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Typography variant="h6" sx={{ color: '#455A64' }}>
            No locations found matching "{searchTerm}"
          </Typography>
          <Typography variant="body2" sx={{ color: '#78909C' }}>
            Try searching for towns, villages, or area types in Erode district
          </Typography>
        </Box>
      )}

      <Box sx={{ 
        mt: 4, 
        p: 3, 
        background: 'linear-gradient(135deg, #E1F5FE 0%, #B3E5FC 100%)', 
        borderRadius: 2,
        border: '2px solid #0288D1'
      }}>
        <Typography variant="body2" align="center" sx={{ color: '#01579B' }}>
          <WaterDrop sx={{ fontSize: 20, mr: 1, verticalAlign: 'middle', color: '#0288D1' }} />
          <strong>Tip:</strong> Each location has been analyzed for groundwater depth and soil composition 
          to provide you with the most accurate rainwater harvesting recommendations.
        </Typography>
      </Box>
    </Box>
  );
};

export default LocationSelector;