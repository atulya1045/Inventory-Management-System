# Smart Inventory System - Deployment Guide

## Production Deployment Options

### 1. Cloud Deployment (Recommended)

#### Option A: AWS Deployment
```bash
# Deploy to AWS using Docker containers
# 1. Push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# 2. Build and push images
docker build -t inventory-backend ./backend
docker tag inventory-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/inventory-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/inventory-backend:latest

# 3. Deploy using ECS or EKS
```

#### Option B: Heroku Deployment
```bash
# Install Heroku CLI and login
heroku login

# Create applications
heroku create inventory-system-backend
heroku create inventory-system-frontend

# Add MongoDB Atlas
heroku addons:create mongolab:sandbox -a inventory-system-backend

# Deploy backend
cd backend
git init
heroku git:remote -a inventory-system-backend
git add .
git commit -m "Initial deployment"
git push heroku main

# Deploy frontend
cd ../frontend
git init
heroku git:remote -a inventory-system-frontend
git add .
git commit -m "Initial deployment"
git push heroku main
```

### 2. Local Production Setup

#### Environment Configuration
Create production environment files:

**backend/.env.production**
```env
MONGODB_URI=mongodb://username:password@host:port/inventory_system
DATABASE_NAME=inventory_system
SECRET_KEY=your-secure-production-key
DEBUG=False
MODEL_UPDATE_INTERVAL=6
FORECAST_DAYS=14
EXPIRY_WARNING_DAYS=3
LOW_STOCK_THRESHOLD=0.15
```

**frontend/.env.production**
```env
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
NODE_ENV=production
```

#### Production Docker Setup
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production services
docker-compose -f docker-compose.prod.yml up -d

# Monitor logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 3. Database Setup

#### MongoDB Atlas (Cloud)
1. Create MongoDB Atlas account
2. Create cluster
3. Configure network access
4. Create database user
5. Get connection string
6. Update MONGODB_URI in environment

#### Local MongoDB with Authentication
```bash
# Start MongoDB with authentication
mongod --auth --port 27017 --dbpath /data/db

# Create admin user
mongo
use admin
db.createUser({
  user: "admin",
  pwd: "securepassword",
  roles: ["userAdminAnyDatabase", "dbAdminAnyDatabase", "readWriteAnyDatabase"]
})

# Create application user
use inventory_system
db.createUser({
  user: "inventory_user",
  pwd: "inventorypassword",
  roles: ["readWrite"]
})
```

## Performance Optimization

### Backend Optimizations
1. **Database Indexing**
   ```javascript
   // Add in MongoDB
   db.sales.createIndex({ "product_id": 1, "date": -1 })
   db.inventory.createIndex({ "expiry_date": 1, "quantity": 1 })
   db.products.createIndex({ "category": 1, "current_stock": 1 })
   ```

2. **Caching Strategy**
   ```python
   # Add Redis caching for frequent queries
   import redis
   
   redis_client = redis.Redis(host='localhost', port=6379, db=0)
   
   # Cache forecast results
   def get_cached_forecast(product_id, days):
       cache_key = f"forecast:{product_id}:{days}"
       cached = redis_client.get(cache_key)
       if cached:
           return json.loads(cached)
       return None
   ```

3. **API Rate Limiting**
   ```python
   from flask_limiter import Limiter
   from flask_limiter.util import get_remote_address
   
   limiter = Limiter(
       app,
       key_func=get_remote_address,
       default_limits=["200 per day", "50 per hour"]
   )
   ```

### Frontend Optimizations
1. **Next.js Production Build**
   ```bash
   npm run build
   npm start
   ```

2. **CDN Configuration**
   ```javascript
   // next.config.js
   module.exports = {
     assetPrefix: process.env.NODE_ENV === 'production' ? 'https://cdn.example.com' : '',
     images: {
       domains: ['cdn.example.com'],
     },
   }
   ```

## Security Considerations

### 1. API Security
```python
# Add CORS configuration
from flask_cors import CORS

CORS(app, origins=[
    "https://yourdomain.com",
    "https://www.yourdomain.com"
])

# Add request validation
from marshmallow import Schema, fields

class UploadSchema(Schema):
    file = fields.Raw(required=True)
    
# Add authentication middleware
from functools import wraps
import jwt

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        except:
            return jsonify({'message': 'Token is invalid'}), 401
        return f(*args, **kwargs)
    return decorated
```

