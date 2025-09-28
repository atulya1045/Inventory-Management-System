import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_percentage_error, mean_squared_error
from statsmodels.tsa.arima.model import ARIMA
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

class DemandForecaster:
    def __init__(self, db):
        self.db = db
        self.models = {}
        self.model_performance = {}
    
    def predict_demand(self, product_id, days=7):
        """Predict demand for a product for the next N days"""
        try:
            # Get historical sales data
            sales_data = self.get_sales_data(product_id)
            
            if len(sales_data) < 10:  # Need minimum data points
                return self.generate_fallback_forecast(product_id, days)
            
            # Prepare data for modeling
            df = pd.DataFrame(sales_data)
            df['date'] = pd.to_datetime(df['date'])
            df = df.sort_values('date')
            
            # Create time series
            df.set_index('date', inplace=True)
            daily_sales = df['quantity_sold'].resample('D').sum().fillna(0)
            
            # Try multiple models and select best
            models_to_try = ['linear', 'ridge', 'arima']
            best_model = None
            best_score = float('inf')
            
            for model_type in models_to_try:
                try:
                    model, score = self.train_model(daily_sales, model_type)
                    if score < best_score:
                        best_score = score
                        best_model = (model, model_type)
                except:
                    continue
            
            if best_model is None:
                return self.generate_fallback_forecast(product_id, days)
            
            # Generate predictions
            predictions = self.generate_predictions(daily_sales, best_model[0], best_model[1], days)
            
            # Store model performance
            self.model_performance[product_id] = {
                'model_type': best_model[1],
                'mape': best_score,
                'rmse': np.sqrt(mean_squared_error(daily_sales[-7:], predictions[:min(7, len(predictions))])) if len(daily_sales) >= 7 else 0,
                'last_updated': datetime.now()
            }
            
            return {
                'product_id': product_id,
                'predictions': predictions.tolist(),
                'dates': [(datetime.now() + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(1, days+1)],
                'model_type': best_model[1],
                'confidence_score': max(0, 1 - (best_score / 100)),  # Convert MAPE to confidence
                'performance_metrics': self.model_performance[product_id]
            }
            
        except Exception as e:
            print(f"Error in demand prediction: {str(e)}")
            return self.generate_fallback_forecast(product_id, days)
    
    def get_sales_data(self, product_id):
        """Retrieve sales data for a product"""
        # Get last 90 days of sales data
        start_date = datetime.now() - timedelta(days=90)
        
        sales_cursor = self.db.sales.find({
            'product_id': product_id,
            'date': {'$gte': start_date}
        }).sort('date', 1)
        
        return list(sales_cursor)
    
    def train_model(self, time_series, model_type):
        """Train a specific model type"""
        if len(time_series) < 10:
            raise ValueError("Insufficient data for training")
        
        # Prepare features
        X, y = self.create_features(time_series)
        
        if model_type == 'linear':
            model = LinearRegression()
            model.fit(X, y)
            predictions = model.predict(X)
            
        elif model_type == 'ridge':
            model = Ridge(alpha=1.0)
            model.fit(X, y)
            predictions = model.predict(X)
            
        elif model_type == 'arima':
            # Use ARIMA for time series forecasting
            model = ARIMA(time_series, order=(1, 1, 1))
            fitted_model = model.fit()
            predictions = fitted_model.fittedvalues
            model = fitted_model
        
        # Calculate MAPE
        mape = mean_absolute_percentage_error(y, predictions) * 100
        
        return model, mape
    
    def create_features(self, time_series):
        """Create features for regression models"""
        df = pd.DataFrame({'sales': time_series.values})
        
        # Lag features
        for lag in [1, 2, 3, 7]:
            df[f'lag_{lag}'] = df['sales'].shift(lag)
        
        # Rolling averages
        df['rolling_3'] = df['sales'].rolling(window=3).mean()
        df['rolling_7'] = df['sales'].rolling(window=7).mean()
        
        # Day of week
        df['day_of_week'] = time_series.index.dayofweek
        
        # Month
        df['month'] = time_series.index.month
        
        # Trend
        df['trend'] = range(len(df))
        
        # Drop rows with NaN values
        df = df.dropna()
        
        # Features and target
        feature_cols = [col for col in df.columns if col != 'sales']
        X = df[feature_cols].values
        y = df['sales'].values
        
        return X, y
    
    def generate_predictions(self, time_series, model, model_type, days):
        """Generate future predictions"""
        if model_type == 'arima':
            # ARIMA forecasting
            forecast = model.forecast(steps=days)
            return np.maximum(forecast, 0)  # Ensure non-negative
        
        else:
            # Regression model forecasting
            predictions = []
            current_series = time_series.copy()
            
            for _ in range(days):
                # Create features for next day
                X_next = self.create_features_for_prediction(current_series)
                
                # Predict next day
                next_pred = model.predict(X_next.reshape(1, -1))[0]
                next_pred = max(0, next_pred)  # Ensure non-negative
                
                predictions.append(next_pred)
                
                # Update series with prediction
                next_date = current_series.index[-1] + timedelta(days=1)
                current_series.loc[next_date] = next_pred
            
            return np.array(predictions)
    
    def create_features_for_prediction(self, time_series):
        """Create features for a single prediction"""
        # Get last values for lag features
        lag_1 = time_series.iloc[-1] if len(time_series) >= 1 else 0
        lag_2 = time_series.iloc[-2] if len(time_series) >= 2 else 0
        lag_3 = time_series.iloc[-3] if len(time_series) >= 3 else 0
        lag_7 = time_series.iloc[-7] if len(time_series) >= 7 else 0
        
        # Rolling averages
        rolling_3 = time_series.tail(3).mean() if len(time_series) >= 3 else lag_1
        rolling_7 = time_series.tail(7).mean() if len(time_series) >= 7 else lag_1
        
        # Next day info
        next_date = time_series.index[-1] + timedelta(days=1)
        day_of_week = next_date.dayofweek
        month = next_date.month
        trend = len(time_series)
        
        return np.array([lag_1, lag_2, lag_3, lag_7, rolling_3, rolling_7, day_of_week, month, trend])
    
    def generate_fallback_forecast(self, product_id, days):
        """Generate a simple fallback forecast when ML models fail"""
        # Get recent average sales
        recent_sales = list(self.db.sales.find({
            'product_id': product_id
        }).sort('date', -1).limit(7))
        
        if recent_sales:
            avg_sales = sum(sale['quantity_sold'] for sale in recent_sales) / len(recent_sales)
        else:
            avg_sales = 10  # Default assumption
        
        # Add some randomness and seasonality
        predictions = []
        for i in range(days):
            # Simple pattern: weekends might have different sales
            day_of_week = (datetime.now() + timedelta(days=i+1)).weekday()
            weekend_factor = 0.8 if day_of_week >= 5 else 1.0
            
            # Add some noise
            noise = np.random.normal(0, 0.1)
            prediction = max(0, avg_sales * weekend_factor * (1 + noise))
            predictions.append(prediction)
        
        return {
            'product_id': product_id,
            'predictions': predictions,
            'dates': [(datetime.now() + timedelta(days=i)).strftime('%Y-%m-%d') for i in range(1, days+1)],
            'model_type': 'fallback',
            'confidence_score': 0.5,
            'performance_metrics': {
                'model_type': 'fallback',
                'mape': 50,
                'rmse': avg_sales * 0.3,
                'last_updated': datetime.now()
            }
        }
    
    def evaluate_model_performance(self, product_id):
        """Evaluate model performance for a specific product"""
        if product_id in self.model_performance:
            return self.model_performance[product_id]
        
        return {
            'model_type': 'not_trained',
            'mape': None,
            'rmse': None,
            'last_updated': None
        }
    
    def get_all_model_performance(self):
        """Get performance metrics for all trained models"""
        return self.model_performance
