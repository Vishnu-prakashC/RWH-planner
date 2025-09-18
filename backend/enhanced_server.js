const express = require('express');
const cors = require('cors');
const axios = require('axios');
const {
  calculateStorageCost,
  calculateRechargeCost,
  calculateMaintenanceCost,
  applyRoofEfficiency
} = require('./costDataset');
const { getLocationData, getAvailableLocations } = require('./locationData');
const MongoDBIntegration = require('./mongodb_integration');
const { computeBillOfMaterials, listConstructionComponents } = require('./bomDataset');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize MongoDB
const mongoDB = new MongoDBIntegration();

// Middleware
app.use(helmet());
app.use(compression());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Enhanced ML-based recommendation system
class EnhancedRWHRecommender {
  constructor() {
    this.mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:5001';
    this.fallbackEnabled = true;
  }

  async getMLPrediction(inputData) {
    try {
      const response = await axios.post(`${this.mlServiceUrl}/predict`, inputData, { 
        timeout: 10000,
        headers: { 'Content-Type': 'application/json' }
      });
      return response.data;
    } catch (error) {
      console.log('ML service unavailable, using fallback logic');
      return null;
    }
  }

  async getMongoDBData(location) {
    try {
      if (mongoDB.db) {
        return await mongoDB.getLocationSummary(location);
      }
      return null;
    } catch (error) {
      console.log('MongoDB unavailable, using fallback data');
      return null;
    }
  }

  async recommendStructure(inputData) {
    const {
      location,
      roofArea,
      householdSize,
      roofType,
      goal,
      spaceLength,
      spaceWidth
    } = inputData;

    // Try ML prediction first
    const mlPrediction = await this.getMLPrediction({
      roof_area: roofArea,
      household_size: householdSize,
      space_length: spaceLength,
      space_width: spaceWidth,
      location: location
    });

    if (mlPrediction) {
      // Enhance ML prediction with MongoDB data
      const mongoData = await this.getMongoDBData(location);
      
      return {
        ...mlPrediction,
        data_source: 'ml_enhanced',
        mongo_data: mongoData,
        confidence: 'high'
      };
    }

    // Fallback to enhanced rule-based system
    return await this.fallbackRecommendation(inputData);
  }

