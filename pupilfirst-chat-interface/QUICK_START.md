# ⚡ Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Setup (2 minutes)

```bash
cd pupilfirst-chat-interface
./setup.sh
```

### Step 2: Add API Key (1 minute)

Edit `backend/.env`:
```bash
OPENAI_API_KEY=sk-your-openai-api-key-here
```

Get key: https://platform.openai.com/api-keys

### Step 3: Start Backend (30 seconds)

```bash
cd backend
npm run dev
```

Wait for: `🚀 Server running on port 3001`

### Step 4: Start Frontend (30 seconds)

**New terminal:**
```bash
cd frontend
npm run dev
```

Wait for: `▲ Next.js 14.0.4 - Local: http://localhost:3002`

### Step 5: Create Course! (1 minute)

1. Open: **http://localhost:3002**
2. Type: "Create a course on Python Programming"
3. Click: "Send"
4. Wait: ~2-3 minutes
5. Click: Link to view in Pupilfirst

**Done! 🎉**

---

## 📋 Checklist

Before starting:

- [ ] Pupilfirst running (`docker compose up`)
- [ ] MCP server exists (`../pupilfirst-mcp-server`)
- [ ] OpenAI API key ready
- [ ] Node.js 18+ installed

---

## 🔧 Commands

### Backend:
```bash
cd backend
npm install      # Install dependencies
npm run build    # Build TypeScript
npm run dev      # Start development
npm start        # Start production
```

### Frontend:
```bash
cd frontend
npm install      # Install dependencies
npm run dev      # Start development
npm run build    # Build for production
npm start        # Start production
```

---

## 🌐 URLs

- **Frontend**: http://localhost:3002
- **Backend**: http://localhost:3001
- **Pupilfirst**: http://localhost:3000
- **Health Check**: http://localhost:3001/api/courses/health

---

## 📁 Key Files

```
backend/.env              ← ADD OPENAI_API_KEY HERE
frontend/.env.local       ← API URL (already set)
backend/logs/             ← Check for errors
README.md                 ← Full documentation
SETUP_GUIDE.md           ← Detailed setup
```

---

## 🐛 Quick Fixes

### Backend won't start:
```bash
# Check if API key is set
cat backend/.env | grep OPENAI_API_KEY

# Reinstall dependencies
cd backend && rm -rf node_modules && npm install
```

### Frontend won't start:
```bash
# Check if backend is running
curl http://localhost:3001/api/courses/health

# Reinstall dependencies
cd frontend && rm -rf node_modules && npm install
```

### Course creation fails:
```bash
# Check Pupilfirst is running
curl http://localhost:3000

# Check backend logs
tail -f backend/logs/combined.log
```

---

## 💡 Tips

- First course takes ~2-3 minutes
- Check logs for errors
- Use simple prompts first
- Browser console shows frontend errors
- Backend logs show API errors

---

## 📞 Help

Need help? Check:

1. `SETUP_GUIDE.md` - Detailed instructions
2. `backend/logs/` - Backend errors
3. Browser console - Frontend errors
4. `README.md` - Full documentation

---

## 🎯 Example Prompts

```
"Create a course on Python Programming"
"Build a Web Development course"
"Generate a Data Science curriculum"
"Create a Machine Learning course"
```

---

## ✅ Success!

You should see:

1. ✅ Backend running on port 3001
2. ✅ Frontend running on port 3002
3. ✅ Chat interface in browser
4. ✅ Can create courses
5. ✅ Courses appear in Pupilfirst

**Happy course creating! 🎓✨**
