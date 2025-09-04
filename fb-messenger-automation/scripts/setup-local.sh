#!/bin/bash

# Facebook Messenger Automation - Local Setup Script
# This script helps set up the development environment

set -e

echo "🔧 Setting up Facebook Messenger Automation locally..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Please install Node.js 18 or later."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18 or later is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) found"

# Install server dependencies
echo "📦 Installing server dependencies..."
npm install

# Install client dependencies
echo "📦 Installing client dependencies..."
cd client
npm install
cd ..

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env file with your actual configuration values:"
    echo "   - Database URLs"
    echo "   - Facebook App credentials"
    echo "   - JWT secret"
    echo ""
fi

# Create logs directory
mkdir -p logs

echo "🎉 Setup completed!"
echo ""
echo "Next steps:"
echo "1. Edit .env file with your configuration"
echo "2. Set up PostgreSQL and Redis locally"
echo "3. Run database migrations: npm run migrate"
echo "4. Start development server: npm run dev"
echo ""
echo "Development URLs:"
echo "- Client: http://localhost:3000"
echo "- Server: http://localhost:5000"
echo "- API Docs: http://localhost:5000/api"