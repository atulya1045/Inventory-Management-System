# Smart Inventory System - Testing Guide

## Testing Overview

This guide covers comprehensive testing strategies for the Smart Inventory System, including unit tests, integration tests, and end-to-end testing.

## Test Structure

```
tests/
├── backend/
│   ├── unit/
│   │   ├── test_models.py
│   │   ├── test_etl.py
│   │   └── test_api.py
│   ├── integration/
│   │   ├── test_database.py
│   │   └── test_ml_pipeline.py
│   └── fixtures/
│       ├── sample_data.json
│       └── test_config.py
├── frontend/
│   ├── components/
│   │   ├── Dashboard.test.js
│   │   └── AlertsPanel.test.js
│   ├── pages/
│   │   └── index.test.js
│   └── utils/
│       └── api.test.js
└── e2e/
    ├── cypress/
    └── playwright/
```

## Backend Testing

### 1. Unit Tests

#### Test ML Models
```python
# tests/backend/unit/test_models.py
import unittest
import pandas as pd
import numpy as np
from unittest.mock import Mock, patch
from backend.models.forecasting import DemandForecaster
from backend.models.alerts import AlertSystem
from backend.models.pricing import DynamicPricer

class TestDemandForecaster(unittest.TestCase):
    def setUp(self):
        self.mock_db = Mock()
        self.forecaster = DemandForecaster(self.mock_db)
    
    def test_predict_demand_with_sufficient_data(self):
        # Mock sales data
        mock_sales = [
            {'date': '2024-01-01', 'quantity_sold': 10},
            {'date': '2024-01-02', 'quantity_sold': 12},
            {'date': '2024-01-03', 'quantity_sold': 8},
        ]
        self.mock_db.sales.find.return_value = mock_sales
        
        result = self.forecaster.predict_demand('P001', 7)
        
        self.assertIn('predictions', result)
        self.assertIn('model_type', result)
        self.assertEqual(len(result['predictions']), 7)
    
    def test_predict_demand_insufficient_data(self):
        # Mock insufficient data
        self.mock_db.sales.find.return_value = []
        
        result = self.forecaster.predict_demand('P001', 7)
        
        self.assertEqual(result['model_type'], 'fallback')
        self.assertLessEqual(result['confidence_score'], 0.5)

class TestAlertSystem(unittest.TestCase):
    def setUp(self):
        self.mock_db = Mock()
        self.alert_system = AlertSystem(self.mock_db)
    
    def test_expiry_alerts_generation(self):
        from datetime import datetime, timedelta
        
        # Mock inventory with expiring items
        mock_inventory = [
            {
                '_id': 'batch1',
                'product_id': 'P001',
                'batch_id': 'B001',
                'quantity': 50,
                'expiry_date': datetime.now() + timedelta(days=1)
            }
        ]
        self.mock_db.inventory.find.return_value = mock_inventory
        self.mock_db.products.find_one.return_value = {'name': 'Test Product'}
        
        alerts = self.alert_system.check_expiry_alerts()
        
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]['type'], 'EXPIRY_WARNING')
        self.assertEqual(alerts[0]['severity'], 'high')

class TestDynamicPricer(unittest.TestCase):
    def setUp(self):
        self.mock_db = Mock()
        self.pricer = DynamicPricer(self.mock_db)
    
    def test_expiry_discount_calculation(self):
        # Test discount for items expiring in 1 day
        discount = self.pricer.calculate_expiry_discount(1, 10.0)
        self.assertEqual(discount, 0.3)  # 30% discount
        
        # Test discount for items expiring in 3 days
        discount = self.pricer.calculate_expiry_discount(3, 10.0)
        self.assertEqual(discount, 0.1)  # 10% discount
        
        # Test no discount for items with longer shelf life
        discount = self.pricer.calculate_expiry_discount(7, 10.0)
        self.assertEqual(discount, 0.0)  # No discount

if __name__ == '__main__':
    unittest.main()
```

#### Test ETL Pipeline
```python
# tests/backend/unit/test_etl.py
import unittest
import pandas as pd
import io
from unittest.mock import Mock, patch
from backend.data.etl_pipeline import ETLPipeline

class TestETLPipeline(unittest.TestCase):
    def setUp(self):
        self.mock_db = Mock()
        self.etl = ETLPipeline(self.mock_db)
    
    def test_clean_data_valid_csv(self):
        # Create test CSV data
        csv_data = """product_id,product_name,quantity_sold,price,date
P001,Test Product,10,5.99,2024-01-01
P002,Another Product,15,3.50,2024-01-01"""
        
        df = pd.read_csv(io.StringIO(csv_data))
        cleaned_df = self.etl.clean_data(df)
        
        self.assertEqual(len(cleaned_df), 2)
        self.assertIn('product_id', cleaned_df.columns)
        self.assertTrue(pd.api.types.is_numeric_dtype(cleaned_df['quantity_sold']))
    
    def test_clean_data_missing_columns(self):
        # Test with missing required columns
        csv_data = """id,name,qty
P001,Test Product,10"""
        
        df = pd.read_csv(io.StringIO(csv_data))
        
        # Should handle column mapping
        try:
            cleaned_df = self.etl.clean_data(df)
            self.assertIn('product_id', cleaned_df.columns)
        except ValueError as e:
            self.assertIn('Missing required columns', str(e))
    
    def test_transform_data(self):
        # Test data transformation
        df = pd.DataFrame({
            'product_id': ['P001', 'P001'],
            'product_name': ['Test Product', 'Test Product'],
            'quantity_sold': [10, 15],
            'price': [5.99, 5.99],
            'date': pd.to_datetime(['2024-01-01', '2024-01-02'])
        })
        
        transformed_df = self.etl.transform_data(df)
        
        self.assertIn('revenue', transformed_df.columns)
        self.assertIn('season', transformed_df.columns)
        self.assertEqual(transformed_df['revenue'].iloc[0], 10 * 5.99)

if __name__ == '__main__':
    unittest.main()
```

