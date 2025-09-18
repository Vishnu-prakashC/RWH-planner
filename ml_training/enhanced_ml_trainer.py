import pandas as pd
import numpy as np
import tensorflow as tf
from tensorflow import keras
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error, r2_score, classification_report, confusion_matrix
import joblib
import json
import os
from datetime import datetime

class EnhancedRWHTrainer:
    def __init__(self):
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.models = {}
        self.decision_trees = {}
        self.average_rainfall = 775  # mm per year for Erode
        self.training_data = None
        
    def load_and_process_data(self):
        """Load and process the real data"""
        print("Loading data...")
        
        # Load groundwater data
        gw_df = pd.read_csv('../Station Ground Water Level Information (1).csv', skiprows=1)
        gw_df = gw_df.dropna()
        
        # Extract average groundwater depth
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
        
        # Determine dominant soil type
        soil_columns = ['Sandy Soil (%)', 'Loamy Soil (%)', 'Clayey Soil (%)', 'Rocky/Hard Soil (%)']
        soil_df['dominant_soil_type'] = soil_df[soil_columns].idxmax(axis=1)
        soil_mapping = {
            'Sandy Soil (%)': 'Sandy',
            'Loamy Soil (%)': 'Loamy', 
            'Clayey Soil (%)': 'Clayey',
            'Rocky/Hard Soil (%)': 'Rocky'
        }
        soil_df['dominant_soil_type'] = soil_df['dominant_soil_type'].map(soil_mapping)
        
        print(f"Loaded {len(gw_df)} groundwater stations and {len(soil_df)} soil locations")
        return gw_df, soil_df
    
    def generate_enhanced_training_data(self, gw_df, soil_df, num_samples=2000):
        """Generate enhanced training data with proper decision logic"""
        print(f"Generating {num_samples} enhanced training samples...")
        
        training_data = []
        
        for _ in range(num_samples):
            # Random location from groundwater data
            gw_row = gw_df.sample(1).iloc[0]
            location = gw_row['location']
            gw_depth = gw_row['avg_groundwater_depth']
            
            # Find matching soil data or use Erode as default
            soil_match = soil_df[soil_df['Town'].str.contains(location, case=False, na=False)]
            if soil_match.empty:
                soil_match = soil_df[soil_df['Town'] == 'Erode']
            soil_data = soil_match.iloc[0]
            
            # Generate input features
            roof_area = np.random.uniform(50, 500)  # sq meters
            household_size = np.random.randint(2, 12)
            space_length = np.random.uniform(3, 20)  # meters
            space_width = np.random.uniform(3, 20)   # meters
            
            # Add variation to groundwater depth
            gw_depth_var = max(0.5, gw_depth + np.random.normal(0, 1))
            
            # Calculate runoff coefficient based on soil
            runoff_coeffs = {'Sandy': 0.15, 'Loamy': 0.25, 'Clayey': 0.35, 'Rocky': 0.45}
            runoff_coeff = runoff_coeffs.get(soil_data['dominant_soil_type'], 0.25)
            
            # Calculate harvestable water
            harvestable_water = roof_area * self.average_rainfall * runoff_coeff
            
            # DECISION TREE LOGIC FOR STRUCTURE TYPE
            space_area = space_length * space_width
            aspect_ratio = max(space_length, space_width) / min(space_length, space_width)
            
            # Decision 1: Storage vs Recharge (based on goal preference and space)
            if space_area < 10 or household_size > 8:
                goal = 'storage'  # Limited space or large household -> storage
            elif gw_depth_var < 2:
                goal = 'storage'  # Shallow groundwater -> storage
            elif harvestable_water > 50000:  # High water availability
                goal = 'recharge'  # High water -> recharge
            else:
                goal = np.random.choice(['storage', 'recharge'], p=[0.4, 0.6])  # Default preference
            
            # Decision 2: Structure Type (based on space, groundwater, and soil)
            if goal == 'storage':
                structure_type = 'storage_tank'
            else:
                # Recharge structure decision tree
                if aspect_ratio > 3:  # Long and narrow
                    structure_type = 'recharge_trench'
                elif gw_depth_var > 15:  # Deep groundwater
                    structure_type = 'recharge_shaft'
                elif space_area < 6:  # Very limited space
                    structure_type = 'recharge_shaft'
                elif soil_data['dominant_soil_type'] == 'Clayey' and space_area > 15:
                    structure_type = 'recharge_trench'  # Clayey soil benefits from trench
                else:
                    structure_type = 'recharge_pit'  # Default for recharge
            
            # Calculate storage volume based on goal
            if goal == 'storage':
                base_volume = harvestable_water * 0.4  # 40% of annual for storage
                min_volume = household_size * 1000  # 1000L per person minimum
                volume = max(base_volume, min_volume)
            else:
                base_volume = harvestable_water * 0.3  # 30% for recharge
                min_volume = household_size * 500  # 500L per person minimum
                volume = max(base_volume, min_volume)
            
            # Soil adjustment factors
            soil_factors = {'Sandy': 1.2, 'Loamy': 1.0, 'Clayey': 0.8, 'Rocky': 0.7}
            volume *= soil_factors.get(soil_data['dominant_soil_type'], 1.0)
            
            # Calculate dimensions based on structure type and space constraints
            if structure_type == 'storage_tank':
                # Storage tank dimensions
                height = 2.5  # Standard tank height
                area = volume / height
                length = width = min(np.sqrt(area), min(space_length, space_width) * 0.8)
                depth = height
            elif structure_type == 'recharge_pit':
                # Pit dimensions
                depth = max(1.0, min(gw_depth_var - 1, 4.0))
                area = volume / depth
                length = width = min(np.sqrt(area), min(space_length, space_width) * 0.9)
            elif structure_type == 'recharge_trench':
                # Trench dimensions
                depth = max(0.5, min(gw_depth_var - 0.5, 3.0))
                width = min(2.0, space_width * 0.8)
                length = min(volume / (depth * width), space_length * 0.9)
            else:  # recharge_shaft
                # Shaft dimensions
                depth = max(2.0, min(gw_depth_var - 2, 8.0))
                area = volume / depth
                diameter = min(np.sqrt(area * 4 / np.pi), min(space_length, space_width) * 0.8)
                length = width = diameter
            
            # Calculate cost based on structure type
            if structure_type == 'storage_tank':
                base_cost = volume * 15  # ₹15 per liter for storage
            elif structure_type == 'recharge_pit':
                base_cost = volume * 2500  # ₹2500 per cubic meter
            elif structure_type == 'recharge_trench':
                base_cost = volume * 2000  # ₹2000 per cubic meter
            else:  # recharge_shaft
                base_cost = depth * 12000  # ₹12000 per meter depth
            
            # Apply soil difficulty multipliers
            soil_multipliers = {'Sandy': 1.0, 'Loamy': 1.2, 'Clayey': 1.5, 'Rocky': 2.0}
            soil_multiplier = soil_multipliers.get(soil_data['dominant_soil_type'], 1.2)
            
            # Space constraint multiplier
            space_multiplier = 1.0
            if space_area < 10:
                space_multiplier = 1.3
            elif space_area < 25:
                space_multiplier = 1.1
            
            total_cost = base_cost * soil_multiplier * space_multiplier * 1.2  # 20% contingency
            
            training_data.append({
                'roof_area': roof_area,
                'household_size': household_size,
                'space_length': space_length,
                'space_width': space_width,
                'space_area': space_area,
                'aspect_ratio': aspect_ratio,
                'groundwater_depth': gw_depth_var,
                'sandy_percentage': soil_data['Sandy Soil (%)'],
                'loamy_percentage': soil_data['Loamy Soil (%)'],
                'clayey_percentage': soil_data['Clayey Soil (%)'],
                'rocky_percentage': soil_data['Rocky/Hard Soil (%)'],
                'harvestable_water': harvestable_water,
                'goal': goal,
                'structure_type': structure_type,
                'length': length,
                'width': width,
                'depth': depth,
                'volume': volume,
                'cost': total_cost,
                'location': location
            })
        
        return pd.DataFrame(training_data)
    
    def train_decision_trees(self, df):
        """Train decision tree models for interpretable decisions"""
        print("Training decision tree models...")
        
        # Features for decision trees
        feature_columns = [
            'roof_area', 'household_size', 'space_length', 'space_width', 
            'space_area', 'aspect_ratio', 'groundwater_depth',
            'sandy_percentage', 'loamy_percentage', 'clayey_percentage', 'rocky_percentage'
        ]
        
        X = df[feature_columns].values
        
        # Train goal classifier (Storage vs Recharge)
        print("Training goal classifier...")
        le_goal = LabelEncoder()
        y_goal = le_goal.fit_transform(df['goal'])
        self.label_encoders['goal'] = le_goal
        
        goal_tree = DecisionTreeClassifier(max_depth=6, min_samples_split=20, random_state=42)
        goal_tree.fit(X, y_goal)
        self.decision_trees['goal'] = goal_tree
        
        # Train structure type classifier
        print("Training structure type classifier...")
        le_structure = LabelEncoder()
        y_structure = le_structure.fit_transform(df['structure_type'])
        self.label_encoders['structure_type'] = le_structure
        
        structure_tree = DecisionTreeClassifier(max_depth=8, min_samples_split=20, random_state=42)
        structure_tree.fit(X, y_structure)
        self.decision_trees['structure_type'] = structure_tree
        
        # Train Random Forest models for better accuracy
        print("Training Random Forest models...")
        
        # Goal Random Forest
        goal_rf = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
        goal_rf.fit(X, y_goal)
        self.models['goal_rf'] = goal_rf
        
        # Structure Random Forest
        structure_rf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
        structure_rf.fit(X, y_structure)
        self.models['structure_rf'] = structure_rf
        
        # Evaluate models
        X_train, X_test, y_goal_train, y_goal_test = train_test_split(X, y_goal, test_size=0.2, random_state=42)
        _, _, y_struct_train, y_struct_test = train_test_split(X, y_structure, test_size=0.2, random_state=42)
        
        # Goal model evaluation
        goal_pred = goal_rf.predict(X_test)
        goal_accuracy = np.mean(goal_pred == y_goal_test)
        print(f"Goal classification accuracy: {goal_accuracy:.3f}")
        
        # Structure model evaluation
        struct_pred = structure_rf.predict(X_test)
        struct_accuracy = np.mean(struct_pred == y_struct_test)
        print(f"Structure classification accuracy: {struct_accuracy:.3f}")
        
        # Print feature importance
        print("\nGoal Classification Feature Importance:")
        for i, feature in enumerate(feature_columns):
            print(f"  {feature}: {goal_rf.feature_importances_[i]:.3f}")
        
        print("\nStructure Classification Feature Importance:")
        for i, feature in enumerate(feature_columns):
            print(f"  {feature}: {structure_rf.feature_importances_[i]:.3f}")
    
    def train_regression_models(self, df):
        """Train regression models for dimensions and cost"""
        print("Training regression models...")
        
        feature_columns = [
            'roof_area', 'household_size', 'space_length', 'space_width', 
            'space_area', 'aspect_ratio', 'groundwater_depth',
            'sandy_percentage', 'loamy_percentage', 'clayey_percentage', 'rocky_percentage'
        ]
        
        X = df[feature_columns].values
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train regression models for each structure type
        structure_types = df['structure_type'].unique()
        
        for structure_type in structure_types:
            print(f"Training models for {structure_type}...")
            
            # Filter data for this structure type
            structure_data = df[df['structure_type'] == structure_type]
            if len(structure_data) < 50:  # Skip if too few samples
                continue
                
            X_struct = structure_data[feature_columns].values
            X_struct_scaled = self.scaler.transform(X_struct)
            
            # Train models for dimensions and cost
            targets = ['length', 'width', 'depth', 'volume', 'cost']
            
            for target in targets:
                y_target = structure_data[target].values
                
                # Random Forest Regressor
                rf_model = RandomForestRegressor(n_estimators=100, max_depth=8, random_state=42)
                rf_model.fit(X_struct_scaled, y_target)
                
                model_name = f"{structure_type}_{target}_rf"
                self.models[model_name] = rf_model
                
                # Evaluate
                pred = rf_model.predict(X_struct_scaled)
                mae = mean_absolute_error(y_target, pred)
                r2 = r2_score(y_target, pred)
                print(f"  {target} - MAE: {mae:.2f}, R²: {r2:.3f}")
    
    def train_neural_networks(self, df):
        """Train neural networks for complex pattern recognition"""
        print("Training neural networks...")
        
        feature_columns = [
            'roof_area', 'household_size', 'space_length', 'space_width', 
            'space_area', 'aspect_ratio', 'groundwater_depth',
            'sandy_percentage', 'loamy_percentage', 'clayey_percentage', 'rocky_percentage'
        ]
        
        X = df[feature_columns].values
        X_scaled = self.scaler.fit_transform(X)
        
        # Encode targets
        le_goal = self.label_encoders['goal']
        le_structure = self.label_encoders['structure_type']
        
        y_goal = le_goal.transform(df['goal'])
        y_structure = le_structure.transform(df['structure_type'])
        
        # Split data
        X_train, X_test, y_goal_train, y_goal_test = train_test_split(
            X_scaled, y_goal, test_size=0.2, random_state=42
        )
        _, _, y_struct_train, y_struct_test = train_test_split(
            X_scaled, y_structure, test_size=0.2, random_state=42
        )
        
        # Train goal classifier neural network
        print("Training goal classifier neural network...")
        goal_nn = keras.Sequential([
            keras.layers.Dense(64, activation='relu', input_shape=(len(feature_columns),)),
            keras.layers.Dropout(0.3),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(2, activation='softmax')  # 2 goals: storage, recharge
        ])
        
        goal_nn.compile(optimizer='adam', loss='sparse_categorical_crossentropy', metrics=['accuracy'])
        goal_nn.fit(X_train, y_goal_train, epochs=100, batch_size=32, validation_split=0.2, verbose=0)
        
        # Evaluate
        goal_pred = goal_nn.predict(X_test, verbose=0)
        goal_accuracy = np.mean(np.argmax(goal_pred, axis=1) == y_goal_test)
        print(f"Goal NN accuracy: {goal_accuracy:.3f}")
        
        self.models['goal_nn'] = goal_nn
        
        # Train structure classifier neural network
        print("Training structure classifier neural network...")
        structure_nn = keras.Sequential([
            keras.layers.Dense(128, activation='relu', input_shape=(len(feature_columns),)),
            keras.layers.Dropout(0.3),
            keras.layers.Dense(64, activation='relu'),
            keras.layers.Dropout(0.2),
            keras.layers.Dense(32, activation='relu'),
            keras.layers.Dense(4, activation='softmax')  # 4 structure types
        ])
        
        structure_nn.compile(optimizer='adam', loss='sparse_categorical_crossentropy', metrics=['accuracy'])
        structure_nn.fit(X_train, y_struct_train, epochs=100, batch_size=32, validation_split=0.2, verbose=0)
        
        # Evaluate
        struct_pred = structure_nn.predict(X_test, verbose=0)
        struct_accuracy = np.mean(np.argmax(struct_pred, axis=1) == y_struct_test)
        print(f"Structure NN accuracy: {struct_accuracy:.3f}")
        
        self.models['structure_nn'] = structure_nn
    
    def save_models(self):
        """Save all models and preprocessors"""
        os.makedirs('models', exist_ok=True)
        
        # Save Keras models
        for name, model in self.models.items():
            if isinstance(model, keras.Model):
                model.save(f'models/{name}_model.keras')
            else:
                joblib.dump(model, f'models/{name}_model.pkl')
        
        # Save decision trees
        for name, tree in self.decision_trees.items():
            joblib.dump(tree, f'models/{name}_tree.pkl')
        
        # Save preprocessors
        joblib.dump(self.scaler, 'models/scaler.pkl')
        joblib.dump(self.label_encoders, 'models/label_encoders.pkl')
        
        # Save training data
        if self.training_data is not None:
            self.training_data.to_csv('models/training_data.csv', index=False)
        
        # Save metadata
        metadata = {
            'models': list(self.models.keys()),
            'decision_trees': list(self.decision_trees.keys()),
            'feature_columns': [
                'roof_area', 'household_size', 'space_length', 'space_width', 
                'space_area', 'aspect_ratio', 'groundwater_depth',
                'sandy_percentage', 'loamy_percentage', 'clayey_percentage', 'rocky_percentage'
            ],
            'goals': self.label_encoders['goal'].classes_.tolist(),
            'structure_types': self.label_encoders['structure_type'].classes_.tolist(),
            'training_date': datetime.now().isoformat(),
            'training_samples': len(self.training_data) if self.training_data is not None else 0
        }
        
        with open('models/metadata.json', 'w') as f:
            json.dump(metadata, f, indent=2)
        
        print("Models saved successfully!")
        print(f"Saved {len(self.models)} models and {len(self.decision_trees)} decision trees")

def main():
    trainer = EnhancedRWHTrainer()
    
    # Load data
    gw_df, soil_df = trainer.load_and_process_data()
    
    # Generate enhanced training data
    training_df = trainer.generate_enhanced_training_data(gw_df, soil_df, num_samples=2500)
    trainer.training_data = training_df
    
    # Save training data
    training_df.to_csv('enhanced_training_data.csv', index=False)
    print(f"Enhanced training data saved: {len(training_df)} samples")
    
    # Train models
    trainer.train_decision_trees(training_df)
    trainer.train_regression_models(training_df)
    trainer.train_neural_networks(training_df)
    
    # Save models
    trainer.save_models()
    
    print("\n✅ Enhanced training completed successfully!")
    print("Models saved in 'models/' directory")
    print("\nModel Summary:")
    print(f"- Decision Trees: {len(trainer.decision_trees)}")
    print(f"- Random Forest Models: {len([m for m in trainer.models.keys() if 'rf' in m])}")
    print(f"- Neural Networks: {len([m for m in trainer.models.keys() if 'nn' in m])}")
    print(f"- Total Models: {len(trainer.models)}")

if __name__ == "__main__":
    main()
