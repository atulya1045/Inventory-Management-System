from datetime import datetime
from bson import ObjectId
import re

class SupplierManager:
    def __init__(self, db):
        self.db = db
        self.suppliers_collection = db.suppliers
        
        # Create indexes
        try:
            self.suppliers_collection.create_index("supplier_code", unique=True)
            self.suppliers_collection.create_index("email", unique=True)
            self.suppliers_collection.create_index("status")
        except:
            pass
    
    def create_supplier(self, supplier_data):
        """Create a new supplier"""
        try:
            # Validate required fields
            required_fields = ['name', 'contact_person', 'email', 'phone']
            for field in required_fields:
                if not supplier_data.get(field):
                    return {"success": False, "message": f"{field} is required"}
            
            # Validate email format
            if not self.validate_email(supplier_data['email']):
                return {"success": False, "message": "Invalid email format"}
            
            # Check if supplier already exists
            if self.suppliers_collection.find_one({"email": supplier_data['email']}):
                return {"success": False, "message": "Supplier with this email already exists"}
            
            # Generate supplier code
            supplier_code = self.generate_supplier_code(supplier_data['name'])
            
            # Create supplier document
            supplier_doc = {
                "supplier_code": supplier_code,
                "name": supplier_data['name'],
                "contact_person": supplier_data['contact_person'],
                "email": supplier_data['email'],
                "phone": supplier_data['phone'],
                "address": {
                    "street": supplier_data.get('street', ''),
                    "city": supplier_data.get('city', ''),
                    "state": supplier_data.get('state', ''),
                    "zip_code": supplier_data.get('zip_code', ''),
                    "country": supplier_data.get('country', '')
                },
                "business_info": {
                    "tax_id": supplier_data.get('tax_id', ''),
                    "business_type": supplier_data.get('business_type', ''),
                    "website": supplier_data.get('website', ''),
                    "established_year": supplier_data.get('established_year', None)
                },
                "payment_terms": {
                    "payment_method": supplier_data.get('payment_method', 'bank_transfer'),
                    "credit_days": supplier_data.get('credit_days', 30),
                    "discount_percentage": supplier_data.get('discount_percentage', 0),
                    "bank_details": {
                        "bank_name": supplier_data.get('bank_name', ''),
                        "account_number": supplier_data.get('account_number', ''),
                        "routing_number": supplier_data.get('routing_number', '')
                    }
                },
                "categories": supplier_data.get('categories', []),
                "rating": 0,
                "total_orders": 0,
                "total_amount": 0,
                "status": "active",
                "created_at": datetime.now(),
                "updated_at": datetime.now(),
                "notes": supplier_data.get('notes', '')
            }
            
            result = self.suppliers_collection.insert_one(supplier_doc)
            
            if result.inserted_id:
                return {
                    "success": True,
                    "message": "Supplier created successfully",
                    "supplier_id": str(result.inserted_id),
                    "supplier_code": supplier_code
                }
            else:
                return {"success": False, "message": "Failed to create supplier"}
                
        except Exception as e:
            return {"success": False, "message": f"Error creating supplier: {str(e)}"}
    
    def get_suppliers(self, filters=None, page=1, limit=20):
        """Get suppliers with pagination and filtering"""
        try:
            query = {}
            
            if filters:
                if filters.get('status'):
                    query['status'] = filters['status']
                
                if filters.get('category'):
                    query['categories'] = {'$in': [filters['category']]}
                
                if filters.get('search'):
                    search_term = filters['search']
                    query['$or'] = [
                        {'name': {'$regex': search_term, '$options': 'i'}},
                        {'supplier_code': {'$regex': search_term, '$options': 'i'}},
                        {'contact_person': {'$regex': search_term, '$options': 'i'}}
                    ]
            
            # Calculate skip value for pagination
            skip = (page - 1) * limit
            
            # Get suppliers
            suppliers = list(self.suppliers_collection.find(query)
                           .skip(skip)
                           .limit(limit)
                           .sort('created_at', -1))
            
            # Convert ObjectId to string
            for supplier in suppliers:
                supplier['_id'] = str(supplier['_id'])
            
            # Get total count
            total_count = self.suppliers_collection.count_documents(query)
            
            return {
                "success": True,
                "suppliers": suppliers,
                "pagination": {
                    "current_page": page,
                    "total_pages": (total_count + limit - 1) // limit,
                    "total_count": total_count,
                    "has_next": skip + limit < total_count,
                    "has_prev": page > 1
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching suppliers: {str(e)}"}
    
    def get_supplier_by_id(self, supplier_id):
        """Get supplier by ID"""
        try:
            supplier = self.suppliers_collection.find_one({"_id": ObjectId(supplier_id)})
            
            if supplier:
                supplier['_id'] = str(supplier['_id'])
                return {"success": True, "supplier": supplier}
            else:
                return {"success": False, "message": "Supplier not found"}
                
        except Exception as e:
            return {"success": False, "message": f"Error fetching supplier: {str(e)}"}
    
    def update_supplier(self, supplier_id, update_data):
        """Update supplier information"""
        try:
            # Remove fields that shouldn't be updated directly
            update_data.pop('_id', None)
            update_data.pop('supplier_code', None)
            update_data.pop('created_at', None)
            update_data['updated_at'] = datetime.now()
            
            # Validate email if provided
            if 'email' in update_data:
                if not self.validate_email(update_data['email']):
                    return {"success": False, "message": "Invalid email format"}
                
                # Check if email is already used by another supplier
                existing = self.suppliers_collection.find_one({
                    "email": update_data['email'],
                    "_id": {"$ne": ObjectId(supplier_id)}
                })
                if existing:
                    return {"success": False, "message": "Email already used by another supplier"}
            
            result = self.suppliers_collection.update_one(
                {"_id": ObjectId(supplier_id)},
                {"$set": update_data}
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Supplier updated successfully"}
            else:
                return {"success": False, "message": "No changes made or supplier not found"}
                
        except Exception as e:
            return {"success": False, "message": f"Error updating supplier: {str(e)}"}
    
    def delete_supplier(self, supplier_id):
        """Delete supplier (soft delete by changing status)"""
        try:
            # Check if supplier has active orders
            active_orders = self.db.purchase_orders.count_documents({
                "supplier_id": supplier_id,
                "status": {"$in": ["pending", "approved", "shipped"]}
            })
            
            if active_orders > 0:
                return {"success": False, "message": "Cannot delete supplier with active orders"}
            
            # Soft delete by changing status
            result = self.suppliers_collection.update_one(
                {"_id": ObjectId(supplier_id)},
                {"$set": {"status": "deleted", "updated_at": datetime.now()}}
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Supplier deleted successfully"}
            else:
                return {"success": False, "message": "Supplier not found"}
                
        except Exception as e:
            return {"success": False, "message": f"Error deleting supplier: {str(e)}"}
    
    def update_supplier_rating(self, supplier_id, rating, review=None):
        """Update supplier rating"""
        try:
            if not (1 <= rating <= 5):
                return {"success": False, "message": "Rating must be between 1 and 5"}
            
            # Get current supplier data
            supplier = self.suppliers_collection.find_one({"_id": ObjectId(supplier_id)})
            if not supplier:
                return {"success": False, "message": "Supplier not found"}
            
            # Calculate new average rating
            current_rating = supplier.get('rating', 0)
            total_reviews = supplier.get('total_reviews', 0)
            
            new_total_reviews = total_reviews + 1
            new_rating = ((current_rating * total_reviews) + rating) / new_total_reviews
            
            update_data = {
                "rating": round(new_rating, 2),
                "total_reviews": new_total_reviews,
                "updated_at": datetime.now()
            }
            
            # Add review to reviews array if provided
            if review:
                review_doc = {
                    "rating": rating,
                    "review": review,
                    "created_at": datetime.now()
                }
                update_data["$push"] = {"reviews": review_doc}
                
                result = self.suppliers_collection.update_one(
                    {"_id": ObjectId(supplier_id)},
                    {"$set": update_data, "$push": {"reviews": review_doc}}
                )
            else:
                result = self.suppliers_collection.update_one(
                    {"_id": ObjectId(supplier_id)},
                    {"$set": update_data}
                )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Rating updated successfully"}
            else:
                return {"success": False, "message": "Failed to update rating"}
                
        except Exception as e:
            return {"success": False, "message": f"Error updating rating: {str(e)}"}
    
    def get_supplier_statistics(self):
        """Get supplier statistics"""
        try:
            total_suppliers = self.suppliers_collection.count_documents({"status": {"$ne": "deleted"}})
            active_suppliers = self.suppliers_collection.count_documents({"status": "active"})
            inactive_suppliers = self.suppliers_collection.count_documents({"status": "inactive"})
            
            # Top suppliers by order value
            top_suppliers = list(self.suppliers_collection.find(
                {"status": "active"},
                {"name": 1, "total_amount": 1, "total_orders": 1, "rating": 1}
            ).sort("total_amount", -1).limit(5))
            
            for supplier in top_suppliers:
                supplier['_id'] = str(supplier['_id'])
            
            # Category distribution
            category_pipeline = [
                {"$match": {"status": {"$ne": "deleted"}}},
                {"$unwind": "$categories"},
                {"$group": {"_id": "$categories", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}}
            ]
            
            category_distribution = list(self.suppliers_collection.aggregate(category_pipeline))
            
            return {
                "success": True,
                "statistics": {
                    "total_suppliers": total_suppliers,
                    "active_suppliers": active_suppliers,
                    "inactive_suppliers": inactive_suppliers,
                    "top_suppliers": top_suppliers,
                    "category_distribution": category_distribution
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Error fetching statistics: {str(e)}"}
    
    def validate_email(self, email):
        """Validate email format"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, email) is not None
    
    def generate_supplier_code(self, name):
        """Generate unique supplier code"""
        # Create base code from name
        base_code = ''.join([c.upper() for c in name if c.isalnum()])[:4]
        if len(base_code) < 4:
            base_code = base_code.ljust(4, 'X')
        
        # Find next available number
        counter = 1
        while True:
            code = f"SUP{base_code}{counter:03d}"
            if not self.suppliers_collection.find_one({"supplier_code": code}):
                return code
            counter += 1
            
            # Prevent infinite loop
            if counter > 999:
                import random
                code = f"SUP{base_code}{random.randint(1000, 9999)}"
                if not self.suppliers_collection.find_one({"supplier_code": code}):
                    return code
