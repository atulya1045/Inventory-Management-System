import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    # MongoDB Configuration
    MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/')
    DATABASE_NAME = os.getenv('DATABASE_NAME', 'inventory_system')
    
    # Flask Configuration
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here')
    DEBUG = os.getenv('DEBUG', 'True').lower() == 'true'
    
    # ML Model Configuration
    MODEL_UPDATE_INTERVAL = int(os.getenv('MODEL_UPDATE_INTERVAL', '24'))  # hours
    FORECAST_DAYS = int(os.getenv('FORECAST_DAYS', '7'))
    
    # Alert Configuration
    EXPIRY_WARNING_DAYS = int(os.getenv('EXPIRY_WARNING_DAYS', '3'))
    LOW_STOCK_THRESHOLD = float(os.getenv('LOW_STOCK_THRESHOLD', '0.2'))
    
    # Pricing Configuration
    DISCOUNT_RATE_1_DAY = float(os.getenv('DISCOUNT_RATE_1_DAY', '0.3'))
    DISCOUNT_RATE_2_DAYS = float(os.getenv('DISCOUNT_RATE_2_DAYS', '0.2'))
    DISCOUNT_RATE_3_DAYS = float(os.getenv('DISCOUNT_RATE_3_DAYS', '0.1'))
