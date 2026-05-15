# 🏗️ Architecture Documentation

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                             │
│                    http://localhost:3002                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js 14)                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Components:                                              │  │
│  │  • ChatInterface.tsx    - Main chat UI                   │  │
│  │  • ChatMessage.tsx      - Message display                │  │
│  │  • ChatInput.tsx        - User input                     │  │
│  │  • ProgressIndicator    - Loading states                 │  │
│  │  • Header.tsx           - App header                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP POST /api/courses/create
                             │ { prompt: "Create course..." }
                             ↓
┌─────────────────────────────────────────────────────────────────┐
│                   BACKEND (Express + TypeScript)                 │
│                    http://localhost:3001                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Security Middleware:                                     │  │
│  │  • Helmet (Security Headers)                             │  │
│  │  • CORS (Origin Validation)                              │  │
│  │  • Rate Limiter (100 req/15min)                          │  │
│  │  • Request Validator                                     │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Controllers:                                             │  │
│  │  • course.controller.ts - Main logic                     │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Services:                                                │  │
│  │  • openai.service.ts    - GPT-4 & DALL-E                │  │
│  │  • mcp.service.ts       - MCP integration                │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────┬────────────────────────┬───────────────────────┘
                 │                        │
                 │ Step 1                 │ Step 3
                 ↓                        ↓
┌─────────────────────────────┐  ┌──────────────────────────────┐
│     OPENAI API              │  │   YOUR MCP SERVER            │
│  https://api.openai.com     │  │   ../pupilfirst-mcp-server   │
│                             │  │                              │
│  ┌────────────────────────┐ │  │  ┌─────────────────────────┐│
│  │  GPT-4o                │ │  │  │  index.ts               ││
│  │  • Generate structure  │ │  │  │  • Validate data        ││
│  │  • Create content      │ │  │  │  • Call Ruby script     ││
│  │  • 500+ words/module   │ │  │  └─────────────────────────┘│
│  └────────────────────────┘ │  │                              │
│                             │  │  ┌─────────────────────────┐│
│  ┌────────────────────────┐ │  │  │  course_generator.ts    ││
│  │  DALL-E 3              │ │  │  │  • Download images      ││
│  │  • Generate thumbnail  │ │  │  │  • Encode Base64        ││
│  │  • Generate 12 images  │ │  │  │  • Execute Ruby         ││
│  │  • 1024x1024 size      │ │  │  └─────────────────────────┘│
│  └────────────────────────┘ │  └──────────────┬───────────────┘
└─────────────────────────────┘                 │
                                                 │ Docker exec
                                                 ↓
                                ┌──────────────────────────────┐
                                │   DOCKER CONTAINER           │
                                │   (Pupilfirst Rails)         │
                                │                              │
                                │  ┌─────────────────────────┐│
                                │  │  Ruby Script            ││
                                │  │  • Validate structure   ││
                                │  │  • Create course        ││
                                │  │  • Create levels        ││
                                │  │  • Create modules       ││
                                │  │  • Create lessons       ││
                                │  │  • Attach images        ││
                                │  │  • SVG fallback         ││
                                │  └─────────────────────────┘│
                                └──────────────┬───────────────┘
                                               │
                                               ↓
                                ┌──────────────────────────────┐
                                │   POSTGRESQL DATABASE        │
                                │                              │
                                │  Tables:                     │
                                │  • courses                   │
                                │  • levels                    │
                                │  • target_groups (modules)   │
                                │  • targets (lessons)         │
                                │  • assignments               │
                                │  • quizzes                   │
                                │  • content_blocks            │
                                │  • evaluation_criteria       │
                                └──────────────────────────────┘
```

## Data Flow

### Step-by-Step Process:

```
1. USER INPUT
   ↓
   User types: "Create a course on Python Programming"
   ↓
   Frontend sends POST request to backend

2. BACKEND VALIDATION
   ↓
   • Security middleware checks request
   • Rate limiter validates IP
   • Request validator checks format
   ↓
   Request approved

