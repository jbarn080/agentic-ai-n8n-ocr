# Contributing to Agentic AI N8N OCR

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## How to Contribute

### Reporting Bugs

If you find a bug, please create an issue with:

1. **Clear title**: Describe the bug concisely
2. **Description**: Detailed explanation of the issue
3. **Steps to reproduce**: How to trigger the bug
4. **Expected behavior**: What should happen
5. **Actual behavior**: What actually happens
6. **Environment**: OS, Docker version, etc.
7. **Logs**: Relevant error messages or logs

### Suggesting Enhancements

Enhancement suggestions are welcome! Please include:

1. **Use case**: Why this enhancement is needed
2. **Proposed solution**: How it should work
3. **Alternatives**: Other solutions you've considered
4. **Additional context**: Screenshots, examples, etc.

### Pull Requests

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes**
4. **Test thoroughly**
5. **Commit with clear messages**: `git commit -m 'Add amazing feature'`
6. **Push to your fork**: `git push origin feature/amazing-feature`
7. **Open a Pull Request**

## Development Setup

### Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- Python 3.11+ (for OCR service development)
- Git

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/agentic-ai-n8n-ocr.git
   cd agentic-ai-n8n-ocr
   ```

2. Set up environment:
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. Start services:
   ```bash
   docker-compose up -d
   ```

4. Make your changes

5. Test your changes:
   ```bash
   # Run tests
   docker-compose logs -f
   
   # Test endpoints
   curl http://localhost:8080/health
   curl http://localhost:3001/health
   ```

## Code Style

### JavaScript

- Use ES6+ features
- Follow Airbnb style guide
- Use meaningful variable names
- Add comments for complex logic
- Use async/await for promises

Example:
```javascript
// Good
async function processDocument(file) {
  try {
    const ocrResult = await performOCR(file);
    return ocrResult;
  } catch (error) {
    console.error('Processing failed:', error);
    throw error;
  }
}

// Avoid
function processDocument(file, callback) {
  performOCR(file).then(function(result) {
    callback(null, result);
  }).catch(function(err) {
    callback(err);
  });
}
```

### Python

- Follow PEP 8
- Use type hints
- Write docstrings
- Use meaningful names

Example:
```python
def extract_text_from_image(image_path: str) -> dict:
    """
    Extract text from image using OCR.
    
    Args:
        image_path: Path to the image file
        
    Returns:
        Dictionary containing extracted text and metadata
    """
    # Implementation
    pass
```

### HTML/CSS

- Use semantic HTML5
- Follow BEM naming for CSS
- Mobile-first responsive design
- Accessible markup

## Testing

### Manual Testing

1. Start all services
2. Test each endpoint
3. Test the frontend UI
4. Test error scenarios
5. Check logs for errors

### Automated Testing

(To be implemented)

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## Documentation

- Update README.md for major changes
- Add/update API documentation in docs/API.md
- Document workflow changes in docs/WORKFLOWS.md
- Add inline code comments
- Update CHANGELOG.md

## Commit Messages

Use clear, descriptive commit messages:

### Format

```
type(scope): brief description

Detailed explanation if needed

Fixes #issue_number
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

### Examples

```
feat(mcp): add document translation tool

Implemented new MCP tool for translating documents
to multiple languages using Claude API.

Fixes #42
```

```
fix(ocr): handle PDF processing timeout

Increased timeout and added retry logic for large PDFs.

Fixes #38
```

## Project Structure

```
agentic-ai-n8n-ocr/
├── docker/              # Docker configurations
│   ├── Dockerfile.mcp
│   ├── Dockerfile.ocr
│   └── Dockerfile.frontend
├── docs/                # Documentation
├── frontend/            # Frontend application
├── mcp-server/          # MCP server code
├── n8n-workflows/       # n8n workflow definitions
└── docker-compose.yml   # Docker orchestration
```

## Adding New Features

### New MCP Tool

1. Add tool definition in `mcp-server/server.js`:
   ```javascript
   'new_tool': {
     description: 'Tool description',
     parameters: { /* ... */ },
     handler: async (params) => { /* ... */ }
   }
   ```

2. Test the tool:
   ```bash
   curl -X POST http://localhost:3001/mcp/execute \
     -d '{"tool": "new_tool", "parameters": {}}'
   ```

3. Update documentation in `docs/API.md`

### New Processing Type

1. Add to frontend `app.js`:
   ```javascript
   const toolMapping = {
     'new_type': 'new_tool'
   };
   ```

2. Update HTML dropdown in `index.html`

3. Update n8n workflow

4. Document in `docs/WORKFLOWS.md`

## Review Process

1. **Automated checks**: All PRs must pass automated tests
2. **Code review**: At least one maintainer approval
3. **Documentation**: Updated docs if needed
4. **Testing**: Verified functionality
5. **Clean history**: Squash commits if requested

## Community

- Be respectful and inclusive
- Help others learn
- Share knowledge
- Give constructive feedback
- Have fun!

## Questions?

- Open an issue for questions
- Check existing issues first
- Be patient and respectful

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing! 🎉
