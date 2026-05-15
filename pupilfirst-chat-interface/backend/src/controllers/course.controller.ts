import { Request, Response } from 'express';
import OpenAI from 'openai';
import { logger } from '../utils/logger.js';
import { 
  generateCourseWithValidation
} from '../services/openai-simple.service.js';
import { 
  createCourseInPupilfirst, 
  checkPupilfirstStatus,
  manageCourseViaMcp
} from '../services/mcp.service.js';

const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Create a new course based on user prompt
 */
export async function createCourse(req: Request, res: Response): Promise<void> {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: 'Prompt is required and must be a non-empty string',
      });
      return;
    }

    logger.info(`Received course creation request: ${prompt}`);

    // Check if Pupilfirst is running
    const isPupilfirstRunning = await checkPupilfirstStatus();
    if (!isPupilfirstRunning) {
      res.status(503).json({
        success: false,
        error: 'Pupilfirst LMS is not accessible. Please ensure it is running.',
      });
      return;
    }

    // Generate course with template-based approach (guaranteed structure)
    logger.info('🎯 Generating course with TEMPLATE-BASED approach...');
    const courseWithImages = await generateCourseWithValidation(prompt);

    // Create course in Pupilfirst (validation already passed in dry-run)
    logger.info('Validation passed! Creating course in Pupilfirst...');
    const result = await createCourseInPupilfirst(courseWithImages);

    // Success response
    res.status(200).json({
      success: true,
      message: `Course "${courseWithImages.title}" created successfully!`,
      data: {
        courseId: result.course_id,
        title: courseWithImages.title,
        description: courseWithImages.description,
        levels: courseWithImages.levels?.length || 0,
        modules: courseWithImages.levels?.reduce((sum: number, level: any) => 
          sum + (level.modules?.length || 0), 0) || 0,
        lessons: courseWithImages.levels?.reduce((sum: number, level: any) => 
          sum + level.modules?.reduce((mSum: number, module: any) => 
            mSum + (module.lessons?.length || 0), 0), 0) || 0,
        pupilfirstUrl: `http://localhost:3002/school/courses/${result.course_id}/curriculum`,
      },
    });

    logger.info(`Course created successfully: ${courseWithImages.title}`);
  } catch (error: any) {
    logger.error('Error creating course:', error);
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create course',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
}

/**
 * Smart chat endpoint — uses OpenAI to determine intent:
 * - "create" → creates a new course
 * - "manage" → updates an existing course (calendar, lessons, students, etc.)
 */
