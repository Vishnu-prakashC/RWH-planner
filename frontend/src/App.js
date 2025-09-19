import React, { useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Container, Box, Typography, Stepper, Step, StepLabel, Paper } from '@mui/material';
import LocationSelector from './components/LocationSelector';
import GoalSelection from './components/GoalSelection';
import PropertyInput from './components/PropertyInput';
import SpaceInput from './components/SpaceInput';
import ResultsDisplay from './components/ResultsDisplay';
import Header from './components/Header';
import LoadingAnimation from './components/LoadingAnimation';
import './App.css';

// Strict three-color palette: deep blue, light blue, aqua/teal
const theme = createTheme({
  palette: {
    primary: {
      main: '#0D47A1', // deep blue
      light: '#42A5F5',
      dark: '#0B3C91',
    },
    secondary: {
      main: '#00ACC1', // aqua/teal
      light: '#26C6DA',
      dark: '#00838F',
    },
    background: {
      default: '#F5FAFF', // soft blue-white
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0D1B2A',
      secondary: '#415A77'
    }
  },
  typography: {
    fontFamily: [
      'Segoe UI',
      'Roboto',
      'Helvetica',
      'Arial',
      'sans-serif'
    ].join(','),
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: 12 }
      }
    }
  }
});

const steps = [
  'Select Location in Erode',
  'Choose Your Goal',
  'Property Details',
  'Available Space',
  'Analysis Results'
];

function App() {
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState({
    location: null,
    locationName: '',
    goal: '',
    roofArea: '',
    householdSize: '',
    roofType: '',
    spaceLength: '',
    spaceWidth: '',
    coordinates: null
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleLocationSelect = (location, locationName, coordinates) => {
    setFormData(prev => ({
      ...prev,
      location,
      locationName,
      coordinates
    }));
    handleNext();
  };

  const handleGoalSubmit = (goalData) => {
    setFormData(prev => ({
      ...prev,
      ...goalData
    }));
    handleNext();
  };

  const handlePropertySubmit = (propertyData) => {
    setFormData(prev => ({
      ...prev,
      ...propertyData
    }));
    handleNext();
  };

  const handleSpaceSubmit = async (spaceData) => {
    setFormData(prev => ({
      ...prev,
      ...spaceData
    }));
    
    setLoading(true);
    
    try {
      // Call the backend API which uses ML + Mongo datasets
      const response = await fetch('http://localhost:3001/api/assess', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          location: formData.locationName,
          roofArea: parseFloat(formData.roofArea),
          householdSize: parseInt(formData.householdSize),
          roofType: formData.roofType || 'concrete',
          goal: formData.goal || undefined,
          spaceLength: parseFloat(spaceData.spaceLength),
          spaceWidth: parseFloat(spaceData.spaceWidth)
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get prediction');
      }

      const data = await response.json();
      setResults(data);
      handleNext();
    } catch (error) {
      console.error('Error getting prediction:', error);
      alert('Failed to fetch assessment from backend. Please ensure backend is running at http://localhost:3001 and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setActiveStep(0);
    setFormData({
      location: null,
      locationName: '',
      goal: '',
      roofArea: '',
      householdSize: '',
      roofType: '',
      spaceLength: '',
      spaceWidth: '',
      coordinates: null
    });
    setResults(null);
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <LocationSelector
            onLocationSelect={handleLocationSelect}
            selectedLocation={formData.location}
          />
        );
      case 1:
        return (
          <GoalSelection
            onSubmit={handleGoalSubmit}
            onBack={handleBack}
            selectedGoal={formData.goal}
          />
        );
      case 2:
        return (
          <PropertyInput
            onSubmit={handlePropertySubmit}
            onBack={handleBack}
            initialData={{
              roofArea: formData.roofArea,
              householdSize: formData.householdSize,
              roofType: formData.roofType
            }}
            goal={formData.goal}
          />
        );
      case 3:
        return (
          <SpaceInput
            onSubmit={handleSpaceSubmit}
            onBack={handleBack}
            loading={loading}
            initialData={{
              spaceLength: formData.spaceLength,
              spaceWidth: formData.spaceWidth
            }}
            goal={formData.goal}
          />
        );
      case 4:
        return (
          <ResultsDisplay
            results={results}
            formData={formData}
            onReset={handleReset}
          />
        );
      default:
        return 'Unknown step';
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="App">
        <Header />
        
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          <Paper elevation={1} sx={{ p: { xs: 2, md: 4 } }}>
            <Box sx={{ mb: 4 }}>
              <Typography variant="h4" component="h1" gutterBottom align="center" color="primary">
                RWH-Erode: Smart Rainwater Harvesting Planner
              </Typography>
              <Typography variant="h6" component="h2" gutterBottom align="center" color="text.secondary">
                Personalized rainwater harvesting solutions for Erode district
              </Typography>
            </Box>

            <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>

            <Box sx={{ minHeight: '400px' }}>
              {loading ? (
                <LoadingAnimation isLoading={loading} />
              ) : (
                getStepContent(activeStep)
              )}
            </Box>
          </Paper>
        </Container>
      </div>
    </ThemeProvider>
  );
}

export default App;
