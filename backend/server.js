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
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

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

// Space-aware structure recommendation logic
function recommendStructure(spaceLength, spaceWidth, groundwaterDepth, soilType, aquiferType) {
  const area = spaceLength * spaceWidth;
  const aspectRatio = Math.max(spaceLength, spaceWidth) / Math.min(spaceLength, spaceWidth);
  
  // Safety check - groundwater level
  if (groundwaterDepth < 2) {
    return {
      structure: 'not_recommended',
      reason: 'Groundwater too shallow - risk of contamination',
      feasibility: 'Not Recommended'
    };
  }
  
  // Space-based logic
  if (area < 4) {
    // Very limited space
    if (aquiferType === 'Hard Rock') {
      return {
        structure: 'recharge_shaft',
        reason: 'Deep shaft suitable for hard rock aquifer and limited space',
        feasibility: 'Limited Feasibility'
      };
    } else {
      return {
        structure: 'storage_tank',
        reason: 'Storage tank recommended for very limited space',
        feasibility: 'Limited Feasibility'
      };
    }
  } else if (aspectRatio > 3) {
    // Long and narrow space
    return {
      structure: 'recharge_trench',
      reason: 'Trench optimal for long narrow spaces',
      feasibility: 'Feasible'
    };
  } else {
    // Square/rectangular space
    if (soilType === 'Clayey' && area > 10) {
      return {
        structure: 'recharge_trench',
        reason: 'Trench preferred for clayey soil to maximize surface area',
        feasibility: 'Feasible'
      };
    } else {
      return {
        structure: 'recharge_pit',
        reason: 'Pit is most cost-effective for this space configuration',
        feasibility: 'Feasible'
      };
    }
  }
}

// Calculate optimized dimensions based on space and structure type
function calculateDimensions(structure, spaceLength, spaceWidth, volume, groundwaterDepth) {
  const maxDepth = Math.min(groundwaterDepth - 1, 4); // 1m above groundwater, max 4m
  
  switch (structure) {
    case 'recharge_pit':
      const pitDepth = Math.min(maxDepth, 3);
      const pitArea = Math.min(volume / pitDepth, spaceLength * spaceWidth * 0.8);
      const pitSide = Math.sqrt(pitArea);
      return {
        length: Math.min(pitSide, spaceLength * 0.9),
        width: Math.min(pitSide, spaceWidth * 0.9),
        depth: pitDepth,
        volume: pitArea * pitDepth
      };
      
    case 'recharge_trench':
      const trenchDepth = Math.min(maxDepth, 2.5);
      const trenchWidth = Math.min(1.5, spaceWidth * 0.8);
      const trenchLength = Math.min(volume / (trenchDepth * trenchWidth), spaceLength * 0.9);
      return {
        length: trenchLength,
        width: trenchWidth,
        depth: trenchDepth,
        volume: trenchLength * trenchWidth * trenchDepth
      };
      
    case 'recharge_shaft':
      const shaftDepth = Math.min(maxDepth, 6);
      const shaftArea = Math.min(volume / shaftDepth, 4); // Max 2m x 2m shaft
      const shaftSide = Math.sqrt(shaftArea);
      return {
        length: shaftSide,
        width: shaftSide,
        depth: shaftDepth,
        volume: shaftArea * shaftDepth
      };
      
    case 'storage_tank':
      const tankHeight = 2.5; // Standard tank height
      const tankArea = volume / tankHeight;
      const tankSide = Math.sqrt(tankArea);
      return {
        length: Math.min(tankSide, spaceLength * 0.7),
        width: Math.min(tankSide, spaceWidth * 0.7),
        depth: tankHeight,
        volume: tankArea * tankHeight
      };
      
    default:
      return {
        length: 0,
        width: 0,
        depth: 0,
        volume: 0
      };
  }
}

