# System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
│                    Frontend (Port 3000)                          │
│              React-style Vanilla JS + HTML/CSS                   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTP/REST
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    n8n Workflow Engine                           │
│                      (Port 5678)                                 │
│                   Visual Automation                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Webhook    │  │ Conditional  │  │   Airtable   │          │
│  │   Trigger    │→ │    Logic     │→ │  Integration │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└───┬─────────────────────┬────────────────────────────────────┬──┘
    │                     │                                    │
    │ HTTP                │ HTTP                              │ HTTP
    ▼                     ▼                                    ▼
┌──────────────┐    ┌──────────────┐                   ┌──────────────┐
│ OCR Service  │    │  MCP Server  │                   │   Airtable   │
│ (Port 8080)  │    │ (Port 3001)  │                   │   Database   │
│              │    │              │                   │              │
│ ┌──────────┐ │    │ ┌──────────┐ │                   │ ┌──────────┐ │
│ │Tesseract │ │    │ │ Claude   │ │                   │ │Documents │ │
│ │   OCR    │ │    │ │ Sonnet 4 │ │                   │ │  Table   │ │
│ └──────────┘ │    │ └──────────┘ │                   │ └──────────┘ │
│              │    │              │                   │              │
│ ┌──────────┐ │    │ ┌──────────┐ │                   │ ┌──────────┐ │
│ │PDF2Image │ │    │ │MCP Tools │ │                   │ │   OCR    │ │
│ │ Converter│ │    │ │  - Analyze│ │                   │ │ Results  │ │
│ └──────────┘ │    │ │  - Extract│ │                   │ └──────────┘ │
└──────────────┘    │ │  - Summary│ │                   └──────────────┘
                    │ │  - Classify│ │
                    │ └──────────┘ │
                    └──────────────┘
```

## Data Flow Diagram

```
┌─────────┐
│  User   │
│ Upload  │
└────┬────┘
     │
     │ 1. Upload File
     ▼
┌─────────────┐
│  Frontend   │
│ Validation  │
└────┬────────┘
     │
     │ 2. POST to n8n Webhook
     ▼
┌──────────────────────────────────────────┐
│         n8n Workflow Start               │
│                                          │
│  ┌────────────────────────────────┐     │
│  │  Receive Document & Metadata   │     │
│  └───────────┬────────────────────┘     │
│              │                           │
│              │ 3. Send to OCR            │
│              ▼                           │
│  ┌────────────────────────────────┐     │
│  │  ◄──────────────────────────►  │     │
│  │     Call OCR Service           │     │
│  │  ◄──────────────────────────►  │     │
│  └───────────┬────────────────────┘     │
│              │                           │
│              │ 4. OCR Complete           │
│              ▼                           │
│  ┌────────────────────────────────┐     │
│  │   Check Processing Type        │     │
│  │   (OCR only vs OCR + AI)       │     │
│  └───┬────────────────────┬───────┘     │
│      │                    │              │
│      │ OCR Only          │ Need AI      │
│      │                    │              │
│      │                    │ 5. Send to MCP│
│      │                    ▼              │
│      │        ┌────────────────────┐    │
│      │        │  ◄────────────────►│    │
│      │        │   Call MCP Server  │    │
│      │        │  ◄────────────────►│    │
│      │        └──────┬─────────────┘    │
│      │               │                   │
│      │               │ 6. AI Complete    │
│      ▼               ▼                   │
│  ┌────────────────────────────────┐     │
│  │  Check Save to Airtable?       │     │
│  └───┬────────────────────┬───────┘     │
│      │                    │              │
│      │ No                │ Yes           │
│      │                    │              │
│      │                    │ 7. Save Data  │
│      │                    ▼              │
│      │        ┌────────────────────┐    │
│      │        │  ◄────────────────►│    │
│      │        │  Save to Airtable  │    │
│      │        │  ◄────────────────►│    │
│      │        └──────┬─────────────┘    │
│      │               │                   │
│      ▼               ▼                   │
│  ┌────────────────────────────────┐     │
│  │   Return Success Response      │     │
│  └───────────┬────────────────────┘     │
└──────────────┼──────────────────────────┘
               │
               │ 8. Show Results
               ▼
          ┌─────────┐
          │Frontend │
          │ Display │
          └─────────┘
```

## Component Interaction Matrix

```
┌────────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
│            │ Frontend │   n8n    │   OCR    │   MCP    │ Airtable │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Frontend   │    -     │  HTTP    │    -     │    -     │    -     │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ n8n        │  Webhook │    -     │  HTTP    │  HTTP    │   API    │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ OCR        │    -     │  Response│    -     │    -     │    -     │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ MCP        │    -     │  Response│    -     │    -     │    -     │
├────────────┼──────────┼──────────┼──────────┼──────────┼──────────┤
│ Airtable   │    -     │  Response│    -     │    -     │    -     │
└────────────┴──────────┴──────────┴──────────┴──────────┴──────────┘
```

## Service Dependencies

```
Frontend
   └── n8n (Webhook)
          ├── OCR Service
          │      └── Tesseract OCR Engine
          │      └── PDF2Image
          │
          ├── MCP Server
          │      └── Anthropic Claude API
          │      └── Node.js + Express
          │
          └── Airtable API
                 └── Database Tables
