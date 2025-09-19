import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardActionArea,
  Grid,
  Button,
  Alert,
  AlertTitle,
  Chip,
  Avatar
} from '@mui/material';
import {
  WaterDrop,
  Nature,
  ArrowBack,
  ArrowForward,
  Storage,
  Home,
  Eco,
  Water,
  Engineering
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const GoalSelection = ({ onSubmit, onBack, selectedGoal }) => {
  const [goal, setGoal] = useState(selectedGoal || '');

  const goals = [
    {
      id: 'storage',
      title: 'Rainwater Storage & Reuse',
      subtitle: 'For City Homes & Limited Space',
      description: 'Store rainwater in tanks for daily use like washing, gardening, and non-potable needs. Perfect for urban areas with no space for ground structures.',
      icon: <Storage />,
      color: '#01579B', // Deep blue
      benefits: [
        'Immediate water availability',
        'Reduced water bills',
        'Perfect for apartments/small homes',
        'Rooftop installation'
      ],
      bestFor: 'Urban homes, apartments, limited ground space',
      arDemo: 'Rooftop tank system with pipes and filters'
    },
    {
      id: 'recharge',
      title: 'Artificial Groundwater Recharge',
      subtitle: 'For Villages & Large Properties',
      description: 'Direct rainwater into underground pits to recharge groundwater aquifers. Increases water table levels and benefits the entire community.',
      icon: <Nature />,
      color: '#0288D1', // Medium blue
      benefits: [
        'Increases groundwater levels',
        'Benefits entire community',
        'Long-term water security',
        'Ecological restoration'
      ],
      bestFor: 'Villages, farms, large properties with ground space',
      arDemo: 'Underground recharge pit with filtration layers'
    }
  ];

  const handleGoalSelect = (goalId) => {
    setGoal(goalId);
  };

  const handleSubmit = () => {
    if (goal) {
      onSubmit({ goal });
    }
  };

  return (
    <Box className="step-content" sx={{ p: 2, background: 'linear-gradient(to bottom, #F5FAFF, #EAF4FF)' }}>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <WaterDrop sx={{ fontSize: 48, color: '#01579B', mb: 2 }} />
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#01579B' }}>
            What's Your Goal?
          </Typography>
          <Typography variant="h6" sx={{ color: '#0277BD' }}>
            Choose your rainwater harvesting objective
          </Typography>
        </Box>
      </motion.div>

      <Alert 
        severity="info" 
        sx={{ 
          mb: 4, 
          background: 'linear-gradient(135deg, #E3F2FD 0%, #E1F5FE 100%)',
          border: '2px solid #00ACC1',
          color: '#0D47A1'
        }}
        icon={<WaterDrop sx={{ color: '#0288D1' }} />}
      >
        <AlertTitle sx={{ color: '#01579B' }}>Choose Based on Your Situation</AlertTitle>
        Your selection will determine the type of system we recommend and the AR visualization you'll see.
      </Alert>

      <Grid container spacing={3}>
        {goals.map((goalOption, index) => (
          <Grid item xs={12} md={6} key={goalOption.id}>
            <motion.div
              initial={{ opacity: 0, x: index === 0 ? -50 : 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.2, duration: 0.6 }}
            >
              <Card
                elevation={goal === goalOption.id ? 8 : 3}
                sx={{
                  height: '100%',
                  border: goal === goalOption.id ? `3px solid ${goalOption.color}` : '2px solid #E0E0E0',
                  background: goal === goalOption.id 
                    ? `linear-gradient(135deg, ${goalOption.color}22, #FFFFFF)`
                    : 'white',
                  borderRadius: 2,
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: `0 8px 16px ${goalOption.color}30`,
                    border: `2px solid ${goalOption.color}`
                  }
                }}
              >
                <CardActionArea onClick={() => handleGoalSelect(goalOption.id)} sx={{ height: '100%' }}>
                  <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
                    {/* Header */}
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar
                        sx={{
                          backgroundColor: goalOption.color,
                          width: 56,
                          height: 56,
                          mr: 2
                        }}
                      >
                        {goalOption.icon}
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6" sx={{ color: '#01579B' }} gutterBottom>
                          {goalOption.title}
                        </Typography>
                        <Chip 
                          label={goalOption.subtitle}
                          size="small"
                          sx={{ 
                            backgroundColor: `${goalOption.color}14`,
                            color: goalOption.color,
                            fontWeight: 600
                          }}
                        />
                      </Box>
                      {goal === goalOption.id && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 200 }}
                        >
                          <Avatar sx={{ backgroundColor: goalOption.color, width: 32, height: 32 }} aria-label={`Selected ${goalOption.title}`}>
                            ✓
                          </Avatar>
                        </motion.div>
                      )}
                    </Box>

                    {/* Description */}
                    <Typography variant="body2" sx={{ mb: 3, flexGrow: 1, color: '#455A64' }}>
                      {goalOption.description}
                    </Typography>

                    {/* Benefits */}
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="subtitle2" sx={{ color: '#0D47A1' }} gutterBottom>
                        Key Benefits:
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {goalOption.benefits.map((benefit, idx) => (
                          <Typography key={idx} variant="body2" sx={{ display: 'flex', alignItems: 'center', color: '#455A64' }}>
                            <WaterDrop sx={{ fontSize: '1rem', mr: 1, color: goalOption.color }} />
                            {benefit}
                          </Typography>
                        ))}
                      </Box>
                    </Box>

                    {/* Best For */}
                    <Alert 
                      severity="info" 
                      sx={{ 
                        backgroundColor: `${goalOption.color}12`,
                        border: `1px solid ${goalOption.color}33`,
                        color: '#0D47A1'
                      }}
                    >
                      <Typography variant="body2">
                        <strong>Best for:</strong> {goalOption.bestFor}
                      </Typography>
                    </Alert>

                    {/* AR Demo Info */}
                    <Box sx={{ 
                      mt: 2, 
                      p: 2, 
                      background: 'linear-gradient(135deg, #F5FAFF 0%, #EAF4FF 100%)', 
                      borderRadius: 2,
                      border: `2px solid ${goalOption.color}`
                    }}>
                      <Typography variant="body2" align="center" sx={{ color: '#01579B' }}>
                        <WaterDrop sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle', color: '#0288D1' }} />
                        <strong>AR Demo:</strong> {goalOption.arDemo}
                      </Typography>
                    </Box>
                  </CardContent>
                </CardActionArea>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Comparison Table */}
      {goal && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Card elevation={3} sx={{ mt: 4, background: 'linear-gradient(135deg, #F5FAFF 0%, #EAF4FF 100%)', borderRadius: 2, border: '2px solid #00ACC1' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                <WaterDrop sx={{ fontSize: 24, color: '#0D47A1', mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#0D47A1' }}>
                  Quick Comparison
                </Typography>
              </Box>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="subtitle2" sx={{ color: '#455A64' }}>Space Required</Typography>
                    <Typography variant="h6" sx={{ color: '#01579B' }}>
                      {goal === 'storage' ? 'Rooftop Only' : 'Ground Space'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="subtitle2" sx={{ color: '#455A64' }}>Water Access</Typography>
                    <Typography variant="h6" sx={{ color: '#01579B' }}>
                      {goal === 'storage' ? 'Immediate' : 'Long-term'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="subtitle2" sx={{ color: '#455A64' }}>Community Impact</Typography>
                    <Typography variant="h6" sx={{ color: '#01579B' }}>
                      {goal === 'storage' ? 'Individual' : 'Community-wide'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
        <Button
          variant="outlined"
          onClick={onBack}
          startIcon={<ArrowBack />}
          size="large"
          sx={{
            borderColor: '#0288D1',
            color: '#0288D1',
            '&:hover': {
              borderColor: '#01579B',
              backgroundColor: 'rgba(2, 136, 209, 0.1)'
            }
          }}
        >
          Back to Location
        </Button>
        
        <Button
          variant="contained"
          onClick={handleSubmit}
          endIcon={<ArrowForward />}
          size="large"
          disabled={!goal}
          sx={{
            background: goal ? `linear-gradient(45deg, ${goals.find(g => g.id === goal)?.color}, ${goals.find(g => g.id === goal)?.color}80)` : undefined,
            px: 4,
            '&:hover': {
              background: goal ? `linear-gradient(45deg, ${goals.find(g => g.id === goal)?.color}, ${goals.find(g => g.id === goal)?.color})` : undefined,
            }
          }}
        >
          Continue to Property Details
        </Button>
      </Box>
    </Box>
  );
};

export default GoalSelection;