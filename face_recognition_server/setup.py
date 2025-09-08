#!/usr/bin/env python3
"""
Setup script for Face Recognition Server
"""

import subprocess
import sys
import os

def install_requirements():
    """Install Python requirements"""
    print("Installing Python requirements...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ Requirements installed successfully")
    except subprocess.CalledProcessError as e:
        print(f"❌ Error installing requirements: {e}")
        return False
    return True

def setup_directories():
    """Create necessary directories"""
    print("Setting up directories...")
    directories = ["face_data", "face_data/images"]
    for directory in directories:
        os.makedirs(directory, exist_ok=True)
        print(f"✅ Created directory: {directory}")

def test_imports():
    """Test if all required packages can be imported"""
    print("Testing imports...")
    
    required_packages = [
        "fastapi",
        "uvicorn",
        "opencv-python",
        "numpy",
        "pillow",
        "faiss",
    ]
    
    optional_packages = [
        "insightface",
        "retinaface",
    ]
    
    for package in required_packages:
        try:
            __import__(package.replace("-", "_"))
            print(f"✅ {package} imported successfully")
        except ImportError as e:
            print(f"❌ Error importing {package}: {e}")
            return False
    
    for package in optional_packages:
        try:
            __import__(package.replace("-", "_"))
            print(f"✅ {package} imported successfully")
        except ImportError:
            print(f"⚠️ {package} not available (will use fallback)")
    
    return True

def main():
    """Main setup function"""
    print("🚀 Setting up Face Recognition Server...")
    print("=" * 50)
    
    # Setup directories
    setup_directories()
    
    # Install requirements
    if not install_requirements():
        print("❌ Setup failed!")
        return False
    
    # Test imports
    if not test_imports():
        print("❌ Setup failed!")
        return False
    
    print("=" * 50)
    print("✅ Face Recognition Server setup completed!")
    print("\nTo start the server, run:")
    print("  python main.py")
    print("\nThe server will be available at:")
    print("  http://localhost:8000")
    print("\nAPI documentation will be at:")
    print("  http://localhost:8000/docs")
    
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)

