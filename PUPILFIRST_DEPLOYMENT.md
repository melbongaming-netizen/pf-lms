# Pupilfirst AI System: Beginner-Friendly Deployment Guide

Welcome to the deployment guide! If you are a beginner at servers, Docker, and MCP, don't worry. This document is written specifically for you. It will explain exactly **what** to do, **where** to put it, and most importantly, **why** we do it this way.

---

## 🏗️ The Big Picture: Where should everything go?

You have three separate folders (codebases):
1. **`pupilfirst`** (The main LMS website)
2. **`pupilfirst-mcp-server`** (The AI-to-Database bridge)
3. **`pupilfirst-chat-interface`** (The AI Chat website)

**The Best Strategy for Beginners**: Put ALL THREE of these onto a **Single Server** (like a single AWS EC2 instance, or a DigitalOcean Droplet running Ubuntu). 
- **Why?** Because the MCP Server needs to directly talk to both the Chat Interface and the Pupilfirst LMS. If you put them on different servers in the cloud, you have to set up complicated networking, SSH tunnels, and security firewalls. Putting them on one single machine makes everything talk to each other perfectly without extra work.

---

## 📦 Component 1: Pupilfirst LMS (`pupilfirst`)

**Does it use Docker?** YES. Heavy use of Docker.
**Do I need to apply Docker myself?** No, the code already has a `docker-compose.yml` file built-in. You just need to have Docker installed on your server.

**Why does it use Docker?** 
The Pupilfirst LMS is a massive Ruby on Rails application. To run, it requires four separate pieces of software:
1. **PostgreSQL** (The Database)
2. **Redis** (The Cache memory)
3. **Puma / Web** (The actual Ruby web server)
4. **Sidekiq / Worker** (For background tasks like sending emails)
Instead of forcing you to manually install and configure all four of these on your server, Docker bundles them into neat little "containers" and wires them together automatically.

**How to deploy it:**
1. Open your terminal on the server and go into the `pupilfirst` folder.
2. Ensure your `.env` file is set up (with your passwords and domain name).
3. Run `docker compose up -d`. 
   *(The `-d` means "detached", so it runs in the background even after you close the terminal).*

---

## 🌉 Component 2: Pupilfirst MCP Server (`pupilfirst-mcp-server`)

**Does it use Docker?** NO. **And you must NOT put it in a Docker container!**
**Do I need to apply Docker?** No. You will run this using standard Node.js.

**Why NO Docker? (CRITICAL CONCEPT)**:
The entire purpose of the MCP Server is to act like a robotic developer sitting at a keyboard. When the AI generates a course, the MCP server receives the data and types this command into your server's terminal:
`docker compose exec web bin/rails runner...`
If you trap the MCP Server inside its own isolated Docker container, it won't be able to see or control the Pupilfirst LMS Docker containers! It must sit freely on the "Host OS" (the main server machine) so it has permission to reach into the LMS containers and inject the database scripts.

**How to deploy it:**
1. Go into the `pupilfirst-mcp-server` folder.
2. Run `npm install` (to download dependencies).
3. Run `npm run build` (to convert the TypeScript code into usable JavaScript).
4. **Stop here.** You do NOT need to "run" or "start" this server. It is a "Standard I/O" (stdio) program. This means it sleeps perfectly still until the Chat Interface forcefully wakes it up. You only need to remember its folder path (e.g., `/var/www/pupilfirst-mcp-server`).

---

## 💬 Component 3: Pupilfirst Chat Interface (`pupilfirst-chat-interface`)

**Does it use Docker?** No, not currently.
**Do I need to apply Docker?** You *can* write a Dockerfile for it if you want, but for a beginner, it is much easier to just run it using a Node.js process manager called **PM2**.

**Why PM2?**
The Chat Interface is split into two parts: a Frontend (React/Next.js) and a Backend (Express). PM2 is a tool that keeps Node.js apps running forever in the background, and automatically restarts them if the server reboots.

**How to deploy it:**
1. Install PM2 on your server globally: `npm install -g pm2`.
2. Go into the `pupilfirst-chat-interface/backend` folder.
3. Setup your `.env` file. **This is the most important step.** You must tell the backend exactly where the sleeping MCP server is located:
   ```env
   OPENAI_API_KEY=sk-your-openai-key...
   PUPILFIRST_URL=https://your-lms-website.com
   MCP_SERVER_PATH=/path/to/your/pupilfirst-mcp-server
   ```
4. Run `npm install` and `npm run build`.
5. Start the backend forever: `pm2 start dist/server.js --name "chat-backend"`
6. Go into the `pupilfirst-chat-interface/frontend` folder.
7. Setup your `.env` pointing to the backend URL.
8. Run `npm install` and `npm run build`.
9. Start the frontend forever: `pm2 start npm --name "chat-frontend" -- start`

---

## 🚀 Summary: The Ultimate Beginner Deployment Checklist

To deploy this entire system to the real internet, here is your exact checklist:

1. **Get a Server**: Rent a single Ubuntu server (minimum 4GB RAM) from AWS, DigitalOcean, or Hetzner.
2. **Install Prerequisites**: SSH into your server and install `Docker`, `Docker Compose`, and `Node.js (version 20+)`.
3. **Move your Code**: Upload all three of your project folders to a central place on the server, like `/var/www/`.
4. **Start the LMS**: 
   - Go to `/var/www/pupilfirst`
   - Run `docker compose up -d`
5. **Build the Bridge**: 
   - Go to `/var/www/pupilfirst-mcp-server`
   - Run `npm install` and `npm run build`. (Leave it alone after this).
6. **Start the AI Brain**:
   - Go to `/var/www/pupilfirst-chat-interface/backend`
   - Edit `.env` to include `MCP_SERVER_PATH=/var/www/pupilfirst-mcp-server`
   - Run `pm2 start dist/server.js`
7. **Start the User Interface**:
   - Go to `/var/www/pupilfirst-chat-interface/frontend`
   - Run `pm2 start npm -- start`
8. **Add a Domain Name**: Use a tool like NGINX or Caddy to point your domain name (e.g., `ai.yourwebsite.com`) to the Next.js frontend port (usually `3006`).

That's it! You have successfully deployed a cutting-edge, 3-tier AI platform!