export async function chatWithCourse(req: Request, res: Response): Promise<void> {
  try {
    const { prompt, context, history } = req.body;
    // context = { courseName?: string, courseId?: number } — passed from frontend
    // history = [{ role: 'user' | 'assistant', content: string }] — last few messages

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      res.status(400).json({ success: false, error: 'Prompt is required' });
      return;
    }

    logger.info(`Chat request: "${prompt}" | context: ${JSON.stringify(context || {})}`);

    const isPupilfirstRunning = await checkPupilfirstStatus();
    if (!isPupilfirstRunning) {
      res.status(503).json({ success: false, error: 'Pupilfirst LMS is not accessible.' });
      return;
    }

    // Step 1: Ask OpenAI to classify intent and extract structured action
    const classificationResponse = await openaiClient.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a course management assistant. Analyze the user's message and determine if they want to:
1. CREATE a new course (keywords: "create", "build", "generate", "make a course on", "new course")
2. MANAGE an existing course (keywords: "replace", "modify", "remove", "edit", "update", "add calendar", "update lesson", "add student", "enroll", "change", "add event", "delete", "archive", "update module", "add level", "add community")

If MANAGE, you must output a JSON action payload.
Terminology translation: 
- "topic" -> "lesson"
- "module" -> "module" / "target group"

Available management actions:
- create_calendar_event: params = { calendar_name, title, description, start_time (ISO 8601), end_time (optional), color (blue/green/red/yellow), link_url, link_title }
- update_calendar_event: params = { event_title, new_title, description, start_time, end_time, color }
- delete_calendar_event: params = { event_title }
- update_lesson: params = { lesson_title, new_title, body, assignment (object or null), visibility (live/draft/archived) }
- add_lesson: params = { level_number or level_name, module_name, title, body, assignment }
- delete_lesson: params = { lesson_title }
- add_module: params = { level_number or level_name, name, description }
- update_module: params = { level_number or level_name, module_name, new_name, description }
- delete_module: params = { level_number or level_name, module_name }
- add_level: params = { name, number (optional), description }
- update_level: params = { level_number or level_name, new_name, description, unlock_at }
- delete_level: params = { level_number or level_name }
- update_course: params = { name, description, about, public_signup, public_preview, featured, highlights, enable_leaderboard }
- archive_course: params = {}
- unarchive_course: params = {}
- add_evaluation_criterion: params = { name, max_grade, grade_labels }
- update_evaluation_criterion: params = { criterion_name, new_name, max_grade, grade_labels }
- update_cohort: params = { name, description, ends_at }
- manage_community: params = { name, remove (boolean) }
- enroll_coach: params = { email }
- create_students: params = { cohort_name, students: [{ email, name, title, tags }] }
- update_student: params = { email, name, title, cohort_name, tags }
- dropout_student: params = { email }
- reactivate_student: params = { email }
- replace_image: params = { lesson_title, image_index (0-based, default 0), base64_data (optional), filename, caption, width }
- add_image_to_lesson: params = { lesson_title, base64_data (optional), filename, caption, width, position (sort_index) }
- remove_image_from_lesson: params = { lesson_title, image_index (0-based, default 0) }

IMPORTANT: For image actions, content_blocks with block_type 'image' are fully supported — they will be attached via ActiveStorage with SVG placeholder fallback if no base64_data is provided. When the user asks to add a lesson with images, include image blocks in the content_blocks array.

The active course name is: "${context?.courseName || 'unknown'}". 
If the user says "in this course" or "it is", use the active course name. ONLY use "unknown" if absolutely no course context is provided and it is a MANAGE intent.

Respond with ONLY valid JSON in this format:
{
  "intent": "create" or "manage",
  "course_name": "exact course name" (for manage actions),
  "action": "action_name" (for manage actions),
  "params": { ... } (for manage actions),
  "create_prompt": "the original prompt" (for create actions),
  "summary": "A short human-readable description of what will be done"
}`
        },
        ...(history || []).map((m: any) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content
        })),
        { role: 'user', content: prompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
    });

    const classification = JSON.parse(classificationResponse.choices[0].message.content || '{}');
    logger.info(`Intent classification: ${JSON.stringify(classification)}`);

    // Step 2: Route based on intent
    if (classification.intent === 'create') {
      // Delegate to the existing create flow
      logger.info('🎯 Routing to course CREATION flow...');
      const courseWithImages = await generateCourseWithValidation(classification.create_prompt || prompt);
      const result = await createCourseInPupilfirst(courseWithImages);

      res.status(200).json({
        success: true,
        type: 'create',
        message: `Course "${courseWithImages.title}" created successfully!`,
        data: {
          courseId: result.course_id,
          title: courseWithImages.title,
          description: courseWithImages.description,
          levels: courseWithImages.levels?.length || 0,
          modules: courseWithImages.levels?.reduce((sum: number, level: any) => 
            sum + (level.modules?.length || 0), 0) || 0,
          lessons: courseWithImages.levels?.reduce((sum: number, level: any) => 
            sum + level.modules?.reduce((mSum: number, module: any) => 
              mSum + (module.lessons?.length || 0), 0), 0) || 0,
          pupilfirstUrl: `http://localhost:3002/school/courses/${result.course_id}/curriculum`,
        },
      });
    } else {
      // Management flow
      logger.info(`🔧 Routing to course MANAGEMENT flow — action: ${classification.action}`);

      const courseName = classification.course_name || context?.courseName;
      if (!courseName || courseName === 'unknown') {
        res.status(400).json({
          success: false,
          error: 'Please specify which course you want to manage. For example: "Add a calendar event to the Cybersecurity Basics course"',
        });
        return;
      }

      const result = await manageCourseViaMcp({
        course_name: courseName,
        action: classification.action,
        params: classification.params || {},
      });

      if (result && result.success === false) {
        logger.error(`MCP Management failed: ${result.error}`);
        res.status(400).json({
          success: false,
          error: result.error || 'Failed to update course in LMS',
        });
        return;
      }

      res.status(200).json({
        success: true,
        type: 'manage',
        message: classification.summary || `Successfully performed "${classification.action}" on "${courseName}"`,
        data: {
          action: classification.action,
          courseName,
          result,
        },
      });
    }
  } catch (error: any) {
    logger.error('Error in chat endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process request',
    });
  }
}

/**
 * Health check endpoint
 */
export async function healthCheck(req: Request, res: Response): Promise<void> {
  try {
    const isPupilfirstRunning = await checkPupilfirstStatus();
    
    res.status(200).json({
      success: true,
      status: 'healthy',
      services: {
        backend: 'running',
        pupilfirst: isPupilfirstRunning ? 'running' : 'unavailable',
        openai: 'configured',
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
    });
  }
}
