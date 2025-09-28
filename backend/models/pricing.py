from datetime import datetime, timedelta
import numpy as np

class DynamicPricer:
    def __init__(self, db):
        self.db = db
        self.pricing_strategies = {
            'expiry_based': self.calculate_expiry_discount,
            'demand_based': self.calculate_demand_discount,
            'inventory_based': self.calculate_inventory_discount,
            'seasonal': self.calculate_seasonal_discount
        }
    
    def get_dynamic_pricing_recommendations(self):
        """Get pricing recommendations for all products"""
        recommendations = []
        
        # Get all products
        products = self.db.products.find()
        
        for product in products:
            product_id = product['product_id']
            
            # Get inventory batches for this product
            inventory_batches = list(self.db.inventory.find({
                'product_id': product_id,
                'quantity': {'$gt': 0}
            }).sort('expiry_date', 1))
            
            if not inventory_batches:
                continue
            
            # Calculate pricing for each batch
            for batch in inventory_batches:
                pricing_rec = self.calculate_batch_pricing(product, batch)
                if pricing_rec:
                    recommendations.append(pricing_rec)
        
        return recommendations
    
    def calculate_batch_pricing(self, product, batch):
        """Calculate pricing recommendation for a specific batch"""
        now = datetime.now()
        expiry_date = batch['expiry_date']
        days_until_expiry = (expiry_date - now).days
        
        original_price = product.get('selling_price', 10.0)
        current_price = original_price
        
        # Apply different pricing strategies
        discounts = {}
        
        # 1. Expiry-based discount
        expiry_discount = self.calculate_expiry_discount(days_until_expiry, original_price)
        discounts['expiry'] = expiry_discount
        
        # 2. Demand-based discount
        demand_discount = self.calculate_demand_discount(product['product_id'], original_price)
        discounts['demand'] = demand_discount
        
        # 3. Inventory-based discount
        inventory_discount = self.calculate_inventory_discount(product, batch, original_price)
        discounts['inventory'] = inventory_discount
        
        # 4. Seasonal discount
        seasonal_discount = self.calculate_seasonal_discount(product, original_price)
        discounts['seasonal'] = seasonal_discount
        
        # Combine discounts (take maximum but cap at 50%)
        total_discount_rate = min(0.5, max(discounts.values()))
        recommended_price = original_price * (1 - total_discount_rate)
        
        # Ensure minimum margin (don't go below cost + 10%)
        min_price = batch.get('cost_per_unit', original_price * 0.7) * 1.1
        recommended_price = max(recommended_price, min_price)
        
        # Only recommend if there's a significant discount (>5%)
        if total_discount_rate < 0.05:
            return None
        
        # Calculate potential impact
        impact = self.calculate_pricing_impact(product, batch, original_price, recommended_price)
        
        return {
            'product_id': product['product_id'],
            'product_name': product['name'],
            'batch_id': batch['batch_id'],
            'quantity': batch['quantity'],
            'expiry_date': expiry_date,
            'days_until_expiry': days_until_expiry,
            'original_price': original_price,
            'recommended_price': recommended_price,
            'discount_amount': original_price - recommended_price,
            'discount_percentage': total_discount_rate * 100,
            'discount_breakdown': discounts,
            'primary_reason': max(discounts, key=discounts.get),
            'urgency': self.calculate_urgency(days_until_expiry, total_discount_rate),
            'estimated_impact': impact,
            'created_at': now
        }
    
    def calculate_expiry_discount(self, days_until_expiry, original_price):
        """Calculate discount based on days until expiry"""
        if days_until_expiry <= 0:
            return 0.5  # 50% off for expired items
        elif days_until_expiry == 1:
            return 0.3  # 30% off for items expiring tomorrow
        elif days_until_expiry == 2:
            return 0.2  # 20% off for items expiring in 2 days
        elif days_until_expiry == 3:
            return 0.1  # 10% off for items expiring in 3 days
        else:
            return 0.0  # No expiry-based discount
    
    def calculate_demand_discount(self, product_id, original_price):
        """Calculate discount based on recent demand trends"""
        now = datetime.now()
        
        # Get recent sales (last 7 days)
        recent_sales = list(self.db.sales.find({
            'product_id': product_id,
            'date': {'$gte': now - timedelta(days=7)}
        }))
        
        # Get historical sales (previous 30 days)
        historical_sales = list(self.db.sales.find({
            'product_id': product_id,
            'date': {
                '$gte': now - timedelta(days=37),
                '$lt': now - timedelta(days=7)
            }
        }))
        
        if not historical_sales:
            return 0.0
        
        recent_avg = sum(sale['quantity_sold'] for sale in recent_sales) / 7
        historical_avg = sum(sale['quantity_sold'] for sale in historical_sales) / 30
        
        # If demand is significantly lower, apply discount
        if recent_avg < historical_avg * 0.5:
            return 0.15  # 15% discount for low demand
        elif recent_avg < historical_avg * 0.7:
            return 0.1   # 10% discount for moderately low demand
        else:
            return 0.0
    
    def calculate_inventory_discount(self, product, batch, original_price):
        """Calculate discount based on inventory levels"""
        current_stock = product.get('current_stock', 0)
        
        # Get total inventory for this product
        total_inventory = sum(
            item['quantity'] for item in 
            self.db.inventory.find({'product_id': product['product_id']})
        )
        
        # Get recent sales velocity
        recent_sales = list(self.db.sales.find({
            'product_id': product['product_id'],
            'date': {'$gte': datetime.now() - timedelta(days=14)}
        }))
        
        if recent_sales:
            daily_velocity = sum(sale['quantity_sold'] for sale in recent_sales) / 14
        else:
            daily_velocity = 1  # Default assumption
        
        # Calculate days of inventory
        days_of_inventory = total_inventory / daily_velocity if daily_velocity > 0 else float('inf')
        
        # Apply discount for overstock
        if days_of_inventory > 30:
            return 0.2   # 20% discount for 30+ days of inventory
        elif days_of_inventory > 20:
            return 0.15  # 15% discount for 20+ days of inventory
        elif days_of_inventory > 14:
            return 0.1   # 10% discount for 14+ days of inventory
        else:
            return 0.0
    
    def calculate_seasonal_discount(self, product, original_price):
        """Calculate seasonal discount based on product category and time of year"""
        category = product.get('category', 'other')
        current_month = datetime.now().month
        
        seasonal_discounts = {
            'fruits': {
                12: 0.1, 1: 0.1, 2: 0.1,  # Winter fruits discount
                6: 0.05, 7: 0.05, 8: 0.05  # Summer fruits slight discount
            },
            'vegetables': {
                11: 0.05, 12: 0.05, 1: 0.05  # Winter vegetables
            },
            'dairy': {
                # No significant seasonal variation
            },
            'bakery': {
                1: 0.1,  # Post-holiday bakery items
            }
        }
        
        category_discounts = seasonal_discounts.get(category, {})
        return category_discounts.get(current_month, 0.0)
    
    def calculate_urgency(self, days_until_expiry, discount_rate):
        """Calculate urgency level for pricing action"""
        if days_until_expiry <= 1 or discount_rate >= 0.3:
            return 'critical'
        elif days_until_expiry <= 2 or discount_rate >= 0.2:
            return 'high'
        elif days_until_expiry <= 3 or discount_rate >= 0.1:
            return 'medium'
        else:
            return 'low'
    
    def calculate_pricing_impact(self, product, batch, original_price, new_price):
        """Calculate estimated impact of price change"""
        # Price elasticity assumption (simplified)
        price_change_percent = (new_price - original_price) / original_price
        
        # Assume demand increases by 2x the price decrease percentage
        demand_change_percent = -2 * price_change_percent
        
        # Get current daily sales velocity
        recent_sales = list(self.db.sales.find({
            'product_id': product['product_id'],
            'date': {'$gte': datetime.now() - timedelta(days=7)}
        }))
        
        current_velocity = sum(sale['quantity_sold'] for sale in recent_sales) / 7 if recent_sales else 1
        
        # Estimate new velocity
        new_velocity = current_velocity * (1 + demand_change_percent)
        
        # Calculate revenue impact
        current_daily_revenue = current_velocity * original_price
        new_daily_revenue = new_velocity * new_price
        
        # Calculate for remaining shelf life
        days_remaining = max(1, (batch['expiry_date'] - datetime.now()).days)
        
        return {
            'estimated_velocity_increase': demand_change_percent * 100,
            'estimated_daily_revenue_change': new_daily_revenue - current_daily_revenue,
            'estimated_total_revenue_impact': (new_daily_revenue - current_daily_revenue) * days_remaining,
            'waste_reduction_potential': max(0, batch['quantity'] - (current_velocity * days_remaining)),
            'days_to_sell_out': batch['quantity'] / new_velocity if new_velocity > 0 else float('inf')
        }
    
    def apply_dynamic_pricing(self, product_id, batch_id, new_price, user_id=None):
        """Apply dynamic pricing to a specific batch"""
        try:
            # Update the batch with new pricing
            result = self.db.inventory.update_one(
                {'product_id': product_id, 'batch_id': batch_id},
                {
                    '$set': {
                        'dynamic_price': new_price,
                        'price_updated_at': datetime.now(),
                        'price_updated_by': user_id
                    }
                }
            )
            
            # Log the pricing action
            pricing_log = {
                'product_id': product_id,
                'batch_id': batch_id,
                'new_price': new_price,
                'applied_by': user_id,
                'applied_at': datetime.now(),
                'reason': 'dynamic_pricing'
            }
            
            self.db.pricing_history.insert_one(pricing_log)
            
            return result.modified_count > 0
            
        except Exception as e:
            print(f"Error applying dynamic pricing: {str(e)}")
            return False
    
    def get_pricing_performance(self):
        """Get performance metrics for dynamic pricing"""
        now = datetime.now()
        last_30_days = now - timedelta(days=30)
        
        # Get sales with dynamic pricing
        dynamic_sales = list(self.db.sales.find({
            'date': {'$gte': last_30_days},
            'is_discounted': True
        }))
        
        # Get regular sales for comparison
        regular_sales = list(self.db.sales.find({
            'date': {'$gte': last_30_days},
            'is_discounted': {'$ne': True}
        }))
        
        if not dynamic_sales:
            return {
                'total_dynamic_sales': 0,
                'revenue_from_dynamic_pricing': 0,
                'waste_prevented': 0,
                'average_discount': 0
            }
        
        total_dynamic_revenue = sum(sale['revenue'] for sale in dynamic_sales)
        total_dynamic_quantity = sum(sale['quantity_sold'] for sale in dynamic_sales)
        
        # Calculate average discount
        total_discount = sum(sale.get('discount_amount', 0) for sale in dynamic_sales)
        avg_discount = (total_discount / len(dynamic_sales)) if dynamic_sales else 0
        
        # Estimate waste prevented (items sold that might have expired)
        waste_prevented = sum(
            sale['quantity_sold'] for sale in dynamic_sales 
            if sale.get('days_until_expiry', 10) <= 3
        )
        
        return {
            'total_dynamic_sales': len(dynamic_sales),
            'revenue_from_dynamic_pricing': total_dynamic_revenue,
            'quantity_sold_with_discount': total_dynamic_quantity,
            'waste_prevented': waste_prevented,
            'average_discount_percentage': avg_discount,
            'performance_period': '30_days'
        }