### 2. Integration Tests

```python
# tests/backend/integration/test_database.py
import unittest
import pymongo
from backend.app import app
from backend.config import Config

class TestDatabaseIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Use test database
        cls.client = pymongo.MongoClient('mongodb://localhost:27017/')
        cls.db = cls.client['inventory_system_test']
        
        # Clear test database
        cls.client.drop_database('inventory_system_test')
    
    @classmethod
    def tearDownClass(cls):
        # Clean up test database
        cls.client.drop_database('inventory_system_test')
        cls.client.close()
    
    def test_product_crud_operations(self):
        # Test Create
        product_data = {
            'product_id': 'TEST001',
            'name': 'Test Product',
            'category': 'test',
            'current_stock': 100
        }
        result = self.db.products.insert_one(product_data)
        self.assertIsNotNone(result.inserted_id)
        
        # Test Read
        product = self.db.products.find_one({'product_id': 'TEST001'})
        self.assertEqual(product['name'], 'Test Product')
        
        # Test Update
        self.db.products.update_one(
            {'product_id': 'TEST001'},
            {'$set': {'current_stock': 80}}
        )
        updated_product = self.db.products.find_one({'product_id': 'TEST001'})
        self.assertEqual(updated_product['current_stock'], 80)
        
        # Test Delete
        self.db.products.delete_one({'product_id': 'TEST001'})
        deleted_product = self.db.products.find_one({'product_id': 'TEST001'})
        self.assertIsNone(deleted_product)

if __name__ == '__main__':
    unittest.main()
```

### 3. API Tests

```python
# tests/backend/unit/test_api.py
import unittest
import json
from backend.app import app

class TestAPI(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_health_endpoint(self):
        response = self.app.get('/api/health')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertEqual(data['status'], 'healthy')
    
    def test_dashboard_stats_endpoint(self):
        response = self.app.get('/api/dashboard/stats')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIn('total_products', data)
        self.assertIn('active_alerts', data)
    
    def test_alerts_endpoint(self):
        response = self.app.get('/api/alerts')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIsInstance(data, list)

if __name__ == '__main__':
    unittest.main()
```

## Frontend Testing

### 1. Component Tests

```javascript
// tests/frontend/components/Dashboard.test.js
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import Dashboard from '../../../frontend/pages/index'
import { api } from '../../../frontend/utils/api'

// Mock the API
jest.mock('../../../frontend/utils/api')

describe('Dashboard', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks()
  })

  test('renders dashboard with loading state', () => {
    // Mock API responses
    api.getDashboardStats.mockResolvedValue({
      total_products: 100,
      active_alerts: 5
    })
    api.getAlerts.mockResolvedValue([])
    api.getDynamicPricing.mockResolvedValue([])
    api.getSustainabilityMetrics.mockResolvedValue({})

    render(<Dashboard />)
    
    expect(screen.getByText('Smart Inventory Dashboard')).toBeInTheDocument()
  })

  test('displays stats correctly', async () => {
    const mockStats = {
      total_products: 150,
      active_alerts: 3,
      products_near_expiry: 8,
      total_sales_today: 25
    }

    api.getDashboardStats.mockResolvedValue(mockStats)
    api.getAlerts.mockResolvedValue([])
    api.getDynamicPricing.mockResolvedValue([])
    api.getSustainabilityMetrics.mockResolvedValue({})

    render(<Dashboard />)

    await waitFor(() => {
      expect(screen.getByText('150')).toBeInTheDocument()
      expect(screen.getByText('3')).toBeInTheDocument()
    })
  })
})
```

### 2. API Utils Tests

```javascript
// tests/frontend/utils/api.test.js
import { api } from '../../../frontend/utils/api'

// Mock fetch
global.fetch = jest.fn()

describe('API Client', () => {
  beforeEach(() => {
    fetch.mockClear()
  })

  test('getDashboardStats makes correct API call', async () => {
    const mockResponse = {
      total_products: 100,
      active_alerts: 5
    }

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    })

    const result = await api.getDashboardStats()

    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/dashboard/stats',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json'
        })
      })
    )
    expect(result).toEqual(mockResponse)
  })

  test('handles API errors correctly', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500
    })

    await expect(api.getDashboardStats()).rejects.toThrow('HTTP error! status: 500')
  })
})
```

