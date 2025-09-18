## Algorithms and Where They Are Used

### 1) Goal Selection: Storage vs Recharge
Location: `backend/enhanced_server.js` (EnhancedRWHRecommender.recommendStructure)

Inputs
- Space area (spaceLength × spaceWidth)
- Household size
- Groundwater depth (from MongoDB dataset or fallback)

Logic
- If space is very small or household very large or groundwater is shallow → storage
- Else → recharge
- If user explicitly selects `goal=storage` we enforce storage_tank

Outputs
- `goal` field in API response

### 2) Structure Type: Pit vs Trench vs Shaft (single final pick)
Location: `backend/enhanced_server.js`

Inputs
- Aspect ratio of available space
- Groundwater depth
- Dominant soil type

Logic
- If goal=storage → structure=storage_tank
- Else (recharge):
  - Long, narrow space → trench
  - Very deep/very small footprint → shaft
  - Clayey + larger area → trench
  - Else → pit

Outputs
- `recommended_structure`

### 3) Dimensions (length, width, depth, volume)
Location: `backend/enhanced_server.js` (calculateEnhancedDimensions)

Inputs
- Goal, structure type
- Roof area (rainfall-driven volume basis)
- Household size (minimum buffer)
- Groundwater depth (safety offset)
- Soil type factor
- Space constraints (max utilization)

Method
- Compute base volume from harvestable water (rainfall × roofArea) and goal share (30–40%), also min liters/person
- Apply soil factor (sandy needs more, clayey less)
- Respect groundwater safety (min 1m above water table)
- Fit within available space with utilization caps

Outputs
- `dimensions.{length,width,depth,volume}`

### 4) Water Harvesting and Efficiency
Location: `backend/server.js` (enhanced calculation path), also leveraged in v2 server

Formula
- Annual = roof_length × roof_width × rainfall_mm × roof_efficiency × location_factor
- location_factor derived from soil type + groundwater depth

Outputs
- `water_harvesting.annual_harvestable`
- `water_harvesting.storage_efficiency`
- `water_harvesting.roof_efficiency`
- `water_harvesting.annual_savings`

### 5) Bill of Materials (BoM) + Cost
Location: `backend/bomDataset.js`, `backend/enhanced_server.js` (calculateEnhancedCost)

Method
- Translate structure + dimensions to quantities:
  - excavation (m³), filter media (m³), geotextile (m²), pipes (m), slabs/covers, tank liters, labor days, supervision
- Multiply by unit costs (dataset) and soil/space multipliers
- Add overheads and contingency
- Add maintenance estimate per year

Outputs
- `cost_estimation.total_cost`
- Detailed breakdown (`bill_of_materials`, `subtotal`, `overheads`, `contingency`, `annualMaintenance`)

### 6) Consistency Rule
Location: `enhanced_server.js` and `ml_training/enhanced_prediction_service.py`

Rule
- Once goal determined, structure selection is constrained accordingly
- Only one final structure returned; no oscillation

### 7) ML Models (optional)
Locations: `ml_training/enhanced_ml_trainer.py`, `ml_training/enhanced_prediction_service.py`

Models
- DecisionTreeClassifier/RandomForestClassifier for goal + structure
- RandomForestRegressor for dimensions and cost per structure
- Neural nets optional (if TensorFlow available)

Usage
- Backend calls ML API first; if unavailable, uses enhanced rule-based logic


