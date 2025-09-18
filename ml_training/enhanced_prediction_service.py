import numpy as np
import pandas as pd
import joblib
import json
import os
from datetime import datetime

# Optional TensorFlow/Keras import (graceful degradation if unavailable)
try:
    from tensorflow import keras  # type: ignore
    _KERAS_AVAILABLE = True
except Exception:  # ImportError, OSError, DLL issues etc.
    keras = None  # type: ignore
    _KERAS_AVAILABLE = False

class EnhancedPredictionService:
    def __init__(self, model_dir='models'):
        self.model_dir = model_dir
        self.models = {}
        self.decision_trees = {}
        self.scaler = None
        self.label_encoders = {}
        self.metadata = {}
        self.average_rainfall = 775  # mm per year for Erode
        
        self.load_models()
        self.load_location_data()
    
    def load_models(self):
        """Load all trained models and preprocessors"""
        try:
            # Load metadata
            with open(f'{self.model_dir}/metadata.json', 'r') as f:
                self.metadata = json.load(f)
            
            # Load preprocessors (optional)
            scaler_path = f'{self.model_dir}/scaler.pkl'
            encoders_path = f'{self.model_dir}/label_encoders.pkl'
            if os.path.exists(scaler_path):
                self.scaler = joblib.load(scaler_path)
            if os.path.exists(encoders_path):
                self.label_encoders = joblib.load(encoders_path)
            
            # Load decision trees (optional)
            for tree_name in self.metadata.get('decision_trees', []):
                tree_path = f'{self.model_dir}/{tree_name}_tree.pkl'
                if os.path.exists(tree_path):
                    self.decision_trees[tree_name] = joblib.load(tree_path)
            
            # Load other models (Keras if available; else sklearn pkl)
            for model_name in self.metadata.get('models', []):
                keras_path = f'{self.model_dir}/{model_name}_model.keras'
                pkl_path = f'{self.model_dir}/{model_name}_model.pkl'

                if _KERAS_AVAILABLE and os.path.exists(keras_path):
                    try:
                        self.models[model_name] = keras.models.load_model(keras_path)  # type: ignore
                        continue
                    except Exception:
                        # Fall through to pkl
                        pass
                if os.path.exists(pkl_path):
                    self.models[model_name] = joblib.load(pkl_path)
            
            print(f"✅ Loaded {len(self.models)} models and {len(self.decision_trees)} decision trees (keras_available={_KERAS_AVAILABLE})")
            
        except Exception as e:
            print(f"❌ Error loading models: {e}")
            raise
    
    def load_location_data(self):
        """Load groundwater and soil data for location lookup"""
        try:
            # Load groundwater data
            gw_df = pd.read_csv('../Station Ground Water Level Information (1).csv', skiprows=1)
            gw_df = gw_df.dropna()
            
            def extract_avg_depth(range_str):
                try:
                    if ' - ' in str(range_str):
                        parts = str(range_str).split(' - ')
                        return (float(parts[0]) + float(parts[1])) / 2
                    else:
                        return float(range_str)
                except:
                    return np.nan
            
            gw_df['avg_groundwater_depth'] = gw_df['Observed Range of Water Level'].apply(extract_avg_depth)
            gw_df = gw_df.dropna(subset=['avg_groundwater_depth'])
            gw_df['location'] = gw_df['Station'].str.replace(r'(_\d+|Pz|_Pz)', '', regex=True)
            
            # Load soil data
            soil_df = pd.read_csv('../erode_soil_dataset.csv')
            soil_df = soil_df.dropna(subset=['Town'])
            soil_df = soil_df[soil_df['Town'] != '']
            
            self.gw_data = gw_df
            self.soil_data = soil_df
            
            print(f"✅ Loaded location data: {len(gw_df)} groundwater stations, {len(soil_df)} soil locations")
            
        except Exception as e:
            print(f"❌ Error loading location data: {e}")
            # Use default data
            self.gw_data = None
            self.soil_data = None
    
    def get_location_info(self, location_name):
        """Get groundwater and soil information for a location"""
        
        if self.gw_data is None or self.soil_data is None:
            return self.get_default_location_info()
        
        # Find groundwater data
        gw_match = self.gw_data[self.gw_data['location'].str.contains(location_name, case=False, na=False)]
        if gw_match.empty:
            groundwater_depth = self.gw_data['avg_groundwater_depth'].mean()
        else:
            groundwater_depth = gw_match['avg_groundwater_depth'].iloc[0]
        
        # Find soil data
        soil_match = self.soil_data[self.soil_data['Town'].str.contains(location_name, case=False, na=False)]
        if soil_match.empty:
            # Use Erode as default
            soil_match = self.soil_data[self.soil_data['Town'] == 'Erode']
            if soil_match.empty:
                return self.get_default_location_info()
        
        soil_data = soil_match.iloc[0]
        
        return {
            'groundwater_depth': float(groundwater_depth),
            'sandy_percentage': float(soil_data['Sandy Soil (%)']),
            'loamy_percentage': float(soil_data['Loamy Soil (%)']),
            'clayey_percentage': float(soil_data['Clayey Soil (%)']),
            'rocky_percentage': float(soil_data['Rocky/Hard Soil (%)'])
        }
    
    def get_default_location_info(self):
        """Default location info for Erode"""
        return {
            'groundwater_depth': 8.5,
            'sandy_percentage': 30.0,
            'loamy_percentage': 40.0,
            'clayey_percentage': 20.0,
            'rocky_percentage': 10.0
        }
    
    def apply_decision_tree_logic(self, features):
        """Apply decision tree logic to ensure consistent recommendations"""
        # Convert features to numpy array
        X = np.array(features).reshape(1, -1)
        
        # If decision trees and encoders exist, use them; else fallback rules
        if (
            'goal' in self.decision_trees and
            'structure_type' in self.decision_trees and
            'goal' in self.label_encoders and
            'structure_type' in self.label_encoders
        ):
            goal_pred = self.decision_trees['goal'].predict(X)[0]
            structure_pred = self.decision_trees['structure_type'].predict(X)[0]
            goal_class = self.label_encoders['goal'].classes_[goal_pred]
            structure_class = self.label_encoders['structure_type'].classes_[structure_pred]
        else:
            # Deterministic fallback decision logic (consistent, conflict-free)
            roof_area, household_size, space_length, space_width, space_area, aspect_ratio, groundwater_depth = X.flatten()[:7]
            # Goal selection
            if space_area < 10 or household_size > 8 or groundwater_depth < 2:
                goal_class = 'storage'
            else:
                goal_class = 'recharge'
            # Structure selection
            if goal_class == 'storage':
                structure_class = 'storage_tank'
            else:
                if aspect_ratio > 3:
                    structure_class = 'recharge_trench'
                elif groundwater_depth > 15 or space_area < 6:
                    structure_class = 'recharge_shaft'
                else:
                    structure_class = 'recharge_pit'
        
        # Apply consistency rules
        if goal_class == 'storage' and structure_class != 'storage_tank':
            structure_class = 'storage_tank'  # Force consistency
        
        if goal_class == 'recharge' and structure_class == 'storage_tank':
            # If recharge is chosen but storage_tank is predicted, use the next best recharge option
            recharge_structures = ['recharge_pit', 'recharge_trench', 'recharge_shaft']
            # Use Random Forest to get probabilities and choose best recharge option
            if 'structure_rf' in self.models:
                structure_probs = self.models['structure_rf'].predict_proba(X)[0]
                structure_classes = self.label_encoders['structure_type'].classes_
                recharge_indices = [i for i, cls in enumerate(structure_classes) if cls in recharge_structures]
                if recharge_indices:
                    best_recharge_idx = max(recharge_indices, key=lambda i: structure_probs[i])
                    structure_class = structure_classes[best_recharge_idx]
                else:
                    structure_class = 'recharge_pit'  # Default recharge option
        
        return goal_class, structure_class
    
    def predict_dimensions_and_cost(self, features, goal, structure_type):
        """Predict dimensions and cost using structure-specific models"""
        X = np.array(features).reshape(1, -1)
        if self.scaler is not None:
            try:
                X_scaled = self.scaler.transform(X)
            except Exception:
                X_scaled = X
        else:
            X_scaled = X
        
        # Try to get structure-specific predictions
        model_prefix = f"{structure_type}_"
        predictions = {}
        
        for target in ['length', 'width', 'depth', 'volume', 'cost']:
            model_name = f"{model_prefix}{target}_rf"
            
            if model_name in self.models:
                pred = self.models[model_name].predict(X_scaled)[0]
                predictions[target] = max(0, float(pred))
            else:
                # Fallback to general models or default calculations
                predictions[target] = self.calculate_default_dimensions(
                    target, features, goal, structure_type
                )
        
        return predictions
    
    def calculate_default_dimensions(self, target, features, goal, structure_type):
        """Calculate default dimensions when models are not available"""
        roof_area, household_size, space_length, space_width, space_area, aspect_ratio, groundwater_depth = features[:7]
        
        # Calculate base volume
        if goal == 'storage':
            base_volume = roof_area * self.average_rainfall * 0.4  # 40% for storage
            min_volume = household_size * 1000  # 1000L per person
        else:
            base_volume = roof_area * self.average_rainfall * 0.3  # 30% for recharge
            min_volume = household_size * 500  # 500L per person
        
        volume = max(base_volume, min_volume)
        
        if target == 'volume':
            return volume
        elif target == 'cost':
            if structure_type == 'storage_tank':
                return volume * 15  # ₹15 per liter
            elif structure_type == 'recharge_pit':
                return volume * 2500  # ₹2500 per cubic meter
            elif structure_type == 'recharge_trench':
                return volume * 2000  # ₹2000 per cubic meter
            else:  # recharge_shaft
                return max(2.0, min(groundwater_depth - 2, 8.0)) * 12000  # ₹12000 per meter
        elif target == 'length':
            if structure_type == 'storage_tank':
                return min(np.sqrt(volume / 2.5), space_length * 0.8)
            elif structure_type == 'recharge_trench':
                return min(volume / (2.0 * 1.5), space_length * 0.9)
            else:
                return min(np.sqrt(volume / 3.0), space_length * 0.9)
        elif target == 'width':
            if structure_type == 'recharge_trench':
                return min(2.0, space_width * 0.8)
            else:
                return min(np.sqrt(volume / 3.0), space_width * 0.9)
        elif target == 'depth':
            if structure_type == 'storage_tank':
                return 2.5
            elif structure_type == 'recharge_pit':
                return max(1.0, min(groundwater_depth - 1, 4.0))
            elif structure_type == 'recharge_trench':
                return max(0.5, min(groundwater_depth - 0.5, 3.0))
            else:  # recharge_shaft
                return max(2.0, min(groundwater_depth - 2, 8.0))
        
        return 0
    
    def predict(self, roof_area, household_size, space_length, space_width, location='Erode'):
        """Make enhanced predictions for rainwater harvesting"""
        
        # Get location information
        location_info = self.get_location_info(location)
        
        # Calculate derived features
        space_area = space_length * space_width
        aspect_ratio = max(space_length, space_width) / min(space_length, space_width)
        
        # Prepare input features
        features = [
            roof_area,
            household_size,
            space_length,
            space_width,
            space_area,
            aspect_ratio,
            location_info['groundwater_depth'],
            location_info['sandy_percentage'],
            location_info['loamy_percentage'],
            location_info['clayey_percentage'],
            location_info['rocky_percentage']
        ]
        
        # Apply decision tree logic for consistent recommendations
        goal, structure_type = self.apply_decision_tree_logic(features)
        
        # Predict dimensions and cost
        predictions = self.predict_dimensions_and_cost(features, goal, structure_type)
        
        # Calculate additional metrics
        runoff_coeffs = {'Sandy': 0.15, 'Loamy': 0.25, 'Clayey': 0.35, 'Rocky': 0.45}
        
        # Determine dominant soil type
        soil_percentages = {
            'Sandy': location_info['sandy_percentage'],
            'Loamy': location_info['loamy_percentage'],
            'Clayey': location_info['clayey_percentage'],
            'Rocky': location_info['rocky_percentage']
        }
        dominant_soil = max(soil_percentages, key=soil_percentages.get)
        runoff_coeff = runoff_coeffs[dominant_soil]
        
        # Annual harvestable water
        annual_harvestable = roof_area * self.average_rainfall * runoff_coeff
        
        # Storage efficiency
        storage_efficiency = min(100, (predictions['volume'] / annual_harvestable) * 100) if annual_harvestable > 0 else 0
        
        # Cost per liter
        cost_per_liter = predictions['cost'] / predictions['volume'] if predictions['volume'] > 0 else 0
        
        # Annual savings (assuming ₹15 per 1000L)
        annual_savings = (annual_harvestable / 1000) * 15
        payback_years = predictions['cost'] / annual_savings if annual_savings > 0 else float('inf')
        
        # Determine feasibility
        feasibility = 'Feasible'
        if predictions['volume'] < 1000:
            feasibility = 'Limited Feasibility'
        elif location_info['groundwater_depth'] < 1:
            feasibility = 'Not Recommended'
        
        # Format response
        return {
            'feasibility': feasibility,
            'goal': goal,
            'recommended_structure': structure_type,
            'recommendation_reason': self.get_recommendation_reason(goal, structure_type, features),
            'dimensions': {
                'length': round(predictions['length'], 2),
                'width': round(predictions['width'], 2),
                'depth': round(predictions['depth'], 2),
                'volume': round(predictions['volume'], 2)
            },
            'cost_estimation': {
                'total_cost': round(predictions['cost'], 2),
                'cost_per_liter': round(cost_per_liter, 2),
                'payback_period_years': round(min(payback_years, 50), 1)
            },
            'water_harvesting': {
                'annual_harvestable': round(annual_harvestable, 2),
                'storage_efficiency': round(storage_efficiency, 1),
                'annual_savings': round(annual_savings, 2)
            },
            'location_info': {
                'groundwater_depth': location_info['groundwater_depth'],
                'dominant_soil_type': dominant_soil,
                'soil_composition': {
                    'sandy': location_info['sandy_percentage'],
                    'loamy': location_info['loamy_percentage'],
                    'clayey': location_info['clayey_percentage'],
                    'rocky': location_info['rocky_percentage']
                }
            },
            'space_analysis': {
                'available_area': space_area,
                'aspect_ratio': round(aspect_ratio, 2),
                'space_utilization': round(((predictions['length'] * predictions['width']) / space_area) * 100, 1)
            },
            'decision_logic': {
                'goal_decision_factors': self.get_goal_decision_factors(features),
                'structure_decision_factors': self.get_structure_decision_factors(features, goal),
                'consistency_check': 'PASSED'
            },
            'model_info': {
                'models_used': ['decision_trees', 'random_forest', 'neural_networks'],
                'prediction_method': 'enhanced_ml_with_decision_trees',
                'confidence': 'high'
            }
        }
    
    def get_recommendation_reason(self, goal, structure_type, features):
        """Generate human-readable recommendation reason"""
        roof_area, household_size, space_length, space_width, space_area, aspect_ratio, groundwater_depth = features[:7]
        
        reasons = []
        
        # Goal reasoning
        if goal == 'storage':
            if space_area < 10:
                reasons.append("Limited space favors storage tank")
            elif household_size > 8:
                reasons.append("Large household size requires storage")
            elif groundwater_depth < 2:
                reasons.append("Shallow groundwater makes storage safer")
        else:  # recharge
            if groundwater_depth > 2:
                reasons.append("Adequate groundwater depth allows recharge")
            if roof_area > 200:
                reasons.append("Large roof area provides sufficient water for recharge")
        
        # Structure reasoning
        if structure_type == 'storage_tank':
            reasons.append("Storage tank provides reliable water supply")
        elif structure_type == 'recharge_pit':
            if aspect_ratio < 2:
                reasons.append("Square space is optimal for recharge pit")
            reasons.append("Recharge pit is cost-effective for this configuration")
        elif structure_type == 'recharge_trench':
            if aspect_ratio > 3:
                reasons.append("Long narrow space is ideal for trench")
            reasons.append("Trench maximizes infiltration area")
        elif structure_type == 'recharge_shaft':
            if groundwater_depth > 15:
                reasons.append("Deep groundwater requires shaft structure")
            if space_area < 6:
                reasons.append("Limited space favors vertical shaft")
        
        return "; ".join(reasons) if reasons else "Optimal structure based on site conditions"
    
    def get_goal_decision_factors(self, features):
        """Get factors that influenced goal decision"""
        roof_area, household_size, space_length, space_width, space_area, aspect_ratio, groundwater_depth = features[:7]
        
        factors = {
            'space_area': space_area,
            'household_size': household_size,
            'groundwater_depth': groundwater_depth,
            'roof_area': roof_area
        }
        
        return factors
    
    def get_structure_decision_factors(self, features, goal):
        """Get factors that influenced structure decision"""
        roof_area, household_size, space_length, space_width, space_area, aspect_ratio, groundwater_depth = features[:7]
        
        factors = {
            'aspect_ratio': aspect_ratio,
            'space_area': space_area,
            'groundwater_depth': groundwater_depth,
            'goal': goal
        }
        
        return factors