## End-to-End Testing

### 1. Cypress Tests

```javascript
// tests/e2e/cypress/integration/dashboard.spec.js
describe('Dashboard E2E Tests', () => {
  beforeEach(() => {
    cy.visit('http://localhost:3000')
  })

  it('should load dashboard successfully', () => {
    cy.contains('Smart Inventory Dashboard')
    cy.get('[data-testid="dashboard-stats"]').should('be.visible')
  })

  it('should navigate between tabs', () => {
    cy.get('[data-testid="alerts-tab"]').click()
    cy.url().should('include', '#alerts')
    
    cy.get('[data-testid="pricing-tab"]').click()
    cy.url().should('include', '#pricing')
  })

  it('should upload CSV file', () => {
    cy.get('[data-testid="data-tab"]').click()
    
    const fileName = 'sample_sales_data.csv'
    cy.fixture(fileName).then(fileContent => {
      cy.get('input[type="file"]').attachFile({
        fileContent: fileContent.toString(),
        fileName: fileName,
        mimeType: 'text/csv'
      })
    })
    
    cy.contains('Data uploaded successfully').should('be.visible')
  })
})
```

### 2. Performance Tests

```javascript
// tests/e2e/performance.spec.js
describe('Performance Tests', () => {
  it('should load dashboard within acceptable time', () => {
    const start = Date.now()
    
    cy.visit('http://localhost:3000')
    cy.get('[data-testid="dashboard-stats"]').should('be.visible')
    
    const loadTime = Date.now() - start
    expect(loadTime).to.be.lessThan(3000) // Should load within 3 seconds
  })

  it('should handle large datasets efficiently', () => {
    // Upload large CSV file
    cy.get('[data-testid="data-tab"]').click()
    cy.fixture('large_dataset.csv').then(fileContent => {
      cy.get('input[type="file"]').attachFile({
        fileContent: fileContent.toString(),
        fileName: 'large_dataset.csv',
        mimeType: 'text/csv'
      })
    })
    
    // Should process within reasonable time
    cy.contains('Data uploaded successfully', { timeout: 30000 }).should('be.visible')
  })
})
```

## Running Tests

### Backend Tests
```bash
# Install test dependencies
pip install pytest pytest-cov pytest-mock

# Run all tests
pytest tests/backend/

# Run with coverage
pytest --cov=backend tests/backend/

# Run specific test file
pytest tests/backend/unit/test_models.py

# Run with verbose output
pytest -v tests/backend/
```

### Frontend Tests
```bash
# Install test dependencies
npm install --save-dev @testing-library/react @testing-library/jest-dom jest

# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test
npm test Dashboard.test.js

# Run in watch mode
npm test -- --watch
```

### E2E Tests
```bash
# Install Cypress
npm install --save-dev cypress

# Open Cypress GUI
npx cypress open

# Run headless
npx cypress run

# Run specific spec
npx cypress run --spec "cypress/integration/dashboard.spec.js"
```

## Continuous Integration

### GitHub Actions Workflow
```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:7.0
        ports:
          - 27017:27017
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Set up Python
      uses: actions/setup-python@v2
      with:
        python-version: 3.9
    
    - name: Install dependencies
      run: |
        cd backend
        pip install -r requirements.txt
        pip install pytest pytest-cov
    
    - name: Run tests
      run: |
        cd backend
        pytest --cov=. tests/
    
    - name: Upload coverage
      uses: codecov/codecov-action@v1

  frontend-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Set up Node.js
      uses: actions/setup-node@v2
      with:
        node-version: 18
    
    - name: Install dependencies
      run: |
        cd frontend
        npm ci
    
    - name: Run tests
      run: |
        cd frontend
        npm test -- --coverage --watchAll=false
    
    - name: Build
      run: |
        cd frontend
        npm run build

  e2e-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Start services
      run: |
        docker-compose up -d
        sleep 30
    
    - name: Run E2E tests
      run: |
        npx cypress run
    
    - name: Stop services
      run: docker-compose down
```

## Test Data Management

### Fixtures and Mocks
```python
# tests/backend/fixtures/test_config.py
TEST_CONFIG = {
    'MONGODB_URI': 'mongodb://localhost:27017/inventory_system_test',
    'DATABASE_NAME': 'inventory_system_test',
    'DEBUG': True,
    'TESTING': True
}

SAMPLE_PRODUCTS = [
    {
        'product_id': 'P001',
        'name': 'Test Milk',
        'category': 'dairy',
        'current_stock': 50,
        'selling_price': 3.50
    },
    {
        'product_id': 'P002',
        'name': 'Test Bread',
        'category': 'bakery',
        'current_stock': 30,
        'selling_price': 2.99
    }
]
```

This comprehensive testing guide ensures the reliability and quality of the Smart Inventory System across all components and deployment scenarios.