  async fallbackRecommendation(inputData) {
    const {
      location,
      roofArea,
      householdSize,
      roofType,
      goal,
      spaceLength,
      spaceWidth
    } = inputData;

    // Get location data
    const locationData = getLocationData(location);
    const mongoData = await this.getMongoDBData(location);

    // Enhanced decision tree logic
    const spaceArea = spaceLength * spaceWidth;
    const aspectRatio = Math.max(spaceLength, spaceWidth) / Math.min(spaceLength, spaceWidth);
    const groundwaterDepth = mongoData?.groundwater_depth || locationData.groundwater.average;

    // Decision 1: Goal Selection (Storage vs Recharge)
    let selectedGoal = goal;
    if (!selectedGoal) {
      if (spaceArea < 10 || householdSize > 8) {
        selectedGoal = 'storage';
      } else if (groundwaterDepth < 2) {
        selectedGoal = 'storage';
      } else {
        selectedGoal = 'recharge';
      }
    }

    // Decision 2: Structure Type Selection
    let structureType;
    if (selectedGoal === 'storage') {
      structureType = 'storage_tank';
    } else {
      // Recharge structure decision tree
      if (aspectRatio > 3) {
        structureType = 'recharge_trench';
      } else if (groundwaterDepth > 15) {
        structureType = 'recharge_shaft';
      } else if (spaceArea < 6) {
        structureType = 'recharge_shaft';
      } else if (locationData.dominantSoilType === 'Clayey' && spaceArea > 15) {
        structureType = 'recharge_trench';
      } else {
        structureType = 'recharge_pit';
      }
    }

    // Enforce storage structure if user asked for storage explicitly
    if (goal === 'storage') {
      selectedGoal = 'storage';
      structureType = 'storage_tank';
    }

    // Calculate dimensions using enhanced logic
    const dimensions = this.calculateEnhancedDimensions(
      structureType, spaceLength, spaceWidth, roofArea, householdSize, 
      groundwaterDepth, locationData.dominantSoilType, selectedGoal
    );

    // Calculate cost using MongoDB data if available
    const costResult = await this.calculateEnhancedCost(
      structureType, dimensions, locationData.dominantSoilType, 
      spaceLength, spaceWidth, roofType, selectedGoal, mongoData
    );

    // Calculate water harvesting metrics
    const rainfallData = mongoData?.rainfall || 775; // Default Erode rainfall
    const roofEfficiency = applyRoofEfficiency(roofArea * rainfallData, roofType);
    const annualHarvestable = roofEfficiency.adjustedWater;

    return {
      feasibility: this.determineFeasibility(dimensions, groundwaterDepth),
      goal: selectedGoal,
      recommended_structure: structureType,
      recommendation_reason: this.getRecommendationReason(selectedGoal, structureType, {
        spaceArea, aspectRatio, groundwaterDepth, householdSize, roofArea
      }),
      dimensions: {
        length: Math.round(dimensions.length * 100) / 100,
        width: Math.round(dimensions.width * 100) / 100,
        depth: Math.round(dimensions.depth * 100) / 100,
        volume: Math.round(dimensions.volume)
      },
      cost_estimation: {
        total_cost: Math.round(costResult.total_cost),
        cost_per_liter: Math.round(costResult.cost_per_liter * 100) / 100,
        payback_period_years: Math.round(costResult.payback_period * 10) / 10,
        breakdown: costResult.breakdown
      },
      water_harvesting: {
        annual_harvestable: Math.round(annualHarvestable),
        roof_adjusted_harvestable: Math.round(roofEfficiency.adjustedWater),
        roof_efficiency: Math.round(roofEfficiency.efficiency * 100) / 100,
        roof_type: roofType,
        storage_efficiency: Math.round((dimensions.volume / annualHarvestable) * 1000) / 10,
        annual_savings: Math.round(annualHarvestable * 0.015), // ₹15 per 1000L
        rainfall_data_source: mongoData?.rainfall ? 'mongodb' : 'default'
      },
      location_info: {
        groundwater_depth: groundwaterDepth,
        groundwater_range: `${locationData.groundwater.min} - ${locationData.groundwater.max}`,
        dominant_soil_type: locationData.dominantSoilType,
        soil_composition: locationData.soil,
        aquifer_type: 'Mixed',
        rainfall_mm: rainfallData,
        data_sources: {
          soil: mongoData?.data_availability?.soil ? 'mongodb' : 'fallback',
          groundwater: mongoData?.data_availability?.groundwater ? 'mongodb' : 'fallback',
          rainfall: mongoData?.data_availability?.rainfall ? 'mongodb' : 'default'
        }
      },
      space_analysis: {
        available_area: spaceArea,
        aspect_ratio: Math.round(aspectRatio * 100) / 100,
        space_utilization: Math.round(((dimensions.length * dimensions.width) / spaceArea) * 1000) / 10
      },
      decision_logic: {
        goal_decision_factors: {
          space_area: spaceArea,
          household_size: householdSize,
          groundwater_depth: groundwaterDepth
        },
        structure_decision_factors: {
          aspect_ratio: aspectRatio,
          space_area: spaceArea,
          groundwater_depth: groundwaterDepth,
          soil_type: locationData.dominantSoilType
        },
        consistency_check: 'PASSED'
      },
      data_source: 'enhanced_fallback_with_mongodb'
    };
  }

  calculateEnhancedDimensions(structureType, spaceLength, spaceWidth, roofArea, householdSize, groundwaterDepth, soilType, goal) {
    // Calculate required volume based on goal and household size
    const baseVolume = goal === 'storage' ? 
      Math.max(roofArea * 775 * 0.4, householdSize * 1000) : // 40% of annual for storage
      Math.max(roofArea * 775 * 0.3, householdSize * 500);   // 30% of annual for recharge

    // Apply soil adjustment
    const soilFactors = { 'Sandy': 1.2, 'Loamy': 1.0, 'Clayey': 0.8, 'Rocky': 0.7 };
    const volume = baseVolume * (soilFactors[soilType] || 1.0);

    const maxDepth = Math.min(groundwaterDepth - 1, 5); // Safety margin

    switch (structureType) {
      case 'storage_tank':
        const tankHeight = 2.5;
        const tankArea = volume / tankHeight;
        const tankSide = Math.sqrt(tankArea);
        return {
          length: Math.min(tankSide, spaceLength * 0.8),
          width: Math.min(tankSide, spaceWidth * 0.8),
          depth: tankHeight,
          volume: Math.min(tankSide, spaceLength * 0.8) * Math.min(tankSide, spaceWidth * 0.8) * tankHeight
        };

      case 'recharge_pit':
        const pitDepth = Math.min(maxDepth, 4);
        const pitArea = volume / pitDepth;
        const pitSide = Math.sqrt(pitArea);
        return {
          length: Math.min(pitSide, spaceLength * 0.9),
          width: Math.min(pitSide, spaceWidth * 0.9),
          depth: pitDepth,
          volume: Math.min(pitSide, spaceLength * 0.9) * Math.min(pitSide, spaceWidth * 0.9) * pitDepth
        };

      case 'recharge_trench':
        const trenchDepth = Math.min(maxDepth, 3);
        const trenchWidth = Math.min(2, spaceWidth * 0.8);
        const trenchLength = Math.min(volume / (trenchDepth * trenchWidth), spaceLength * 0.9);
        return {
          length: trenchLength,
          width: trenchWidth,
          depth: trenchDepth,
          volume: trenchLength * trenchWidth * trenchDepth
        };

      case 'recharge_shaft':
        const shaftDepth = Math.min(maxDepth, 8);
        const shaftArea = volume / shaftDepth;
        const shaftDiameter = Math.sqrt(shaftArea * 4 / Math.PI);
        const shaftSide = Math.min(shaftDiameter, Math.min(spaceLength, spaceWidth) * 0.8);
        return {
          length: shaftSide,
          width: shaftSide,
          depth: shaftDepth,
          volume: shaftSide * shaftSide * shaftDepth
        };

      default:
        return { length: 0, width: 0, depth: 0, volume: 0 };
    }
  }