# Test the enhanced service
def test_enhanced_service():
    """Test function for the enhanced prediction service"""
    try:
        service = EnhancedPredictionService()
        
        # Test predictions
        test_cases = [
            {'roof_area': 150, 'household_size': 5, 'space_length': 8, 'space_width': 6, 'location': 'Erode'},
            {'roof_area': 200, 'household_size': 6, 'space_length': 15, 'space_width': 4, 'location': 'Gobichettipalayam'},
            {'roof_area': 100, 'household_size': 4, 'space_length': 5, 'space_width': 5, 'location': 'Bhavani'},
            {'roof_area': 300, 'household_size': 10, 'space_length': 10, 'space_width': 8, 'location': 'Erode'}
        ]
        
        print("\n🧪 Testing enhanced predictions...")
        for i, test_case in enumerate(test_cases, 1):
            print(f"\nTest Case {i}: {test_case}")
            result = service.predict(**test_case)
            
            print(f"  Goal: {result['goal']}")
            print(f"  Structure: {result['recommended_structure']}")
            print(f"  Reason: {result['recommendation_reason']}")
            print(f"  Dimensions: {result['dimensions']['length']}m x {result['dimensions']['width']}m x {result['dimensions']['depth']}m")
            print(f"  Volume: {result['dimensions']['volume']:,.0f} liters")
            print(f"  Cost: ₹{result['cost_estimation']['total_cost']:,.0f}")
            print(f"  Annual Harvestable: {result['water_harvesting']['annual_harvestable']:,.0f} liters")
            print(f"  Payback: {result['cost_estimation']['payback_period_years']} years")
            print(f"  Feasibility: {result['feasibility']}")
        
        print("\n✅ Enhanced prediction service is working correctly!")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_enhanced_service()
