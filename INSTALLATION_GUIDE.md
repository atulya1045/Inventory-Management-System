# Smart Inventory System - Installation Guide

## 🚀 Enhanced ERP Features

The system now includes comprehensive Enterprise Resource Planning (ERP) features:

### ✅ **Authentication & Security**
- JWT-based authentication with login/signup
- Role-based access control (Admin, Manager, Employee, User)
- Password strength validation
- Protected routes and API endpoints

### ✅ **Core ERP Modules**
- **Supplier Management**: Complete supplier lifecycle management
- **Purchase Order Management**: PO creation, approval workflow, receiving
- **Advanced Inventory Tracking**: Batch tracking, barcode support, stock movements
- **Comprehensive Reporting**: Inventory, sales, supplier, financial reports
- **User Management**: Multi-user system with permissions

### ✅ **Enhanced Features**
- Real-time inventory movements tracking
- Stock adjustments and transfers
- Purchase order workflow (Draft → Approval → Sent → Received)
- Supplier performance analytics
- Financial reporting with profit margins

## 📋 Prerequisites

- **Python 3.8+**
- **Node.js 16+**
- **MongoDB** (local installation or cloud)

## 🛠️ Installation Steps

### 1. Install Dependencies

**Backend Dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

**Frontend Dependencies:**
```bash
cd frontend
npm install
```

### 2. Environment Setup

Create `.env` file in backend directory:
```env
MONGODB_URI=mongodb://localhost:27017/
DATABASE_NAME=inventory_system
SECRET_KEY=your-secure-secret-key-here
DEBUG=True
JWT_SECRET_KEY=your-jwt-secret-key
```

### 3. Database Setup

**Option A - Local MongoDB:**
```bash
# Start MongoDB service
mongod

# Initialize database (optional)
mongo < backend/data/init-mongo.js
```

**Option B - MongoDB Atlas (Cloud):**
1. Create MongoDB Atlas account
2. Create cluster and database
3. Update MONGODB_URI in .env file

### 4. Start the System

**Method 1 - Automated (Recommended):**
```bash
python start_system.py
```

**Method 2 - Manual:**
```bash
# Terminal 1 - Backend
cd backend
python app.py

# Terminal 2 - Frontend  
cd frontend
npm run dev
```

### 5. Access the Application

- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:5000/api
- **API Health Check**: http://localhost:5000/api/health

## 👤 Default Login Credentials

**Admin Account:**
- Email: `admin@inventory.com`
- Password: `Admin@123`

⚠️ **Important**: Change the default password after first login!

## 🔧 System Configuration

### User Roles & Permissions

| Role | Permissions |
|------|-------------|
| **Admin** | Full system access, user management, all modules |
| **Manager** | Inventory, suppliers, orders, reports, alerts, pricing |
| **Employee** | View/update inventory, create orders, view reports |
| **User** | View-only access to dashboard and basic inventory |

### API Endpoints

#### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/refresh` - Refresh JWT token

#### Suppliers
- `GET /api/suppliers` - List suppliers
- `POST /api/suppliers` - Create supplier
- `GET /api/suppliers/{id}` - Get supplier details
- `PUT /api/suppliers/{id}` - Update supplier

#### Purchase Orders
- `GET /api/purchase-orders` - List purchase orders
- `POST /api/purchase-orders` - Create purchase order
- `PUT /api/purchase-orders/{id}/status` - Update PO status

#### Inventory
- `POST /api/inventory/add-stock` - Add inventory stock
- `POST /api/inventory/remove-stock` - Remove inventory stock
- `GET /api/inventory/movements` - Get movement history

#### Reports
- `GET /api/reports/inventory` - Inventory report
- `GET /api/reports/sales` - Sales report
- `GET /api/reports/analytics` - Dashboard analytics

## 📊 Sample Data

The system includes a sample data generator:

```bash
cd backend/data
python sample_data_generator.py
```

This creates:
- 15 sample products across multiple categories
- 90 days of sales history (1137+ records)
- Multiple inventory batches with expiry dates
- Realistic seasonal sales patterns

## 🔍 Testing the System

### 1. User Registration
1. Go to http://localhost:3000/register
2. Create a new user account
3. Login with your credentials

### 2. Upload Sales Data
1. Navigate to "Data Management" tab
2. Upload the generated `sample_sales_data.csv`
3. Verify data processing in dashboard

### 3. Explore ERP Features
1. **Suppliers**: Add and manage supplier information
2. **Purchase Orders**: Create POs and track workflow
3. **Inventory**: Add stock, track movements, view batches
4. **Reports**: Generate various business reports

## 🚨 Troubleshooting

### Common Issues

**1. MongoDB Connection Error**
```bash
# Check if MongoDB is running
mongod --version

# Start MongoDB service
sudo systemctl start mongod  # Linux
brew services start mongodb  # macOS
```

**2. Python Dependencies Error**
```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/macOS
venv\Scripts\activate     # Windows

# Install dependencies
pip install -r requirements.txt
```

**3. Node.js Dependencies Error**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**4. CORS Issues**
- Ensure frontend runs on http://localhost:3000
- Check CORS configuration in backend/app.py
- Verify API_BASE_URL in frontend/utils/api.js

### Performance Optimization

**Database Indexes:**
The system automatically creates indexes for optimal performance:
- Product lookups by product_id
- Sales queries by date and product
- Inventory searches by expiry date
- User authentication by email/username

**Memory Usage:**
- MongoDB: ~100MB for sample data
- Backend: ~50MB Python process
- Frontend: ~200MB Node.js development server

## 🔒 Security Considerations

### Production Deployment

1. **Environment Variables:**
   - Use strong, unique SECRET_KEY and JWT_SECRET_KEY
   - Set DEBUG=False in production
   - Use environment-specific MongoDB URIs

2. **Database Security:**
   - Enable MongoDB authentication
   - Use SSL/TLS connections
   - Implement proper backup strategies

3. **API Security:**
   - Rate limiting implemented
   - JWT token expiration (24 hours)
   - Input validation on all endpoints
   - CORS restricted to specific origins

4. **Password Policy:**
   - Minimum 8 characters
   - Must include uppercase, lowercase, number, special character
   - Bcrypt hashing with salt

## 📈 Monitoring & Maintenance

### Health Checks
- API health endpoint: `/api/health`
- Database connection monitoring
- JWT token validation

### Logging
- Application logs in `backend/logs/`
- Error tracking and debugging
- Performance monitoring

### Backup Strategy
```bash
# MongoDB backup
mongodump --db inventory_system --out backup/

# Application backup
tar -czf backup/app_backup.tar.gz backend/ frontend/
```

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section above
2. Review application logs
3. Verify all dependencies are installed
4. Ensure MongoDB is running and accessible

## 🎯 Next Steps

After successful installation:
1. Change default admin password
2. Create user accounts for your team
3. Configure supplier information
4. Upload your actual sales data
5. Set up regular backup procedures
6. Customize reports for your business needs

The system is now ready for production use with comprehensive ERP functionality!
