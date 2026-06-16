# Pupilfirst AI Architecture: The Beginner's Deep Dive

If you are new to this architecture, don't worry! This document will break down every single complicated concept into extremely simple analogies, using your exact code as proof.

---

## 🏗️ Concept 1: `create_course_content` vs `course_generator.ts`

These two things sound similar, but they do completely different jobs.
**Think of a restaurant:**

1. **`create_course_content` (The Menu Item)**: 
   This is simply the **name** of the command. In your `index.ts` file, you tell the AI: *"Hey AI, you are allowed to use a tool called `create_course_content`."* It is just a label. When the Chat Backend wants to make a course, it sends a message saying: *"Execute the tool named create_course_content!"*

2. **`course_generator.ts` (The Chef in the Kitchen)**: 
   This is the actual **physical TypeScript file** that contains all the hard logic. 
   When the MCP Server receives the order for `create_course_content`, it looks at `index.ts`, which effectively says: *"Ah, they ordered the course content. Let me pass this data over to the `course_generator.ts` file so it can do the actual work."*

**Summary**: `create_course_content` is just the name of the button the AI presses. `course_generator.ts` is the circuitry behind the button that makes it work.

---

## 🤖 Concept 2: How does OpenAI know what JSON structure to follow?

You might be wondering: *"How does OpenAI magically know what variables the Ruby database needs?"*
It doesn't use magic! We explicitly force it to use a "Fill-in-the-blanks" worksheet.

**The Proof in Your Code:**
If you look at the file you currently have open (`/backend/src/services/openai-simple.service.ts` around line 61), you will see exactly how we do this. We literally hardcode the exact JSON structure directly into the prompt we send to OpenAI!

```typescript
const outlinePrompt = `Generate a course outline for "${topic}".
Respond with JSON only:
{
  "title": "Course title",
  "description": "Short description",
  "levels": [ ... ]
}
```
OpenAI's GPT-4 model is extremely smart. When it sees this template, it simply copies your exact `{ "title": ... }` structure and fills in the blanks with the AI-generated text. 

**How we validate it doesn't mess up:**
Sometimes AI hallucinates and forgets a bracket. To stop this from crashing the database, the MCP Server uses a tool called **Zod** (inside `index.ts`). Zod acts like a strict bouncer at a club. When the JSON arrives from OpenAI, Zod checks it: *"Does this JSON have a title? Yes. Does it have levels? Yes."* If the AI made a mistake, Zod blocks the payload immediately before it reaches the database.

---

## 📜 Concept 3: Why is "Script Generation" needed? What is it?

This is the most important concept in the entire system.

**The Problem:** 
The Pupilfirst database (Postgres) is incredibly complex. A single lesson (Target) is connected to a TargetGroup, which is connected to a Level, which is connected to a Course. Even worse, if you want to add an image to a lesson, you have to use a complex Rails system called `ActiveStorage` to safely upload the file.
If our Node.js AI backend tried to manually insert rows into the Postgres database using raw SQL queries, it would instantly break the website because it doesn't know how to do complex Rails file uploads.

**The Solution (Script Generation):**
Instead of throwing data at the database from the outside, the MCP server **writes a Ruby program on the fly**. 
Imagine the MCP server typing on a keyboard. It takes the JSON from OpenAI, and writes a temporary text file that looks like this:
```ruby
course = Course.create!(name: "Machine Learning")
lesson = Target.create!(title: "Welcome")
lesson.file.attach(io: my_image_file)
```
Once it writes this Ruby script, the MCP Server sneaks the script *inside* the Rails Docker container by running a terminal command:
`docker compose exec web bin/rails runner my_script.rb`

**Why this is brilliant**: Because the script executes *inside* Rails, it gets to use native Rails commands (like `Course.create!`). Rails handles all the heavy lifting, data saving, and secure file attachments flawlessly. The MCP Server doesn't write to the database; it creates a Ruby script that writes to the database.

---

## 📂 Concept 4: The MCP Server Files Explained in Detail

Here is exactly what every file in `/pupilfirst-mcp-server/src/` does:

### 1. `index.ts` (The Traffic Cop)
- **What it does**: This is the main server file that runs continuously. 
- **The Process**: 
  1. It listens for incoming connections from the Chat Backend.
  2. It defines the names of the tools the AI can use (like `create_course_content`).
  3. When a payload arrives, it uses **Zod** to strictly check the JSON.
  4. If the JSON is perfectly valid, it acts as a traffic cop and routes the data to either the Generator or the Manager file.

### 2. `course_generator.ts` (The "Build a House from Scratch" Tool)
- **What it does**: This file is ONLY used when the user says *"Create a brand new course"*. 
- **The Process**: It receives the massive JSON syllabus from `index.ts`. It contains the massive Ruby template needed to build a completely new course. It loops through the JSON and generates a massive Ruby script containing `Course.create!`, `Level.create!`, and handles downloading/attaching initial images.

### 3. `course_manager.ts` (The "Remodel a Room" Tool)
- **What it does**: This file is ONLY used when editing an *existing* course. For example, when you said *"add 1000 words in the Welcome lesson"*.
- **The Process**: Instead of building a whole course, it receives a tiny JSON payload (e.g., `{"action": "update_lesson", "lesson_title": "Welcome", "body": "..."}`). It generates a very small, surgical Ruby script that searches the database for the "Welcome" lesson and safely appends the 1000 words to it without destroying the rest of the course.

### 4. `sse_server.ts` (The Alternative Transporter)
- **What it does**: Normally, the Chat Backend talks to the MCP Server using something called `stdio` (which is like two programs whispering to each other locally on the same computer). 
- **The Process**: `sse_server.ts` is an alternative way to run the MCP Server over standard HTTP (like a normal website API). You only need to use this file if you decide to host your Chat Backend on completely different physical computer than your MCP Server.
