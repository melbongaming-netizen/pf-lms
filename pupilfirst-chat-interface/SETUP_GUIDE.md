# 🚀 Complete Setup Guide

## Quick Setup (5 minutes)

### Step 1: Run Setup Script

```bash
cd pupilfirst-chat-interface
chmod +x setup.sh
./setup.sh
```

This will:
- Install all dependencies
- Create `.env` files
- Build the backend

### Step 2: Add OpenAI API Key

Edit `backend/.env` and add your API key:

```bash
OPENAI_API_KEY=sk-your-openai-api-key-here
```

**Get your API key:** https://platform.openai.com/api-keys

### Step 3: Start Backend

```bash
cd backend
npm run dev
```

You should see:
```
🚀 Server running on port 3001
📚 Environment: development
🔗 CORS origin: http://localhost:3002
🎓 Pupilfirst URL: http://localhost:3000
```

### Step 4: Start Frontend (New Terminal)

```bash
cd frontend
npm run dev
```

You should see:
```
▲ Next.js 14.0.4
- Local:        http://localhost:3002
```

### Step 5: Open Browser

Navigate to: **http://localhost:3002**

You should see the chat interface!

---

## Manual Setup (if script fails)

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your OpenAI API key
nano .env  # or use your preferred editor

# Build TypeScript
npm run build

# Start server
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local file
cp .env.local.example .env.local

# Start development server
npm run dev
```

---

## Configuration

### Backend Environment Variables (`backend/.env`)

```bash
# Server Configuration
PORT=3001
NODE_ENV=development

# OpenAI API Configuration (REQUIRED)
OPENAI_API_KEY=sk-your-api-key-here

# MCP Server Configuration
MCP_SERVER_PATH=../../pupilfirst-mcp-server

# Pupilfirst Configuration
PUPILFIRST_URL=http://localhost:3000

# Security
CORS_ORIGIN=http://localhost:3002
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
```

### Frontend Environment Variables (`frontend/.env.local`)

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## Verification Checklist

Before using the application, verify:

- [ ] Pupilfirst is running on `http://localhost:3000`
- [ ] MCP server exists at `../pupilfirst-mcp-server`
- [ ] Backend is running on `http://localhost:3001`
- [ ] Frontend is running on `http://localhost:3002`
- [ ] OpenAI API key is set in `backend/.env`
- [ ] No errors in backend terminal
- [ ] No errors in frontend terminal

---

## Testing the Setup

### 1. Test Backend Health

```bash
curl http://localhost:3001/api/courses/health
```

Expected response:
```json
{
  "success": true,
  "status": "healthy",
  "services": {
    "backend": "running",
    "pupilfirst": "running",
    "openai": "configured"
  }
}
```

### 2. Test Frontend

Open `http://localhost:3002` in your browser. You should see:
- Header with "Pupilfirst AI Course Creator"
- Chat interface with welcome message
- Example prompts
- Info cards showing "3 Levels", "12 Lessons", "AI Images"

### 3. Create Test Course

1. Type in chat: "Create a course on Python Programming"
2. Click "Send"
3. Wait 2-3 minutes (you'll see progress updates)
4. You should receive a success message with course details
5. Click the link to view course in Pupilfirst

---

## Troubleshooting

### Backend Issues

#### Error: "OPENAI_API_KEY is required"
**Solution:** Add your API key to `backend/.env`

#### Error: "Cannot connect to Pupilfirst"
**Solution:** Start Pupilfirst with `docker compose up` in the pupilfirst directory

#### Error: "Port 3001 already in use"
**Solution:** Change PORT in `backend/.env` to another port (e.g., 3005)

#### Error: "MCP server not found"
**Solution:** Verify MCP_SERVER_PATH in `backend/.env` points to correct location

### Frontend Issues

#### Error: "Failed to fetch"
**Solution:** Ensure backend is running on `http://localhost:3001`

#### Error: "Port 3002 already in use"
**Solution:** Run `npm run dev -- -p 3003` to use port 3003

#### Blank page
**Solution:** Check browser console for errors, verify API_URL in `.env.local`

### Course Creation Issues

#### Error: "Failed to generate course structure"
**Solution:** 
- Verify OpenAI API key is valid
- Check you have credits in your OpenAI account
- Review backend logs in `backend/logs/error.log`

#### Error: "Failed to generate images"
**Solution:**
- Verify your OpenAI account has DALL-E access
- Check rate limits on your OpenAI account
- Images take time (~1 minute per image)

#### Error: "MCP server failed"
**Solution:**
- Verify Pupilfirst is running
- Check MCP server path is correct
- Review MCP server logs

---

## Development Tips

### Hot Reload

Both backend and frontend support hot reload:
- Backend: Uses `tsx watch` - changes auto-reload
- Frontend: Uses Next.js dev server - changes auto-reload

### Viewing Logs

Backend logs are saved to:
- `backend/logs/combined.log` - All logs
- `backend/logs/error.log` - Error logs only

View logs in real-time:
```bash
tail -f backend/logs/combined.log
```

### Debugging

Enable debug mode in `backend/.env`:
```bash
LOG_LEVEL=debug
NODE_ENV=development
```

### Testing API Directly

Test course creation with curl:
```bash
curl -X POST http://localhost:3001/api/courses/create \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Create a course on Python"}'
```

---

## Production Deployment

### Backend

```bash
cd backend

# Set production environment
export NODE_ENV=production

# Build
npm run build

# Start
npm start
```

### Frontend

```bash
cd frontend

# Build
npm run build

# Start
npm start
```

### Environment Variables for Production

Update these in production:
- `NODE_ENV=production`
- `CORS_ORIGIN=https://your-domain.com`
- `PUPILFIRST_URL=https://your-pupilfirst-domain.com`
- Use HTTPS for all URLs

---

## Security Checklist for Production

- [ ] Change default ports
- [ ] Use HTTPS for all connections
- [ ] Set strong CORS policies
- [ ] Enable rate limiting
- [ ] Use environment variables for secrets
- [ ] Enable logging and monitoring
- [ ] Set up firewall rules
- [ ] Use reverse proxy (nginx/Apache)
- [ ] Enable HSTS headers
- [ ] Regular security updates

---

## Support

If you encounter issues:

1. Check this guide first
2. Review logs in `backend/logs/`
3. Check browser console for frontend errors
4. Verify all services are running
5. Test API endpoints with curl
6. Check OpenAI API status: https://status.openai.com/

---

## Next Steps

After successful setup:

1. ✅ Create your first course
2. ✅ Explore generated content in Pupilfirst
3. ✅ Customize the chat interface
4. ✅ Add more features
5. ✅ Deploy to production

**Happy course creating! 🎓✨**
