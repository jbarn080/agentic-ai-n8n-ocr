import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Anthropic from '@anthropic-ai/sdk';
import { createLogger, format, transports } from 'winston';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Logger configuration
const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp(),
    format.json()
  ),
  transports: [
    new transports.Console({
      format: format.combine(
        format.colorize(),
        format.simple()
      )
    }),
    new transports.File({ filename: 'mcp-server.log' })
  ]
});

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'MCP Server'
  });
});

// MCP Tools Registry
const tools = {
  'analyze_document': {
    description: 'Analyze a document and extract key information',
    parameters: {
      text: { type: 'string', required: true, description: 'Document text to analyze' },
      analysisType: { type: 'string', required: false, description: 'Type of analysis (summary, entities, sentiment)' }
    },
    handler: async (params) => {
      const { text, analysisType = 'summary' } = params;
      
      const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: `Perform a ${analysisType} analysis on the following document:\n\n${text}`
        }]
      });
      
      return {
        analysis: message.content[0].text,
        type: analysisType,
        timestamp: new Date().toISOString()
      };
    }
  },
  
  'extract_structured_data': {
    description: 'Extract structured data from OCR text',
    parameters: {
      text: { type: 'string', required: true, description: 'OCR text to process' },
      schema: { type: 'object', required: false, description: 'Expected data schema' }
    },
    handler: async (params) => {
      const { text, schema } = params;
      
      const schemaPrompt = schema 
        ? `Extract data matching this schema: ${JSON.stringify(schema)}` 
        : 'Extract all structured information';
      
      const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [{
          role: 'user',
          content: `${schemaPrompt}\n\nFrom this text:\n\n${text}\n\nReturn the data as JSON.`
        }]
      });
      
      return {
        extractedData: message.content[0].text,
        timestamp: new Date().toISOString()
      };
    }
  },
  
  'generate_summary': {
    description: 'Generate a concise summary of text',
    parameters: {
      text: { type: 'string', required: true, description: 'Text to summarize' },
      maxLength: { type: 'number', required: false, description: 'Maximum summary length in words' }
    },
    handler: async (params) => {
      const { text, maxLength = 150 } = params;
      
      const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: `Summarize the following text in approximately ${maxLength} words:\n\n${text}`
        }]
      });
      
      return {
        summary: message.content[0].text,
        originalLength: text.split(' ').length,
        summaryLength: message.content[0].text.split(' ').length,
        timestamp: new Date().toISOString()
      };
    }
  },
  
  'classify_document': {
    description: 'Classify document type and category',
    parameters: {
      text: { type: 'string', required: true, description: 'Document text to classify' },
      categories: { type: 'array', required: false, description: 'Possible categories' }
    },
    handler: async (params) => {
      const { text, categories } = params;
      
      const categoryPrompt = categories 
        ? `Classify into one of these categories: ${categories.join(', ')}` 
        : 'Identify the document type and category';
      
      const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
        messages: [{
          role: 'user',
          content: `${categoryPrompt}\n\nDocument text:\n\n${text}\n\nProvide the classification with confidence score.`
        }]
      });
      
      return {
        classification: message.content[0].text,
        timestamp: new Date().toISOString()
      };
    }
  }
};

// List available tools
app.get('/mcp/tools', (req, res) => {
  const toolsList = Object.entries(tools).map(([name, tool]) => ({
    name,
    description: tool.description,
    parameters: tool.parameters
  }));
  
  res.json({ tools: toolsList });
});

// Execute MCP tool
app.post('/mcp/execute', async (req, res) => {
  try {
    const { tool, parameters } = req.body;
    
    if (!tool || !tools[tool]) {
      return res.status(400).json({ 
        error: 'Invalid tool name',
        availableTools: Object.keys(tools)
      });
    }
    
    logger.info(`Executing tool: ${tool}`);
    
    const result = await tools[tool].handler(parameters);
    
    res.json({
      success: true,
      tool,
      result,
      executedAt: new Date().toISOString()
    });
    
  } catch (error) {
    logger.error('Tool execution error:', error);
    res.status(500).json({ 
      error: 'Tool execution failed',
      message: error.message 
    });
  }
});

// General MCP query endpoint (for agentic workflows)
app.post('/mcp/query', async (req, res) => {
  try {
    const { prompt, context = {}, systemPrompt } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }
    
    logger.info('Processing MCP query');
    
    const messages = [{
      role: 'user',
      content: prompt
    }];
    
    const requestParams = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      messages
    };
    
    if (systemPrompt) {
      requestParams.system = systemPrompt;
    }
    
    const message = await anthropic.messages.create(requestParams);
    
    res.json({
      success: true,
      response: message.content[0].text,
      model: message.model,
      usage: message.usage,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    logger.error('Query processing error:', error);
    res.status(500).json({ 
      error: 'Query processing failed',
      message: error.message 
    });
  }
});

// Batch processing endpoint
app.post('/mcp/batch', async (req, res) => {
  try {
    const { operations } = req.body;
    
    if (!Array.isArray(operations)) {
      return res.status(400).json({ error: 'Operations must be an array' });
    }
    
    logger.info(`Processing batch of ${operations.length} operations`);
    
    const results = await Promise.allSettled(
      operations.map(async (op) => {
        if (op.type === 'tool' && tools[op.tool]) {
          return await tools[op.tool].handler(op.parameters);
        } else if (op.type === 'query') {
          const message = await anthropic.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 2048,
            messages: [{ role: 'user', content: op.prompt }]
          });
          return { response: message.content[0].text };
        }
        throw new Error('Invalid operation type');
      })
    );
    
    res.json({
      success: true,
      results: results.map((r, i) => ({
        index: i,
        status: r.status,
        data: r.status === 'fulfilled' ? r.value : null,
        error: r.status === 'rejected' ? r.reason.message : null
      })),
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    logger.error('Batch processing error:', error);
    res.status(500).json({ 
      error: 'Batch processing failed',
      message: error.message 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`MCP Server running on port ${PORT}`);
  logger.info(`Available tools: ${Object.keys(tools).join(', ')}`);
});

export default app;
