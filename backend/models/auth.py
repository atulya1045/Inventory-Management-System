import bcrypt
import re
from datetime import datetime, timedelta
from flask_jwt_extended import create_access_token, create_refresh_token
from email_validator import validate_email, EmailNotValidError

class AuthManager:
    def __init__(self, db):
        self.db = db
        self.users_collection = db.users
        
        # Create indexes for users collection
        try:
            self.users_collection.create_index("email", unique=True)
            self.users_collection.create_index("username", unique=True)
        except:
            pass  # Indexes might already exist
    
    def hash_password(self, password):
        """Hash password using bcrypt"""
        return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    
    def verify_password(self, password, hashed_password):
        """Verify password against hash"""
        return bcrypt.checkpw(password.encode('utf-8'), hashed_password)
    
    def validate_email_format(self, email):
        """Validate email format"""
        try:
            validate_email(email)
            return True
        except EmailNotValidError:
            return False
    
    def validate_password_strength(self, password):
        """Validate password strength"""
        if len(password) < 8:
            return False, "Password must be at least 8 characters long"
        
        if not re.search(r"[A-Z]", password):
            return False, "Password must contain at least one uppercase letter"
        
        if not re.search(r"[a-z]", password):
            return False, "Password must contain at least one lowercase letter"
        
        if not re.search(r"\d", password):
            return False, "Password must contain at least one digit"
        
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
            return False, "Password must contain at least one special character"
        
        return True, "Password is strong"
    
    def register_user(self, username, email, password, first_name, last_name, role="user"):
        """Register a new user"""
        try:
            # Validate input
            if not username or not email or not password:
                return {"success": False, "message": "All fields are required"}
            
            # Validate email format
            if not self.validate_email_format(email):
                return {"success": False, "message": "Invalid email format"}
            
            # Validate password strength
            is_strong, message = self.validate_password_strength(password)
            if not is_strong:
                return {"success": False, "message": message}
            
            # Check if user already exists
            if self.users_collection.find_one({"email": email.lower()}):
                return {"success": False, "message": "Email already registered"}
            
            if self.users_collection.find_one({"username": username.lower()}):
                return {"success": False, "message": "Username already taken"}
            
            # Hash password
            hashed_password = self.hash_password(password)
            
            # Create user document
            user_doc = {
                "username": username.lower(),
                "email": email.lower(),
                "password": hashed_password,
                "first_name": first_name,
                "last_name": last_name,
                "role": role,
                "is_active": True,
                "created_at": datetime.now(),
                "last_login": None,
                "profile": {
                    "department": "",
                    "phone": "",
                    "address": "",
                    "preferences": {
                        "theme": "light",
                        "notifications": True,
                        "language": "en"
                    }
                },
                "permissions": self.get_default_permissions(role)
            }
            
            # Insert user
            result = self.users_collection.insert_one(user_doc)
            
            if result.inserted_id:
                return {
                    "success": True, 
                    "message": "User registered successfully",
                    "user_id": str(result.inserted_id)
                }
            else:
                return {"success": False, "message": "Failed to create user"}
                
        except Exception as e:
            return {"success": False, "message": f"Registration failed: {str(e)}"}
    
    def login_user(self, email_or_username, password):
        """Authenticate user and return JWT tokens"""
        try:
            # Find user by email or username
            user = self.users_collection.find_one({
                "$or": [
                    {"email": email_or_username.lower()},
                    {"username": email_or_username.lower()}
                ]
            })
            
            if not user:
                return {"success": False, "message": "Invalid credentials"}
            
            if not user.get("is_active", True):
                return {"success": False, "message": "Account is deactivated"}
            
            # Verify password
            if not self.verify_password(password, user["password"]):
                return {"success": False, "message": "Invalid credentials"}
            
            # Update last login
            self.users_collection.update_one(
                {"_id": user["_id"]},
                {"$set": {"last_login": datetime.now()}}
            )
            
            # Create JWT tokens
            user_identity = {
                "user_id": str(user["_id"]),
                "username": user["username"],
                "email": user["email"],
                "role": user["role"],
                "permissions": user.get("permissions", [])
            }
            
            access_token = create_access_token(
                identity=user_identity,
                expires_delta=timedelta(hours=24)
            )
            
            refresh_token = create_refresh_token(
                identity=user_identity,
                expires_delta=timedelta(days=30)
            )
            
            return {
                "success": True,
                "message": "Login successful",
                "access_token": access_token,
                "refresh_token": refresh_token,
                "user": {
                    "id": str(user["_id"]),
                    "username": user["username"],
                    "email": user["email"],
                    "first_name": user["first_name"],
                    "last_name": user["last_name"],
                    "role": user["role"],
                    "permissions": user.get("permissions", []),
                    "profile": user.get("profile", {})
                }
            }
            
        except Exception as e:
            return {"success": False, "message": f"Login failed: {str(e)}"}
    
    def get_user_by_id(self, user_id):
        """Get user by ID"""
        try:
            from bson import ObjectId
            user = self.users_collection.find_one({"_id": ObjectId(user_id)})
            
            if user:
                user["_id"] = str(user["_id"])
                user.pop("password", None)  # Remove password from response
                return user
            
            return None
        except Exception as e:
            print(f"Error getting user: {str(e)}")
            return None
    
    def update_user_profile(self, user_id, profile_data):
        """Update user profile"""
        try:
            from bson import ObjectId
            
            # Remove sensitive fields
            profile_data.pop("password", None)
            profile_data.pop("role", None)
            profile_data.pop("permissions", None)
            
            result = self.users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": profile_data}
            )
            
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating profile: {str(e)}")
            return False
    
    def change_password(self, user_id, current_password, new_password):
        """Change user password"""
        try:
            from bson import ObjectId
            
            # Get user
            user = self.users_collection.find_one({"_id": ObjectId(user_id)})
            if not user:
                return {"success": False, "message": "User not found"}
            
            # Verify current password
            if not self.verify_password(current_password, user["password"]):
                return {"success": False, "message": "Current password is incorrect"}
            
            # Validate new password
            is_strong, message = self.validate_password_strength(new_password)
            if not is_strong:
                return {"success": False, "message": message}
            
            # Hash new password
            hashed_password = self.hash_password(new_password)
            
            # Update password
            result = self.users_collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {"password": hashed_password}}
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Password changed successfully"}
            else:
                return {"success": False, "message": "Failed to change password"}
                
        except Exception as e:
            return {"success": False, "message": f"Password change failed: {str(e)}"}
    
    def get_default_permissions(self, role):
        """Get default permissions for a role"""
        permissions_map = {
            "admin": [
                "view_dashboard", "manage_users", "manage_products", "manage_inventory",
                "manage_suppliers", "manage_orders", "view_reports", "manage_settings",
                "delete_data", "export_data", "manage_alerts", "manage_pricing"
            ],
            "manager": [
                "view_dashboard", "manage_products", "manage_inventory", "manage_suppliers",
                "manage_orders", "view_reports", "manage_alerts", "manage_pricing"
            ],
            "employee": [
                "view_dashboard", "view_products", "update_inventory", "view_suppliers",
                "create_orders", "view_reports"
            ],
            "user": [
                "view_dashboard", "view_products", "view_inventory"
            ]
        }
        
        return permissions_map.get(role, permissions_map["user"])
    
    def create_default_admin(self):
        """Create default admin user if none exists"""
        try:
            # Check if any admin exists
            admin_exists = self.users_collection.find_one({"role": "admin"})
            
            if not admin_exists:
                # Create default admin
                result = self.register_user(
                    username="admin",
                    email="admin@inventory.com",
                    password="Admin@123",
                    first_name="System",
                    last_name="Administrator",
                    role="admin"
                )
                
                if result["success"]:
                    print("Default admin user created:")
                    print("Email: admin@inventory.com")
                    print("Password: Admin@123")
                    print("Please change the password after first login!")
                
                return result
            
            return {"success": True, "message": "Admin user already exists"}
            
        except Exception as e:
            return {"success": False, "message": f"Failed to create admin: {str(e)}"}
