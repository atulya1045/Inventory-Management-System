#!/usr/bin/env python3
"""
Smart Inventory System Startup Script
This script helps you get the system running quickly for development and testing.
"""

import subprocess
import sys
import os
import time
import webbrowser
from pathlib import Path

def print_banner():
    print("=" * 60)
    print("🏪 Smart Alert-Based Inventory System")
    print("   AI-Powered Supermarket Inventory Management")
    print("=" * 60)
    print()

def check_requirements():
    """Check if required software is installed"""
    print("🔍 Checking system requirements...")
    
    requirements = {
        'python': 'python --version',
        'node': 'node --version',
        'npm': 'npm --version'
    }
    
    missing = []
    for name, cmd in requirements.items():
        try:
            result = subprocess.run(cmd.split(), capture_output=True, text=True)
            if result.returncode == 0:
                version = result.stdout.strip()
                print(f"   ✅ {name}: {version}")
            else:
                missing.append(name)
        except FileNotFoundError:
            missing.append(name)
    
    if missing:
        print(f"   ❌ Missing: {', '.join(missing)}")
        print("\nPlease install the missing requirements:")
        print("   - Python 3.8+: https://python.org")
        print("   - Node.js 16+: https://nodejs.org")
        return False
    
    print("   ✅ All requirements satisfied!")
    return True

def install_dependencies():
    """Install Python and Node.js dependencies"""
    print("\n📦 Installing dependencies...")
    
    # Install Python dependencies
    print("   Installing Python packages...")
    backend_path = Path(__file__).parent / "backend"
    try:
        subprocess.run([
            sys.executable, "-m", "pip", "install", "-r", 
            str(backend_path / "requirements.txt")
        ], check=True, cwd=backend_path)
        print("   ✅ Python packages installed")
    except subprocess.CalledProcessError:
        print("   ❌ Failed to install Python packages")
        return False
    
    # Install Node.js dependencies
    print("   Installing Node.js packages...")
    frontend_path = Path(__file__).parent / "frontend"
    try:
        subprocess.run(["npm", "install"], check=True, cwd=frontend_path)
        print("   ✅ Node.js packages installed")
    except subprocess.CalledProcessError:
        print("   ❌ Failed to install Node.js packages")
        return False
    
    return True

def start_mongodb():
    """Start MongoDB (assumes local installation)"""
    print("\n🗄️  Starting MongoDB...")
    try:
        # Try to connect to existing MongoDB instance
        subprocess.run([
            "mongosh", "--eval", "db.runCommand('ping')"
        ], check=True, capture_output=True)
        print("   ✅ MongoDB is running")
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("   ⚠️  MongoDB not found or not running")
        print("   Please start MongoDB manually or use Docker:")
        print("   docker run -d -p 27017:27017 --name mongodb mongo:7.0")
        return False

def start_backend():
    """Start the Flask backend server"""
    print("\n🚀 Starting backend server...")
    backend_path = Path(__file__).parent / "backend"
    
    try:
        # Start backend in background
        process = subprocess.Popen([
            sys.executable, "app.py"
        ], cwd=backend_path)
        
        # Wait a moment for server to start
        time.sleep(3)
        
        # Check if process is still running
        if process.poll() is None:
            print("   ✅ Backend server started on http://localhost:5000")
            return process
        else:
            print("   ❌ Backend server failed to start")
            return None
    except Exception as e:
        print(f"   ❌ Error starting backend: {e}")
        return None

def start_frontend():
    """Start the Next.js frontend server"""
    print("\n🌐 Starting frontend server...")
    frontend_path = Path(__file__).parent / "frontend"
    
    try:
        # Start frontend in background
        process = subprocess.Popen([
            "npm", "run", "dev"
        ], cwd=frontend_path)
        
        # Wait a moment for server to start
        time.sleep(5)
        
        # Check if process is still running
        if process.poll() is None:
            print("   ✅ Frontend server started on http://localhost:3000")
            return process
        else:
            print("   ❌ Frontend server failed to start")
            return None
    except Exception as e:
        print(f"   ❌ Error starting frontend: {e}")
        return None

def open_browser():
    """Open the application in browser"""
    print("\n🌍 Opening application in browser...")
    try:
        webbrowser.open("http://localhost:3000")
        print("   ✅ Browser opened")
    except Exception as e:
        print(f"   ⚠️  Could not open browser: {e}")
        print("   Please manually open: http://localhost:3000")

def main():
    print_banner()
    
    # Check requirements
    if not check_requirements():
        sys.exit(1)
    
    # Install dependencies
    if not install_dependencies():
        print("\n❌ Failed to install dependencies")
        sys.exit(1)
    
    # Start MongoDB
    mongodb_running = start_mongodb()
    
    # Start backend
    backend_process = start_backend()
    if not backend_process:
        sys.exit(1)
    
    # Start frontend
    frontend_process = start_frontend()
    if not frontend_process:
        backend_process.terminate()
        sys.exit(1)
    
    # Open browser
    open_browser()
    
    print("\n" + "=" * 60)
    print("🎉 Smart Inventory System is now running!")
    print("=" * 60)
    print("📊 Dashboard: http://localhost:3000")
    print("🔧 API: http://localhost:5000/api")
    if not mongodb_running:
        print("⚠️  MongoDB: Please start manually")
    print("\n💡 Features available:")
    print("   • Upload CSV sales data")
    print("   • View demand forecasts")
    print("   • Monitor expiry alerts")
    print("   • Dynamic pricing recommendations")
    print("   • Sustainability metrics")
    print("\n📁 Sample data files generated in backend/data/")
    print("   • sample_sales_data.csv")
    print("   • sample_inventory_data.csv")
    print("\nPress Ctrl+C to stop all services")
    
    try:
        # Keep the script running
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n\n🛑 Shutting down services...")
        if backend_process:
            backend_process.terminate()
        if frontend_process:
            frontend_process.terminate()
        print("✅ All services stopped")

if __name__ == "__main__":
    main()
