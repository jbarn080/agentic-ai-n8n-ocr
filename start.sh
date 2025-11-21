#!/bin/bash

# Agentic AI N8N OCR - Quick Start Script
# This script helps you get started quickly

set -e

echo "🚀 Agentic AI Agent - Quick Start"
echo "=================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "   Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env file with your API keys before continuing!"
    echo "   Required: AIRTABLE_API_KEY, AIRTABLE_BASE_ID, ANTHROPIC_API_KEY"
    echo ""
    echo "   Edit the file and run this script again."
    exit 1
fi

echo "✅ Environment file found"
echo ""

# Check for required environment variables
source .env

if [ -z "$AIRTABLE_API_KEY" ] || [ "$AIRTABLE_API_KEY" = "your_airtable_api_key_here" ]; then
    echo "⚠️  AIRTABLE_API_KEY not set in .env file"
    echo "   Please update your .env file with valid API keys"
    exit 1
fi

if [ -z "$ANTHROPIC_API_KEY" ] || [ "$ANTHROPIC_API_KEY" = "your_anthropic_api_key_here" ]; then
    echo "⚠️  ANTHROPIC_API_KEY not set in .env file"
    echo "   Please update your .env file with valid API keys"
    exit 1
fi

echo "✅ API keys configured"
echo ""

# Stop existing containers
echo "🛑 Stopping existing containers..."
docker-compose down 2>/dev/null || true
echo ""

# Build containers
echo "🔨 Building Docker containers..."
docker-compose build --no-cache
echo ""

# Start containers
echo "🚀 Starting services..."
docker-compose up -d
echo ""

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Check service health
echo ""
echo "🔍 Checking service health..."
echo ""

check_service() {
    local service=$1
    local url=$2
    local name=$3
    
    if curl -f -s -o /dev/null "$url"; then
        echo "   ✅ $name is running"
        return 0
    else
        echo "   ⚠️  $name is not responding yet"
        return 1
    fi
}

all_healthy=true

check_service "n8n" "http://localhost:5678/healthz" "n8n" || all_healthy=false
check_service "mcp" "http://localhost:3001/health" "MCP Server" || all_healthy=false
check_service "ocr" "http://localhost:8080/health" "OCR Service" || all_healthy=false
check_service "frontend" "http://localhost:3000" "Frontend" || all_healthy=false

echo ""

if [ "$all_healthy" = true ]; then
    echo "✨ All services are running!"
else
    echo "⚠️  Some services are not ready yet. They may still be starting up."
    echo "   Check the logs with: docker-compose logs -f"
fi

echo ""
echo "================================================"
echo "🎉 Setup Complete!"
echo "================================================"
echo ""
echo "Access your services:"
echo "  • Frontend:   http://localhost:3000"
echo "  • n8n:        http://localhost:5678"
echo "  • MCP Server: http://localhost:3001"
echo "  • OCR Service: http://localhost:8080"
echo ""
echo "Next steps:"
echo "  1. Open n8n at http://localhost:5678"
echo "     Username: $N8N_BASIC_AUTH_USER"
echo "     Password: (check your .env file)"
echo ""
echo "  2. Import workflows from n8n-workflows/ directory"
echo ""
echo "  3. Configure Airtable credentials in n8n"
echo ""
echo "  4. Open the frontend at http://localhost:3000"
echo ""
echo "Useful commands:"
echo "  • View logs:        docker-compose logs -f"
echo "  • Stop services:    docker-compose down"
echo "  • Restart services: docker-compose restart"
echo ""
echo "For detailed documentation, see:"
echo "  • docs/SETUP.md"
echo "  • docs/API.md"
echo "  • docs/WORKFLOWS.md"
echo ""
