# API Documentation

This document describes the APIs available in the Agentic AI Agent system.

## Table of Contents

1. [OCR Service API](#ocr-service-api)
2. [MCP Server API](#mcp-server-api)
3. [n8n Webhook API](#n8n-webhook-api)
4. [Frontend API Integration](#frontend-api-integration)

---

## OCR Service API

Base URL: `http://localhost:8080`

### Health Check

Check if the OCR service is running.

**Endpoint:** `GET /health`

**Response:**
```json
{
  "status": "healthy",
  "service": "OCR Service",
  "timestamp": "2025-01-01T12:00:00.000Z"
}
```

### Single Document OCR

Extract text from a single image or PDF document.

**Endpoint:** `POST /ocr`

**Content-Type:** `multipart/form-data`

**Parameters:**
- `file` (required): The image or PDF file to process

**Supported Formats:**
- Images: PNG, JPG, JPEG, GIF, BMP, TIFF
- Documents: PDF

**Example Request:**
```bash
curl -X POST http://localhost:8080/ocr \
  -F "file=@document.pdf"
```

**Success Response (200):**
```json
{
  "text": "Extracted text from the document...",
  "confidence": 0.95,
  "language": "eng",
  "page_count": 2,
  "filename": "document.pdf",
  "processed_at": "2025-01-01T12:00:00.000Z",
  "file_type": "pdf"
}
```

**Error Response (400):**
```json
{
  "error": "No file provided"
}
```

### Batch OCR

Process multiple documents in a single request.

**Endpoint:** `POST /ocr/batch`

**Content-Type:** `multipart/form-data`

**Parameters:**
- `files[]` (required): Array of files to process

**Example Request:**
```bash
curl -X POST http://localhost:8080/ocr/batch \
  -F "files[]=@doc1.pdf" \
  -F "files[]=@image1.png"
```

**Success Response (200):**
```json
{
  "results": [
    {
      "filename": "doc1.pdf",
      "text": "Text from document 1...",
      "confidence": 0.92
    },
    {
      "filename": "image1.png",
      "text": "Text from image 1...",
      "confidence": 0.88
    }
  ],
  "total": 2,
  "processed": 2
}
```

### Get Available Languages

List OCR languages available in the system.

**Endpoint:** `GET /ocr/languages`

**Response:**
```json
{
  "languages": ["eng", "fra", "deu", "spa"],
  "default": "eng"
}
```

---

## MCP Server API

Base URL: `http://localhost:3001`

### Health Check

**Endpoint:** `GET /health`

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-01-01T12:00:00.000Z",
  "service": "MCP Server"
}
```

### List Available Tools

Get a list of all MCP tools and their descriptions.

**Endpoint:** `GET /mcp/tools`

**Response:**
```json
{
  "tools": [
    {
      "name": "analyze_document",
      "description": "Analyze a document and extract key information",
      "parameters": {
        "text": {
          "type": "string",
          "required": true,
          "description": "Document text to analyze"
        }
      }
    }
  ]
}
```

### Execute MCP Tool

Execute a specific MCP tool with parameters.

**Endpoint:** `POST /mcp/execute`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "tool": "analyze_document",
  "parameters": {
    "text": "Document text to analyze...",
    "analysisType": "summary"
  }
}
```

**Available Tools:**

#### 1. analyze_document
Analyze a document and extract key information.

**Parameters:**
- `text` (string, required): Document text to analyze
- `analysisType` (string, optional): Type of analysis (summary, entities, sentiment)

#### 2. extract_structured_data
Extract structured data from OCR text.

**Parameters:**
- `text` (string, required): OCR text to process
- `schema` (object, optional): Expected data schema

#### 3. generate_summary
Generate a concise summary of text.

**Parameters:**
- `text` (string, required): Text to summarize
- `maxLength` (number, optional): Maximum summary length in words

#### 4. classify_document
Classify document type and category.

**Parameters:**
- `text` (string, required): Document text to classify
- `categories` (array, optional): Possible categories

**Success Response (200):**
```json
{
  "success": true,
  "tool": "analyze_document",
  "result": {
    "analysis": "This document appears to be...",
    "type": "summary",
    "timestamp": "2025-01-01T12:00:00.000Z"
  },
  "executedAt": "2025-01-01T12:00:00.000Z"
}
```

**Error Response (400):**
```json
{
  "error": "Invalid tool name",
  "availableTools": ["analyze_document", "extract_structured_data"]
}
```

### General Query

Send a general query to Claude via MCP.

**Endpoint:** `POST /mcp/query`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "prompt": "Analyze this invoice and extract the total amount",
  "context": {
    "documentType": "invoice",
    "ocrText": "..."
  },
  "systemPrompt": "You are a helpful assistant specialized in document analysis."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "response": "The invoice total is $1,234.56...",
  "model": "claude-sonnet-4-20250514",
  "usage": {
    "input_tokens": 150,
    "output_tokens": 75
  },
  "timestamp": "2025-01-01T12:00:00.000Z"
}
```

### Batch Processing

Process multiple operations in a single request.

**Endpoint:** `POST /mcp/batch`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "operations": [
    {
      "type": "tool",
      "tool": "analyze_document",
      "parameters": {
        "text": "Document 1 text..."
      }
    },
    {
      "type": "query",
      "prompt": "Summarize this text"
    }
  ]
}
```

**Success Response (200):**
```json
{
  "success": true,
  "results": [
    {
      "index": 0,
      "status": "fulfilled",
      "data": {
        "analysis": "..."
      },
      "error": null
    }
  ],
  "timestamp": "2025-01-01T12:00:00.000Z"
}
```

---

## n8n Webhook API

Base URL: `http://localhost:5678`

### Process Document

Main webhook for document processing workflow.

**Endpoint:** `POST /webhook/process-document`

**Content-Type:** `application/json`

**Request Body:**
```json
{
  "documentName": "Invoice #12345",
  "file": "base64_encoded_file_or_url",
  "processingType": "ocr_analyze",
  "instructions": "Extract invoice number and total amount",
  "saveToAirtable": true
}
```

**Processing Types:**
- `ocr`: OCR only
- `ocr_analyze`: OCR + AI analysis
- `ocr_extract`: OCR + data extraction
- `ocr_summarize`: OCR + summarization
- `ocr_classify`: OCR + classification

**Success Response (200):**
```json
{
  "success": true,
  "documentId": "rec123456",
  "message": "Document processed successfully",
  "ocrResult": {
    "text": "...",
    "confidence": 0.95
  },
  "aiResult": {
    "analysis": "..."
  }
}
```

**Error Response (500):**
```json
{
  "success": false,
  "error": "Processing failed: Invalid file format"
}
```

---

## Frontend API Integration

The frontend integrates with all backend services. Here's how:

### Configuration

```javascript
const CONFIG = {
    n8nWebhookUrl: 'http://localhost:5678/webhook/process-document',
    mcpServerUrl: 'http://localhost:3001',
    ocrServiceUrl: 'http://localhost:8080'
};
```

### Complete Processing Flow

```javascript
// 1. Upload and perform OCR
const formData = new FormData();
formData.append('file', file);
const ocrResult = await fetch(`${CONFIG.ocrServiceUrl}/ocr`, {
    method: 'POST',
    body: formData
});

// 2. Process with MCP (optional)
const mcpResult = await fetch(`${CONFIG.mcpServerUrl}/mcp/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        tool: 'analyze_document',
        parameters: { text: ocrResult.text }
    })
});

