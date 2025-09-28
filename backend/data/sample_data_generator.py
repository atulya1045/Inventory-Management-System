import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

class SampleDataGenerator:
    def __init__(self):
        self.products = [
            {'id': 'P001', 'name': 'Fresh Milk', 'category': 'dairy', 'shelf_life': 7},
            {'id': 'P002', 'name': 'Whole Wheat Bread', 'category': 'bakery', 'shelf_life': 3},
            {'id': 'P003', 'name': 'Bananas', 'category': 'fruits', 'shelf_life': 5},
            {'id': 'P004', 'name': 'Chicken Breast', 'category': 'meat', 'shelf_life': 3},
            {'id': 'P005', 'name': 'Cheddar Cheese', 'category': 'dairy', 'shelf_life': 14},
            {'id': 'P006', 'name': 'Apples', 'category': 'fruits', 'shelf_life': 10},
            {'id': 'P007', 'name': 'Carrots', 'category': 'vegetables', 'shelf_life': 14},
            {'id': 'P008', 'name': 'Greek Yogurt', 'category': 'dairy', 'shelf_life': 10},
            {'id': 'P009', 'name': 'Salmon Fillet', 'category': 'meat', 'shelf_life': 2},
            {'id': 'P010', 'name': 'Lettuce', 'category': 'vegetables', 'shelf_life': 7},
            {'id': 'P011', 'name': 'Orange Juice', 'category': 'dairy', 'shelf_life': 7},
            {'id': 'P012', 'name': 'Croissants', 'category': 'bakery', 'shelf_life': 2},
            {'id': 'P013', 'name': 'Tomatoes', 'category': 'vegetables', 'shelf_life': 7},
            {'id': 'P014', 'name': 'Ground Beef', 'category': 'meat', 'shelf_life': 2},
            {'id': 'P015', 'name': 'Strawberries', 'category': 'fruits', 'shelf_life': 3}
        ]
        
        self.base_prices = {
            'P001': 3.50, 'P002': 2.99, 'P003': 1.99, 'P004': 8.99, 'P005': 5.99,
            'P006': 2.49, 'P007': 1.79, 'P008': 4.99, 'P009': 12.99, 'P010': 2.29,
            'P011': 3.99, 'P012': 4.50, 'P013': 2.99, 'P014': 6.99, 'P015': 4.99
        }
    
    def generate_sales_data(self, days=90, filename='sample_sales_data.csv'):
        """Generate sample sales data for the last N days"""
        sales_data = []
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        current_date = start_date
        while current_date <= end_date:
            # Generate sales for each product on this date
            for product in self.products:
                # Simulate different sales patterns
                base_demand = self.get_base_demand(product['category'])
                
                # Add day-of-week effect
                day_of_week = current_date.weekday()
                weekend_factor = 1.3 if day_of_week >= 5 else 1.0
                
                # Add seasonal effect
                seasonal_factor = self.get_seasonal_factor(product['category'], current_date.month)
                
                # Add random variation
                random_factor = np.random.normal(1.0, 0.2)
                
                # Calculate final demand
                daily_demand = base_demand * weekend_factor * seasonal_factor * random_factor
                daily_demand = max(0, int(daily_demand))
                
                # Sometimes no sales occur
                if random.random() < 0.15:  # 15% chance of no sales
                    daily_demand = 0
                
                if daily_demand > 0:
                    # Add some price variation
                    base_price = self.base_prices[product['id']]
                    price_variation = np.random.normal(1.0, 0.05)
                    price = round(base_price * price_variation, 2)
                    
                    sales_record = {
                        'product_id': product['id'],
                        'product_name': product['name'],
                        'quantity_sold': daily_demand,
                        'price': price,
                        'date': current_date.strftime('%Y-%m-%d')
                    }
                    sales_data.append(sales_record)
            
            current_date += timedelta(days=1)
        
        # Create DataFrame and save to CSV
        df = pd.DataFrame(sales_data)
        df.to_csv(filename, index=False)
        
        print(f"Generated {len(sales_data)} sales records and saved to {filename}")
        return df
    
    def get_base_demand(self, category):
        """Get base daily demand by category"""
        demand_map = {
            'dairy': 25,
            'bakery': 15,
            'fruits': 20,
            'meat': 12,
            'vegetables': 18,
            'other': 10
        }
        return demand_map.get(category, 10)
    
    def get_seasonal_factor(self, category, month):
        """Get seasonal demand factor"""
        # Summer months (June-August)
        if month in [6, 7, 8]:
            if category == 'fruits':
                return 1.4  # Higher fruit demand in summer
            elif category == 'dairy':
                return 1.2  # Higher dairy demand (ice cream, cold drinks)
            elif category == 'meat':
                return 1.1  # BBQ season
        
        # Winter months (December-February)
        elif month in [12, 1, 2]:
            if category == 'bakery':
                return 1.3  # Holiday baking
            elif category == 'vegetables':
                return 0.8  # Lower fresh vegetable demand
        
        # Spring months (March-May)
        elif month in [3, 4, 5]:
            if category == 'vegetables':
                return 1.2  # Fresh spring vegetables
        
        return 1.0  # Default factor
    
    def generate_inventory_data(self, filename='sample_inventory_data.csv'):
        """Generate sample inventory data"""
        inventory_data = []
        
        for product in self.products:
            # Generate 2-4 batches per product
            num_batches = random.randint(2, 4)
            
            for batch_num in range(num_batches):
                # Random received date in the past
                days_ago = random.randint(0, product['shelf_life'] // 2)
                received_date = datetime.now() - timedelta(days=days_ago)
                
                # Expiry date based on shelf life
                expiry_days = random.randint(1, product['shelf_life'])
                expiry_date = datetime.now() + timedelta(days=expiry_days)
                
                inventory_record = {
                    'product_id': product['id'],
                    'product_name': product['name'],
                    'batch_id': f"BATCH_{product['id']}_{batch_num+1}",
                    'quantity': random.randint(20, 100),
                    'received_date': received_date.strftime('%Y-%m-%d'),
                    'expiry_date': expiry_date.strftime('%Y-%m-%d'),
                    'supplier': f"Supplier_{random.randint(1, 5)}",
                    'cost_per_unit': round(self.base_prices[product['id']] * 0.7, 2)
                }
                inventory_data.append(inventory_record)
        
        # Create DataFrame and save to CSV
        df = pd.DataFrame(inventory_data)
        df.to_csv(filename, index=False)
        
        print(f"Generated {len(inventory_data)} inventory records and saved to {filename}")
        return df
    
    def generate_all_sample_data(self):
        """Generate all sample data files"""
        print("Generating sample data...")
        
        # Generate sales data
        sales_df = self.generate_sales_data(days=90)
        
        # Generate inventory data
        inventory_df = self.generate_inventory_data()
        
        print("Sample data generation complete!")
        return sales_df, inventory_df

if __name__ == "__main__":
    generator = SampleDataGenerator()
    generator.generate_all_sample_data()