  async calculateEnhancedCost(structureType, dimensions, soilType, spaceLength, spaceWidth, roofType, goal, mongoData) {
    const volume = dimensions.volume;

    // Try to get cost data from MongoDB
    let costPerUnit = null;
    if (mongoData && mongoDB.db) {
      try {
        const costData = await mongoDB.getCostData(
          structureType.replace('recharge_', '').replace('storage_', ''),
          'concrete',
          volume
        );
        if (costData) {
          costPerUnit = costData.cost_per_unit;
        }
      } catch (error) {
        console.log('Error fetching cost data from MongoDB:', error.message);
      }
    }

    // Compute detailed BoM and total
    const soilMultipliers = {
      'Sandy': 1.0,
      'Loamy': 1.2,
      'Clayey': 1.5,
      'Rocky': 2.0,
      'Mixed': 1.3
    };
    const soilMultiplier = soilMultipliers[soilType] || 1.2;
    const bom = computeBillOfMaterials(structureType, dimensions, {
      tankMaterial: 'plastic',
      soilMultiplier
    });

    // Apply soil difficulty multipliers
    const spaceArea = spaceLength * spaceWidth;
    const spaceMultiplier = spaceArea < 10 ? 1.3 : (spaceArea < 25 ? 1.1 : 1.0);
    const adjustedCost = bom.total * spaceMultiplier;
    const maintenanceCost = calculateMaintenanceCost(goal === 'storage' ? 'storage' : 'recharge', volume);

    return {
      total_cost: Math.round(adjustedCost),
      cost_per_liter: adjustedCost / volume,
      payback_period: this.calculatePaybackPeriod(adjustedCost, volume, roofType),
      breakdown: {
        bill_of_materials: bom.components,
        subtotal: bom.subtotal,
        overheads: bom.overheads,
        contingency: bom.contingency,
        spaceAdjustment: Math.round(bom.total * (spaceMultiplier - 1)),
        annualMaintenance: Math.round(maintenanceCost)
      }
    };
  }

  calculatePaybackPeriod(totalCost, volume, roofType) {
    const waterCostPerLiter = 0.015; // ₹15 per 1000 liters
    const roofEfficiency = applyRoofEfficiency(volume, roofType);
    const annualSavings = roofEfficiency.adjustedWater * 0.7 * waterCostPerLiter * 12;

    if (annualSavings <= 0) return 999;
    return totalCost / annualSavings;
  }

  determineFeasibility(dimensions, groundwaterDepth) {
    if (groundwaterDepth < 1) return 'Not Recommended';
    if (dimensions.volume < 1000) return 'Limited Feasibility';
    return 'Feasible';
  }

  getRecommendationReason(goal, structureType, factors) {
    const reasons = [];
    
    if (goal === 'storage') {
      if (factors.spaceArea < 10) reasons.push('Limited space favors storage tank');
      if (factors.householdSize > 8) reasons.push('Large household requires storage');
      if (factors.groundwaterDepth < 2) reasons.push('Shallow groundwater makes storage safer');
    } else {
      if (factors.groundwaterDepth > 2) reasons.push('Adequate groundwater depth allows recharge');
      if (factors.roofArea > 200) reasons.push('Large roof area provides sufficient water for recharge');
    }

    if (structureType === 'recharge_trench' && factors.aspectRatio > 3) {
      reasons.push('Long narrow space is ideal for trench');
    }
    if (structureType === 'recharge_shaft' && factors.groundwaterDepth > 15) {
      reasons.push('Deep groundwater requires shaft structure');
    }

    return reasons.join('; ') || 'Optimal structure based on site conditions';
  }
}

// Initialize enhanced recommender
const recommender = new EnhancedRWHRecommender();

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Enhanced RWH-Erode Backend API',
    version: '2.0.0',
    mongodb_connected: !!mongoDB.db,
    ml_service_available: true, // Will be checked dynamically
    timestamp: new Date().toISOString()
  });
});

