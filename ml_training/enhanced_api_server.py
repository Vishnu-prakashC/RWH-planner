from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import pandas as pd
import json
import os
from datetime import datetime
import traceback

# Import our enhanced prediction service
from enhanced_prediction_service import EnhancedPredictionService
try:
    # Optional fallback to existing simple service
    from simple_prediction_service import SimplePredictionService
    _SIMPLE_AVAILABLE = True
except Exception:
    SimplePredictionService = None  # type: ignore
    _SIMPLE_AVAILABLE = False

app = Flask(__name__)
CORS(app)

# Global prediction service
prediction_service = None
fallback_service = None

def initialize_service():
    """Initialize the enhanced prediction service"""
    global prediction_service, fallback_service
    try:
        prediction_service = EnhancedPredictionService()
        print("✅ Enhanced prediction service initialized successfully")
        # Initialize fallback too if available (to let user choose later)
        if _SIMPLE_AVAILABLE:
            try:
                fallback_service = SimplePredictionService()
                print("✅ Simple prediction service (fallback) initialized")
            except Exception as e:
                print(f"⚠️  Simple prediction service init failed: {e}")
        return True
    except Exception as e:
        print(f"❌ Failed to initialize prediction service: {e}")
        # Try fallback simple service
        if _SIMPLE_AVAILABLE:
            try:
                fallback_service = SimplePredictionService()
                print("✅ Using Simple prediction service as fallback")
                return True
            except Exception as e2:
                print(f"❌ Fallback simple service failed: {e2}")
        return False

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Enhanced RWH ML API',
        'version': '2.0.0',
        'models_loaded': prediction_service is not None or fallback_service is not None,
        'mode': 'enhanced' if prediction_service is not None else ('simple_fallback' if fallback_service is not None else 'unavailable'),
        'timestamp': datetime.now().isoformat()
    })

@app.route('/predict', methods=['POST'])
def predict():
    """Enhanced prediction endpoint"""
    try:
        if prediction_service is None and fallback_service is None:
            return jsonify({
                'error': 'Prediction service not initialized',
                'message': 'Please check server logs'
            }), 500

        # Get input data
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['roof_area', 'household_size', 'space_length', 'space_width']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                'error': 'Missing required fields',
                'missing': missing_fields,
                'required': required_fields
            }), 400

        # Extract parameters
        roof_area = float(data['roof_area'])
        household_size = int(data['household_size'])
        space_length = float(data['space_length'])
        space_width = float(data['space_width'])
        location = data.get('location', 'Erode')

        # Validate parameter ranges
        if roof_area <= 0 or roof_area > 1000:
            return jsonify({
                'error': 'Invalid roof area',
                'message': 'Roof area must be between 1 and 1000 square meters'
            }), 400

        if household_size <= 0 or household_size > 20:
            return jsonify({
                'error': 'Invalid household size',
                'message': 'Household size must be between 1 and 20 people'
            }), 400

        if space_length <= 0 or space_width <= 0:
            return jsonify({
                'error': 'Invalid space dimensions',
                'message': 'Space length and width must be positive'
            }), 400

        # Make prediction
        if prediction_service is not None:
            result = prediction_service.predict(
                roof_area=roof_area,
                household_size=household_size,
                space_length=space_length,
                space_width=space_width,
                location=location
            )
        else:
            # Fallback simple service (doesn't use space; we forward roof_area, household_size, location)
            simple_res = fallback_service.predict(roof_area=roof_area, household_size=household_size, location=location)  # type: ignore
            # Map to enhanced format
            result = {
                'feasibility': simple_res.get('feasibility'),
                'goal': 'recharge' if simple_res.get('recommended_structure') != 'storage_tank' else 'storage',
                'recommended_structure': simple_res.get('recommended_structure'),
                'recommendation_reason': 'Generated by simple fallback model',
                'dimensions': simple_res.get('dimensions'),
                'cost_estimation': simple_res.get('cost_estimation'),
                'water_harvesting': simple_res.get('water_harvesting'),
                'location_info': simple_res.get('location_info'),
                'space_analysis': {
                    'available_area': space_length * space_width,
                    'aspect_ratio': max(space_length, space_width) / min(space_length, space_width),
                    'space_utilization': None
                },
                'decision_logic': {
                    'goal_decision_factors': None,
                    'structure_decision_factors': None,
                    'consistency_check': 'UNKNOWN (fallback)'
                },
                'model_info': {
                    'models_used': ['simple_service'],
                    'prediction_method': 'fallback_simple',
                    'confidence': 'medium'
                }
            }

        # Add API metadata
        result['api_info'] = {
            'version': '2.0.0',
            'timestamp': datetime.now().isoformat(),
            'input_parameters': {
                'roof_area': roof_area,
                'household_size': household_size,
                'space_length': space_length,
                'space_width': space_width,
                'location': location
            }
        }

        return jsonify(result)

    except ValueError as e:
        return jsonify({
            'error': 'Invalid input data',
            'message': str(e)
        }), 400
    except Exception as e:
        print(f"Prediction error: {e}")
        traceback.print_exc()
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500