```

## Network Diagram

```
┌───────────────── Docker Network: agentic-network ─────────────────┐
│                                                                     │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐    │
│  │  Frontend    │      │     n8n      │      │ OCR Service  │    │
│  │  Container   │◄────►│  Container   │◄────►│  Container   │    │
│  │ nginx:alpine │      │ n8nio/n8n    │      │ python:3.11  │    │
│  │   :80        │      │   :5678      │      │   :8080      │    │
│  └──────────────┘      └───────┬──────┘      └──────────────┘    │
│         ▲                      │                                   │
│         │                      ▼                                   │
│         │              ┌──────────────┐                            │
│         │              │  MCP Server  │                            │
│         └──────────────│  Container   │                            │
│                        │ node:18-alpine│                           │
│                        │   :3001      │                            │
│                        └──────┬───────┘                            │
│                               │                                    │
│                               ▼                                    │
│                        ┌──────────────┐                            │
│                        │    Redis     │                            │
│                        │  Container   │                            │
│                        │ redis:alpine │                            │
│                        │   :6379      │                            │
│                        └──────────────┘                            │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
        │                       │                       │
        │ :3000                │ :5678                │ :8080
        │                       │                       │
┌───────▼───────────────────────▼───────────────────────▼───────────┐
│                         Host Machine                               │
│                    localhost / 127.0.0.1                          │
└───────────────────────────────────────────────────────────────────┘
```

## Technology Stack

```
┌─────────────────────────────────────────────────────────────┐
│                     Technology Layers                        │
├─────────────────────────────────────────────────────────────┤
│  Presentation Layer                                          │
│  ├── HTML5                                                   │
│  ├── CSS3 (Custom styling)                                   │
│  └── Vanilla JavaScript (ES6+)                               │
├─────────────────────────────────────────────────────────────┤
│  Orchestration Layer                                         │
│  └── n8n (Visual Workflow Automation)                        │
├─────────────────────────────────────────────────────────────┤
│  Application Layer                                           │
│  ├── MCP Server (Node.js + Express)                          │
│  │   └── Anthropic SDK                                       │
│  └── OCR Service (Python + Flask)                            │
│      └── Tesseract OCR                                        │
├─────────────────────────────────────────────────────────────┤
│  Data Layer                                                  │
│  ├── Airtable (Primary Database)                             │
│  └── Redis (Caching, optional)                               │
├─────────────────────────────────────────────────────────────┤
│  Infrastructure Layer                                        │
│  ├── Docker (Containerization)                               │
│  ├── Docker Compose (Orchestration)                          │
│  └── Nginx (Web Server)                                      │
└─────────────────────────────────────────────────────────────┘
```

## Processing Pipeline

```
Document Upload
       │
       ▼
┌──────────────┐
│  Validation  │ ◄── File type, size check
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  OCR Stage   │ ◄── Tesseract extraction
└──────┬───────┘
       │
       ├─► Confidence Score
       ├─► Extracted Text
       └─► Page Count
       │
       ▼
┌──────────────┐
│  AI Stage    │ ◄── Claude processing
│  (Optional)  │
└──────┬───────┘
       │
       ├─► Analysis
       ├─► Summary
       ├─► Classification
       └─► Extracted Data
       │
       ▼
┌──────────────┐
│ Save Stage   │ ◄── Airtable storage
│  (Optional)  │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Results    │ ◄── Return to user
└──────────────┘
```

## Scalability Considerations

```
Current Architecture:
┌──────────┐
│  Single  │
│ Instance │
└──────────┘

Scalable Architecture:
┌──────────┐  ┌──────────┐  ┌──────────┐
│  Load    │  │  Load    │  │  Load    │
│ Balancer │→ │ Balancer │→ │ Balancer │
└────┬─────┘  └────┬─────┘  └────┬─────┘
     │             │             │
     ▼             ▼             ▼
┌─────────┐  ┌─────────┐  ┌─────────┐
│Frontend │  │   n8n   │  │   OCR   │
│   x3    │  │   x3    │  │   x5    │
└─────────┘  └─────────┘  └─────────┘
```

## Security Architecture

```
┌─────────────────────────────────────────┐
│          Security Layers                 │
├─────────────────────────────────────────┤
│  Network Level                           │
│  ├── Docker Network Isolation            │
│  ├── Port Restrictions                   │
│  └── Firewall Rules                      │
├─────────────────────────────────────────┤
│  Application Level                       │
│  ├── n8n Basic Auth                      │
│  ├── API Key Authentication              │
│  ├── Input Validation                    │
│  └── CORS Configuration                  │
├─────────────────────────────────────────┤
│  Data Level                              │
│  ├── Environment Variables               │
│  ├── Secrets Management                  │
│  └── Encrypted Connections               │
└─────────────────────────────────────────┘
```

## Deployment Options

### Option 1: Single Server
```
[Docker Host]
    └── All containers on one machine
    └── Good for: Development, Small scale
```

### Option 2: Distributed
```
[Frontend Server] ─┐
[n8n Server]       ├─► [Airtable Cloud]
[OCR Server]       │
[MCP Server]      ─┘
```

### Option 3: Cloud Native
```
[Kubernetes Cluster]
    ├── Frontend Pods
    ├── n8n Pods
    ├── OCR Pods
    └── MCP Pods
         └─► [Managed Airtable]
```

---

**Architecture Version**: 1.0  
**Last Updated**: 2025-01-01  
**Status**: Production Ready