// 3. Send to n8n workflow
const n8nResult = await fetch(CONFIG.n8nWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        documentName: fileName,
        ocrText: ocrResult.text,
        aiResult: mcpResult.result,
        saveToAirtable: true
    })
});
```

---

## Error Handling

All APIs use standard HTTP status codes:

- `200`: Success
- `400`: Bad Request (invalid parameters)
- `401`: Unauthorized (missing/invalid API key)
- `404`: Not Found
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error

Error Response Format:
```json
{
  "error": "Error description",
  "message": "Detailed error message",
  "code": "ERROR_CODE"
}
```

---

## Rate Limits

- OCR Service: 100 requests per minute
- MCP Server: 50 requests per minute (API quota dependent)
- n8n Webhooks: No built-in limit (configure as needed)

---

## Authentication

### n8n
- Basic Auth (configured in `.env`)
- API Key (optional, configure in n8n settings)

### MCP Server
- API Key authentication via Anthropic API key
- No direct authentication on MCP endpoints (internal service)

### OCR Service
- No authentication required (internal service)
- Add authentication for production deployment

---

## Examples

### Complete Document Processing Example

```bash
# Step 1: Upload document for OCR
curl -X POST http://localhost:8080/ocr \
  -F "file=@invoice.pdf" \
  -o ocr-result.json

# Step 2: Analyze with MCP
curl -X POST http://localhost:3001/mcp/execute \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "extract_structured_data",
    "parameters": {
      "text": "$(cat ocr-result.json | jq -r .text)"
    }
  }' \
  -o mcp-result.json

# Step 3: Save to Airtable via n8n
curl -X POST http://localhost:5678/webhook/process-document \
  -H "Content-Type: application/json" \
  -d '{
    "documentName": "Invoice",
    "ocrText": "$(cat ocr-result.json | jq -r .text)",
    "aiResult": "$(cat mcp-result.json)",
    "saveToAirtable": true
  }'
```

---

## Additional Resources

- [n8n API Documentation](https://docs.n8n.io/api/)
- [Anthropic API Reference](https://docs.anthropic.com/api)
- [Tesseract OCR Documentation](https://tesseract-ocr.github.io/)