// Enhanced cost calculation with dataset and roof type efficiency
function calculateCost(structure, dimensions, soilType, spaceLength, spaceWidth, roofType, goal) {
  const volume = dimensions.volume;
  const depth = dimensions.depth;

  let costResult;

  if (goal === 'storage') {
    // Calculate storage system cost
    costResult = calculateStorageCost(volume, 'plastic');
  } else {
    // Calculate recharge structure cost
    const structureType = structure.includes('pit') ? 'pit' :
                         structure.includes('trench') ? 'trench' : 'shaft';
    costResult = calculateRechargeCost(volume, structureType, depth);
  }

  // Apply soil difficulty multipliers
  const soilMultipliers = {
    'Sandy': 1.0,
    'Loamy': 1.2,
    'Clayey': 1.5,
    'Rocky': 2.0,
    'Mixed': 1.3
  };

  // Space constraint multiplier
  const spaceArea = spaceLength * spaceWidth;
  const spaceMultiplier = spaceArea < 10 ? 1.3 : (spaceArea < 25 ? 1.1 : 1.0);

  const soilMultiplier = soilMultipliers[soilType] || 1.2;

  // Calculate final cost with multipliers
  const adjustedCost = costResult.cost * soilMultiplier * spaceMultiplier;

  // Calculate maintenance cost
  const systemType = goal === 'storage' ? 'storage' : 'recharge';
  const maintenanceCost = calculateMaintenanceCost(systemType, volume);

  return {
    total_cost: Math.round(adjustedCost),
    breakdown: {
      ...costResult.breakdown,
      soilAdjustment: Math.round(costResult.cost * (soilMultiplier - 1)),
      spaceAdjustment: Math.round(costResult.cost * (spaceMultiplier - 1)),
      annualMaintenance: Math.round(maintenanceCost)
    },
    description: costResult.description,
    paybackPeriod: calculatePaybackPeriod(adjustedCost, volume, roofType)
  };
}

// Calculate payback period based on water savings
function calculatePaybackPeriod(totalCost, volume, roofType) {
  // Average water cost in Tamil Nadu: ₹15 per 1000 liters
  const waterCostPerLiter = 0.015;

  // Apply roof efficiency
  const roofEfficiency = applyRoofEfficiency(volume, roofType);
  const effectiveVolume = roofEfficiency.adjustedWater;

  // Annual water savings (assuming 70% utilization)
  const annualSavings = effectiveVolume * 0.7 * waterCostPerLiter * 12; // 12 months

  if (annualSavings <= 0) return 999; // Invalid case

  return Math.round((totalCost / annualSavings) * 10) / 10; // Round to 1 decimal
}

// Calculate location factor based on soil type and groundwater depth
function calculateLocationFactor(soilType, groundwaterDepth) {
  // Base location factors for different soil types
  const soilFactors = {
    'Sandy': 0.85,    // Sandy soil has lower runoff coefficient
    'Loamy': 0.90,    // Loamy soil has moderate runoff
    'Clayey': 0.95,   // Clayey soil has higher runoff
    'Rocky': 0.80     // Rocky soil has lower runoff due to cracks
  };
  
  // Groundwater depth factors
  let depthFactor = 1.0;
  if (groundwaterDepth < 3) {
    depthFactor = 0.95; // Shallow groundwater reduces efficiency
  } else if (groundwaterDepth > 10) {
    depthFactor = 1.05; // Deep groundwater increases efficiency
  }
  
  const soilFactor = soilFactors[soilType] || 0.90;
  return Math.round((soilFactor * depthFactor) * 1000) / 1000; // Round to 3 decimal places
}

