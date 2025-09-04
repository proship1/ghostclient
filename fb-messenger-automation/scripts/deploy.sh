#!/bin/bash

# Facebook Messenger Automation - Deployment Script
# This script helps deploy the application to Fly.io

set -e

echo "🚀 Starting deployment to Fly.io..."

# Check if fly CLI is installed
if ! command -v fly &> /dev/null; then
    echo "❌ Fly CLI not found. Please install it first:"
    echo "curl -L https://fly.io/install.sh | sh"
    exit 1
fi

# Check if user is logged in
if ! fly auth whoami &> /dev/null; then
    echo "❌ Please login to Fly.io first:"
    echo "fly auth login"
    exit 1
fi

echo "📦 Building application..."

# Build the React client
echo "Building React client..."
cd client
npm ci
npm run build
cd ..

echo "✅ Client built successfully"

# Deploy to Fly.io
echo "🛫 Deploying to Fly.io..."
fly deploy

echo "🎉 Deployment completed!"
echo ""
echo "Next steps:"
echo "1. Run database migrations: fly ssh console -C 'npm run migrate'"
echo "2. Check logs: fly logs"
echo "3. Open application: fly open"
echo ""
echo "Your application should be available at: https://$(fly info | grep Hostname | awk '{print $2}')"