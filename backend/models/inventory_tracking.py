from datetime import datetime, timedelta
from bson import ObjectId
import uuid

class InventoryTracker:
    def __init__(self, db):
        self.db = db
        self.inventory_collection = db.inventory
        self.products_collection = db.products
        self.inventory_movements = db.inventory_movements
        self.stock_adjustments = db.stock_adjustments
        
        # Create indexes
        try:
            self.inventory_collection.create_index([("product_id", 1), ("batch_id", 1)], unique=True)
            self.inventory_movements.create_index("product_id")
            self.inventory_movements.create_index("movement_date")
            self.stock_adjustments.create_index("product_id")
        except:
            pass
    
    def add_stock(self, stock_data, user_id):
        """Add stock to inventory"""
        try:
            # Validate required fields
            required_fields = ['product_id', 'quantity', 'batch_id', 'expiry_date', 'cost_per_unit']
            for field in required_fields:
                if field not in stock_data:
                    return {"success": False, "message": f"{field} is required"}
            
            # Validate product exists
            product = self.products_collection.find_one({"product_id": stock_data['product_id']})
            if not product:
                return {"success": False, "message": "Product not found"}
            
            # Check if batch already exists
            existing_batch = self.inventory_collection.find_one({
                "product_id": stock_data['product_id'],
                "batch_id": stock_data['batch_id']
            })
            
            if existing_batch:
                return {"success": False, "message": "Batch ID already exists for this product"}
            
            # Create inventory record
            inventory_doc = {
                "product_id": stock_data['product_id'],
                "product_name": product['name'],
                "batch_id": stock_data['batch_id'],
                "quantity": float(stock_data['quantity']),
                "original_quantity": float(stock_data['quantity']),
                "received_date": stock_data.get('received_date', datetime.now()),
                "expiry_date": datetime.fromisoformat(stock_data['expiry_date']) if isinstance(stock_data['expiry_date'], str) else stock_data['expiry_date'],
                "supplier": stock_data.get('supplier', ''),
                "cost_per_unit": float(stock_data['cost_per_unit']),
                "location": stock_data.get('location', ''),
                "barcode": stock_data.get('barcode', ''),
                "status": "active",
                "created_by": user_id,
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }
            
            result = self.inventory_collection.insert_one(inventory_doc)
            
            if result.inserted_id:
                # Update product stock
                self.products_collection.update_one(
                    {"product_id": stock_data['product_id']},
                    {"$inc": {"current_stock": float(stock_data['quantity'])}}
                )
                
                # Record movement
                self.record_movement(
                    product_id=stock_data['product_id'],
                    movement_type="stock_in",
                    quantity=float(stock_data['quantity']),
                    batch_id=stock_data['batch_id'],
                    reference_type="manual_addition",
                    reference_id=str(result.inserted_id),
                    user_id=user_id,
                    notes=stock_data.get('notes', 'Manual stock addition')
                )
                
                return {
                    "success": True,
                    "message": "Stock added successfully",
                    "inventory_id": str(result.inserted_id)
                }
            else:
                return {"success": False, "message": "Failed to add stock"}
                
        except Exception as e:
            return {"success": False, "message": f"Error adding stock: {str(e)}"}
    
    def remove_stock(self, product_id, quantity, reason, user_id, batch_id=None):
        """Remove stock from inventory (FIFO by default)"""
        try:
            quantity = float(quantity)
            
            # Validate product exists
            product = self.products_collection.find_one({"product_id": product_id})
            if not product:
                return {"success": False, "message": "Product not found"}
            
            # Check available stock
            if product.get('current_stock', 0) < quantity:
                return {"success": False, "message": "Insufficient stock available"}
            
            # Get inventory batches (FIFO - oldest first)
            query = {"product_id": product_id, "quantity": {"$gt": 0}, "status": "active"}
            if batch_id:
                query["batch_id"] = batch_id
            
            batches = list(self.inventory_collection.find(query).sort("received_date", 1))
            
            if not batches:
                return {"success": False, "message": "No active inventory batches found"}
            
            # Remove stock from batches
            remaining_to_remove = quantity
            updated_batches = []
            
            for batch in batches:
                if remaining_to_remove <= 0:
                    break
                
                batch_quantity = batch['quantity']
                
                if batch_quantity <= remaining_to_remove:
                    # Remove entire batch
                    remove_from_batch = batch_quantity
                    new_quantity = 0
                    batch_status = "depleted"
                else:
                    # Partial removal
                    remove_from_batch = remaining_to_remove
                    new_quantity = batch_quantity - remaining_to_remove
                    batch_status = "active"
                
                # Update batch
                self.inventory_collection.update_one(
                    {"_id": batch["_id"]},
                    {
                        "$set": {
                            "quantity": new_quantity,
                            "status": batch_status,
                            "updated_at": datetime.now()
                        }
                    }
                )
                
                # Record movement
                self.record_movement(
                    product_id=product_id,
                    movement_type="stock_out",
                    quantity=remove_from_batch,
                    batch_id=batch['batch_id'],
                    reference_type="manual_removal",
                    reference_id=str(batch["_id"]),
                    user_id=user_id,
                    notes=f"Stock removal - {reason}"
                )
                
                updated_batches.append({
                    "batch_id": batch['batch_id'],
                    "removed_quantity": remove_from_batch,
                    "remaining_quantity": new_quantity
                })
                
                remaining_to_remove -= remove_from_batch
            
            # Update product stock
            self.products_collection.update_one(
                {"product_id": product_id},
                {"$inc": {"current_stock": -quantity}}
            )
            
            return {
                "success": True,
                "message": "Stock removed successfully",
                "removed_quantity": quantity,
                "updated_batches": updated_batches
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error removing stock: {str(e)}"}
    
    def adjust_stock(self, product_id, new_quantity, reason, user_id):
        """Adjust stock to a specific quantity"""
        try:
            new_quantity = float(new_quantity)
            
            # Get current stock
            product = self.products_collection.find_one({"product_id": product_id})
            if not product:
                return {"success": False, "message": "Product not found"}
            
            current_stock = product.get('current_stock', 0)
            adjustment = new_quantity - current_stock
            
            if adjustment == 0:
                return {"success": False, "message": "No adjustment needed"}
            
            # Record adjustment
            adjustment_doc = {
                "product_id": product_id,
                "product_name": product['name'],
                "old_quantity": current_stock,
                "new_quantity": new_quantity,
                "adjustment": adjustment,
                "reason": reason,
                "adjusted_by": user_id,
                "adjusted_at": datetime.now()
            }
            
            self.stock_adjustments.insert_one(adjustment_doc)
            
            # Update product stock
            self.products_collection.update_one(
                {"product_id": product_id},
                {"$set": {"current_stock": new_quantity}}
            )
            
            # Record movement
            movement_type = "adjustment_in" if adjustment > 0 else "adjustment_out"
            self.record_movement(
                product_id=product_id,
                movement_type=movement_type,
                quantity=abs(adjustment),
                reference_type="stock_adjustment",
                reference_id=str(adjustment_doc.get('_id')),
                user_id=user_id,
                notes=f"Stock adjustment - {reason}"
            )
            
            return {
                "success": True,
                "message": "Stock adjusted successfully",
                "old_quantity": current_stock,
                "new_quantity": new_quantity,
                "adjustment": adjustment
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error adjusting stock: {str(e)}"}
    
    def transfer_stock(self, product_id, from_location, to_location, quantity, user_id, notes=""):
        """Transfer stock between locations"""
        try:
            quantity = float(quantity)
            
            # Validate locations are different
            if from_location == to_location:
                return {"success": False, "message": "Source and destination locations must be different"}
            
            # Get inventory from source location
            source_batches = list(self.inventory_collection.find({
                "product_id": product_id,
                "location": from_location,
                "quantity": {"$gt": 0},
                "status": "active"
            }).sort("received_date", 1))
            
            if not source_batches:
                return {"success": False, "message": "No stock available at source location"}
            
            # Check if enough stock available
            total_available = sum(batch['quantity'] for batch in source_batches)
            if total_available < quantity:
                return {"success": False, "message": f"Insufficient stock. Available: {total_available}"}
            
            # Transfer stock
            remaining_to_transfer = quantity
            transferred_batches = []
            
            for batch in source_batches:
                if remaining_to_transfer <= 0:
                    break
                
                batch_quantity = batch['quantity']
                
                if batch_quantity <= remaining_to_transfer:
                    # Transfer entire batch
                    transfer_quantity = batch_quantity
                    # Update source batch location or mark as transferred
                    self.inventory_collection.update_one(
                        {"_id": batch["_id"]},
                        {"$set": {"location": to_location, "updated_at": datetime.now()}}
                    )
                else:
                    # Partial transfer - create new batch at destination
                    transfer_quantity = remaining_to_transfer
                    
                    # Reduce source batch quantity
                    self.inventory_collection.update_one(
                        {"_id": batch["_id"]},
                        {
                            "$set": {
                                "quantity": batch_quantity - transfer_quantity,
                                "updated_at": datetime.now()
                            }
                        }
                    )
                    
                    # Create new batch at destination
                    new_batch = batch.copy()
                    new_batch.pop('_id')
                    new_batch['batch_id'] = f"{batch['batch_id']}_T{datetime.now().strftime('%Y%m%d%H%M%S')}"
                    new_batch['quantity'] = transfer_quantity
                    new_batch['location'] = to_location
                    new_batch['created_at'] = datetime.now()
                    new_batch['updated_at'] = datetime.now()
                    
                    self.inventory_collection.insert_one(new_batch)
                
                # Record movements
                self.record_movement(
                    product_id=product_id,
                    movement_type="transfer_out",
                    quantity=transfer_quantity,
                    batch_id=batch['batch_id'],
                    reference_type="location_transfer",
                    user_id=user_id,
                    notes=f"Transfer from {from_location} to {to_location} - {notes}"
                )
                
                self.record_movement(
                    product_id=product_id,
                    movement_type="transfer_in",
                    quantity=transfer_quantity,
                    batch_id=batch['batch_id'],
                    reference_type="location_transfer",
                    user_id=user_id,
                    notes=f"Transfer from {from_location} to {to_location} - {notes}"
                )
                
                transferred_batches.append({
                    "batch_id": batch['batch_id'],
                    "transferred_quantity": transfer_quantity
                })
                
                remaining_to_transfer -= transfer_quantity
            
            return {
                "success": True,
                "message": "Stock transferred successfully",
                "transferred_quantity": quantity,
                "from_location": from_location,
                "to_location": to_location,
                "transferred_batches": transferred_batches
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error transferring stock: {str(e)}"}
    
    def get_inventory_by_product(self, product_id):
        """Get inventory details for a specific product"""
        try:
            inventory = list(self.inventory_collection.find({
                "product_id": product_id,
                "status": "active"
            }).sort("expiry_date", 1))
            
            for item in inventory:
                item['_id'] = str(item['_id'])
                # Calculate days until expiry
                if item['expiry_date']:
                    days_until_expiry = (item['expiry_date'] - datetime.now()).days
                    item['days_until_expiry'] = days_until_expiry
                    item['is_expired'] = days_until_expiry < 0
                    item['is_near_expiry'] = 0 <= days_until_expiry <= 3
            
            return {"success": True, "inventory": inventory}
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching inventory: {str(e)}"}
    
    def get_low_stock_items(self, threshold_percentage=20):
        """Get items with low stock levels"""
        try:
            pipeline = [
                {
                    "$addFields": {
                        "stock_percentage": {
                            "$cond": {
                                "if": {"$gt": ["$reorder_level", 0]},
                                "then": {"$multiply": [{"$divide": ["$current_stock", "$reorder_level"]}, 100]},
                                "else": 100
                            }
                        }
                    }
                },
                {
                    "$match": {
                        "stock_percentage": {"$lt": threshold_percentage * 5}  # Adjust threshold
                    }
                },
                {
                    "$sort": {"stock_percentage": 1}
                }
            ]
            
            low_stock_items = list(self.products_collection.aggregate(pipeline))
            
            for item in low_stock_items:
                item['_id'] = str(item['_id'])
            
            return {"success": True, "low_stock_items": low_stock_items}
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching low stock items: {str(e)}"}
    
    def get_expiring_items(self, days_ahead=7):
        """Get items expiring within specified days"""
        try:
            expiry_date = datetime.now() + timedelta(days=days_ahead)
            
            expiring_items = list(self.inventory_collection.find({
                "expiry_date": {"$lte": expiry_date},
                "quantity": {"$gt": 0},
                "status": "active"
            }).sort("expiry_date", 1))
            
            for item in expiring_items:
                item['_id'] = str(item['_id'])
                days_until_expiry = (item['expiry_date'] - datetime.now()).days
                item['days_until_expiry'] = days_until_expiry
                item['is_expired'] = days_until_expiry < 0
            
            return {"success": True, "expiring_items": expiring_items}
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching expiring items: {str(e)}"}
    
    def record_movement(self, product_id, movement_type, quantity, batch_id=None, reference_type=None, reference_id=None, user_id=None, notes=""):
        """Record inventory movement"""
        try:
            movement_doc = {
                "product_id": product_id,
                "movement_type": movement_type,  # stock_in, stock_out, adjustment_in, adjustment_out, transfer_in, transfer_out
                "quantity": quantity,
                "batch_id": batch_id,
                "reference_type": reference_type,  # purchase_order, sale, adjustment, transfer, etc.
                "reference_id": reference_id,
                "user_id": user_id,
                "movement_date": datetime.now(),
                "notes": notes
            }
            
            self.inventory_movements.insert_one(movement_doc)
            
        except Exception as e:
            print(f"Error recording movement: {str(e)}")
    
    def get_movement_history(self, product_id=None, start_date=None, end_date=None, page=1, limit=50):
        """Get inventory movement history"""
        try:
            query = {}
            
            if product_id:
                query['product_id'] = product_id
            
            if start_date:
                query['movement_date'] = {'$gte': datetime.fromisoformat(start_date)}
            
            if end_date:
                if 'movement_date' in query:
                    query['movement_date']['$lte'] = datetime.fromisoformat(end_date)
                else:
                    query['movement_date'] = {'$lte': datetime.fromisoformat(end_date)}
            
            skip = (page - 1) * limit
            
            movements = list(self.inventory_movements.find(query)
                           .skip(skip)
                           .limit(limit)
                           .sort('movement_date', -1))
            
            for movement in movements:
                movement['_id'] = str(movement['_id'])
            
            total_count = self.inventory_movements.count_documents(query)
            
            return {
                "success": True,
                "movements": movements,
                "pagination": {
                    "current_page": page,
                    "total_pages": (total_count + limit - 1) // limit,
                    "total_count": total_count
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching movement history: {str(e)}"}
    
    def generate_barcode(self, product_id, batch_id):
        """Generate barcode for inventory item"""
        try:
            # Simple barcode generation (in real implementation, use proper barcode library)
            import hashlib
            
            data = f"{product_id}_{batch_id}_{datetime.now().strftime('%Y%m%d')}"
            barcode = hashlib.md5(data.encode()).hexdigest()[:12].upper()
            
            return {"success": True, "barcode": barcode}
            
        except Exception as e:
            return {"success": False, "message": f"Error generating barcode: {str(e)}"}
    
    def lookup_by_barcode(self, barcode):
        """Lookup inventory item by barcode"""
        try:
            item = self.inventory_collection.find_one({"barcode": barcode})
            
            if item:
                item['_id'] = str(item['_id'])
                return {"success": True, "item": item}
            else:
                return {"success": False, "message": "Item not found"}
                
        except Exception as e:
            return {"success": False, "message": f"Error looking up barcode: {str(e)}"}
