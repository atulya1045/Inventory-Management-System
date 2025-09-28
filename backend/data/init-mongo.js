// MongoDB initialization script
db = db.getSiblingDB('inventory_system');

// Create collections with indexes
db.createCollection('products');
db.createCollection('sales');
db.createCollection('inventory');
db.createCollection('alerts');
db.createCollection('pricing_history');
db.createCollection('waste_tracking');
db.createCollection('users');
db.createCollection('suppliers');
db.createCollection('purchase_orders');
db.createCollection('inventory_movements');
db.createCollection('stock_adjustments');

// Create indexes for better performance
db.products.createIndex({ "product_id": 1 }, { unique: true });
db.sales.createIndex({ "product_id": 1, "date": 1 });
db.inventory.createIndex({ "product_id": 1, "expiry_date": 1 });
db.inventory.createIndex({ "product_id": 1, "batch_id": 1 }, { unique: true });
db.alerts.createIndex({ "status": 1, "created_at": 1 });
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "username": 1 }, { unique: true });
db.suppliers.createIndex({ "supplier_code": 1 }, { unique: true });
db.suppliers.createIndex({ "email": 1 }, { unique: true });
db.purchase_orders.createIndex({ "po_number": 1 }, { unique: true });
db.purchase_orders.createIndex({ "supplier_id": 1 });
db.inventory_movements.createIndex({ "product_id": 1, "movement_date": 1 });
db.stock_adjustments.createIndex({ "product_id": 1, "adjusted_at": 1 });
db.pricing_history.createIndex({ "product_id": 1, "applied_at": 1 });
db.waste_tracking.createIndex({ "date": 1 });

print('Database initialized successfully!');
