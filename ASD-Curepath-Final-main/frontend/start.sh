#!/bin/bash
# ── ASD CurePath Frontend Setup & Start ───────────────────────────────────────
echo "=================================================="
echo "  ASD CurePath — Frontend Setup"
echo "=================================================="

# Check Node
node --version || { echo "ERROR: Node.js not found. Install from https://nodejs.org"; exit 1; }

echo "[1/3] Installing dependencies..."
npm install

echo "[2/3] Starting React development server..."
echo ""
echo "  Frontend: http://localhost:3000"
echo "  Backend must be running at: http://localhost:5000"
echo ""

npm start