3. GPT-4 GENERATION
   ↓
   Backend calls OpenAI GPT-4:
   • System prompt with overview.md rules
   • User prompt with course topic
   ↓
   GPT-4 returns JSON:
   {
     title: "Python Programming",
     description: "...",
     levels: [
       {
         name: "Beginner",
         modules: [
           {
             name: "Introduction to Python",
             lessons: [
               {
                 title: "What is Python?",
                 content_blocks: [...],
                 assignment: {...}
               },
               {
                 title: "Python Basics Quiz",
                 assignment: { quiz: {...} }
               }
             ]
           }
         ]
       }
     ]
   }

4. IMAGE GENERATION
   ↓
   Backend calls OpenAI DALL-E 3:
   • Generate thumbnail (1 image)
   • Generate lesson images (12 images)
   ↓
   DALL-E returns image URLs:
   [
     "https://oaidalleapiprodscus.blob.core.windows.net/...",
     "https://oaidalleapiprodscus.blob.core.windows.net/...",
     ...
   ]

5. MCP SERVER CALL
   ↓
   Backend calls MCP server:
   • Sends complete course data
   • Includes all image URLs
   ↓
   MCP server:
   • Downloads images from URLs
   • Encodes as Base64
   • Validates structure
   • Calls Ruby script

6. RUBY EXECUTION
   ↓
   Ruby script in Docker:
   • Validates data (3 levels, 2 modules, etc.)
   • Creates course record
   • Creates levels (3)
   • Creates modules (6)
   • Creates lessons (12)
   • Attaches images (13)
   • Creates assignments (6)
   • Creates quizzes (6)
   • Sets milestones (6)
   • Creates evaluation criteria
   • Creates community
   • Creates cohort
   ↓
   Writes to PostgreSQL

7. SUCCESS RESPONSE
   ↓
   Backend returns to frontend:
   {
     success: true,
     message: "Course created!",
     data: {
       courseId: 123,
       title: "Python Programming",
       levels: 3,
       modules: 6,
       lessons: 12,
       pupilfirstUrl: "http://localhost:3000/courses/123"
     }
   }

8. USER NOTIFICATION
   ↓
   Frontend displays:
   • Success message
   • Course details card
   • Link to Pupilfirst
   ↓
   User clicks link → Opens course in Pupilfirst
```

## Security Layers

```
┌─────────────────────────────────────────────────────────────┐
│  Layer 1: Network Security                                   │
│  • HTTPS (production)                                        │
│  • CORS (restricted origins)                                 │
│  • Firewall rules                                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Layer 2: Application Security                               │
│  • Helmet.js (11 security headers)                          │
│  • Rate limiting (100 req/15min)                            │
│  • Request size limits (1MB)                                │
│  • Content-Type validation                                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Layer 3: Input Validation                                   │
│  • Type checking (TypeScript)                               │
│  • Schema validation (Joi)                                  │
│  • Sanitization                                             │
│  • XSS protection                                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Layer 4: Business Logic                                     │
│  • Error handling                                           │
│  • Logging (Winston)                                        │
│  • Timeout protection                                       │
│  • Graceful degradation                                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  Layer 5: Data Security                                      │
│  • Environment variables                                    │
│  • No hardcoded secrets                                     │
│  • Secure error messages                                    │
│  • Database connection pooling                              │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend:
- **Framework**: Next.js 14 (React 18)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **Build Tool**: Next.js built-in

### Backend:
- **Framework**: Express.js
- **Language**: TypeScript
- **Security**: Helmet, CORS, Rate Limiter
- **Logging**: Winston
- **Validation**: Joi, Express Validator
- **Compression**: Compression middleware

### External Services:
- **AI**: OpenAI GPT-4o, DALL-E 3
- **LMS**: Pupilfirst (Rails + PostgreSQL)
- **MCP**: Custom MCP server (TypeScript)

