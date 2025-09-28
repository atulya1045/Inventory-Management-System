from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required, get_jwt_identity, create_access_token
from pymongo import MongoClient
from datetime import datetime, timedelta
import pandas as pd
import numpy as np
from config import Config
from models.forecasting import DemandForecaster
from models.alerts import AlertSystem
from models.pricing import DynamicPricer
from models.auth import AuthManager
from models.suppliers import SupplierManager
from models.purchase_orders import PurchaseOrderManager
from models.inventory_tracking import InventoryTracker
from models.reports import ReportsManager
from data.etl_pipeline import ETLPipeline
import json
from bson import ObjectId
from functools import wraps

app = Flask(__name__)
app.config.from_object(Config)

# Configure CORS
CORS(app, origins=[
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001"
], supports_credentials=True)

# Configure JWT
app.config['JWT_SECRET_KEY'] = app.config['SECRET_KEY']
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)
app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=30)
jwt = JWTManager(app)

# MongoDB connection
client = MongoClient(app.config['MONGODB_URI'])
db = client[app.config['DATABASE_NAME']]

# Initialize components
forecaster = DemandForecaster(db)
alert_system = AlertSystem(db)
pricer = DynamicPricer(db)
etl_pipeline = ETLPipeline(db)
auth_manager = AuthManager(db)
supplier_manager = SupplierManager(db)
po_manager = PurchaseOrderManager(db)
inventory_tracker = InventoryTracker(db)
reports_manager = ReportsManager(db)

# Create default admin user
auth_manager.create_default_admin()

class JSONEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, ObjectId):
            return str(o)
        if isinstance(o, datetime):
            return o.isoformat()
        return json.JSONEncoder.default(self, o)

app.json_encoder = JSONEncoder

