# Setup Guide

This guide will help you set up the Agentic AI Agent with n8n, OCR, and MCP server.

## Prerequisites

Before you begin, ensure you have the following installed:

- Docker (version 20.10 or higher)
- Docker Compose (version 2.0 or higher)
- Git
- A text editor

## Required API Keys

You'll need to obtain the following API keys:

### 1. Airtable API Key

1. Go to https://airtable.com/account
2. Navigate to the API section
3. Generate a Personal Access Token with the following scopes:
   - `data.records:read`
   - `data.records:write`
   - `schema.bases:read`

### 2. Airtable Base ID

1. Open your Airtable base
2. Go to Help → API Documentation
3. Your Base ID is shown in the URL and documentation

### 3. Anthropic API Key

1. Visit https://console.anthropic.com/
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key

## Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/agentic-ai-n8n-ocr.git
cd agentic-ai-n8n-ocr
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit the `.env` file with your credentials:

```bash
nano .env  # or use your preferred editor
```

Update the following variables:

```env
# n8n Configuration
N8N_BASIC_AUTH_ACTIVE=true
N8N_BASIC_AUTH_USER=admin
N8N_BASIC_AUTH_PASSWORD=your_secure_password

# Airtable Configuration
AIRTABLE_API_KEY=patXXXXXXXXXXXXXX
AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX

# Anthropic Claude API
ANTHROPIC_API_KEY=sk-ant-XXXXXXXXXXXXXXXX
```

### 3. Set Up Airtable Base

Create the following tables in your Airtable base:

#### Table 1: Documents
| Field Name | Field Type | Description |
|------------|------------|-------------|
| Document ID | Auto Number | Primary key |
| Document Name | Single line text | Name of the document |
| Filename | Single line text | Original filename |
| Upload Date | Date | When uploaded |
| Status | Single select | Processing status |
| OCR Text | Long text | Extracted text |
| AI Result | Long text | AI analysis result |

#### Table 2: OCR Results (Optional)
| Field Name | Field Type | Description |
|------------|------------|-------------|
| Result ID | Auto Number | Primary key |
| Document ID | Link to Documents | Related document |
| Extracted Text | Long text | OCR output |
| Confidence | Number | OCR confidence score |
| Timestamp | Date | Processing time |

### 4. Start the Services

Build and start all containers:

```bash
docker-compose up -d
```

This will start:
- n8n (port 5678)
- MCP Server (port 3001)
- OCR Service (port 8080)
- Frontend (port 3000)
- Redis (port 6379)

Check the status:

```bash
docker-compose ps
```

View logs:

```bash
docker-compose logs -f
```

### 5. Configure n8n

1. Open n8n at http://localhost:5678
2. Log in with the credentials from your `.env` file
3. Go to Settings → Credentials
4. Add Airtable credentials:
   - Name: Airtable API
   - Access Token: Your Airtable API key

### 6. Import Workflows

1. In n8n, go to Workflows
2. Click "Import from File"
3. Import each workflow from the `n8n-workflows/` directory:
   - `ocr-processing-workflow.json`
   - `agentic-ai-workflow.json` (if available)
   - `mcp-integration-workflow.json` (if available)

### 7. Activate Workflows

For each imported workflow:
1. Open the workflow
2. Click the "Active" toggle in the top right
3. Verify the webhook URL is accessible

### 8. Test the System

Open the frontend at http://localhost:3000

Test with a sample document:
1. Upload an image or PDF
2. Select processing type
3. Click "Process Document"
4. Check the results

### 9. Verify Services

Check that all services are running:

```bash
# Check n8n
curl http://localhost:5678/healthz

# Check MCP Server
curl http://localhost:3001/health

# Check OCR Service
curl http://localhost:8080/health
```

## Troubleshooting

### Services Not Starting

Check Docker logs:
```bash
docker-compose logs [service-name]
```

### n8n Connection Issues

1. Verify environment variables are set correctly
2. Check that the webhook URLs are accessible
3. Ensure credentials are properly configured

### OCR Not Working

1. Verify Tesseract is installed in the container:
   ```bash
   docker-compose exec ocr-service tesseract --version
   ```
2. Check OCR service logs:
   ```bash
   docker-compose logs ocr-service
   ```

### MCP Server Errors

1. Verify Anthropic API key is valid
2. Check API quota/limits
3. Review MCP server logs:
   ```bash
   docker-compose logs mcp-server
   ```

### Airtable Connection Issues

1. Verify API key has correct permissions
2. Check Base ID is correct
3. Ensure tables match the schema

## Updating the System

Pull latest changes:
```bash
git pull origin main
```

Rebuild containers:
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Backup and Restore

### Backup n8n Data
```bash
docker-compose exec n8n n8n export:workflow --all --output=/home/node/.n8n/backup.json
docker cp n8n:/home/node/.n8n/backup.json ./backup/
```

### Backup Airtable
Use Airtable's export feature or API to backup your data regularly.

## Security Recommendations

1. **Change Default Passwords**: Update all default passwords in `.env`
2. **Use HTTPS**: Set up SSL/TLS certificates for production
3. **Restrict Access**: Use firewall rules to limit access
4. **Regular Updates**: Keep Docker images and dependencies updated
5. **API Key Rotation**: Rotate API keys periodically
6. **Backup Data**: Implement regular backup procedures

## Next Steps

- Read [WORKFLOWS.md](WORKFLOWS.md) to understand the workflow logic
- Check [API.md](API.md) for API documentation
- Explore customization options
- Set up monitoring and alerts

## Getting Help

If you encounter issues:
1. Check the troubleshooting section above
2. Review logs for error messages
3. Search existing GitHub issues
4. Create a new issue with detailed information

## Additional Resources

- [n8n Documentation](https://docs.n8n.io/)
- [Tesseract OCR Guide](https://tesseract-ocr.github.io/)
- [Anthropic MCP Documentation](https://docs.anthropic.com/mcp)
- [Airtable API Reference](https://airtable.com/developers/web/api/introduction)
