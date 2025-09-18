const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class MongoDBIntegration {
    constructor() {
        this.client = null;
        this.db = null;
        this.connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017';
        this.databaseName = process.env.MONGODB_DB || 'rwh_planner';
    }

    async connect() {
        try {
            this.client = new MongoClient(this.connectionString);
            await this.client.connect();
            this.db = this.client.db(this.databaseName);
            console.log('✅ Connected to MongoDB');
            return true;
        } catch (error) {
            console.error('❌ MongoDB connection failed:', error.message);
            return false;
        }
    }

    async disconnect() {
        if (this.client) {
            await this.client.close();
            console.log('📴 Disconnected from MongoDB');
        }
    }

    async initializeCollections() {
        if (!this.db) {
            throw new Error('Database not connected');
        }

        console.log('🔄 Initializing MongoDB collections...');

        // Create collections with validation schemas
        const collections = [
            {
                name: 'rainfall_data',
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['location', 'annual_rainfall', 'monthly_data'],
                        properties: {
                            location: { bsonType: 'string' },
                            annual_rainfall: { bsonType: 'number' },
                            monthly_data: {
                                bsonType: 'array',
                                items: {
                                    bsonType: 'object',
                                    required: ['month', 'rainfall'],
                                    properties: {
                                        month: { bsonType: 'string' },
                                        rainfall: { bsonType: 'number' }
                                    }
                                }
                            },
                            data_source: { bsonType: 'string' },
                            last_updated: { bsonType: 'date' }
                        }
                    }
                }
            },
            {
                name: 'soil_data',
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['location', 'soil_composition'],
                        properties: {
                            location: { bsonType: 'string' },
                            soil_composition: {
                                bsonType: 'object',
                                required: ['sandy', 'loamy', 'clayey', 'rocky'],
                                properties: {
                                    sandy: { bsonType: 'number', minimum: 0, maximum: 100 },
                                    loamy: { bsonType: 'number', minimum: 0, maximum: 100 },
                                    clayey: { bsonType: 'number', minimum: 0, maximum: 100 },
                                    rocky: { bsonType: 'number', minimum: 0, maximum: 100 }
                                }
                            },
                            dominant_soil_type: { bsonType: 'string' },
                            infiltration_rate: { bsonType: 'number' },
                            data_source: { bsonType: 'string' },
                            last_updated: { bsonType: 'date' }
                        }
                    }
                }
            },
            {
                name: 'groundwater_data',
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['location', 'depth_range'],
                        properties: {
                            location: { bsonType: 'string' },
                            depth_range: {
                                bsonType: 'object',
                                required: ['min', 'max', 'average'],
                                properties: {
                                    min: { bsonType: 'number' },
                                    max: { bsonType: 'number' },
                                    average: { bsonType: 'number' }
                                }
                            },
                            aquifer_type: { bsonType: 'string' },
                            water_quality: { bsonType: 'string' },
                            data_source: { bsonType: 'string' },
                            last_updated: { bsonType: 'date' }
                        }
                    }
                }
            },
            {
                name: 'cost_data',
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['component_type', 'material', 'cost_per_unit'],
                        properties: {
                            component_type: { bsonType: 'string' },
                            material: { bsonType: 'string' },
                            cost_per_unit: { bsonType: 'number' },
                            unit: { bsonType: 'string' },
                            capacity_range: {
                                bsonType: 'object',
                                properties: {
                                    min: { bsonType: 'number' },
                                    max: { bsonType: 'number' }
                                }
                            },
                            region: { bsonType: 'string' },
                            last_updated: { bsonType: 'date' }
                        }
                    }
                }
            },
            {
                name: 'ml_predictions',
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['input_features', 'predictions', 'timestamp'],
                        properties: {
                            input_features: {
                                bsonType: 'object',
                                required: ['roof_area', 'household_size', 'space_length', 'space_width', 'location'],
                                properties: {
                                    roof_area: { bsonType: 'number' },
                                    household_size: { bsonType: 'number' },
                                    space_length: { bsonType: 'number' },
                                    space_width: { bsonType: 'number' },
                                    location: { bsonType: 'string' }
                                }
                            },
                            predictions: {
                                bsonType: 'object',
                                required: ['goal', 'structure_type', 'dimensions', 'cost'],
                                properties: {
                                    goal: { bsonType: 'string' },
                                    structure_type: { bsonType: 'string' },
                                    dimensions: {
                                        bsonType: 'object',
                                        required: ['length', 'width', 'depth', 'volume'],
                                        properties: {
                                            length: { bsonType: 'number' },
                                            width: { bsonType: 'number' },
                                            depth: { bsonType: 'number' },
                                            volume: { bsonType: 'number' }
                                        }
                                    },
                                    cost: { bsonType: 'number' }
                                }
                            },
                            model_version: { bsonType: 'string' },
                            confidence_score: { bsonType: 'number' },
                            timestamp: { bsonType: 'date' }
                        }
                    }
                }
            }
        ];

        for (const collection of collections) {
            try {
                // Drop existing collection if it exists
                await this.db.collection(collection.name).drop().catch(() => {});
                
                // Create collection with validator
                await this.db.createCollection(collection.name, {
                    validator: collection.validator
                });
                
                console.log(`✅ Created collection: ${collection.name}`);
            } catch (error) {
                console.error(`❌ Error creating collection ${collection.name}:`, error.message);
            }
        }
    }

    async loadDefaultDatasets() {
        if (!this.db) {
            throw new Error('Database not connected');
        }

        console.log('📊 Loading default datasets...');

        // Load rainfall data
        await this.loadRainfallData();
        
        // Load soil data
        await this.loadSoilData();
        
        // Load groundwater data
        await this.loadGroundwaterData();
        
        // Load cost data
        await this.loadCostData();

        console.log('✅ Default datasets loaded successfully');
    }

    async loadRainfallData() {
        const rainfallData = [
            {
                location: 'Erode',
                annual_rainfall: 775,
                monthly_data: [
                    { month: 'January', rainfall: 8 },
                    { month: 'February', rainfall: 12 },
                    { month: 'March', rainfall: 18 },
                    { month: 'April', rainfall: 45 },
                    { month: 'May', rainfall: 65 },
                    { month: 'June', rainfall: 45 },
                    { month: 'July', rainfall: 35 },
                    { month: 'August', rainfall: 55 },
                    { month: 'September', rainfall: 85 },
                    { month: 'October', rainfall: 180 },
                    { month: 'November', rainfall: 150 },
                    { month: 'December', rainfall: 75 }
                ],
                data_source: 'IMD_Historical_Data',
                last_updated: new Date()
            },
            {
                location: 'Gobichettipalayam',
                annual_rainfall: 820,
                monthly_data: [
                    { month: 'January', rainfall: 10 },
                    { month: 'February', rainfall: 15 },
                    { month: 'March', rainfall: 20 },
                    { month: 'April', rainfall: 50 },
                    { month: 'May', rainfall: 70 },
                    { month: 'June', rainfall: 50 },
                    { month: 'July', rainfall: 40 },
                    { month: 'August', rainfall: 60 },
                    { month: 'September', rainfall: 90 },
                    { month: 'October', rainfall: 190 },
                    { month: 'November', rainfall: 160 },
                    { month: 'December', rainfall: 80 }
                ],
                data_source: 'IMD_Historical_Data',
                last_updated: new Date()
            },
            {
                location: 'Bhavani',
                annual_rainfall: 750,
                monthly_data: [
                    { month: 'January', rainfall: 7 },
                    { month: 'February', rainfall: 10 },
                    { month: 'March', rainfall: 15 },
                    { month: 'April', rainfall: 40 },
                    { month: 'May', rainfall: 60 },
                    { month: 'June', rainfall: 40 },
                    { month: 'July', rainfall: 30 },
                    { month: 'August', rainfall: 50 },
                    { month: 'September', rainfall: 80 },
                    { month: 'October', rainfall: 170 },
                    { month: 'November', rainfall: 140 },
                    { month: 'December', rainfall: 70 }
                ],
                data_source: 'IMD_Historical_Data',
                last_updated: new Date()
            }
        ];

        const collection = this.db.collection('rainfall_data');
        await collection.insertMany(rainfallData);
        console.log(`✅ Loaded ${rainfallData.length} rainfall records`);
    }

    async loadSoilData() {
        // Read from CSV file
        const csvPath = path.join(__dirname, '../erode_soil_dataset.csv');
        const csvContent = fs.readFileSync(csvPath, 'utf8');
        const lines = csvContent.split('\n').filter(line => line.trim());
        
        const soilData = [];
        
        for (let i = 1; i < lines.length; i++) { // Skip header
            const columns = lines[i].split(',');
            if (columns.length >= 5) {
                const town = columns[0].trim();
                const sandy = parseFloat(columns[1]) || 0;
                const loamy = parseFloat(columns[2]) || 0;
                const clayey = parseFloat(columns[3]) || 0;
                const rocky = parseFloat(columns[4]) || 0;
                
                // Determine dominant soil type
                const soilTypes = { sandy, loamy, clayey, rocky };
                const dominantSoilType = Object.keys(soilTypes).reduce((a, b) => 
                    soilTypes[a] > soilTypes[b] ? a : b
                );
                
                // Calculate infiltration rate based on soil composition
                const infiltrationRate = (sandy * 0.8 + loamy * 0.6 + clayey * 0.2 + rocky * 0.4) / 100;
                
                soilData.push({
                    location: town,
                    soil_composition: {
                        sandy: sandy,
                        loamy: loamy,
                        clayey: clayey,
                        rocky: rocky
                    },
                    dominant_soil_type: dominantSoilType,
                    infiltration_rate: infiltrationRate,
                    data_source: 'Erode_Soil_Dataset_CSV',
                    last_updated: new Date()
                });
            }
        }

        const collection = this.db.collection('soil_data');
        await collection.insertMany(soilData);
        console.log(`✅ Loaded ${soilData.length} soil records`);
    }

    async loadGroundwaterData() {
        // Read from CSV file
        const csvPath = path.join(__dirname, '../Station Ground Water Level Information (1).csv');
        const csvContent = fs.readFileSync(csvPath, 'utf8');
        const lines = csvContent.split('\n').filter(line => line.trim());
        
        const groundwaterData = [];
        
        for (let i = 2; i < lines.length; i++) { // Skip header rows
            const columns = lines[i].split(',');
            if (columns.length >= 3) {
                const station = columns[0].trim();
                const rangeStr = columns[2].trim();
                
                // Extract depth range
                let minDepth, maxDepth, averageDepth;
                if (rangeStr.includes(' - ')) {
                    const parts = rangeStr.split(' - ');
                    minDepth = parseFloat(parts[0]);
                    maxDepth = parseFloat(parts[1]);
                    averageDepth = (minDepth + maxDepth) / 2;
                } else {
                    minDepth = maxDepth = averageDepth = parseFloat(rangeStr);
                }
                
                if (!isNaN(averageDepth)) {
                    // Clean station name
                    const location = station.replace(/(_\d+|Pz|_Pz)/g, '');
                    
                    groundwaterData.push({
                        location: location,
                        depth_range: {
                            min: minDepth,
                            max: maxDepth,
                            average: averageDepth
                        },
                        aquifer_type: 'Mixed',
                        water_quality: 'Good',
                        data_source: 'Groundwater_Station_Data_CSV',
                        last_updated: new Date()
                    });
                }
            }
        }

        const collection = this.db.collection('groundwater_data');
        await collection.insertMany(groundwaterData);
        console.log(`✅ Loaded ${groundwaterData.length} groundwater records`);
    }

    async loadCostData() {
        const costData = [
            // Storage Tanks
            { component_type: 'storage_tank', material: 'plastic', cost_per_unit: 12, unit: 'liter', capacity_range: { min: 500, max: 2000 }, region: 'TamilNadu' },
            { component_type: 'storage_tank', material: 'plastic', cost_per_unit: 10, unit: 'liter', capacity_range: { min: 2000, max: 10000 }, region: 'TamilNadu' },
            { component_type: 'storage_tank', material: 'plastic', cost_per_unit: 8, unit: 'liter', capacity_range: { min: 10000, max: 50000 }, region: 'TamilNadu' },
            { component_type: 'storage_tank', material: 'cement', cost_per_unit: 15, unit: 'liter', capacity_range: { min: 1000, max: 5000 }, region: 'TamilNadu' },
            { component_type: 'storage_tank', material: 'cement', cost_per_unit: 12, unit: 'liter', capacity_range: { min: 5000, max: 20000 }, region: 'TamilNadu' },
            { component_type: 'storage_tank', material: 'cement', cost_per_unit: 10, unit: 'liter', capacity_range: { min: 20000, max: 100000 }, region: 'TamilNadu' },
            
            // Recharge Structures
            { component_type: 'recharge_pit', material: 'concrete', cost_per_unit: 2500, unit: 'cubic_meter', capacity_range: { min: 1, max: 3 }, region: 'TamilNadu' },
            { component_type: 'recharge_pit', material: 'concrete', cost_per_unit: 3000, unit: 'cubic_meter', capacity_range: { min: 3, max: 6 }, region: 'TamilNadu' },
            { component_type: 'recharge_pit', material: 'concrete', cost_per_unit: 3500, unit: 'cubic_meter', capacity_range: { min: 6, max: 12 }, region: 'TamilNadu' },
            { component_type: 'recharge_trench', material: 'concrete', cost_per_unit: 2000, unit: 'cubic_meter', capacity_range: { min: 0.5, max: 1.5 }, region: 'TamilNadu' },
            { component_type: 'recharge_trench', material: 'concrete', cost_per_unit: 2500, unit: 'cubic_meter', capacity_range: { min: 1.5, max: 3 }, region: 'TamilNadu' },
            { component_type: 'recharge_trench', material: 'concrete', cost_per_unit: 3000, unit: 'cubic_meter', capacity_range: { min: 3, max: 5 }, region: 'TamilNadu' },
            { component_type: 'recharge_shaft', material: 'concrete', cost_per_unit: 8000, unit: 'meter', capacity_range: { min: 1, max: 2 }, region: 'TamilNadu' },
            { component_type: 'recharge_shaft', material: 'concrete', cost_per_unit: 12000, unit: 'meter', capacity_range: { min: 2, max: 3 }, region: 'TamilNadu' },
            { component_type: 'recharge_shaft', material: 'concrete', cost_per_unit: 18000, unit: 'meter', capacity_range: { min: 3, max: 5 }, region: 'TamilNadu' },
            
            // Labor Costs
            { component_type: 'labor', material: 'excavation', cost_per_unit: 800, unit: 'cubic_meter', region: 'TamilNadu' },
            { component_type: 'labor', material: 'masonry', cost_per_unit: 1200, unit: 'day', region: 'TamilNadu' },
            { component_type: 'labor', material: 'plumbing', cost_per_unit: 1000, unit: 'day', region: 'TamilNadu' },
            { component_type: 'labor', material: 'electrical', cost_per_unit: 1500, unit: 'day', region: 'TamilNadu' },
            { component_type: 'labor', material: 'supervision', cost_per_unit: 2000, unit: 'day', region: 'TamilNadu' }
        ];

        // Add last_updated to each record
        const costDataWithTimestamp = costData.map(item => ({
            ...item,
            last_updated: new Date()
        }));

        const collection = this.db.collection('cost_data');
        await collection.insertMany(costDataWithTimestamp);
        console.log(`✅ Loaded ${costDataWithTimestamp.length} cost records`);
    }

    // Query methods
    async getRainfallData(location) {
        const collection = this.db.collection('rainfall_data');
        return await collection.findOne({ location: { $regex: location, $options: 'i' } });
    }

    async getSoilData(location) {
        const collection = this.db.collection('soil_data');
        return await collection.findOne({ location: { $regex: location, $options: 'i' } });
    }

    async getGroundwaterData(location) {
        const collection = this.db.collection('groundwater_data');
        return await collection.findOne({ location: { $regex: location, $options: 'i' } });
    }

    async getCostData(componentType, material, capacity) {
        const collection = this.db.collection('cost_data');
        return await collection.findOne({
            component_type: componentType,
            material: material,
            'capacity_range.min': { $lte: capacity },
            'capacity_range.max': { $gte: capacity }
        });
    }

    async savePrediction(inputFeatures, predictions, modelVersion = '1.0', confidenceScore = 0.95) {
        const collection = this.db.collection('ml_predictions');
        const predictionRecord = {
            input_features: inputFeatures,
            predictions: predictions,
            model_version: modelVersion,
            confidence_score: confidenceScore,
            timestamp: new Date()
        };
        
        return await collection.insertOne(predictionRecord);
    }

    async getPredictionHistory(limit = 100) {
        const collection = this.db.collection('ml_predictions');
        return await collection.find({}).sort({ timestamp: -1 }).limit(limit).toArray();
    }

    async getLocationSummary(location) {
        const [rainfall, soil, groundwater] = await Promise.all([
            this.getRainfallData(location),
            this.getSoilData(location),
            this.getGroundwaterData(location)
        ]);

        return {
            location,
            rainfall: rainfall ? rainfall.annual_rainfall : null,
            soil_composition: soil ? soil.soil_composition : null,
            dominant_soil_type: soil ? soil.dominant_soil_type : null,
            groundwater_depth: groundwater ? groundwater.depth_range.average : null,
            data_availability: {
                rainfall: !!rainfall,
                soil: !!soil,
                groundwater: !!groundwater
            }
        };
    }
}

module.exports = MongoDBIntegration;
