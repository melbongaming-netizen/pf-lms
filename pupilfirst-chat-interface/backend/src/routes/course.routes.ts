import { Router } from 'express';
import { createCourse, chatWithCourse, healthCheck } from '../controllers/course.controller.js';
import { rateLimiter } from '../middleware/security.js';

const router = Router();

/**
 * POST /api/courses/create
 * Create a new course based on user prompt (legacy endpoint)
 */
router.post('/create', rateLimiter, createCourse);

/**
 * POST /api/courses/chat
 * Smart endpoint — creates OR manages courses based on intent
 * Supports follow-up messages: calendar events, lesson updates, student management, etc.
 */
router.post('/chat', rateLimiter, chatWithCourse);

/**
 * GET /api/courses/health
 * Health check endpoint
 */
router.get('/health', healthCheck);

export default router;