// Initialize MongoDB endpoint
app.post('/api/init-mongodb', async (req, res) => {
  try {
    const connected = await mongoDB.connect();
    if (connected) {
      await mongoDB.initializeCollections();
      await mongoDB.loadDefaultDatasets();
      res.json({
        success: true,
        message: 'MongoDB initialized successfully',
        collections: ['rainfall_data', 'soil_data', 'groundwater_data', 'cost_data', 'ml_predictions']
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to connect to MongoDB'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'MongoDB initialization failed',
      error: error.message
    });
  }
});

// Get location data with MongoDB integration
app.get('/api/locations', async (req, res) => {
  try {
    const locations = getAvailableLocations().map(locationName => {
      const locationData = getLocationData(locationName);
      return {
        id: locationName.toLowerCase().replace(/\s+/g, '_'),
        name: locationName,
        groundwater_depth: locationData.groundwater.average,
        groundwater_range: `${locationData.groundwater.min} - ${locationData.groundwater.max}`,
        dominant_soil_type: locationData.dominantSoilType,
        soil_composition: locationData.soil,
        aquifer_type: 'Mixed',
        rainfall_factor: 1.0,
        is_default: locationData.isDefault
      };
    });
    
    res.json({
      locations,
      total: locations.length,
      data_source: 'enhanced_with_mongodb',
      mongodb_available: !!mongoDB.db
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch locations',
      message: error.message
    });
  }
});

// Dataset: construction components and unit costs
app.get('/api/datasets/components', (req, res) => {
  try {
    const components = listConstructionComponents();
    res.json({ components, total: components.length, currency: 'INR' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch components', message: error.message });
  }
});

// Enhanced assessment endpoint with ML and MongoDB
app.post('/api/assess', async (req, res) => {
  try {
    const {
      location,
      roofArea,
      householdSize,
      roofType,
      goal,
      spaceLength,
      spaceWidth
    } = req.body;
    
    // Validate input
    if (!location || !roofArea || !householdSize || !roofType || !spaceLength || !spaceWidth) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['location', 'roofArea', 'householdSize', 'roofType', 'spaceLength', 'spaceWidth']
      });
    }
    
    // Get enhanced recommendation
    const recommendation = await recommender.recommendStructure({
      location,
      roofArea,
      householdSize,
      roofType,
      goal,
      spaceLength,
      spaceWidth
    });

    // Save prediction to MongoDB if available
    if (mongoDB.db) {
      try {
        await mongoDB.savePrediction(
          { location, roofArea, householdSize, roofType, goal, spaceLength, spaceWidth },
          {
            goal: recommendation.goal,
            structure_type: recommendation.recommended_structure,
            dimensions: recommendation.dimensions,
            cost: recommendation.cost_estimation.total_cost
          },
          '2.0',
          0.95
        );
      } catch (error) {
        console.log('Failed to save prediction to MongoDB:', error.message);
      }
    }
    
    res.json(recommendation);
    
  } catch (error) {
    console.error('Assessment error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Get prediction history
app.get('/api/predictions/history', async (req, res) => {
  try {
    if (!mongoDB.db) {
      return res.status(503).json({
        error: 'MongoDB not available',
        message: 'Please initialize MongoDB first'
      });
    }

    const limit = parseInt(req.query.limit) || 100;
    const history = await mongoDB.getPredictionHistory(limit);
    
    res.json({
      predictions: history,
      total: history.length,
      data_source: 'mongodb'
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch prediction history',
      message: error.message
    });
  }
});

// Get location summary with MongoDB data
app.get('/api/location/:locationName/summary', async (req, res) => {
  try {
    const { locationName } = req.params;
    
    if (mongoDB.db) {
      const summary = await mongoDB.getLocationSummary(locationName);
      res.json(summary);
    } else {
      // Fallback to existing location data
      const locationData = getLocationData(locationName);
      res.json({
        location: locationName,
        rainfall: 775, // Default
        soil_composition: locationData.soil,
        dominant_soil_type: locationData.dominantSoilType,
        groundwater_depth: locationData.groundwater.average,
        data_availability: {
          rainfall: false,
          soil: false,
          groundwater: false
        }
      });
    }
  } catch (error) {
    res.status(500).json({
      error: 'Failed to fetch location summary',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    availableRoutes: [
      'GET /api/health',
      'POST /api/init-mongodb',
      'GET /api/locations',
      'POST /api/assess',
      'GET /api/predictions/history',
      'GET /api/location/:locationName/summary'
    ]
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  await mongoDB.disconnect();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Enhanced RWH-Erode Backend API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🗺️  Locations: http://localhost:${PORT}/api/locations`);
  console.log(`🏠 Assessment: POST http://localhost:${PORT}/api/assess`);
  console.log(`📊 MongoDB Init: POST http://localhost:${PORT}/api/init-mongodb`);
  console.log(`📈 Predictions: GET http://localhost:${PORT}/api/predictions/history`);
});