# Permission decorator
def require_permission(permission):
    def decorator(f):
        @wraps(f)
        @jwt_required()
        def decorated_function(*args, **kwargs):
            current_user = get_jwt_identity()
            user_permissions = current_user.get('permissions', [])
            
            if permission not in user_permissions and 'admin' not in current_user.get('role', ''):
                return jsonify({'error': 'Insufficient permissions'}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# Authentication endpoints
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        result = auth_manager.register_user(
            username=data.get('username'),
            email=data.get('email'),
            password=data.get('password'),
            first_name=data.get('first_name', ''),
            last_name=data.get('last_name', ''),
            role=data.get('role', 'user')
        )
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        result = auth_manager.login_user(
            email_or_username=data.get('email_or_username'),
            password=data.get('password')
        )
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 401
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token"""
    try:
        current_user = get_jwt_identity()
        new_token = create_access_token(identity=current_user)
        return jsonify({'access_token': new_token}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get current user profile"""
    try:
        current_user = get_jwt_identity()
        user = auth_manager.get_user_by_id(current_user['user_id'])
        
        if user:
            return jsonify({'user': user}), 200
        else:
            return jsonify({'error': 'User not found'}), 404
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        success = auth_manager.update_user_profile(current_user['user_id'], data)
        
        if success:
            return jsonify({'message': 'Profile updated successfully'}), 200
        else:
            return jsonify({'error': 'Failed to update profile'}), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Change user password"""
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        result = auth_manager.change_password(
            user_id=current_user['user_id'],
            current_password=data.get('current_password'),
            new_password=data.get('new_password')
        )
        
        if result['success']:
            return jsonify(result), 200
        else:
            return jsonify(result), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.now()})

@app.route('/api/upload-data', methods=['POST'])
@jwt_required()
@require_permission('manage_products')
def upload_data():
    """Upload and process CSV sales data"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not file.filename.endswith('.csv'):
            return jsonify({'error': 'File must be CSV format'}), 400
        
        # Process the uploaded file
        result = etl_pipeline.process_csv_file(file)
        
        return jsonify({
            'message': 'Data uploaded successfully',
            'records_processed': result['records_processed'],
            'timestamp': datetime.now()
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/products', methods=['GET'])
def get_products():
    """Get all products with current inventory"""
    try:
        products = list(db.products.find())
        return jsonify(products)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/forecast/<product_id>', methods=['GET'])
def get_forecast(product_id):
    """Get demand forecast for a specific product"""
    try:
        days = request.args.get('days', app.config['FORECAST_DAYS'], type=int)
        forecast = forecaster.predict_demand(product_id, days)
        return jsonify(forecast)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/alerts', methods=['GET'])
def get_alerts():
    """Get current alerts (expiry, low stock, etc.)"""
    try:
        alerts = alert_system.get_current_alerts()
        return jsonify(alerts)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/pricing/dynamic', methods=['GET'])
def get_dynamic_pricing():
    """Get products with dynamic pricing recommendations"""
    try:
        pricing_data = pricer.get_dynamic_pricing_recommendations()
        return jsonify(pricing_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """Get dashboard statistics"""
    try:
        stats = {
            'total_products': db.products.count_documents({}),
            'active_alerts': len(alert_system.get_current_alerts()),
            'products_near_expiry': db.inventory.count_documents({
                'expiry_date': {'$lte': datetime.now() + timedelta(days=3)}
            }),
            'total_sales_today': db.sales.count_documents({
                'date': {'$gte': datetime.now().replace(hour=0, minute=0, second=0)}
            }),
            'waste_reduction_percentage': calculate_waste_reduction(),
            'revenue_from_dynamic_pricing': calculate_dynamic_pricing_revenue()
        }
        return jsonify(stats)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/sustainability/metrics', methods=['GET'])
def get_sustainability_metrics():
    """Get sustainability and waste reduction metrics"""
    try:
        # Calculate waste reduction over time
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)
        
        waste_data = list(db.waste_tracking.find({
            'date': {'$gte': start_date, '$lte': end_date}
        }).sort('date', 1))
        
        metrics = {
            'waste_reduction_trend': waste_data,
            'total_waste_prevented': sum(item.get('waste_prevented', 0) for item in waste_data),
            'revenue_saved': sum(item.get('revenue_saved', 0) for item in waste_data),
            'environmental_impact': calculate_environmental_impact(waste_data)
        }
        
        return jsonify(metrics)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/replenishment/suggestions', methods=['GET'])
def get_replenishment_suggestions():
    """Get replenishment suggestions based on forecasts"""
    try:
        suggestions = []
        products = db.products.find()
        
        for product in products:
            product_id = str(product['_id'])
            forecast = forecaster.predict_demand(product_id, 7)
            current_stock = product.get('current_stock', 0)
            
            predicted_demand = sum(forecast.get('predictions', []))
            
            if current_stock < predicted_demand * 1.2:  # 20% buffer
                suggestions.append({
                    'product_id': product_id,
                    'product_name': product['name'],
                    'current_stock': current_stock,
                    'predicted_demand': predicted_demand,
                    'suggested_order': max(0, predicted_demand * 1.5 - current_stock),
                    'urgency': 'high' if current_stock < predicted_demand else 'medium'
                })
        
        return jsonify(suggestions)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def calculate_waste_reduction():
    """Calculate waste reduction percentage"""
    try:
        # Compare waste in last 30 days vs previous 30 days
        now = datetime.now()
        current_period_start = now - timedelta(days=30)
        previous_period_start = now - timedelta(days=60)
        
        current_waste = db.waste_tracking.aggregate([
            {'$match': {'date': {'$gte': current_period_start}}},
            {'$group': {'_id': None, 'total': {'$sum': '$waste_amount'}}}
        ])
        
        previous_waste = db.waste_tracking.aggregate([
            {'$match': {'date': {'$gte': previous_period_start, '$lt': current_period_start}}},
            {'$group': {'_id': None, 'total': {'$sum': '$waste_amount'}}}
        ])
        
        current_total = list(current_waste)
        previous_total = list(previous_waste)
        
        if current_total and previous_total:
            current_val = current_total[0]['total']
            previous_val = previous_total[0]['total']
            if previous_val > 0:
                return ((previous_val - current_val) / previous_val) * 100
        
        return 0
    except:
        return 0

def calculate_dynamic_pricing_revenue():
    """Calculate additional revenue from dynamic pricing"""
    try:
        # Calculate revenue from discounted items in last 30 days
        start_date = datetime.now() - timedelta(days=30)
        
        revenue = db.sales.aggregate([
            {'$match': {
                'date': {'$gte': start_date},
                'is_discounted': True
            }},
            {'$group': {'_id': None, 'total': {'$sum': '$revenue'}}}
        ])
        
        result = list(revenue)
        return result[0]['total'] if result else 0
    except:
        return 0

def calculate_environmental_impact(waste_data):
    """Calculate environmental impact metrics"""
    total_waste_prevented = sum(item.get('waste_prevented', 0) for item in waste_data)
    
    # Rough estimates for environmental impact
    co2_saved = total_waste_prevented * 2.5  # kg CO2 per kg food waste
    water_saved = total_waste_prevented * 1000  # liters per kg food
    
    return {
        'co2_saved_kg': co2_saved,
        'water_saved_liters': water_saved,
        'waste_prevented_kg': total_waste_prevented
    }

# Supplier Management Endpoints
@app.route('/api/suppliers', methods=['POST'])
@jwt_required()
@require_permission('manage_suppliers')
def create_supplier():
    """Create a new supplier"""
    try:
        data = request.get_json()
        result = supplier_manager.create_supplier(data)
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/suppliers', methods=['GET'])
@jwt_required()
@require_permission('view_suppliers')
def get_suppliers():
    """Get suppliers with pagination and filtering"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        
        filters = {}
        if request.args.get('status'):
            filters['status'] = request.args.get('status')
        if request.args.get('category'):
            filters['category'] = request.args.get('category')
        if request.args.get('search'):
            filters['search'] = request.args.get('search')
        
        result = supplier_manager.get_suppliers(filters, page, limit)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/suppliers/<supplier_id>', methods=['GET'])
@jwt_required()
@require_permission('view_suppliers')
def get_supplier(supplier_id):
    """Get supplier by ID"""
    try:
        result = supplier_manager.get_supplier_by_id(supplier_id)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 404
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Purchase Order Management Endpoints
@app.route('/api/purchase-orders', methods=['POST'])
@jwt_required()
@require_permission('create_orders')
def create_purchase_order():
    """Create a new purchase order"""
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        result = po_manager.create_purchase_order(data, current_user['user_id'])
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/purchase-orders', methods=['GET'])
@jwt_required()
@require_permission('view_orders')
def get_purchase_orders():
    """Get purchase orders with pagination and filtering"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        
        filters = {}
        if request.args.get('status'):
            filters['status'] = request.args.get('status')
        if request.args.get('supplier_id'):
            filters['supplier_id'] = request.args.get('supplier_id')
        
        result = po_manager.get_purchase_orders(filters, page, limit)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Inventory Tracking Endpoints
@app.route('/api/inventory/add-stock', methods=['POST'])
@jwt_required()
@require_permission('update_inventory')
def add_inventory_stock():
    """Add stock to inventory"""
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        result = inventory_tracker.add_stock(data, current_user['user_id'])
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Reports Endpoints
@app.route('/api/reports/inventory', methods=['GET'])
@jwt_required()
@require_permission('view_reports')
def get_inventory_report():
    """Generate inventory report"""
    try:
        filters = {}
        if request.args.get('category'):
            filters['category'] = request.args.get('category')
        if request.args.get('low_stock_only') == 'true':
            filters['low_stock_only'] = True
        
        result = reports_manager.generate_inventory_report(filters)
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/analytics', methods=['GET'])
@jwt_required()
@require_permission('view_reports')
def get_dashboard_analytics():
    """Get dashboard analytics"""
    try:
        result = reports_manager.get_dashboard_analytics()
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=app.config['DEBUG'], host='0.0.0.0', port=5000)
