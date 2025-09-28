# Smart Alert-Based Inventory System

A comprehensive inventory management system for supermarkets that uses machine learning to reduce food surplus and optimize inventory management.

## Features

- **Data Processing**: CSV data ingestion with ETL pipeline using Pandas
- **ML Forecasting**: Demand prediction using Linear/Ridge Regression and ARIMA
- **Real-time Alerts**: Expiry tracking and automated alerts
- **Dynamic Pricing**: Smart pricing for near-expiry items
- **Sustainability Dashboard**: Food waste reduction tracking
- **Performance Metrics**: MAPE, RMSE, Precision, and Recall evaluation

## Tech Stack

### Backend
- Flask API
- MongoDB for data storage
- Pandas for data processing
- Scikit-learn for ML models
- Statsmodels for ARIMA

### Frontend
- Next.js React framework
- Tailwind CSS for styling
- Chart.js for data visualization

### DevOps
- Docker containerization
- GitHub Actions CI/CD
- DVC for dataset versioning

## Project Structure

```
inventory-system/
├── backend/
│   ├── app.py
│   ├── models/
│   ├── data/
│   └── requirements.txt
├── frontend/
│   ├── pages/
│   ├── components/
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Getting Started

### Quick Start (Recommended)

The easiest way to get started is using the automated setup script:

```bash
python start_system.py
```

This script will:
- Check system requirements
- Install all dependencies
- Generate sample data
- Start all services
- Open the dashboard in your browser

### Manual Setup

#### Prerequisites
- Python 3.8+
- Node.js 16+
- MongoDB (local or Docker)

#### Step-by-Step Installation

1. **Install Python Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Install Node.js Dependencies**
   ```bash
   cd frontend
   npm install
   ```

3. **Start MongoDB**
   
   Option A - Local MongoDB:
   ```bash
   mongod
   ```
   
   Option B - Docker:
   ```bash
   docker run -d -p 27017:27017 --name mongodb mongo:7.0
   ```

4. **Generate Sample Data**
   ```bash
   cd backend/data
   python sample_data_generator.py
   ```

5. **Start Backend Server**
   ```bash
   cd backend
   python app.py
   ```

6. **Start Frontend Server**
   ```bash
   cd frontend
   npm run dev
   ```

7. **Access the Application**
   - Dashboard: http://localhost:3000
   - API: http://localhost:5000/api

### Docker Setup

For containerized deployment:

```bash
docker-compose up -d
```

This will start:
- MongoDB on port 27017
- Backend API on port 5000
- Frontend dashboard on port 3000

### Usage

1. **Upload Data**: Use the Data Management tab to upload CSV sales data
2. **Monitor Alerts**: View real-time expiry and stock alerts
3. **Dynamic Pricing**: Get AI-powered pricing recommendations
4. **Forecasting**: View demand predictions for inventory planning
5. **Sustainability**: Track waste reduction and environmental impact

## Future Enhancements

- LSTM and Prophet models
- IoT sensor integration
- Reinforcement learning for pricing
- Cloud data lakes
- Mobile app support
