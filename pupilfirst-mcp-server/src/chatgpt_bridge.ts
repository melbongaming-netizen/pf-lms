import express from 'express';
import cors from 'cors';
import { generateCourse } from './course_generator.js';
import { manageCourse } from './course_manager.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.post('/api/create_course', async (req, res) => {
  try {
    console.log('[API] Received create_course request for:', req.body.title);
    const result = await generateCourse(req.body);
    res.json(result);
  } catch (error: any) {
    console.error('[API] Error in create_course:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/manage_course', async (req, res) => {
  try {
    console.log('[API] Received manage_course request:', req.body.action, 'for course:', req.body.course_name);
    const result = await manageCourse(req.body);
    res.json(result);
  } catch (error: any) {
    console.error('[API] Error in manage_course:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'running', service: 'pupilfirst-chatgpt-bridge' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 ChatGPT Bridge API running at http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log(' - POST /api/create_course');
  console.log(' - POST /api/manage_course');
  console.log(' - GET  /api/health');
  console.log('\nTo expose this to ChatGPT, run: npx ngrok http 3001');
});
