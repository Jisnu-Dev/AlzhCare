#!/bin/bash

echo "Starting Face Recognition Server..."
echo "================================"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "Error: Python 3 is not installed"
    exit 1
fi

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Install requirements if needed
if [ ! -f "venv/lib/python*/site-packages/fastapi" ]; then
    echo "Installing requirements..."
    python setup.py
fi

# Start the server
echo "Starting Face Recognition Server..."
echo "Server will be available at: http://localhost:8000"
echo "API docs will be at: http://localhost:8000/docs"
echo "================================"
echo "Press Ctrl+C to stop the server"
echo "================================"

python main.py