// Calculate dynamic structure dimensions based on rainfall, soil type, and groundwater depth
function calculateDynamicDimensions(annualHarvestable, soilType, groundwaterDepth, spaceLength, spaceWidth, goal) {
  // Base storage requirement (30% of annual harvestable)
  const baseStorage = annualHarvestable * 0.3;
  
  // Adjust storage based on soil type
  const soilAdjustments = {
    'Sandy': 1.2,    // Sandy soil needs more storage due to infiltration
    'Loamy': 1.0,    // Loamy soil is optimal
    'Clayey': 0.8,   // Clayey soil retains water better
    'Rocky': 1.1     // Rocky soil needs slightly more storage
  };
  
  const soilAdjustment = soilAdjustments[soilType] || 1.0;
  const adjustedStorage = baseStorage * soilAdjustment;
  
  // Adjust depth based on groundwater depth
  let depthMultiplier = 1.0;
  if (groundwaterDepth < 3) {
    depthMultiplier = 0.7; // Shallow groundwater limits depth
  } else if (groundwaterDepth > 10) {
    depthMultiplier = 1.3; // Deep groundwater allows deeper structures
  }
  
  // Calculate dimensions based on goal
  let length, width, depth;
  
  if (goal === 'storage') {
    // For storage, optimize for volume
    const aspectRatio = Math.max(spaceLength, spaceWidth) / Math.min(spaceLength, spaceWidth);
    if (aspectRatio > 2) {
      // Long narrow space - use trench-like structure
      length = Math.min(spaceLength * 0.9, Math.sqrt(adjustedStorage * 2));
      width = Math.min(spaceWidth * 0.9, adjustedStorage / (length * 2));
      depth = Math.min(3 * depthMultiplier, adjustedStorage / (length * width));
    } else {
      // Square space - use pit-like structure
      const sideLength = Math.min(Math.min(spaceLength, spaceWidth) * 0.9, Math.cbrt(adjustedStorage));
      length = sideLength;
      width = sideLength;
      depth = Math.min(3 * depthMultiplier, adjustedStorage / (length * width));
    }
  } else {
    // For recharge, optimize for infiltration
    const infiltrationArea = Math.min(spaceLength * spaceWidth * 0.8, adjustedStorage / 2);
    length = Math.sqrt(infiltrationArea);
    width = Math.sqrt(infiltrationArea);
    depth = Math.min(4 * depthMultiplier, adjustedStorage / (length * width));
  }
  
  // Ensure dimensions are within space constraints
  length = Math.min(length, spaceLength * 0.9);
  width = Math.min(width, spaceWidth * 0.9);
  depth = Math.max(1.0, Math.min(depth, 5.0)); // Minimum 1m, maximum 5m depth
  
  const volume = length * width * depth;
  
  return {
    length: Math.round(length * 100) / 100, // Round to 2 decimal places
    width: Math.round(width * 100) / 100,
    depth: Math.round(depth * 100) / 100,
    volume: Math.round(volume) // Exact liters
  };
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'RWH-Erode Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Get location data
app.get('/api/locations', (req, res) => {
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
    data_source: 'real_dataset'
  });
});

