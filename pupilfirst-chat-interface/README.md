# Pupilfirst AI Course Creator

A secure, production-ready chat interface for creating comprehensive Pupilfirst courses using OpenAI GPT-4 and DALL-E 3.

## 🏗️ Architecture

```
User → Frontend (Next.js) → Backend (Express) → OpenAI API → MCP Server → Pupilfirst
```

### Flow:
1. User types course topic in chat interface
2. Backend calls OpenAI GPT-4 to generate course structure
3. Backend calls OpenAI DALL-E 3 to generate 13 images (1 thumbnail + 12 lessons)
4. Backend calls MCP server to create course in Pupilfirst
5. User receives success message with link to course

## 📁 Project Structure

```
pupilfirst-chat-interface/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── config/         # Configuration management
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Security & validation
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic (OpenAI, MCP)
│   │   ├── utils/          # Utilities (logger)
│   │   └── server.ts       # Main server file
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/               # Next.js React app
│   ├── src/
│   │   ├── app/           # Next.js app router
│   │   └── components/    # React components
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.local.example
│
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Pupilfirst running on `http://localhost:3000`
- MCP server in `../pupilfirst-mcp-server`
- OpenAI API key

### 1. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Add your OpenAI API key to .env
# OPENAI_API_KEY=sk-your-api-key-here

# Build TypeScript
npm run build

# Start server (development)
npm run dev

# Or start production
npm start
```

Backend will run on `http://localhost:3001`

### 2. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local file
cp .env.local.example .env.local

# Start development server
npm run dev

# Or build and start production
npm run build
npm start
```

Frontend will run on `http://localhost:3002`

### 3. Open Browser

Navigate to `http://localhost:3002` and start creating courses!

## 🔑 Where to Add OpenAI API Key

**IMPORTANT:** Add your OpenAI API key in the backend `.env` file:

```bash
# backend/.env
OPENAI_API_KEY=sk-your-openai-api-key-here
```

Get your API key from: https://platform.openai.com/api-keys

## 🔒 Security Features

### Backend Security:
- ✅ **Helmet.js** - Security headers (CSP, HSTS, etc.)
- ✅ **CORS** - Restricted to frontend origin only
- ✅ **Rate Limiting** - 100 requests per 15 minutes per IP
- ✅ **Request Validation** - Content-type and size checks
- ✅ **Input Sanitization** - Validates all user inputs
- ✅ **Error Handling** - Secure error messages (no stack traces in production)
- ✅ **Logging** - Winston logger with file rotation
- ✅ **Compression** - Gzip compression for responses

### Frontend Security:
- ✅ **XSS Protection** - React's built-in escaping
- ✅ **HTTPS Ready** - Configured for production deployment
- ✅ **Environment Variables** - Sensitive data in .env files
- ✅ **Type Safety** - Full TypeScript coverage

## 📊 Course Generation Rules

Based on `overview.md`, every course will have:

- **3 Levels**: Beginner, Intermediate, Advanced
- **2 Modules per level** (6 total)
- **2 Lessons per module** (12 total)
- **500+ words** of markdown content per module
- **1 Assignment per module** (6 total)
- **1 Quiz per module** (6 total)
- **1 Milestone per module** (6 total)
- **13 AI-generated images** (1 thumbnail + 12 lessons)
- **3-5 Highlights** with icons
- **4-6 Evaluation criteria** with grade labels
- **Community** enabled
- **Cohort** configured

## 🎨 Features

### Chat Interface:
- Real-time progress updates
- Beautiful gradient UI
- Responsive design
- Message history
- Error handling
- Loading states

### Course Creation:
- AI-powered content generation
- Automatic image generation
- Structured curriculum
- Quizzes and assignments
- Milestones tracking
- Direct link to Pupilfirst

## 🛠️ Development

### Backend Development:
```bash
cd backend
npm run dev  # Watch mode with auto-reload
```

### Frontend Development:
```bash
cd frontend
npm run dev  # Next.js dev server with hot reload
```

### Build for Production:
```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm start
```

## 📝 API Endpoints

### Backend API:

- `GET /` - API information
- `GET /api/courses/health` - Health check
- `POST /api/courses/create` - Create course

#### Create Course Request:
```json
{
  "prompt": "Create a course on Python Programming"
}
```

#### Create Course Response:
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

## 🐛 Troubleshooting

### Backend won't start:
- Check if OpenAI API key is set in `.env`
- Verify MCP server path is correct
- Ensure port 3001 is available

### Frontend won't start:
- Check if backend is running
- Verify API URL in `.env.local`
- Ensure port 3002 is available

### Course creation fails:
- Check if Pupilfirst is running
- Verify MCP server is accessible
- Check OpenAI API key is valid
- Review backend logs in `logs/` folder

### Images not generating:
- Verify OpenAI API key has DALL-E access
- Check rate limits on OpenAI account
- Review backend logs for errors

## 📦 Dependencies

### Backend:
- express - Web framework
- openai - OpenAI API client
- helmet - Security headers
- cors - CORS middleware
- express-rate-limit - Rate limiting
- winston - Logging
- joi - Validation

### Frontend:
- next - React framework
- react - UI library
- axios - HTTP client
- tailwindcss - Styling

## 🔄 Updates

To update dependencies:
```bash
# Backend
cd backend
npm update

# Frontend
cd frontend
npm update
```

## 📄 License

MIT

## 🤝 Support

For issues or questions:
1. Check logs in `backend/logs/`
2. Review error messages in browser console
3. Verify all services are running
4. Check OpenAI API key is valid

## 🎯 Next Steps

After setup:
1. Open `http://localhost:3002`
2. Type a course topic (e.g., "Create a course on Python")
3. Wait for AI to generate course (~2-3 minutes)
4. Click link to view course in Pupilfirst
5. Enjoy your AI-generated course!
