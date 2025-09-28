from datetime import datetime, timedelta
from bson import ObjectId
import pandas as pd

class ReportsManager:
    def __init__(self, db):
        self.db = db
        
    def generate_inventory_report(self, filters=None):
        """Generate comprehensive inventory report"""
        try:
            # Build query based on filters
            query = {"status": {"$ne": "deleted"}}
            
            if filters:
                if filters.get('category'):
                    query['category'] = filters['category']
                
                if filters.get('low_stock_only'):
                    # Add condition for low stock
                    query['$expr'] = {
                        '$lt': ['$current_stock', '$reorder_level']
                    }
            
            # Get products with inventory data
            pipeline = [
                {"$match": query},
                {
                    "$lookup": {
                        "from": "inventory",
                        "localField": "product_id",
                        "foreignField": "product_id",
                        "as": "inventory_batches"
                    }
                },
                {
                    "$addFields": {
                        "total_inventory_value": {
                            "$sum": {
                                "$map": {
                                    "input": "$inventory_batches",
                                    "as": "batch",
                                    "in": {"$multiply": ["$$batch.quantity", "$$batch.cost_per_unit"]}
                                }
                            }
                        },
                        "batches_count": {"$size": "$inventory_batches"},
                        "expiring_soon": {
                            "$size": {
                                "$filter": {
                                    "input": "$inventory_batches",
                                    "as": "batch",
                                    "cond": {
                                        "$and": [
                                            {"$lte": ["$$batch.expiry_date", datetime.now() + timedelta(days=7)]},
                                            {"$gt": ["$$batch.quantity", 0]}
                                        ]
                                    }
                                }
                            }
                        }
                    }
                }
            ]
            
            products = list(self.db.products.aggregate(pipeline))
            
            # Calculate summary statistics
            total_products = len(products)
            total_value = sum(product.get('total_inventory_value', 0) for product in products)
            low_stock_count = len([p for p in products if p.get('current_stock', 0) < p.get('reorder_level', 0)])
            expiring_soon_count = sum(product.get('expiring_soon', 0) for product in products)
            
            # Convert ObjectId to string
            for product in products:
                product['_id'] = str(product['_id'])
            
            return {
                "success": True,
                "report": {
                    "generated_at": datetime.now(),
                    "summary": {
                        "total_products": total_products,
                        "total_inventory_value": total_value,
                        "low_stock_items": low_stock_count,
                        "items_expiring_soon": expiring_soon_count
                    },
                    "products": products
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating inventory report: {str(e)}"}
    
    def generate_sales_report(self, start_date, end_date, group_by="daily"):
        """Generate sales report for specified period"""
        try:
            start_dt = datetime.fromisoformat(start_date) if isinstance(start_date, str) else start_date
            end_dt = datetime.fromisoformat(end_date) if isinstance(end_date, str) else end_date
            
            # Group by configuration
            group_configs = {
                "daily": {
                    "_id": {
                        "year": {"$year": "$date"},
                        "month": {"$month": "$date"},
                        "day": {"$dayOfMonth": "$date"}
                    },
                    "date_format": "%Y-%m-%d"
                },
                "weekly": {
                    "_id": {
                        "year": {"$year": "$date"},
                        "week": {"$week": "$date"}
                    },
                    "date_format": "%Y-W%U"
                },
                "monthly": {
                    "_id": {
                        "year": {"$year": "$date"},
                        "month": {"$month": "$date"}
                    },
                    "date_format": "%Y-%m"
                }
            }
            
            group_config = group_configs.get(group_by, group_configs["daily"])
            
            # Sales aggregation pipeline
            pipeline = [
                {
                    "$match": {
                        "date": {"$gte": start_dt, "$lte": end_dt}
                    }
                },
                {
                    "$group": {
                        **group_config["_id"],
                        "total_sales": {"$sum": "$quantity_sold"},
                        "total_revenue": {"$sum": "$revenue"},
                        "average_price": {"$avg": "$price"},
                        "transactions_count": {"$sum": 1},
                        "products_sold": {"$addToSet": "$product_id"}
                    }
                },
                {
                    "$addFields": {
                        "unique_products": {"$size": "$products_sold"}
                    }
                },
                {"$sort": {"_id": 1}}
            ]
            
            sales_data = list(self.db.sales.aggregate(pipeline))
            
            # Product performance
            product_pipeline = [
                {
                    "$match": {
                        "date": {"$gte": start_dt, "$lte": end_dt}
                    }
                },
                {
                    "$group": {
                        "_id": "$product_id",
                        "product_name": {"$first": "$product_name"},
                        "total_quantity": {"$sum": "$quantity_sold"},
                        "total_revenue": {"$sum": "$revenue"},
                        "average_price": {"$avg": "$price"},
                        "sales_count": {"$sum": 1}
                    }
                },
                {"$sort": {"total_revenue": -1}}
            ]
            
            product_performance = list(self.db.sales.aggregate(product_pipeline))
            
            # Calculate totals
            total_revenue = sum(item['total_revenue'] for item in sales_data)
            total_quantity = sum(item['total_sales'] for item in sales_data)
            total_transactions = sum(item['transactions_count'] for item in sales_data)
            
            return {
                "success": True,
                "report": {
                    "generated_at": datetime.now(),
                    "period": {
                        "start_date": start_dt,
                        "end_date": end_dt,
                        "group_by": group_by
                    },
                    "summary": {
                        "total_revenue": total_revenue,
                        "total_quantity_sold": total_quantity,
                        "total_transactions": total_transactions,
                        "average_transaction_value": total_revenue / total_transactions if total_transactions > 0 else 0
                    },
                    "sales_data": sales_data,
                    "product_performance": product_performance
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating sales report: {str(e)}"}
    
    def generate_supplier_report(self):
        """Generate supplier performance report"""
        try:
            # Supplier performance pipeline
            pipeline = [
                {
                    "$lookup": {
                        "from": "purchase_orders",
                        "localField": "_id",
                        "foreignField": "supplier_id",
                        "as": "purchase_orders"
                    }
                },
                {
                    "$addFields": {
                        "total_orders": {"$size": "$purchase_orders"},
                        "completed_orders": {
                            "$size": {
                                "$filter": {
                                    "input": "$purchase_orders",
                                    "as": "order",
                                    "cond": {"$eq": ["$$order.status", "completed"]}
                                }
                            }
                        },
                        "total_order_value": {
                            "$sum": {
                                "$map": {
                                    "input": "$purchase_orders",
                                    "as": "order",
                                    "in": "$$order.total_amount"
                                }
                            }
                        },
                        "average_delivery_time": {
                            "$avg": {
                                "$map": {
                                    "input": {
                                        "$filter": {
                                            "input": "$purchase_orders",
                                            "as": "order",
                                            "cond": {
                                                "$and": [
                                                    {"$ne": ["$$order.sent_at", null]},
                                                    {"$ne": ["$$order.received_at", null]}
                                                ]
                                            }
                                        }
                                    },
                                    "as": "order",
                                    "in": {
                                        "$divide": [
                                            {"$subtract": ["$$order.received_at", "$$order.sent_at"]},
                                            86400000  # Convert to days
                                        ]
                                    }
                                }
                            }
                        }
                    }
                },
                {
                    "$addFields": {
                        "completion_rate": {
                            "$cond": {
                                "if": {"$gt": ["$total_orders", 0]},
                                "then": {"$multiply": [{"$divide": ["$completed_orders", "$total_orders"]}, 100]},
                                "else": 0
                            }
                        }
                    }
                },
                {"$match": {"status": {"$ne": "deleted"}}},
                {"$sort": {"total_order_value": -1}}
            ]
            
            suppliers = list(self.db.suppliers.aggregate(pipeline))
            
            # Convert ObjectId to string
            for supplier in suppliers:
                supplier['_id'] = str(supplier['_id'])
            
            # Calculate summary
            total_suppliers = len(suppliers)
            active_suppliers = len([s for s in suppliers if s.get('status') == 'active'])
            total_order_value = sum(s.get('total_order_value', 0) for s in suppliers)
            
            return {
                "success": True,
                "report": {
                    "generated_at": datetime.now(),
                    "summary": {
                        "total_suppliers": total_suppliers,
                        "active_suppliers": active_suppliers,
                        "total_order_value": total_order_value,
                        "average_rating": sum(s.get('rating', 0) for s in suppliers) / len(suppliers) if suppliers else 0
                    },
                    "suppliers": suppliers
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating supplier report: {str(e)}"}
    
    def generate_waste_report(self, start_date, end_date):
        """Generate waste and sustainability report"""
        try:
            start_dt = datetime.fromisoformat(start_date) if isinstance(start_date, str) else start_date
            end_dt = datetime.fromisoformat(end_date) if isinstance(end_date, str) else end_date
            
            # Expired inventory
            expired_items = list(self.db.inventory.find({
                "expiry_date": {"$lt": datetime.now()},
                "quantity": {"$gt": 0},
                "status": "active"
            }))
            
            # Calculate waste metrics
            total_expired_quantity = sum(item['quantity'] for item in expired_items)
            total_waste_value = sum(item['quantity'] * item.get('cost_per_unit', 0) for item in expired_items)
            
            # Waste by category
            waste_by_category = {}
            for item in expired_items:
                product = self.db.products.find_one({"product_id": item['product_id']})
                if product:
                    category = product.get('category', 'unknown')
                    if category not in waste_by_category:
                        waste_by_category[category] = {"quantity": 0, "value": 0, "items": 0}
                    
                    waste_by_category[category]["quantity"] += item['quantity']
                    waste_by_category[category]["value"] += item['quantity'] * item.get('cost_per_unit', 0)
                    waste_by_category[category]["items"] += 1
            
            # Dynamic pricing impact (items sold with discount)
            discounted_sales = list(self.db.sales.find({
                "date": {"$gte": start_dt, "$lte": end_dt},
                "is_discounted": True
            }))
            
            waste_prevented = sum(sale['quantity_sold'] for sale in discounted_sales)
            revenue_recovered = sum(sale['revenue'] for sale in discounted_sales)
            
            # Environmental impact calculations
            co2_saved = waste_prevented * 2.5  # kg CO2 per kg food
            water_saved = waste_prevented * 1000  # liters per kg food
            
            return {
                "success": True,
                "report": {
                    "generated_at": datetime.now(),
                    "period": {
                        "start_date": start_dt,
                        "end_date": end_dt
                    },
                    "waste_metrics": {
                        "total_expired_quantity": total_expired_quantity,
                        "total_waste_value": total_waste_value,
                        "waste_by_category": waste_by_category,
                        "expired_items_count": len(expired_items)
                    },
                    "prevention_metrics": {
                        "waste_prevented_quantity": waste_prevented,
                        "revenue_recovered": revenue_recovered,
                        "discounted_sales_count": len(discounted_sales)
                    },
                    "environmental_impact": {
                        "co2_saved_kg": co2_saved,
                        "water_saved_liters": water_saved,
                        "equivalent_meals_saved": waste_prevented / 0.5  # Assuming 0.5kg per meal
                    }
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating waste report: {str(e)}"}
    
    def generate_financial_report(self, start_date, end_date):
        """Generate financial performance report"""
        try:
            start_dt = datetime.fromisoformat(start_date) if isinstance(start_date, str) else start_date
            end_dt = datetime.fromisoformat(end_date) if isinstance(end_date, str) else end_date
            
            # Revenue analysis
            revenue_pipeline = [
                {
                    "$match": {
                        "date": {"$gte": start_dt, "$lte": end_dt}
                    }
                },
                {
                    "$group": {
                        "_id": None,
                        "total_revenue": {"$sum": "$revenue"},
                        "total_quantity": {"$sum": "$quantity_sold"},
                        "average_price": {"$avg": "$price"},
                        "transactions": {"$sum": 1}
                    }
                }
            ]
            
            revenue_data = list(self.db.sales.aggregate(revenue_pipeline))
            revenue_summary = revenue_data[0] if revenue_data else {
                "total_revenue": 0, "total_quantity": 0, "average_price": 0, "transactions": 0
            }
            
            # Cost analysis (from purchase orders)
            cost_pipeline = [
                {
                    "$match": {
                        "created_at": {"$gte": start_dt, "$lte": end_dt},
                        "status": {"$in": ["completed", "received"]}
                    }
                },
                {
                    "$group": {
                        "_id": None,
                        "total_cost": {"$sum": "$total_amount"},
                        "orders_count": {"$sum": 1}
                    }
                }
            ]
            
            cost_data = list(self.db.purchase_orders.aggregate(cost_pipeline))
            cost_summary = cost_data[0] if cost_data else {"total_cost": 0, "orders_count": 0}
            
            # Inventory value
            inventory_value_pipeline = [
                {
                    "$match": {
                        "status": "active",
                        "quantity": {"$gt": 0}
                    }
                },
                {
                    "$group": {
                        "_id": None,
                        "total_inventory_value": {
                            "$sum": {"$multiply": ["$quantity", "$cost_per_unit"]}
                        },
                        "total_quantity": {"$sum": "$quantity"}
                    }
                }
            ]
            
            inventory_data = list(self.db.inventory.aggregate(inventory_value_pipeline))
            inventory_summary = inventory_data[0] if inventory_data else {
                "total_inventory_value": 0, "total_quantity": 0
            }
            
            # Calculate margins and ratios
            gross_profit = revenue_summary["total_revenue"] - cost_summary["total_cost"]
            gross_margin = (gross_profit / revenue_summary["total_revenue"] * 100) if revenue_summary["total_revenue"] > 0 else 0
            
            # Inventory turnover (simplified)
            inventory_turnover = (cost_summary["total_cost"] / inventory_summary["total_inventory_value"]) if inventory_summary["total_inventory_value"] > 0 else 0
            
            return {
                "success": True,
                "report": {
                    "generated_at": datetime.now(),
                    "period": {
                        "start_date": start_dt,
                        "end_date": end_dt
                    },
                    "revenue": revenue_summary,
                    "costs": cost_summary,
                    "inventory": inventory_summary,
                    "profitability": {
                        "gross_profit": gross_profit,
                        "gross_margin_percentage": gross_margin,
                        "inventory_turnover": inventory_turnover
                    }
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating financial report: {str(e)}"}
    
    def export_report_to_csv(self, report_data, report_type):
        """Export report data to CSV format"""
        try:
            if report_type == "inventory":
                df = pd.DataFrame(report_data["report"]["products"])
                # Select relevant columns
                columns = ["product_id", "name", "category", "current_stock", "reorder_level", 
                          "total_inventory_value", "batches_count", "expiring_soon"]
                df = df[columns]
                
            elif report_type == "sales":
                df = pd.DataFrame(report_data["report"]["sales_data"])
                
            elif report_type == "suppliers":
                df = pd.DataFrame(report_data["report"]["suppliers"])
                columns = ["supplier_code", "name", "total_orders", "completed_orders", 
                          "total_order_value", "completion_rate", "rating"]
                df = df[columns]
                
            else:
                return {"success": False, "message": "Unsupported report type for CSV export"}
            
            # Convert to CSV
            csv_data = df.to_csv(index=False)
            
            return {
                "success": True,
                "csv_data": csv_data,
                "filename": f"{report_type}_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error exporting to CSV: {str(e)}"}
    
    def get_dashboard_analytics(self):
        """Get key analytics for dashboard"""
        try:
            now = datetime.now()
            last_30_days = now - timedelta(days=30)
            
            # Sales trends (last 30 days)
            sales_trend = list(self.db.sales.aggregate([
                {
                    "$match": {
                        "date": {"$gte": last_30_days}
                    }
                },
                {
                    "$group": {
                        "_id": {
                            "year": {"$year": "$date"},
                            "month": {"$month": "$date"},
                            "day": {"$dayOfMonth": "$date"}
                        },
                        "daily_revenue": {"$sum": "$revenue"},
                        "daily_quantity": {"$sum": "$quantity_sold"}
                    }
                },
                {"$sort": {"_id": 1}}
            ]))
            
            # Top selling products
            top_products = list(self.db.sales.aggregate([
                {
                    "$match": {
                        "date": {"$gte": last_30_days}
                    }
                },
                {
                    "$group": {
                        "_id": "$product_id",
                        "product_name": {"$first": "$product_name"},
                        "total_quantity": {"$sum": "$quantity_sold"},
                        "total_revenue": {"$sum": "$revenue"}
                    }
                },
                {"$sort": {"total_revenue": -1}},
                {"$limit": 10}
            ]))
            
            # Category performance
            category_performance = list(self.db.sales.aggregate([
                {
                    "$match": {
                        "date": {"$gte": last_30_days}
                    }
                },
                {
                    "$lookup": {
                        "from": "products",
                        "localField": "product_id",
                        "foreignField": "product_id",
                        "as": "product_info"
                    }
                },
                {
                    "$unwind": "$product_info"
                },
                {
                    "$group": {
                        "_id": "$product_info.category",
                        "total_revenue": {"$sum": "$revenue"},
                        "total_quantity": {"$sum": "$quantity_sold"}
                    }
                },
                {"$sort": {"total_revenue": -1}}
            ]))
            
            return {
                "success": True,
                "analytics": {
                    "sales_trend": sales_trend,
                    "top_products": top_products,
                    "category_performance": category_performance,
                    "generated_at": now
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error generating analytics: {str(e)}"}
