# Workflow Documentation

This document explains the n8n workflows used in the Agentic AI Agent system.

## Overview

The system uses n8n as the orchestration layer to coordinate between OCR processing, AI analysis via MCP, and data storage in Airtable.

## Available Workflows

### 1. OCR Processing Workflow

**File:** `n8n-workflows/ocr-processing-workflow.json`

**Purpose:** Main workflow for processing uploaded documents through OCR and optional AI analysis.

#### Workflow Steps

1. **Webhook Trigger**
   - Receives document upload requests
   - Endpoint: `/webhook/process-document`
   - Method: POST
   - Payload: Document file and processing options

2. **OCR Service Request**
   - Sends document to OCR service
   - Extracts text from images/PDFs
   - Returns extracted text and confidence score

3. **Processing Type Check**
   - Determines if AI processing is needed
   - Routes to MCP server if required
   - Bypasses AI if only OCR is requested

4. **MCP AI Processing** (Conditional)
   - Sends OCR text to MCP server
   - Executes appropriate tool based on processing type
   - Returns AI analysis results

5. **Airtable Save Check**
   - Checks if results should be saved
   - Routes to Airtable if enabled

6. **Save to Airtable** (Conditional)
   - Stores document information
   - Saves OCR text and AI results
   - Creates record with metadata

7. **Success Response**
   - Returns processing results
   - Includes document ID and status

#### Flow Diagram

```
Webhook
  ↓
OCR Service
  ↓
Needs AI? ──No──→ Save to Airtable?
  ↓                      ↓
 Yes                    Yes/No
  ↓                      ↓
MCP Processing ────→ Save to Airtable ────→ Success Response
```

#### Configuration

Required environment variables:
- `AIRTABLE_API_KEY`: Your Airtable API key
- `AIRTABLE_BASE_ID`: Your Airtable base ID

#### Error Handling

- If OCR fails: Returns error response with details
- If MCP fails: Continues with OCR results only
- If Airtable fails: Returns processing results without saving

### 2. Agentic AI Workflow (Advanced)

**Purpose:** Implements autonomous AI agent capabilities with decision-making logic.

#### Features

- **Multi-step reasoning**: Agent breaks down complex tasks
- **Tool selection**: Automatically chooses appropriate MCP tools
- **Context management**: Maintains conversation context
- **Error recovery**: Retries failed operations

#### Workflow Steps

1. **Request Analysis**
   - Analyzes user request
   - Determines required actions
   - Plans execution strategy

2. **Tool Execution Loop**
   - Executes MCP tools in sequence
   - Collects results
   - Makes decisions based on outcomes

3. **Result Synthesis**
   - Combines all tool outputs
   - Generates final response
   - Formats results appropriately

4. **Quality Check**
   - Validates output quality
   - Retries if needed
   - Returns final result

### 3. MCP Integration Workflow

**Purpose:** Specialized workflow for advanced MCP server interactions.

#### Capabilities

- Batch processing of multiple documents
- Parallel execution of independent tasks
- Custom prompt engineering
- Result aggregation

#### Use Cases

1. **Batch Document Analysis**
   - Process multiple documents simultaneously
   - Aggregate insights across documents
   - Generate comparative reports

2. **Multi-modal Processing**
   - Combine OCR with image understanding
   - Process mixed content types
   - Generate comprehensive analysis

3. **Custom AI Pipelines**
   - Chain multiple AI operations
   - Implement custom logic flows
   - Create specialized processors

## Workflow Customization

### Adding New Processing Types

1. Edit the workflow in n8n
2. Add a new branch in the "Needs AI Processing?" node
3. Configure the MCP tool to use
4. Update the frontend dropdown options

Example:
```javascript
// In frontend/app.js
const toolMapping = {
  'ocr_analyze': 'analyze_document',
  'ocr_extract': 'extract_structured_data',
  'ocr_summarize': 'generate_summary',
  'ocr_classify': 'classify_document',
  'ocr_translate': 'translate_document'  // New type
};
```

### Modifying Airtable Schema

1. Update your Airtable base structure
2. Modify the "Save to Airtable" node
3. Update field mappings:

```json
{
  "fields": {
    "Document Name": "={{ $json.documentName }}",
    "OCR Text": "={{ $json.ocrText }}",
    "Custom Field": "={{ $json.customValue }}"
  }
}
```

### Adding Pre/Post Processing

Add nodes before or after existing steps:

**Pre-processing examples:**
- Image enhancement
- Document validation
- Format conversion

**Post-processing examples:**
- Result formatting
- Notification sending
- External API calls

## Workflow Variables

### Available Variables

Throughout the workflow, you can access:

- `$json`: Current node's JSON data
- `$binary`: Binary data (files)
- `$env`: Environment variables
- `$now`: Current timestamp
- `$workflow`: Workflow metadata

