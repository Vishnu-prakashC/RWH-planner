import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  InputAdornment,
  Alert,
  AlertTitle,
  Slider,
  Chip
} from '@mui/material';
import { Home, People, ArrowBack, ArrowForward, Calculate, Straighten, WaterDrop, Engineering, Roofing } from '@mui/icons-material';

const PropertyInput = ({ onSubmit, onBack, initialData, goal }) => {
  const [roofArea, setRoofArea] = useState(initialData?.roofArea || '');
  const [roofLength, setRoofLength] = useState('');
  const [roofWidth, setRoofWidth] = useState('');
  const [householdSize, setHouseholdSize] = useState(initialData?.householdSize || 4);
  const [roofType, setRoofType] = useState(initialData?.roofType || '');
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    // Validate either computed area or direct area if provided
    const effectiveArea = roofArea ? parseFloat(roofArea) : (parseFloat(roofLength) * parseFloat(roofWidth));
    if (!effectiveArea || isNaN(effectiveArea) || effectiveArea <= 0) {
      newErrors.roofArea = 'Roof area must be greater than 0';
    } else if (effectiveArea > 10000) {
      newErrors.roofArea = 'Roof area seems too large. Please check your input.';
    }
    
    if (householdSize < 1 || householdSize > 50) {
      newErrors.householdSize = 'Household size should be between 1 and 50';
    }

    if (!roofType) {
      newErrors.roofType = 'Please select your roof type';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      const effectiveArea = roofArea ? parseFloat(roofArea) : (parseFloat(roofLength) * parseFloat(roofWidth));
      onSubmit({
        roofArea: effectiveArea,
        roofLength: parseFloat(roofLength) || 0,
        roofWidth: parseFloat(roofWidth) || 0,
        householdSize: parseInt(householdSize),
        roofType: roofType
      });
    }
  };

  const calculatePotentialWater = () => {
    const effectiveArea = roofArea ? parseFloat(roofArea) : (parseFloat(roofLength) * parseFloat(roofWidth));
    if (effectiveArea && effectiveArea > 0) {
      // Using 775mm average rainfall for Erode and 0.8 runoff coefficient
      const annualPotential = effectiveArea * 775 * 0.8;
      return Math.round(annualPotential);
    }
    return 0;
  };

  const getHouseholdSizeLabel = (size) => {
    if (size <= 2) return 'Small Family';
    if (size <= 5) return 'Medium Family';
    if (size <= 8) return 'Large Family';
    return 'Extended Family';
  };

  const getRoofAreaCategory = (area) => {
    if (area <= 50) return 'Small House';
    if (area <= 150) return 'Medium House';
    if (area <= 300) return 'Large House';
    return 'Very Large Property';
  };

  return (
    <Box className="step-content">
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Roofing sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom color="primary" sx={{ fontWeight: 700 }}>
          Tell Us About Your Property
        </Typography>
        <Typography variant="h6" color="text.secondary">
          Help us design the perfect rainwater harvesting system
        </Typography>
      </Box>
      
      <Alert 
        severity="info" 
        sx={{ 
          mb: 3, 
          background: 'linear-gradient(135deg, #E3F2FD 0%, #E8F5E8 100%)',
          border: '2px solid #00ACC1'
        }}
        icon={<WaterDrop />}
      >
        <AlertTitle>Why We Need This Information</AlertTitle>
        {goal === 'storage'
          ? 'Roof area determines tank size needed, and household size helps calculate daily water requirements for storage.'
          : 'Roof area determines recharge potential, and household size helps us size the recharge structure for your water needs.'
        }
      </Alert>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card 
            elevation={3} 
            sx={{ 
              height: '100%',
              background: 'linear-gradient(135deg, #E3F2FD 0%, #E8F5E8 100%)',
              border: '2px solid #00ACC1',
              borderRadius: 3
            }}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Roofing color="primary" sx={{ mr: 1, fontSize: 28 }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Roof Area</Typography>
              </Box>

              {/* Length × Width Inputs */}
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Length"
                    value={roofLength}
                    onChange={(e) => setRoofLength(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">m</InputAdornment>,
                    }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Width"
                    value={roofWidth}
                    onChange={(e) => setRoofWidth(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">m</InputAdornment>,
                    }}
                  />
                </Grid>
              </Grid>

              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                mb: 2, 
                p: 2, 
                background: 'white', 
                borderRadius: 2,
                border: '2px solid #00ACC1'
              }}>
                <Calculate color="secondary" sx={{ mr: 1, fontSize: 20 }} />
                <Typography variant="body2" color="text.secondary">
                  Auto-calculated area: <strong style={{ color: '#00ACC1', fontSize: '1.1rem' }}>{(() => {
                    const area = (parseFloat(roofLength) || 0) * (parseFloat(roofWidth) || 0);
                    return isNaN(area) ? 0 : area.toFixed(1);
                  })()}</strong> m²
                </Typography>
              </Box>

              {/* Optional direct area input as fallback */}
              <TextField
                fullWidth
                label="Or enter total Roof Area"
                value={roofArea}
                onChange={(e) => setRoofArea(e.target.value)}
                error={!!errors.roofArea}
                helperText={errors.roofArea || 'If you know total area, enter directly'}
                InputProps={{
                  endAdornment: <InputAdornment position="end">m²</InputAdornment>,
                }}
                sx={{ mb: 2 }}
              />
              
              {roofArea && !errors.roofArea && (
                <Box>
                  <Chip 
                    label={getRoofAreaCategory(parseFloat(roofArea))}
                    color="primary"
                    variant="outlined"
                    sx={{ mb: 1 }}
                  />
                  <Alert severity="success" sx={{ mt: 1 }}>
                    <Typography variant="body2">
                      <Calculate sx={{ fontSize: '1rem', mr: 1 }} />
                      Potential annual collection: <strong>{calculatePotentialWater().toLocaleString()} liters</strong>
                    </Typography>
                  </Alert>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card 
            elevation={3} 
            sx={{ 
              height: '100%',
              background: 'linear-gradient(135deg, #E8F5E8 0%, #E3F2FD 100%)',
              border: '2px solid #2E7D32',
              borderRadius: 3
            }}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <People color="primary" sx={{ mr: 1, fontSize: 28 }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Household Size</Typography>
              </Box>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Number of people living in your household
              </Typography>
              
              <Box sx={{ px: 2 }}>
                <Slider
                  value={householdSize}
                  onChange={(e, newValue) => setHouseholdSize(newValue)}
                  min={1}
                  max={15}
                  step={1}
                  marks={[
                    { value: 1, label: '1' },
                    { value: 5, label: '5' },
                    { value: 10, label: '10' },
                    { value: 15, label: '15+' }
                  ]}
                  valueLabelDisplay="on"
                  sx={{ mb: 2 }}
                />
              </Box>
              
              <Box sx={{ textAlign: 'center' }}>
                <Chip 
                  label={`${householdSize} people - ${getHouseholdSizeLabel(householdSize)}`}
                  color="secondary"
                  variant="outlined"
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Daily water need: ~{householdSize * 150} liters
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Roof Type Selection */}
        <Grid item xs={12}>
          <Card 
            elevation={3} 
            sx={{ 
              border: errors.roofType ? '3px solid #f44336' : '2px solid #00ACC1',
              background: 'linear-gradient(135deg, #E3F2FD 0%, #E8F5E8 100%)',
              borderRadius: 3
            }}
          >
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Engineering color="primary" sx={{ mr: 1, fontSize: 28 }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Roof Type</Typography>
              </Box>

              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Different roof types have different water collection efficiency
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card
                    elevation={roofType === 'concrete' ? 4 : 1}
                    sx={{
                      cursor: 'pointer',
                      border: roofType === 'concrete' ? '3px solid #1976d2' : '2px solid #e0e0e0',
                      background: roofType === 'concrete' ? '#e3f2fd' : 'white',
                      transition: 'all 0.3s ease',
                      '&:hover': { transform: 'translateY(-4px)' }
                    }}
                    onClick={() => setRoofType('concrete')}
                  >
                    <CardContent sx={{ textAlign: 'center', py: 2 }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>🏢</Typography>
                      <Typography variant="h6" color="primary" gutterBottom>
                        Concrete
                      </Typography>
                      <Chip
                        label="95% Efficiency"
                        color="success"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card
                    elevation={roofType === 'metal' ? 4 : 1}
                    sx={{
                      cursor: 'pointer',
                      border: roofType === 'metal' ? '3px solid #ff9800' : '2px solid #e0e0e0',
                      background: roofType === 'metal' ? '#fff3e0' : 'white',
                      transition: 'all 0.3s ease',
                      '&:hover': { transform: 'translateY(-4px)' }
                    }}
                    onClick={() => setRoofType('metal')}
                  >
                    <CardContent sx={{ textAlign: 'center', py: 2 }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>🔧</Typography>
                      <Typography variant="h6" color="primary" gutterBottom>
                        Metal
                      </Typography>
                      <Chip
                        label="90% Efficiency"
                        color="warning"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card
                    elevation={roofType === 'tile' ? 4 : 1}
                    sx={{
                      cursor: 'pointer',
                      border: roofType === 'tile' ? '3px solid #9c27b0' : '2px solid #e0e0e0',
                      background: roofType === 'tile' ? '#f3e5f5' : 'white',
                      transition: 'all 0.3s ease',
                      '&:hover': { transform: 'translateY(-4px)' }
                    }}
                    onClick={() => setRoofType('tile')}
                  >
                    <CardContent sx={{ textAlign: 'center', py: 2 }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>🏛️</Typography>
                      <Typography variant="h6" color="primary" gutterBottom>
                        Tile
                      </Typography>
                      <Chip
                        label="85% Efficiency"
                        color="secondary"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card
                    elevation={roofType === 'mud' ? 4 : 1}
                    sx={{
                      cursor: 'pointer',
                      border: roofType === 'mud' ? '3px solid #2e7d32' : '2px solid #e0e0e0',
                      background: roofType === 'mud' ? '#e8f5e8' : 'white',
                      transition: 'all 0.3s ease',
                      '&:hover': { transform: 'translateY(-4px)' }
                    }}
                    onClick={() => setRoofType('mud')}
                  >
                    <CardContent sx={{ textAlign: 'center', py: 2 }}>
                      <Typography variant="h4" sx={{ mb: 1 }}>🏠</Typography>
                      <Typography variant="h6" color="primary" gutterBottom>
                        Mud
                      </Typography>
                      <Chip
                        label="75% Efficiency"
                        color="success"
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              {errors.roofType && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {errors.roofType}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {(roofArea || (roofLength && roofWidth)) && householdSize && roofType && !errors.roofArea && (
        <Card 
          elevation={4} 
          sx={{ 
            mt: 3, 
            background: 'linear-gradient(135deg, #E3F2FD 0%, #E8F5E8 100%)',
            border: '2px solid #00ACC1',
            borderRadius: 3
          }}
        >
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <WaterDrop sx={{ fontSize: 24, color: 'primary.main', mr: 1 }} />
              <Typography variant="h6" color="primary" sx={{ fontWeight: 600 }}>
                Quick Assessment
              </Typography>
            </Box>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    {calculatePotentialWater().toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Liters/year potential
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" color="secondary">
                    {Math.round(calculatePotentialWater() / (householdSize * 150 * 365) * 100)}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Of annual water needs
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    {Math.round(calculatePotentialWater() / 365)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Liters/day average
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
        <Button
          variant="outlined"
          onClick={onBack}
          startIcon={<ArrowBack />}
          size="large"
        >
          Back to Location
        </Button>
        
        <Button
          variant="contained"
          onClick={handleSubmit}
          endIcon={<ArrowForward />}
          size="large"
          disabled={(!roofArea && (!roofLength || !roofWidth)) || !householdSize || Object.keys(errors).length > 0}
          sx={{
            background: 'linear-gradient(45deg, #0D47A1, #00ACC1)',
            px: 4,
            py: 1.5,
            borderRadius: 3,
            fontWeight: 600
          }}
        >
          Next: Available Space
        </Button>
      </Box>
    </Box>
  );
};

export default PropertyInput;
