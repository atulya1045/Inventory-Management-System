from datetime import datetime, timedelta
import numpy as np

class AlertSystem:
    def __init__(self, db):
        self.db = db
        self.alert_types = {
            'EXPIRY_WARNING': 'Product nearing expiry',
            'EXPIRED': 'Product expired',
            'LOW_STOCK': 'Low stock level',
            'OUT_OF_STOCK': 'Out of stock',
            'OVERSTOCK': 'Overstock detected',
            'DEMAND_SPIKE': 'Unusual demand increase',
            'SLOW_MOVING': 'Slow moving inventory'
        }
    
    def get_current_alerts(self):
        """Get all current active alerts"""
        alerts = []
        
        # Check expiry alerts
        alerts.extend(self.check_expiry_alerts())
        
        # Check stock level alerts
        alerts.extend(self.check_stock_alerts())
        
        # Check demand anomaly alerts
        alerts.extend(self.check_demand_alerts())
        
        # Store alerts in database for tracking
        self.store_alerts(alerts)
        
        return alerts
    
    def check_expiry_alerts(self):
        """Check for products nearing expiry or expired"""
        alerts = []
        now = datetime.now()
        
        # Find inventory items nearing expiry (within 3 days)
        warning_date = now + timedelta(days=3)
        
        near_expiry_items = self.db.inventory.find({
            'expiry_date': {
                '$gte': now,
                '$lte': warning_date
            },
            'quantity': {'$gt': 0}
        })
        
        for item in near_expiry_items:
            days_until_expiry = (item['expiry_date'] - now).days
            
            # Get product details
            product = self.db.products.find_one({'product_id': item['product_id']})
            product_name = product['name'] if product else item['product_id']
            
            alert = {
                'id': f"expiry_{item['_id']}",
                'type': 'EXPIRY_WARNING',
                'severity': 'high' if days_until_expiry <= 1 else 'medium',
                'title': f"{product_name} expires in {days_until_expiry} day(s)",
                'message': f"Batch {item['batch_id']} ({item['quantity']} units) expires on {item['expiry_date'].strftime('%Y-%m-%d')}",
                'product_id': item['product_id'],
                'product_name': product_name,
                'batch_id': item['batch_id'],
                'quantity': item['quantity'],
                'expiry_date': item['expiry_date'],
                'days_until_expiry': days_until_expiry,
                'created_at': now,
                'actions': [
                    'Apply discount',
                    'Move to clearance',
                    'Donate to charity',
                    'Mark for disposal'
                ]
            }
            alerts.append(alert)
        
        # Find expired items
        expired_items = self.db.inventory.find({
            'expiry_date': {'$lt': now},
            'quantity': {'$gt': 0}
        })
        
        for item in expired_items:
            product = self.db.products.find_one({'product_id': item['product_id']})
            product_name = product['name'] if product else item['product_id']
            
            alert = {
                'id': f"expired_{item['_id']}",
                'type': 'EXPIRED',
                'severity': 'critical',
                'title': f"{product_name} has expired",
                'message': f"Batch {item['batch_id']} ({item['quantity']} units) expired on {item['expiry_date'].strftime('%Y-%m-%d')}",
                'product_id': item['product_id'],
                'product_name': product_name,
                'batch_id': item['batch_id'],
                'quantity': item['quantity'],
                'expiry_date': item['expiry_date'],
                'days_since_expiry': (now - item['expiry_date']).days,
                'created_at': now,
                'actions': [
                    'Remove from inventory',
                    'Record as waste',
                    'Investigate cause'
                ]
            }
            alerts.append(alert)
        
        return alerts
    
    def check_stock_alerts(self):
        """Check for low stock and out of stock situations"""
        alerts = []
        now = datetime.now()
        
        products = self.db.products.find()
        
        for product in products:
            current_stock = product.get('current_stock', 0)
            reorder_level = product.get('reorder_level', 20)
            
            if current_stock == 0:
                alert = {
                    'id': f"outofstock_{product['product_id']}",
                    'type': 'OUT_OF_STOCK',
                    'severity': 'critical',
                    'title': f"{product['name']} is out of stock",
                    'message': f"No inventory remaining for {product['name']}",
                    'product_id': product['product_id'],
                    'product_name': product['name'],
                    'current_stock': current_stock,
                    'reorder_level': reorder_level,
                    'created_at': now,
                    'actions': [
                        'Place urgent order',
                        'Find alternative supplier',
                        'Notify customers'
                    ]
                }
                alerts.append(alert)
                
            elif current_stock <= reorder_level:
                alert = {
                    'id': f"lowstock_{product['product_id']}",
                    'type': 'LOW_STOCK',
                    'severity': 'medium',
                    'title': f"{product['name']} is running low",
                    'message': f"Current stock ({current_stock}) is below reorder level ({reorder_level})",
                    'product_id': product['product_id'],
                    'product_name': product['name'],
                    'current_stock': current_stock,
                    'reorder_level': reorder_level,
                    'created_at': now,
                    'actions': [
                        'Place reorder',
                        'Check supplier availability',
                        'Adjust reorder level'
                    ]
                }
                alerts.append(alert)
        
        return alerts
    
    def check_demand_alerts(self):
        """Check for demand anomalies and slow-moving inventory"""
        alerts = []
        now = datetime.now()
        
        # Check for demand spikes (sales 2x higher than average)
        products = self.db.products.find()
        
        for product in products:
            product_id = product['product_id']
            
            # Get recent sales (last 7 days)
            recent_sales = list(self.db.sales.find({
                'product_id': product_id,
                'date': {'$gte': now - timedelta(days=7)}
            }))
            
            # Get historical average (previous 30 days)
            historical_sales = list(self.db.sales.find({
                'product_id': product_id,
                'date': {
                    '$gte': now - timedelta(days=37),
                    '$lt': now - timedelta(days=7)
                }
            }))
            
            if recent_sales and historical_sales:
                recent_avg = sum(sale['quantity_sold'] for sale in recent_sales) / 7
                historical_avg = sum(sale['quantity_sold'] for sale in historical_sales) / 30
                
                # Demand spike detection
                if recent_avg > historical_avg * 2 and historical_avg > 0:
                    alert = {
                        'id': f"spike_{product_id}",
                        'type': 'DEMAND_SPIKE',
                        'severity': 'medium',
                        'title': f"Demand spike detected for {product['name']}",
                        'message': f"Recent sales ({recent_avg:.1f}/day) are {recent_avg/historical_avg:.1f}x higher than average",
                        'product_id': product_id,
                        'product_name': product['name'],
                        'recent_average': recent_avg,
                        'historical_average': historical_avg,
                        'spike_ratio': recent_avg / historical_avg,
                        'created_at': now,
                        'actions': [
                            'Increase stock order',
                            'Check for promotions',
                            'Analyze demand drivers'
                        ]
                    }
                    alerts.append(alert)
                
                # Slow-moving inventory detection
                elif recent_avg < historical_avg * 0.3 and historical_avg > 0:
                    alert = {
                        'id': f"slowmoving_{product_id}",
                        'type': 'SLOW_MOVING',
                        'severity': 'low',
                        'title': f"Slow-moving inventory: {product['name']}",
                        'message': f"Recent sales ({recent_avg:.1f}/day) are significantly below average ({historical_avg:.1f}/day)",
                        'product_id': product_id,
                        'product_name': product['name'],
                        'recent_average': recent_avg,
                        'historical_average': historical_avg,
                        'decline_ratio': recent_avg / historical_avg,
                        'created_at': now,
                        'actions': [
                            'Apply promotional pricing',
                            'Review product placement',
                            'Consider discontinuation'
                        ]
                    }
                    alerts.append(alert)
        
        return alerts
    
    def store_alerts(self, alerts):
        """Store alerts in database for tracking and analytics"""
        for alert in alerts:
            # Check if alert already exists
            existing_alert = self.db.alerts.find_one({
                'id': alert['id'],
                'status': 'active'
            })
            
            if not existing_alert:
                alert['status'] = 'active'
                alert['acknowledged'] = False
                alert['resolved'] = False
                self.db.alerts.insert_one(alert)
    
    def acknowledge_alert(self, alert_id, user_id=None):
        """Mark an alert as acknowledged"""
        result = self.db.alerts.update_one(
            {'id': alert_id},
            {
                '$set': {
                    'acknowledged': True,
                    'acknowledged_by': user_id,
                    'acknowledged_at': datetime.now()
                }
            }
        )
        return result.modified_count > 0
    
    def resolve_alert(self, alert_id, resolution_note=None, user_id=None):
        """Mark an alert as resolved"""
        result = self.db.alerts.update_one(
            {'id': alert_id},
            {
                '$set': {
                    'resolved': True,
                    'resolved_by': user_id,
                    'resolved_at': datetime.now(),
                    'resolution_note': resolution_note,
                    'status': 'resolved'
                }
            }
        )
        return result.modified_count > 0
    
    def get_alert_statistics(self):
        """Get alert statistics for dashboard"""
        now = datetime.now()
        
        # Count alerts by type and severity
        alert_stats = {
            'total_active': self.db.alerts.count_documents({'status': 'active'}),
            'critical': self.db.alerts.count_documents({'status': 'active', 'severity': 'critical'}),
            'high': self.db.alerts.count_documents({'status': 'active', 'severity': 'high'}),
            'medium': self.db.alerts.count_documents({'status': 'active', 'severity': 'medium'}),
            'low': self.db.alerts.count_documents({'status': 'active', 'severity': 'low'}),
            'resolved_today': self.db.alerts.count_documents({
                'status': 'resolved',
                'resolved_at': {'$gte': now.replace(hour=0, minute=0, second=0)}
            })
        }
        
        # Alert types breakdown
        alert_types = {}
        for alert_type in self.alert_types.keys():
            count = self.db.alerts.count_documents({'status': 'active', 'type': alert_type})
            if count > 0:
                alert_types[alert_type] = count
        
        alert_stats['by_type'] = alert_types
        
        return alert_stats
    
    def calculate_alert_accuracy(self):
        """Calculate precision and recall for alert system"""
        # This would require historical data about true positives/negatives
        # For now, return placeholder metrics
        
        total_alerts = self.db.alerts.count_documents({})
        resolved_alerts = self.db.alerts.count_documents({'status': 'resolved'})
        
        if total_alerts == 0:
            return {'precision': 0, 'recall': 0, 'f1_score': 0}
        
        # Simplified calculation - in practice, you'd need ground truth data
        precision = resolved_alerts / total_alerts if total_alerts > 0 else 0
        recall = 0.85  # Placeholder - would need actual validation
        
        f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        return {
            'precision': precision,
            'recall': recall,
            'f1_score': f1_score,
            'total_alerts': total_alerts,
            'resolved_alerts': resolved_alerts
        }
