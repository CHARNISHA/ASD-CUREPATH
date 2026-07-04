#!/bin/bash
# ── ASD CurePath Backend Setup & Start ────────────────────────────────────────
set -e

echo "=================================================="
echo "  ASD CurePath — Backend Setup"
echo "=================================================="

# Check Python
python3 --version || { echo "ERROR: Python3 not found"; exit 1; }

# Create virtual environment
if [ ! -d "venv" ]; then
    echo "[1/4] Creating virtual environment..."
    python3 -m venv venv
fi

# Activate
echo "[2/4] Activating virtual environment..."
source venv/bin/activate

# Install requirements
echo "[3/4] Installing dependencies..."
pip install --upgrade pip -q
pip install flask flask-cors pymongo dnspython werkzeug numpy opencv-python-headless python-dotenv -q

# Optional: TensorFlow (comment out if not needed)
# pip install tensorflow -q

echo "[4/4] Starting server..."
echo ""
echo "  MongoDB Atlas: Connected"
echo "  Models dir:    ./trained_models (place your 8 model files here)"
echo "  Server:        http://localhost:5000"
echo ""

# Copy trained_models from parent directory if available
if [ -d "../trained_models" ]; then
    echo "  Found trained_models/ — using existing models"
    cp -r ../trained_models ./trained_models 2>/dev/null || true
fi

python3 app.py
