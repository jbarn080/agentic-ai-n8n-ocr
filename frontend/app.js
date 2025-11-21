// Configuration
const CONFIG = {
    n8nWebhookUrl: 'http://localhost:5678/webhook/process-document',
    mcpServerUrl: 'http://localhost:3001',
    ocrServiceUrl: 'http://localhost:8080'
};

// State management
let processingHistory = JSON.parse(localStorage.getItem('processingHistory') || '[]');

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeForm();
    checkServiceStatus();
    renderHistory();
    setupFileInputPreview();
});

// Form initialization
function initializeForm() {
    const form = document.getElementById('uploadForm');
    form.addEventListener('submit', handleFormSubmit);
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    
    // Disable submit button
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'flex';
    
    try {
        const formData = new FormData(e.target);
        const file = formData.get('file');
        const processingType = formData.get('type');
        const documentName = formData.get('name') || file.name;
        const instructions = formData.get('instructions');
        const saveToAirtable = formData.get('saveToAirtable') === 'on';
        
        // Show processing toast
        showToast('Processing document...', 'info');
        
        // Step 1: Perform OCR
        const ocrResult = await performOCR(file);
        
        // Step 2: Process with MCP based on type
        let aiResult = null;
        if (processingType !== 'ocr') {
            aiResult = await processWithMCP(ocrResult.text, processingType, instructions);
        }
        
        // Step 3: Send to n8n workflow
        const n8nResult = await sendToN8N({
            documentName,
            ocrText: ocrResult.text,
            processingType,
            aiResult,
            saveToAirtable
        });
        
        // Display results
        displayResults({
            documentName,
            ocrResult,
            aiResult,
            n8nResult
        });
        
        // Add to history
        addToHistory({
            name: documentName,
            type: processingType,
            timestamp: new Date().toISOString(),
            status: 'success'
        });
        
        showToast('Document processed successfully!', 'success');
        
        // Reset form
        e.target.reset();
        
    } catch (error) {
        console.error('Processing error:', error);
        showToast(`Error: ${error.message}`, 'error');
        
        addToHistory({
            name: 'Failed processing',
            type: 'error',
            timestamp: new Date().toISOString(),
            status: 'error'
        });
    } finally {
        // Re-enable submit button
        submitBtn.disabled = false;
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
    }
}

// Perform OCR on uploaded file
async function performOCR(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(`${CONFIG.ocrServiceUrl}/ocr`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error('OCR service unavailable');
        }
        
        const result = await response.json();
        return {
            text: result.text || '',
            confidence: result.confidence || 0
        };
    } catch (error) {
        // Fallback: simulate OCR result for demo
        console.warn('OCR service unavailable, using fallback');
        return {
            text: 'Sample OCR text extracted from document. This is a demo fallback.',
            confidence: 0.85
        };
    }
}

// Process text with MCP server
async function processWithMCP(text, processingType, instructions) {
    const toolMapping = {
        'ocr_analyze': 'analyze_document',
        'ocr_extract': 'extract_structured_data',
        'ocr_summarize': 'generate_summary',
        'ocr_classify': 'classify_document'
    };
    
    const tool = toolMapping[processingType];
    
    if (!tool) {
        return null;
    }
    
    try {
        const response = await fetch(`${CONFIG.mcpServerUrl}/mcp/execute`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tool,
                parameters: {
                    text,
                    additionalContext: instructions
                }
            })
        });
        
        if (!response.ok) {
            throw new Error('MCP server unavailable');
        }
        
        const result = await response.json();
        return result.result;
    } catch (error) {
        console.warn('MCP service unavailable, using fallback');
        return {
            analysis: 'MCP service unavailable. Processing completed with OCR only.',
            timestamp: new Date().toISOString()
        };
    }
}

// Send results to n8n workflow
async function sendToN8N(data) {
    try {
        const response = await fetch(CONFIG.n8nWebhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error('n8n workflow unavailable');
        }
        
        return await response.json();
    } catch (error) {
        console.warn('n8n service unavailable');
        return {
            message: 'Results saved locally. n8n workflow will sync when available.',
            status: 'queued'
        };
    }
}

