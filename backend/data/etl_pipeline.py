import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from pymongo import MongoClient
import io

class ETLPipeline:
    def __init__(self, db):
        self.db = db
        
    def process_csv_file(self, file):
        """Process uploaded CSV file and store in MongoDB"""
        try:
            # Read CSV file
            df = pd.read_csv(io.StringIO(file.read().decode('utf-8')))
            
            # Clean and validate data
            df_cleaned = self.clean_data(df)
            
            # Transform data
            df_transformed = self.transform_data(df_cleaned)
            
            # Load data into MongoDB
            records_processed = self.load_data(df_transformed)
            
            return {'records_processed': records_processed}
            
        except Exception as e:
            raise Exception(f"ETL Pipeline error: {str(e)}")
    
    def clean_data(self, df):
        """Clean and validate the input data"""
        # Expected columns for sales data
        required_columns = ['product_id', 'product_name', 'quantity_sold', 'price', 'date']
        
        # Check if all required columns exist
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            # Try to map common column variations
            column_mapping = {
                'id': 'product_id',
                'name': 'product_name',
                'qty': 'quantity_sold',
                'quantity': 'quantity_sold',
                'sale_price': 'price',
                'unit_price': 'price',
                'sale_date': 'date',
                'transaction_date': 'date'
            }
            
            for old_col, new_col in column_mapping.items():
                if old_col in df.columns and new_col in missing_columns:
                    df = df.rename(columns={old_col: new_col})
                    missing_columns.remove(new_col)
        
        # If still missing columns, raise error
        if missing_columns:
            raise ValueError(f"Missing required columns: {missing_columns}")
        
        # Remove duplicates
        df = df.drop_duplicates()
        
        # Remove rows with null values in critical columns
        df = df.dropna(subset=['product_id', 'quantity_sold', 'price', 'date'])
        
        # Convert data types
        df['product_id'] = df['product_id'].astype(str)
        df['quantity_sold'] = pd.to_numeric(df['quantity_sold'], errors='coerce')
        df['price'] = pd.to_numeric(df['price'], errors='coerce')
        
        # Parse dates
        df['date'] = pd.to_datetime(df['date'], errors='coerce')
        
        # Remove rows with invalid data after conversion
        df = df.dropna()
        
        # Filter out negative quantities and prices
        df = df[(df['quantity_sold'] > 0) & (df['price'] > 0)]
        
        return df
    
    def transform_data(self, df):
        """Transform data for analysis and storage"""
        # Calculate revenue
        df['revenue'] = df['quantity_sold'] * df['price']
        
        # Add time-based features
        df['year'] = df['date'].dt.year
        df['month'] = df['date'].dt.month
        df['day'] = df['date'].dt.day
        df['day_of_week'] = df['date'].dt.dayofweek
        df['week_of_year'] = df['date'].dt.isocalendar().week
        
        # Add seasonal indicators
        df['season'] = df['month'].apply(self.get_season)
        
        # Calculate daily aggregations per product
        daily_sales = df.groupby(['product_id', 'product_name', 'date']).agg({
            'quantity_sold': 'sum',
            'revenue': 'sum',
            'price': 'mean'
        }).reset_index()
        
        return daily_sales
    
    def get_season(self, month):
        """Determine season based on month"""
        if month in [12, 1, 2]:
            return 'winter'
        elif month in [3, 4, 5]:
            return 'spring'
        elif month in [6, 7, 8]:
            return 'summer'
        else:
            return 'autumn'
    
    def load_data(self, df):
        """Load transformed data into MongoDB"""
        records_processed = 0
        
        # Insert sales data
        sales_records = df.to_dict('records')
        for record in sales_records:
            # Convert numpy types to Python types for MongoDB
            for key, value in record.items():
                if isinstance(value, (np.integer, np.floating)):
                    record[key] = value.item()
                elif pd.isna(value):
                    record[key] = None
            
            # Insert or update sales record
            self.db.sales.update_one(
                {
                    'product_id': record['product_id'],
                    'date': record['date']
                },
                {'$set': record},
                upsert=True
            )
            records_processed += 1
        
        # Update or create product records
        products = df.groupby(['product_id', 'product_name']).agg({
            'quantity_sold': 'sum',
            'revenue': 'sum',
            'price': 'mean'
        }).reset_index()
        
        for _, product in products.iterrows():
            # Generate sample inventory data if not exists
            existing_product = self.db.products.find_one({'product_id': product['product_id']})
            
            if not existing_product:
                # Create new product with sample data
                product_doc = {
                    'product_id': product['product_id'],
                    'name': product['product_name'],
                    'category': self.infer_category(product['product_name']),
                    'current_stock': np.random.randint(50, 200),
                    'reorder_level': np.random.randint(20, 50),
                    'shelf_life_days': self.infer_shelf_life(product['product_name']),
                    'unit_cost': float(product['price']) * 0.7,  # Assume 30% margin
                    'selling_price': float(product['price']),
                    'total_sales': float(product['quantity_sold']),
                    'total_revenue': float(product['revenue']),
                    'last_updated': datetime.now()
                }
                
                self.db.products.insert_one(product_doc)
                
                # Create sample inventory batches
                self.create_sample_inventory_batches(product['product_id'], product_doc['shelf_life_days'])
            else:
                # Update existing product
                self.db.products.update_one(
                    {'product_id': product['product_id']},
                    {
                        '$inc': {
                            'total_sales': float(product['quantity_sold']),
                            'total_revenue': float(product['revenue'])
                        },
                        '$set': {
                            'last_updated': datetime.now()
                        }
                    }
                )
        
        return records_processed
    
    def infer_category(self, product_name):
        """Infer product category from name"""
        name_lower = product_name.lower()
        
        if any(word in name_lower for word in ['milk', 'cheese', 'yogurt', 'butter', 'cream']):
            return 'dairy'
        elif any(word in name_lower for word in ['apple', 'banana', 'orange', 'grape', 'berry']):
            return 'fruits'
        elif any(word in name_lower for word in ['carrot', 'potato', 'onion', 'tomato', 'lettuce']):
            return 'vegetables'
        elif any(word in name_lower for word in ['bread', 'cake', 'cookie', 'pastry']):
            return 'bakery'
        elif any(word in name_lower for word in ['chicken', 'beef', 'pork', 'fish', 'meat']):
            return 'meat'
        else:
            return 'other'
    
    def infer_shelf_life(self, product_name):
        """Infer shelf life based on product category"""
        category = self.infer_category(product_name)
        
        shelf_life_map = {
            'dairy': 7,
            'fruits': 5,
            'vegetables': 7,
            'bakery': 3,
            'meat': 3,
            'other': 14
        }
        
        return shelf_life_map.get(category, 7)
    
    def create_sample_inventory_batches(self, product_id, shelf_life_days):
        """Create sample inventory batches for demonstration"""
        # Create 3-5 batches with different expiry dates
        num_batches = np.random.randint(3, 6)
        
        for i in range(num_batches):
            batch_doc = {
                'product_id': product_id,
                'batch_id': f"BATCH_{product_id}_{i+1}",
                'quantity': np.random.randint(20, 100),
                'received_date': datetime.now() - timedelta(days=np.random.randint(0, shelf_life_days//2)),
                'expiry_date': datetime.now() + timedelta(days=np.random.randint(1, shelf_life_days)),
                'supplier': f"Supplier_{np.random.randint(1, 5)}",
                'cost_per_unit': np.random.uniform(1.0, 10.0)
            }
            
            self.db.inventory.insert_one(batch_doc)