## File Structure

```
pupilfirst-chat-interface/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── index.ts              # Configuration management
│   │   ├── controllers/
│   │   │   └── course.controller.ts  # Request handlers
│   │   ├── middleware/
│   │   │   └── security.ts           # Security middleware
│   │   ├── routes/
│   │   │   └── course.routes.ts      # API routes
│   │   ├── services/
│   │   │   ├── openai.service.ts     # OpenAI integration
│   │   │   └── mcp.service.ts        # MCP integration
│   │   ├── utils/
│   │   │   └── logger.ts             # Winston logger
│   │   └── server.ts                 # Main server
│   ├── logs/                         # Log files
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                          # ← ADD OPENAI_API_KEY HERE
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx            # Root layout
    │   │   ├── page.tsx              # Home page
    │   │   └── globals.css           # Global styles
    │   └── components/
    │       ├── ChatInterface.tsx     # Main chat component
    │       ├── ChatMessage.tsx       # Message display
    │       ├── ChatInput.tsx         # User input
    │       ├── ProgressIndicator.tsx # Loading states
    │       └── Header.tsx            # App header
    ├── package.json
    ├── tsconfig.json
    ├── tailwind.config.ts
    └── .env.local                    # API URL
```

## Environment Configuration

### Backend (.env):
```bash
PORT=3001                              # Server port
NODE_ENV=development                   # Environment
OPENAI_API_KEY=sk-xxx                 # ← YOUR API KEY HERE
MCP_SERVER_PATH=../../pupilfirst-mcp-server
PUPILFIRST_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3002
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
LOG_LEVEL=info
```

### Frontend (.env.local):
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## API Endpoints

### Backend API:

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/` | GET | API info | No |
| `/api/courses/health` | GET | Health check | No |
| `/api/courses/create` | POST | Create course | No |

### Request/Response:

**Request:**
```json
POST /api/courses/create
Content-Type: application/json

{
  "prompt": "Create a course on Python Programming"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Course 'Python Programming' created successfully!",
  "data": {
    "courseId": 123,
    "title": "Python Programming",
    "description": "...",
    "levels": 3,
    "modules": 6,
    "lessons": 12,
    "pupilfirstUrl": "http://localhost:3000/courses/123"
  }
}
```

## Performance Considerations

### Backend:
- Async/await for non-blocking operations
- Connection pooling for database
- Compression for responses
- Timeout protection (5 minutes)
- Graceful error handling

### Frontend:
- React 18 concurrent features
- Next.js automatic code splitting
- Image optimization
- Lazy loading
- Client-side caching

### OpenAI:
- Sequential image generation (avoid rate limits)
- 1-second delay between images
- Retry logic for failures
- Timeout protection

## Monitoring & Logging

### Backend Logs:
- **Location**: `backend/logs/`
- **Files**:
  - `combined.log` - All logs
  - `error.log` - Errors only
- **Format**: Timestamp, level, message, stack trace
- **Rotation**: Daily, 14 days retention

### Log Levels:
- `error` - Errors and exceptions
- `warn` - Warnings
- `info` - General information
- `debug` - Detailed debugging (development only)

## Deployment Architecture

### Development:
```
localhost:3002 (Frontend) → localhost:3001 (Backend) → OpenAI API
                                ↓
                         MCP Server → Pupilfirst
```

### Production:
```
https://your-domain.com (Frontend) → https://api.your-domain.com (Backend) → OpenAI API
                                              ↓
                                       MCP Server → Pupilfirst
```

## Scalability

### Horizontal Scaling:
- Backend: Multiple instances behind load balancer
- Frontend: CDN + multiple instances
- Database: Read replicas

### Vertical Scaling:
- Increase server resources
- Optimize database queries
- Cache frequently accessed data

### Rate Limiting:
- Per-IP limits
- Per-user limits (if auth added)
- OpenAI API rate limits

---

**This architecture ensures security, scalability, and maintainability! 🚀**