### 2. Database Security
```javascript
// MongoDB security settings
db.runCommand({
  createRole: "inventoryAppRole",
  privileges: [
    {
      resource: { db: "inventory_system", collection: "" },
      actions: ["find", "insert", "update", "remove"]
    }
  ],
  roles: []
})
```

### 3. Environment Security
```bash
# Use secrets management
export SECRET_KEY=$(openssl rand -base64 32)
export MONGODB_PASSWORD=$(vault kv get -field=password secret/mongodb)
```

## Monitoring and Logging

### 1. Application Monitoring
```python
# Add logging configuration
import logging
from logging.handlers import RotatingFileHandler

if not app.debug:
    file_handler = RotatingFileHandler('logs/inventory.log', maxBytes=10240, backupCount=10)
    file_handler.setFormatter(logging.Formatter(
        '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
    ))
    file_handler.setLevel(logging.INFO)
    app.logger.addHandler(file_handler)
    app.logger.setLevel(logging.INFO)
```

### 2. Health Checks
```python
@app.route('/health')
def health_check():
    try:
        # Check database connection
        db.command('ping')
        
        # Check critical services
        status = {
            'status': 'healthy',
            'timestamp': datetime.now().isoformat(),
            'database': 'connected',
            'services': {
                'forecasting': 'active',
                'alerts': 'active',
                'pricing': 'active'
            }
        }
        return jsonify(status), 200
    except Exception as e:
        return jsonify({
            'status': 'unhealthy',
            'error': str(e)
        }), 503
```

### 3. Performance Metrics
```python
# Add performance monitoring
import time
from functools import wraps

def monitor_performance(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        start_time = time.time()
        result = f(*args, **kwargs)
        end_time = time.time()
        
        # Log performance metrics
        app.logger.info(f'{f.__name__} executed in {end_time - start_time:.2f} seconds')
        return result
    return decorated_function
```

## Backup and Recovery

### 1. Database Backup
```bash
# Automated MongoDB backup
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mongodb"

mongodump --host localhost:27017 --db inventory_system --out $BACKUP_DIR/$DATE

# Compress backup
tar -czf $BACKUP_DIR/inventory_backup_$DATE.tar.gz $BACKUP_DIR/$DATE
rm -rf $BACKUP_DIR/$DATE

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete
```

### 2. Application Backup
```bash
# Backup application code and data
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/application"

# Backup code
tar -czf $BACKUP_DIR/code_backup_$DATE.tar.gz /path/to/inventory-system

# Backup uploaded files
tar -czf $BACKUP_DIR/data_backup_$DATE.tar.gz /path/to/uploaded/files
```

## Scaling Considerations

### 1. Horizontal Scaling
```yaml
# Kubernetes deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: inventory-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: inventory-backend
  template:
    metadata:
      labels:
        app: inventory-backend
    spec:
      containers:
      - name: backend
        image: inventory-backend:latest
        ports:
        - containerPort: 5000
        env:
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: mongodb-secret
              key: uri
```

### 2. Load Balancing
```nginx
# Nginx configuration
upstream backend {
    server backend1:5000;
    server backend2:5000;
    server backend3:5000;
}

server {
    listen 80;
    server_name api.yourdomain.com;
    
    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Issues**
   ```bash
   # Check MongoDB status
   systemctl status mongod
   
   # Check logs
   tail -f /var/log/mongodb/mongod.log
   
   # Test connection
   mongo --host localhost:27017
   ```

2. **Memory Issues**
   ```bash
   # Monitor memory usage
   htop
   
   # Check Python memory usage
   pip install memory_profiler
   python -m memory_profiler app.py
   ```

3. **Performance Issues**
   ```bash
   # Monitor API response times
   curl -w "@curl-format.txt" -o /dev/null -s "http://localhost:5000/api/health"
   
   # Database query profiling
   db.setProfilingLevel(2)
   db.system.profile.find().limit(5).sort({ts:-1}).pretty()
   ```

### Log Analysis
```bash
# Analyze application logs
grep "ERROR" logs/inventory.log | tail -20

# Monitor real-time logs
tail -f logs/inventory.log | grep -E "(ERROR|WARNING)"

# Analyze access patterns
awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -10
```
