# Developer Quick Reference

## Instant Commands

### Start Everything
```bash
./start.sh
```

### Stop Everything
```bash
docker-compose down
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f mcp-server
docker-compose logs -f ocr-service
docker-compose logs -f n8n
```

### Restart a Service
```bash
docker-compose restart mcp-server
```

### Rebuild After Code Changes
```bash
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Quick Tests

### Test OCR Service
```bash
curl -X POST http://localhost:8080/ocr \
  -F "file=@test-image.jpg"
```

### Test MCP Server
```bash
curl -X POST http://localhost:3001/mcp/execute \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "analyze_document",
    "parameters": {
      "text": "This is a test document"
    }
  }'
```

### Test n8n Webhook
```bash
curl -X POST http://localhost:5678/webhook/process-document \
  -H "Content-Type: application/json" \
  -d '{
    "documentName": "Test",
    "processingType": "ocr",
    "saveToAirtable": false
  }'
```

## Service URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| Frontend | http://localhost:3000 | None |
| n8n | http://localhost:5678 | Check .env |
| MCP Server | http://localhost:3001 | None |
| OCR Service | http://localhost:8080 | None |
| Redis | localhost:6379 | None |

## Environment Variables

Required in `.env`:
- `AIRTABLE_API_KEY` - From Airtable account
- `AIRTABLE_BASE_ID` - From your base URL
- `ANTHROPIC_API_KEY` - From Anthropic console
- `N8N_BASIC_AUTH_PASSWORD` - Choose a secure password

## File Locations

### Add New MCP Tool
Edit: `mcp-server/server.js`

### Modify Frontend
Edit: `frontend/app.js`, `frontend/index.html`, `frontend/styles.css`

### Update n8n Workflows
Edit: `n8n-workflows/*.json` or use n8n UI

### Change OCR Logic
Edit: `docker/ocr_service.py`

## Common Tasks

### Add a New Processing Type

1. Add to `frontend/app.js`:
```javascript
const toolMapping = {
  'ocr_new': 'new_tool'
};
```

2. Add to `frontend/index.html`:
```html
<option value="ocr_new">OCR + New Feature</option>
```

3. Add tool to `mcp-server/server.js`

4. Test and deploy

### Update Airtable Schema

1. Create fields in Airtable
2. Update n8n workflow node
3. Test the workflow

### Debug Issues

1. Check service health: `curl http://localhost:PORT/health`
2. View logs: `docker-compose logs -f SERVICE`
3. Restart service: `docker-compose restart SERVICE`
4. Check environment: `docker-compose exec SERVICE env`

## Development Workflow

1. Make changes to code
2. Rebuild: `docker-compose build SERVICE`
3. Restart: `docker-compose up -d SERVICE`
4. Test changes
5. Check logs for errors
6. Commit when working

## Troubleshooting

### Service Won't Start
```bash
docker-compose ps
docker-compose logs SERVICE
```

### Port Already in Use
```bash
# Find process using port
lsof -i :PORT

# Kill process
kill -9 PID
```

### Reset Everything
```bash
docker-compose down -v
docker system prune -a
./start.sh
```

### Database Issues
Check Airtable:
1. API key is valid
2. Base ID is correct
3. Table names match
4. Fields exist

### API Key Issues
1. Check `.env` file
2. Verify keys are valid
3. Check API quotas
4. Restart services after changing .env

## Production Deployment

### Checklist
- [ ] Change all default passwords
- [ ] Use environment-specific .env
- [ ] Set up SSL/TLS
- [ ] Configure firewall rules
- [ ] Set up monitoring
- [ ] Configure backups
- [ ] Review security settings
- [ ] Test all endpoints
- [ ] Set up logging
- [ ] Document deployment

### Environment Variables for Production
```bash
# Use strong passwords
N8N_BASIC_AUTH_PASSWORD=<strong-password>

# Use production URLs
N8N_HOST=yourdomain.com
N8N_PROTOCOL=https

# Production mode
NODE_ENV=production
```

## Useful Docker Commands

```bash
# Shell into container
docker-compose exec SERVICE /bin/sh

# View container stats
docker stats

# Clean up
docker-compose down -v
docker system prune -a

# Export/import containers
docker save -o backup.tar IMAGE
docker load -i backup.tar
```

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes and commit
git add .
git commit -m "feat: add new feature"

# Push and create PR
git push origin feature/my-feature
```

## Testing Checklist

- [ ] All services start successfully
- [ ] Health checks pass
- [ ] OCR processes images
- [ ] MCP executes tools
- [ ] n8n workflow runs
- [ ] Airtable saves data
- [ ] Frontend displays results
- [ ] Error handling works

## Performance Tips

1. Use batch processing for multiple documents
2. Implement caching for repeated queries
3. Optimize image sizes before upload
4. Use Redis for session storage
5. Enable gzip compression
6. Monitor resource usage

## Getting Help

1. Check documentation in `docs/`
2. Search GitHub issues
3. Check service logs
4. Review API documentation
5. Test with curl commands
6. Create minimal reproduction

---

**Quick tip**: Keep this file open while developing!
