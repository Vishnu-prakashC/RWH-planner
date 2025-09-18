## Tech Stack Overview

### Frontend
- React 18 (CRA)
- Material UI (MUI) for UI components
- Framer Motion for micro-animations
- Three.js via @react-three/fiber and @react-three/drei for 3D
- WebXR (browser) for AR session capability

Run
- cd frontend
- npm install
- npm start

Key components
- `src/components/ResultsDisplay.js`: Renders model/dataset-driven outputs
- `src/components/ARVisualization.js`: AR/3D dialog container
- `src/components/ThreeStructureViewer.js`: Three.js scene for tank/pit/trench/shaft

Data flow
- Frontend posts to backend `POST /api/assess` with location, roof, household, space, roofType
- Receives a JSON containing: goal, recommended_structure, dimensions, cost_estimation, water_harvesting, decision_logic, location_info

### Backend
- Node.js + Express
- Axios (calls ML API when available)
- MongoDB official driver
- Helmet, compression, morgan for prod-safe defaults

Run
- cd backend
- npm install
- npm run dev (or npm start)
- Initialize datasets once: POST `http://localhost:3001/api/init-mongodb`

Important files
- `backend/enhanced_server.js`: Main API (v2). ML + Mongo + BoM integration
- `backend/mongodb_integration.js`: Connects to MongoDB and loads rainfall/soil/groundwater/cost datasets
- `backend/bomDataset.js`: Construction components and BoM calculators
- `backend/costDataset.js`: Legacy cost utilities kept for reference
- `backend/locationData.js`: Processed Erode datasets (soil + groundwater)

API endpoints
- `GET /api/health`: status
- `POST /api/init-mongodb`: create collections + load default datasets
- `GET /api/locations`: list locations with soil/groundwater
- `GET /api/datasets/components`: construction components/units/costs
- `POST /api/assess`: core assessment (structure, dimensions, costs, water)

### ML Service (optional but used when available)
- Python 3, Flask
- Scikit-learn (trees/forests), Keras optional (graceful if unavailable)

Run
- cd ml_training
- python enhanced_api_server.py

Important files
- `ml_training/enhanced_prediction_service.py`: Loads models if present; else uses decision trees/fallback
- `ml_training/enhanced_ml_trainer.py`: Synthetic training (decision trees, RF, NN)
- `ml_training/test_enhanced_models.py`: Comprehensive tests

Environment (defaults)
- Backend: PORT=3001
- ML API: http://localhost:5001
- Mongo: MONGODB_URI=mongodb://localhost:27017, MONGODB_DB=rwh_planner

Build blocks
- Recommendation: ML + rule-based consistency (single final structure)
- Dimensions: dynamic from rainfall, soil, groundwater, space
- Costs: BoM + soil/space multipliers + overheads + maintenance
- 3D/AR: Three.js for accurate geometry; WebXR gate for AR