@app.route('/predict/batch', methods=['POST'])
def predict_batch():
    """Batch prediction endpoint"""
    try:
        if prediction_service is None and fallback_service is None:
            return jsonify({
                'error': 'Prediction service not initialized'
            }), 500

        data = request.get_json()
        
        if 'predictions' not in data:
            return jsonify({
                'error': 'Missing predictions array'
            }), 400

        predictions = data['predictions']
        if not isinstance(predictions, list):
            return jsonify({
                'error': 'Predictions must be an array'
            }), 400

        if len(predictions) > 100:
            return jsonify({
                'error': 'Too many predictions',
                'message': 'Maximum 100 predictions per batch'
            }), 400

        results = []
        errors = []

        for i, pred_data in enumerate(predictions):
            try:
                # Validate required fields
                required_fields = ['roof_area', 'household_size', 'space_length', 'space_width']
                missing_fields = [field for field in required_fields if field not in pred_data]
                
                if missing_fields:
                    errors.append({
                        'index': i,
                        'error': 'Missing required fields',
                        'missing': missing_fields
                    })
                    continue

                # Make prediction
                result = prediction_service.predict(
                    roof_area=float(pred_data['roof_area']),
                    household_size=int(pred_data['household_size']),
                    space_length=float(pred_data['space_length']),
                    space_width=float(pred_data['space_width']),
                    location=pred_data.get('location', 'Erode')
                )

                result['batch_index'] = i
                results.append(result)

            except Exception as e:
                errors.append({
                    'index': i,
                    'error': str(e)
                })

        return jsonify({
            'results': results,
            'errors': errors,
            'total_processed': len(predictions),
            'successful': len(results),
            'failed': len(errors),
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        return jsonify({
            'error': 'Batch prediction failed',
            'message': str(e)
        }), 500

@app.route('/models/info', methods=['GET'])
def models_info():
    """Get information about loaded models"""
    try:
        if prediction_service is None and fallback_service is None:
            return jsonify({
                'error': 'Prediction service not initialized'
            }), 500

        return jsonify({
            'models_loaded': len(prediction_service.models),
            'decision_trees_loaded': len(prediction_service.decision_trees),
            'available_models': list(prediction_service.models.keys()),
            'available_decision_trees': list(prediction_service.decision_trees.keys()),
            'feature_columns': prediction_service.metadata.get('feature_columns', []),
            'goals': prediction_service.metadata.get('goals', []),
            'structure_types': prediction_service.metadata.get('structure_types', []),
            'training_date': prediction_service.metadata.get('training_date', 'Unknown'),
            'training_samples': prediction_service.metadata.get('training_samples', 0)
        })

    except Exception as e:
        return jsonify({
            'error': 'Failed to get model info',
            'message': str(e)
        }), 500

@app.route('/test', methods=['GET'])
def test_endpoint():
    """Test endpoint with sample data"""
    try:
        if prediction_service is None and fallback_service is None:
            return jsonify({
                'error': 'Prediction service not initialized'
            }), 500

        # Test with sample data
        test_cases = [
            {
                'roof_area': 150,
                'household_size': 5,
                'space_length': 8,
                'space_width': 6,
                'location': 'Erode'
            },
            {
                'roof_area': 200,
                'household_size': 6,
                'space_length': 15,
                'space_width': 4,
                'location': 'Gobichettipalayam'
            }
        ]

        results = []
        for i, test_case in enumerate(test_cases):
            try:
                result = prediction_service.predict(**test_case)
                result['test_case'] = i + 1
                results.append(result)
            except Exception as e:
                results.append({
                    'test_case': i + 1,
                    'error': str(e)
                })

        return jsonify({
            'test_results': results,
            'total_tests': len(test_cases),
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        return jsonify({
            'error': 'Test failed',
            'message': str(e)
        }), 500

@app.route('/locations', methods=['GET'])
def get_locations():
    """Get available locations"""
    try:
        if prediction_service is None and fallback_service is None:
            return jsonify({
                'error': 'Prediction service not initialized'
            }), 500

        # Get available locations from the service
        if hasattr(prediction_service, 'soil_data') and prediction_service.soil_data is not None:
            locations = prediction_service.soil_data['Town'].unique().tolist()
        else:
            locations = ['Erode', 'Gobichettipalayam', 'Bhavani', 'Perundurai', 'Sathyamangalam']

        return jsonify({
            'locations': sorted(locations),
            'total': len(locations),
            'data_source': 'enhanced_prediction_service'
        })

    except Exception as e:
        return jsonify({
            'error': 'Failed to get locations',
            'message': str(e)
        }), 500

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        'error': 'Endpoint not found',
        'available_endpoints': [
            'GET /health',
            'POST /predict',
            'POST /predict/batch',
            'GET /models/info',
            'GET /test',
            'GET /locations'
        ]
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        'error': 'Internal server error',
        'message': 'Please check server logs for details'
    }), 500

if __name__ == '__main__':
    print("🚀 Starting Enhanced RWH ML API Server...")
    
    # Initialize the prediction service
    if initialize_service():
        print("✅ Service initialized successfully")
        print("📍 Health check: http://localhost:5001/health")
        print("🔮 Predictions: POST http://localhost:5001/predict")
        print("📊 Model info: GET http://localhost:5001/models/info")
        print("🧪 Test: GET http://localhost:5001/test")
        
        # Start the Flask app
        app.run(host='0.0.0.0', port=5001, debug=False)
    else:
        print("❌ Failed to initialize service. Exiting...")
        exit(1)
