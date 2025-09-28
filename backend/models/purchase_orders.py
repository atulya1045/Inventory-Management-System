from datetime import datetime, timedelta
from bson import ObjectId
import uuid

class PurchaseOrderManager:
    def __init__(self, db):
        self.db = db
        self.purchase_orders_collection = db.purchase_orders
        self.suppliers_collection = db.suppliers
        self.products_collection = db.products
        
        # Create indexes
        try:
            self.purchase_orders_collection.create_index("po_number", unique=True)
            self.purchase_orders_collection.create_index("supplier_id")
            self.purchase_orders_collection.create_index("status")
            self.purchase_orders_collection.create_index("created_at")
        except:
            pass
    
    def create_purchase_order(self, po_data, created_by):
        """Create a new purchase order"""
        try:
            # Validate required fields
            if not po_data.get('supplier_id'):
                return {"success": False, "message": "Supplier ID is required"}
            
            if not po_data.get('items') or len(po_data['items']) == 0:
                return {"success": False, "message": "At least one item is required"}
            
            # Validate supplier exists
            supplier = self.suppliers_collection.find_one({"_id": ObjectId(po_data['supplier_id'])})
            if not supplier:
                return {"success": False, "message": "Supplier not found"}
            
            # Generate PO number
            po_number = self.generate_po_number()
            
            # Process items and calculate totals
            processed_items = []
            subtotal = 0
            
            for item in po_data['items']:
                # Validate product exists
                product = self.products_collection.find_one({"product_id": item['product_id']})
                if not product:
                    return {"success": False, "message": f"Product {item['product_id']} not found"}
                
                quantity = float(item['quantity'])
                unit_price = float(item['unit_price'])
                line_total = quantity * unit_price
                
                processed_item = {
                    "product_id": item['product_id'],
                    "product_name": product['name'],
                    "quantity": quantity,
                    "unit_price": unit_price,
                    "line_total": line_total,
                    "received_quantity": 0,
                    "notes": item.get('notes', '')
                }
                
                processed_items.append(processed_item)
                subtotal += line_total
            
            # Calculate taxes and total
            tax_rate = po_data.get('tax_rate', 0) / 100
            tax_amount = subtotal * tax_rate
            shipping_cost = po_data.get('shipping_cost', 0)
            discount = po_data.get('discount', 0)
            total_amount = subtotal + tax_amount + shipping_cost - discount
            
            # Create PO document
            po_doc = {
                "po_number": po_number,
                "supplier_id": po_data['supplier_id'],
                "supplier_name": supplier['name'],
                "supplier_contact": supplier['contact_person'],
                "supplier_email": supplier['email'],
                "items": processed_items,
                "subtotal": subtotal,
                "tax_rate": po_data.get('tax_rate', 0),
                "tax_amount": tax_amount,
                "shipping_cost": shipping_cost,
                "discount": discount,
                "total_amount": total_amount,
                "currency": po_data.get('currency', 'USD'),
                "status": "draft",
                "priority": po_data.get('priority', 'medium'),
                "expected_delivery_date": po_data.get('expected_delivery_date'),
                "delivery_address": po_data.get('delivery_address', {}),
                "payment_terms": po_data.get('payment_terms', supplier.get('payment_terms', {})),
                "notes": po_data.get('notes', ''),
                "created_by": created_by,
                "created_at": datetime.now(),
                "updated_at": datetime.now(),
                "approved_by": None,
                "approved_at": None,
                "sent_at": None,
                "received_at": None,
                "workflow_history": [
                    {
                        "action": "created",
                        "user": created_by,
                        "timestamp": datetime.now(),
                        "notes": "Purchase order created"
                    }
                ]
            }
            
            result = self.purchase_orders_collection.insert_one(po_doc)
            
            if result.inserted_id:
                return {
                    "success": True,
                    "message": "Purchase order created successfully",
                    "po_id": str(result.inserted_id),
                    "po_number": po_number
                }
            else:
                return {"success": False, "message": "Failed to create purchase order"}
                
        except Exception as e:
            return {"success": False, "message": f"Error creating purchase order: {str(e)}"}
    
    def get_purchase_orders(self, filters=None, page=1, limit=20):
        """Get purchase orders with pagination and filtering"""
        try:
            query = {}
            
            if filters:
                if filters.get('status'):
                    query['status'] = filters['status']
                
                if filters.get('supplier_id'):
                    query['supplier_id'] = filters['supplier_id']
                
                if filters.get('priority'):
                    query['priority'] = filters['priority']
                
                if filters.get('date_from'):
                    query['created_at'] = {'$gte': datetime.fromisoformat(filters['date_from'])}
                
                if filters.get('date_to'):
                    if 'created_at' in query:
                        query['created_at']['$lte'] = datetime.fromisoformat(filters['date_to'])
                    else:
                        query['created_at'] = {'$lte': datetime.fromisoformat(filters['date_to'])}
                
                if filters.get('search'):
                    search_term = filters['search']
                    query['$or'] = [
                        {'po_number': {'$regex': search_term, '$options': 'i'}},
                        {'supplier_name': {'$regex': search_term, '$options': 'i'}}
                    ]
            
            # Calculate skip value for pagination
            skip = (page - 1) * limit
            
            # Get purchase orders
            pos = list(self.purchase_orders_collection.find(query)
                      .skip(skip)
                      .limit(limit)
                      .sort('created_at', -1))
            
            # Convert ObjectId to string
            for po in pos:
                po['_id'] = str(po['_id'])
            
            # Get total count
            total_count = self.purchase_orders_collection.count_documents(query)
            
            return {
                "success": True,
                "purchase_orders": pos,
                "pagination": {
                    "current_page": page,
                    "total_pages": (total_count + limit - 1) // limit,
                    "total_count": total_count,
                    "has_next": skip + limit < total_count,
                    "has_prev": page > 1
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching purchase orders: {str(e)}"}
    
    def get_purchase_order_by_id(self, po_id):
        """Get purchase order by ID"""
        try:
            po = self.purchase_orders_collection.find_one({"_id": ObjectId(po_id)})
            
            if po:
                po['_id'] = str(po['_id'])
                return {"success": True, "purchase_order": po}
            else:
                return {"success": False, "message": "Purchase order not found"}
                
        except Exception as e:
            return {"success": False, "message": f"Error fetching purchase order: {str(e)}"}
    
    def update_purchase_order_status(self, po_id, new_status, user_id, notes=None):
        """Update purchase order status"""
        try:
            valid_statuses = ['draft', 'pending_approval', 'approved', 'sent', 'received', 'cancelled', 'completed']
            
            if new_status not in valid_statuses:
                return {"success": False, "message": "Invalid status"}
            
            # Get current PO
            po = self.purchase_orders_collection.find_one({"_id": ObjectId(po_id)})
            if not po:
                return {"success": False, "message": "Purchase order not found"}
            
            # Validate status transition
            current_status = po['status']
            if not self.is_valid_status_transition(current_status, new_status):
                return {"success": False, "message": f"Cannot change status from {current_status} to {new_status}"}
            
            # Prepare update data
            update_data = {
                "status": new_status,
                "updated_at": datetime.now()
            }
            
            # Add specific fields based on status
            if new_status == 'approved':
                update_data["approved_by"] = user_id
                update_data["approved_at"] = datetime.now()
            elif new_status == 'sent':
                update_data["sent_at"] = datetime.now()
            elif new_status == 'received':
                update_data["received_at"] = datetime.now()
            
            # Add to workflow history
            workflow_entry = {
                "action": f"status_changed_to_{new_status}",
                "user": user_id,
                "timestamp": datetime.now(),
                "notes": notes or f"Status changed to {new_status}"
            }
            
            result = self.purchase_orders_collection.update_one(
                {"_id": ObjectId(po_id)},
                {
                    "$set": update_data,
                    "$push": {"workflow_history": workflow_entry}
                }
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": f"Status updated to {new_status}"}
            else:
                return {"success": False, "message": "Failed to update status"}
                
        except Exception as e:
            return {"success": False, "message": f"Error updating status: {str(e)}"}
    
    def receive_items(self, po_id, received_items, user_id):
        """Record received items for a purchase order"""
        try:
            po = self.purchase_orders_collection.find_one({"_id": ObjectId(po_id)})
            if not po:
                return {"success": False, "message": "Purchase order not found"}
            
            if po['status'] not in ['approved', 'sent', 'partially_received']:
                return {"success": False, "message": "Cannot receive items for this purchase order status"}
            
            # Update received quantities
            updated_items = []
            total_received = 0
            total_ordered = 0
            
            for po_item in po['items']:
                received_qty = 0
                
                # Find matching received item
                for received_item in received_items:
                    if received_item['product_id'] == po_item['product_id']:
                        received_qty = float(received_item['quantity'])
                        break
                
                # Update item
                updated_item = po_item.copy()
                updated_item['received_quantity'] += received_qty
                
                # Ensure received quantity doesn't exceed ordered quantity
                if updated_item['received_quantity'] > updated_item['quantity']:
                    updated_item['received_quantity'] = updated_item['quantity']
                
                updated_items.append(updated_item)
                
                total_received += updated_item['received_quantity']
                total_ordered += updated_item['quantity']
            
            # Determine new status
            if total_received >= total_ordered:
                new_status = 'completed'
            elif total_received > 0:
                new_status = 'partially_received'
            else:
                new_status = po['status']
            
            # Update purchase order
            update_data = {
                "items": updated_items,
                "status": new_status,
                "updated_at": datetime.now()
            }
            
            if new_status == 'completed':
                update_data["received_at"] = datetime.now()
            
            # Add to workflow history
            workflow_entry = {
                "action": "items_received",
                "user": user_id,
                "timestamp": datetime.now(),
                "notes": f"Received items: {', '.join([f'{item[\"product_id\"]}: {item[\"quantity\"]}' for item in received_items])}"
            }
            
            result = self.purchase_orders_collection.update_one(
                {"_id": ObjectId(po_id)},
                {
                    "$set": update_data,
                    "$push": {"workflow_history": workflow_entry}
                }
            )
            
            if result.modified_count > 0:
                # Update inventory for received items
                self.update_inventory_from_receipt(received_items, po)
                
                return {"success": True, "message": "Items received successfully", "new_status": new_status}
            else:
                return {"success": False, "message": "Failed to update received items"}
                
        except Exception as e:
            return {"success": False, "message": f"Error receiving items: {str(e)}"}
    
    def update_inventory_from_receipt(self, received_items, po):
        """Update inventory when items are received"""
        try:
            for item in received_items:
                quantity = float(item['quantity'])
                
                # Update product stock
                self.products_collection.update_one(
                    {"product_id": item['product_id']},
                    {"$inc": {"current_stock": quantity}}
                )
                
                # Create inventory batch
                batch_doc = {
                    "product_id": item['product_id'],
                    "batch_id": f"PO_{po['po_number']}_{item['product_id']}_{datetime.now().strftime('%Y%m%d')}",
                    "quantity": quantity,
                    "received_date": datetime.now(),
                    "expiry_date": datetime.now() + timedelta(days=item.get('shelf_life_days', 30)),
                    "supplier": po['supplier_name'],
                    "cost_per_unit": next((po_item['unit_price'] for po_item in po['items'] if po_item['product_id'] == item['product_id']), 0),
                    "po_number": po['po_number']
                }
                
                self.db.inventory.insert_one(batch_doc)
                
        except Exception as e:
            print(f"Error updating inventory: {str(e)}")
    
    def get_po_statistics(self):
        """Get purchase order statistics"""
        try:
            # Status distribution
            status_pipeline = [
                {"$group": {"_id": "$status", "count": {"$sum": 1}, "total_amount": {"$sum": "$total_amount"}}},
                {"$sort": {"count": -1}}
            ]
            
            status_stats = list(self.purchase_orders_collection.aggregate(status_pipeline))
            
            # Monthly trends
            monthly_pipeline = [
                {
                    "$group": {
                        "_id": {
                            "year": {"$year": "$created_at"},
                            "month": {"$month": "$created_at"}
                        },
                        "count": {"$sum": 1},
                        "total_amount": {"$sum": "$total_amount"}
                    }
                },
                {"$sort": {"_id.year": -1, "_id.month": -1}},
                {"$limit": 12}
            ]
            
            monthly_stats = list(self.purchase_orders_collection.aggregate(monthly_pipeline))
            
            # Top suppliers
            supplier_pipeline = [
                {"$match": {"status": {"$ne": "cancelled"}}},
                {
                    "$group": {
                        "_id": "$supplier_id",
                        "supplier_name": {"$first": "$supplier_name"},
                        "total_orders": {"$sum": 1},
                        "total_amount": {"$sum": "$total_amount"}
                    }
                },
                {"$sort": {"total_amount": -1}},
                {"$limit": 5}
            ]
            
            top_suppliers = list(self.purchase_orders_collection.aggregate(supplier_pipeline))
            
            return {
                "success": True,
                "statistics": {
                    "status_distribution": status_stats,
                    "monthly_trends": monthly_stats,
                    "top_suppliers": top_suppliers
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching statistics: {str(e)}"}
    
    def is_valid_status_transition(self, current_status, new_status):
        """Check if status transition is valid"""
        valid_transitions = {
            'draft': ['pending_approval', 'cancelled'],
            'pending_approval': ['approved', 'draft', 'cancelled'],
            'approved': ['sent', 'cancelled'],
            'sent': ['received', 'partially_received', 'cancelled'],
            'partially_received': ['completed', 'cancelled'],
            'received': ['completed'],
            'cancelled': [],
            'completed': []
        }
        
        return new_status in valid_transitions.get(current_status, [])
    
    def generate_po_number(self):
        """Generate unique PO number"""
        today = datetime.now()
        prefix = f"PO{today.strftime('%Y%m')}"
        
        # Find the last PO number for this month
        last_po = self.purchase_orders_collection.find_one(
            {"po_number": {"$regex": f"^{prefix}"}},
            sort=[("po_number", -1)]
        )
        
        if last_po:
            last_number = int(last_po['po_number'][-4:])
            new_number = last_number + 1
        else:
            new_number = 1
        
        return f"{prefix}{new_number:04d}"