// Main assessment endpoint with space-aware logic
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
    if (!location || !roofArea || !householdSize || !roofType || !goal || !spaceLength || !spaceWidth) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['location', 'roofArea', 'householdSize', 'roofType', 'goal', 'spaceLength', 'spaceWidth']
      });
    }
    
    // Get location data using real datasets
    const locationData = getLocationData(location);
    
    if (locationData.isDefault) {
      console.log(`Using default data for location: ${location}`);
    }
    
    // Try to get ML prediction first
    let mlPrediction = null;
    try {
      const mlResponse = await axios.post('http://localhost:5001/predict', {
        roof_area: roofArea,
        household_size: householdSize,
        location: location,
        space_length: spaceLength,
        space_width: spaceWidth
      }, { timeout: 5000 });
      
      mlPrediction = mlResponse.data;
    } catch (mlError) {
      console.log('ML API not available, using fallback logic');
    }
    
    // If ML prediction available, use it; otherwise use our logic
    if (mlPrediction) {
      // Enhance ML prediction with space-aware logic
      const spaceRecommendation = recommendStructure(
        spaceLength,
        spaceWidth,
        locationData.groundwater_depth,
        locationData.soil_type,
        locationData.aquifer_type
      );
      
      res.json({
        ...mlPrediction,
        space_analysis: {
          available_area: spaceLength * spaceWidth,
          aspect_ratio: Math.max(spaceLength, spaceWidth) / Math.min(spaceLength, spaceWidth),
          space_recommendation: spaceRecommendation.structure,
          space_reason: spaceRecommendation.reason
        },
        enhanced_by: 'space_aware_logic'
      });
    } else {
      // Enhanced calculation with new formula
      const averageRainfall = 775; // mm for Erode
      const runoffCoefficient = 0.8;
      
      // NEW FORMULA: Annual Water = Length × Width × Rainfall × Efficiency × LocationFactor
      const roofLength = formData.roofLength || Math.sqrt(roofArea);
      const roofWidth = formData.roofWidth || Math.sqrt(roofArea);
      
      // Get roof efficiency based on roof type
      const roofEfficiencyData = costDataset.roofEfficiency[roofType] || costDataset.roofEfficiency.concrete;
      const roofEfficiency = roofEfficiencyData.factor;
      
      // Location factor based on soil type and groundwater depth
      const locationFactor = calculateLocationFactor(locationData.dominantSoilType, locationData.groundwater.average);
      
      // Calculate annual harvestable water using new formula
      const annualHarvestable = roofLength * roofWidth * averageRainfall * roofEfficiency * locationFactor;
      
      // Dynamic structure dimensions based on rainfall intensity, soil type, and groundwater depth
      const dynamicDimensions = calculateDynamicDimensions(
        annualHarvestable,
        locationData.dominantSoilType,
        locationData.groundwater.average,
        spaceLength,
        spaceWidth,
        goal
      );
      
      // Get structure recommendation
      const recommendation = recommendStructure(
        spaceLength,
        spaceWidth,
        locationData.groundwater.average,
        locationData.dominantSoilType,
        'Mixed' // Default aquifer type
      );
      
      // Use dynamic dimensions instead of fixed calculations
      const dimensions = {
        length: dynamicDimensions.length,
        width: dynamicDimensions.width,
        depth: dynamicDimensions.depth,
        volume: dynamicDimensions.volume
      };
      
      // Apply roof efficiency to harvestable water
      const roofEfficiencyResult = applyRoofEfficiency(annualHarvestable, roofType);

      // Calculate cost
      const costResult = calculateCost(
        recommendation.structure,
        dimensions,
        locationData.dominantSoilType,
        spaceLength,
        spaceWidth,
        roofType,
        goal
      );
      
      // Calculate metrics with roof efficiency
      const adjustedHarvestable = roofEfficiencyResult.adjustedWater;
      const storageEfficiency = (dimensions.volume / adjustedHarvestable) * 100;
      const costPerLiter = costResult.total_cost / dimensions.volume;
      
      // Calculate annual savings based on exact water collection
      const waterCostPerLiter = 0.015; // ₹15 per 1000 liters
      const annualSavings = adjustedHarvestable * waterCostPerLiter;
      
      res.json({
        feasibility: recommendation.feasibility,
        recommended_structure: recommendation.structure.replace('_', ' '),
        recommendation_reason: recommendation.reason,
        dimensions: {
          length: dimensions.length, // Already rounded to 2 decimal places
          width: dimensions.width,
          depth: dimensions.depth,
          volume: dimensions.volume // Exact liters
        },
        cost_estimation: {
          total_cost: Math.round(costResult.total_cost),
          cost_per_liter: Math.round(costPerLiter * 100) / 100,
          payback_period_years: Math.round(costResult.paybackPeriod * 10) / 10,
          breakdown: costResult.breakdown,
          description: costResult.description
        },
        water_harvesting: {
          annual_harvestable: Math.round(annualHarvestable), // Exact litres/year
          roof_adjusted_harvestable: Math.round(adjustedHarvestable), // Exact litres/year
          roof_efficiency: Math.round(roofEfficiency * 100) / 100, // Exact percentage
          roof_type: roofType,
          storage_efficiency: Math.round(storageEfficiency * 10) / 10,
          annual_savings: Math.round(annualSavings),
          location_factor: locationFactor,
          formula_used: "Annual Water = Length × Width × Rainfall × Efficiency × LocationFactor"
        },
        location_info: {
          groundwater_depth: locationData.groundwater.average,
          groundwater_range: `${locationData.groundwater.min} - ${locationData.groundwater.max}`,
          dominant_soil_type: locationData.dominantSoilType,
          soil_composition: locationData.soil,
          aquifer_type: 'Mixed',
          soil_adjustment_factor: {
            'Sandy': 1.2,
            'Loamy': 1.0,
            'Clayey': 0.8,
            'Rocky': 1.1
          }[locationData.dominantSoilType] || 1.0,
          location_name: locationData.locationName
        },
        space_analysis: {
          available_area: spaceLength * spaceWidth,
          aspect_ratio: Math.round((Math.max(spaceLength, spaceWidth) / Math.min(spaceLength, spaceWidth)) * 100) / 100,
          space_utilization: Math.round(((dimensions.length * dimensions.width) / (spaceLength * spaceWidth)) * 1000) / 10
        },
        calculation_details: {
          roof_length: roofLength,
          roof_width: roofWidth,
          rainfall_mm: averageRainfall,
          runoff_coefficient: runoffCoefficient,
          location_factor: locationFactor,
          soil_type: locationData.dominantSoilType,
          groundwater_depth: locationData.groundwater.average,
          soil_composition: locationData.soil,
          groundwater_range: `${locationData.groundwater.min} - ${locationData.groundwater.max}`
        },
        data_source: 'enhanced_backend_calculation'
      });
    }
    
  } catch (error) {
    console.error('Assessment error:', error);
    res.status(500).json({
      error: 'Internal server error',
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
      'GET /api/locations',
      'POST /api/assess'
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 RWH-Erode Backend API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🗺️  Locations: http://localhost:${PORT}/api/locations`);
  console.log(`🏠 Assessment: POST http://localhost:${PORT}/api/assess`);
});