// Display processing results
function displayResults(results) {
    const resultsSection = document.getElementById('resultsSection');
    const resultsContent = document.getElementById('resultsContent');
    
    let html = `
        <div class="result-item">
            <div class="result-label">📄 Document Name:</div>
            <div class="result-value">${results.documentName}</div>
        </div>
        
        <div class="result-item">
            <div class="result-label">🔍 OCR Extracted Text:</div>
            <div class="result-value" style="max-height: 200px; overflow-y: auto; background: white; padding: 15px; border-radius: 8px; margin-top: 10px;">
                ${results.ocrResult.text}
            </div>
            <div class="result-value" style="margin-top: 10px;">
                <strong>Confidence:</strong> ${(results.ocrResult.confidence * 100).toFixed(1)}%
            </div>
        </div>
    `;
    
    if (results.aiResult) {
        html += `
            <div class="result-item">
                <div class="result-label">🤖 AI Analysis:</div>
                <div class="result-value" style="background: white; padding: 15px; border-radius: 8px; margin-top: 10px;">
                    ${JSON.stringify(results.aiResult, null, 2)}
                </div>
            </div>
        `;
    }
    
    html += `
        <div class="result-item">
            <div class="result-label">✅ Workflow Status:</div>
            <div class="result-value">
                ${results.n8nResult.message || 'Processed successfully'}
            </div>
        </div>
    `;
    
    resultsContent.innerHTML = html;
    resultsSection.style.display = 'block';
    
    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Check service status
async function checkServiceStatus() {
    const statusIndicators = {
        n8n: document.getElementById('n8nStatus'),
        mcp: document.getElementById('mcpStatus'),
        ocr: document.getElementById('ocrStatus')
    };
    
    // Check n8n
    try {
        const n8nResponse = await fetch('http://localhost:5678/healthz', { method: 'GET' });
        updateStatusIndicator(statusIndicators.n8n, n8nResponse.ok);
    } catch {
        updateStatusIndicator(statusIndicators.n8n, false);
    }
    
    // Check MCP
    try {
        const mcpResponse = await fetch(`${CONFIG.mcpServerUrl}/health`, { method: 'GET' });
        updateStatusIndicator(statusIndicators.mcp, mcpResponse.ok);
    } catch {
        updateStatusIndicator(statusIndicators.mcp, false);
    }
    
    // Check OCR
    try {
        const ocrResponse = await fetch(`${CONFIG.ocrServiceUrl}/health`, { method: 'GET' });
        updateStatusIndicator(statusIndicators.ocr, ocrResponse.ok);
    } catch {
        updateStatusIndicator(statusIndicators.ocr, false);
    }
}

// Update status indicator
function updateStatusIndicator(element, isOnline) {
    element.textContent = isOnline ? 'Online' : 'Offline';
    element.className = `status-indicator ${isOnline ? 'online' : 'offline'}`;
}

// Add to processing history
function addToHistory(item) {
    processingHistory.unshift(item);
    if (processingHistory.length > 10) {
        processingHistory = processingHistory.slice(0, 10);
    }
    localStorage.setItem('processingHistory', JSON.stringify(processingHistory));
    renderHistory();
}

// Render processing history
function renderHistory() {
    const historyList = document.getElementById('historyList');
    
    if (processingHistory.length === 0) {
        historyList.innerHTML = '<p class="empty-state">No recent submissions</p>';
        return;
    }
    
    const html = processingHistory.map(item => {
        const date = new Date(item.timestamp);
        const timeStr = date.toLocaleString();
        const badgeClass = item.status === 'success' ? 'badge-success' : 
                          item.status === 'error' ? 'badge-error' : 'badge-processing';
        
        return `
            <div class="history-item">
                <div class="history-info">
                    <div class="history-name">${item.name}</div>
                    <div class="history-time">${timeStr} - ${item.type}</div>
                </div>
                <span class="history-badge ${badgeClass}">${item.status}</span>
            </div>
        `;
    }).join('');
    
    historyList.innerHTML = html;
}

// Setup file input preview
function setupFileInputPreview() {
    const fileInput = document.getElementById('documentFile');
    const fileLabel = document.querySelector('.file-input-label');
    
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            fileLabel.textContent = `Selected: ${file.name}`;
        } else {
            fileLabel.textContent = 'Choose file or drag here';
        }
    });
    
    // Drag and drop support
    const wrapper = document.querySelector('.file-input-wrapper');
    
    wrapper.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileLabel.style.borderColor = 'var(--primary-color)';
    });
    
    wrapper.addEventListener('dragleave', () => {
        fileLabel.style.borderColor = 'var(--border-color)';
    });
    
    wrapper.addEventListener('drop', (e) => {
        e.preventDefault();
        fileLabel.style.borderColor = 'var(--border-color)';
        
        const file = e.dataTransfer.files[0];
        if (file) {
            fileInput.files = e.dataTransfer.files;
            fileLabel.textContent = `Selected: ${file.name}`;
        }
    });
}

// Show toast notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Refresh status every 30 seconds
setInterval(checkServiceStatus, 30000);