### Using Variables

```javascript
// Access OCR text
{{ $json.ocrResult.text }}

// Access environment variable
{{ $env.AIRTABLE_BASE_ID }}

// Current timestamp
{{ $now.toISO() }}

// Conditional logic
{{ $json.confidence > 0.8 ? 'high' : 'low' }}
```

## Error Handling Strategies

### Retry Logic

Configure retry behavior in HTTP Request nodes:
```json
{
  "options": {
    "retry": {
      "maxRetries": 3,
      "retryDelayMs": 1000
    }
  }
}
```

### Error Branches

Use IF nodes to handle errors:
```json
{
  "conditions": {
    "boolean": [
      {
        "value1": "={{ $json.success }}",
        "value2": true
      }
    ]
  }
}
```

### Fallback Values

Use default values for missing data:
```javascript
{{ $json.result || 'No result available' }}
```

## Performance Optimization

### Parallel Execution

Use "Merge" nodes to process multiple items in parallel:

```
Split ──→ Process A ──→
     ──→ Process B ──→ Merge ──→ Continue
     ──→ Process C ──→
```

### Batch Processing

Group items for batch operations:
```json
{
  "batchSize": 10,
  "mode": "splitInBatches"
}
```

### Caching

Implement caching to avoid redundant processing:
1. Check cache before processing
2. Store results in Redis
3. Return cached results when available

## Monitoring and Debugging

### Execution History

View workflow executions in n8n:
1. Go to "Executions" tab
2. Filter by status, date, workflow
3. Inspect individual executions

### Logging

Add "Function" nodes for custom logging:
```javascript
console.log('Processing document:', $json.documentName);
console.log('OCR confidence:', $json.confidence);
return $input.all();
```

### Webhooks Testing

Test webhooks with curl:
```bash
curl -X POST http://localhost:5678/webhook/process-document \
  -H "Content-Type: application/json" \
  -d '{
    "documentName": "Test",
    "processingType": "ocr_analyze"
  }'
```

## Best Practices

### 1. Workflow Organization

- Use descriptive node names
- Add notes to complex nodes
- Group related nodes with sticky notes
- Keep workflows modular and reusable

### 2. Error Handling

- Always include error branches
- Provide meaningful error messages
- Log errors for debugging
- Implement retry logic for transient failures

### 3. Data Validation

- Validate input data early
- Check required fields
- Sanitize user input
- Handle edge cases

### 4. Performance

- Use batch processing for multiple items
- Implement parallel execution where possible
- Cache frequent operations
- Optimize HTTP requests

### 5. Security

- Never hardcode credentials
- Use environment variables
- Validate webhook signatures
- Implement rate limiting

## Advanced Patterns

### Conditional Workflows

Create dynamic workflows that adapt based on conditions:

```javascript
// Route based on document type
if ($json.fileType === 'pdf') {
  // PDF-specific processing
} else if ($json.fileType === 'image') {
  // Image-specific processing
}
```

### Recursive Processing

Implement iterative processing:

1. Process item
2. Check if more processing needed
3. Loop back if needed
4. Exit when complete

### Sub-workflows

Break complex workflows into smaller sub-workflows:

1. Create reusable sub-workflows
2. Call them from main workflow
3. Pass parameters
4. Return results

## Troubleshooting

### Common Issues

**1. Webhook not triggering**
- Check webhook URL is correct
- Verify workflow is active
- Check n8n logs for errors

**2. OCR service timeout**
- Increase timeout in HTTP Request node
- Check OCR service is running
- Verify file size is within limits

**3. Airtable save failing**
- Verify API key is valid
- Check base ID is correct
- Ensure field names match exactly

**4. MCP server errors**
- Check Anthropic API key
- Verify API quota
- Review request format

## Examples

### Example 1: Simple OCR

```json
{
  "documentName": "Receipt",
  "file": "base64_file_data",
  "processingType": "ocr",
  "saveToAirtable": true
}
```

### Example 2: Full Analysis

```json
{
  "documentName": "Contract",
  "file": "base64_file_data",
  "processingType": "ocr_analyze",
  "instructions": "Extract key terms and obligations",
  "saveToAirtable": true
}
```

### Example 3: Batch Processing

```json
{
  "documents": [
    { "name": "Doc1", "file": "..." },
    { "name": "Doc2", "file": "..." }
  ],
  "processingType": "ocr_summarize",
  "saveToAirtable": true
}
```

## Related Documentation

- [Setup Guide](SETUP.md)
- [API Documentation](API.md)
- [n8n Official Docs](https://docs.n8n.io/)

---

For questions or issues with workflows, please open a GitHub issue or contact the maintainers.
