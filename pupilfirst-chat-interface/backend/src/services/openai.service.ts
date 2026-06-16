import OpenAI from 'openai';
import { AzureOpenAI } from 'openai';
import Groq from 'groq-sdk';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { courseSchema } from '../schemas/course.schema.js';
import { validateCourseWithRuby } from './mcp.service.js';
import { getCriticalRulesSummary, getRetryInstructions } from '../config/validation-rules.js';
import { createCourseTemplate } from '../templates/course-template.js';

// Initialize OpenAI client (for image generation)
const openai = new OpenAI({
  apiKey: config.openai.apiKey,
});

// Initialize Azure OpenAI client (for course structure generation)
const azureOpenAI = new AzureOpenAI({
  apiKey: config.azure.apiKey,
  endpoint: config.azure.endpoint,
  apiVersion: config.azure.apiVersion,
  deployment: config.azure.deployment,
});

// Initialize Groq client (for text generation)
const groq = new Groq({
  apiKey: config.groq.apiKey,
});

// System prompt based on overview.md - PRODUCTION VERSION
const SYSTEM_PROMPT = `You are a Pupilfirst course creator AI. Generate comprehensive, high-quality educational courses.

${getCriticalRulesSummary()}

CONTENT QUALITY:
- Write detailed, comprehensive explanations
- Include practical examples and use cases
- Use proper markdown formatting for readability
- Each lesson should be substantial and educational
- Focus on teaching concepts clearly and thoroughly

The JSON schema enforces the structure. Your job is to create high-quality educational content that PASSES ALL VALIDATION RULES on the first attempt.`;


export interface GeneratedCourse {
  title: string;
  description: string;
  about: string;
  thumbnail_prompt: string;
  thumbnail_url?: string;
  highlights: Array<{
    icon: string;
    title: string;
    description: string;
  }>;
  evaluation_criteria: Array<{
    name: string;
    max_grade: number;
    grade_labels: Array<{
      grade: number;
      label: string;
    }>;
  }>;
  create_community: boolean;
  community_name: string;
  cohort: {
    name: string;
    description: string;
    ends_at: string;
  };
  enroll_admin_as_coach: boolean;
  enable_leaderboard: boolean;
  featured: boolean;
  public_signup: boolean;
  public_preview: boolean;
  progression_behavior: string;
  progression_limit: number;
  levels: any[];
}

/**
 * Generate course structure using GPT-4 with Structured Outputs or Groq
 * This guarantees the response matches our JSON schema exactly
 * Supports feedback from validation errors for automatic retry
 */
export async function generateCourseStructure(
  topic: string,
  previousErrors: string[] = []
): Promise<GeneratedCourse> {
  try {
    logger.info(`Generating course structure for topic: ${topic}`);
    logger.info(`Using AI provider: ${config.ai.provider}`);
    
    // Build user message with feedback if this is a retry
    let userMessage = `Create a comprehensive, professional course on: "${topic}".`;
    
    if (previousErrors.length > 0) {
      logger.info(`Regenerating with ${previousErrors.length} validation errors as feedback`);
      userMessage += `\n\n⚠️ PREVIOUS ATTEMPT FAILED. FIX THESE:\n`;
      previousErrors.forEach((error, index) => {
        userMessage += `${index + 1}. ${error}\n`;
      });
      userMessage += `\n🔧 FIXES:\n${getRetryInstructions(previousErrors)}\n`;
    }
    
    userMessage += `\n\nVALIDATION RULES (CHECKED BY RUBY - MUST FOLLOW EXACTLY):

CRITICAL STRUCTURE REQUIREMENTS (WILL BE REJECTED IF WRONG):
- Generate EXACTLY 3 levels (not 1, not 2, not 4 - EXACTLY 3)
- Each level MUST have EXACTLY 2 modules (target groups)
- Each module MUST have EXACTLY 2 lessons (targets)
- Total: 3 levels x 2 modules x 2 lessons = 12 lessons

MODULE LAYOUT RULE (MANDATORY FOR EVERY LEVEL):
- MODULE 1 (Learning module): Two content-only lessons. NO assignment. Students just read and mark as read.
- MODULE 2 (Assessment module):
  - Lesson 1: QUIZ ONLY - assignment with quiz, NO evaluation_criteria_names, NO checklist
  - Lesson 2: GRADED ASSIGNMENT ONLY - assignment with evaluation_criteria_names + checklist, NO quiz

CRITICAL FIELD REQUIREMENTS:
- Every lesson MUST have "title" field (non-empty string)
- Every assignment MUST have "role" field ("student" or "team")
- Every quiz MUST have "title" field (non-empty string)
- Every module MUST have 500+ words total across both lessons

JSON STRUCTURE EXAMPLE (FOLLOW THIS EXACTLY):
{
  "title": "Course Title",
  "description": "Course description",
  "about": "Detailed about text",
  "thumbnail_prompt": "Course thumbnail image prompt",
  "highlights": [
    {"icon": "academic-cap", "title": "Highlight 1", "description": "Desc 1"},
    {"icon": "badge-check", "title": "Highlight 2", "description": "Desc 2"},
    {"icon": "chart-bar", "title": "Highlight 3", "description": "Desc 3"}
  ],
  "evaluation_criteria": [
    {"name": "Quality", "max_grade": 2, "grade_labels": [{"grade": 1, "label": "Needs Improvement"}, {"grade": 2, "label": "Meets Expectations"}]}
  ],
  "create_community": true, "community_name": "Course Community",
  "cohort": {"name": "Cohort 2026", "description": "Main cohort"},
  "enroll_admin_as_coach": true, "enable_leaderboard": false,
  "featured": true, "public_signup": false, "public_preview": false,
  "progression_behavior": "limited", "progression_limit": 0,
  "levels": [
    {
      "number": 1, "name": "Level 1: Fundamentals",
      "modules": [
        {
          "name": "Core Concepts", "description": "Learning module",
          "lessons": [
            {"title": "Introduction", "content_blocks": [{"block_type": "markdown", "content": "500+ words..."}, {"block_type": "image", "image_prompt": "prompt", "caption": "Caption", "filename": "l1.png"}]},
            {"title": "Deep Dive", "content_blocks": [{"block_type": "markdown", "content": "500+ words..."}, {"block_type": "image", "image_prompt": "prompt", "caption": "Caption", "filename": "l2.png"}]}
          ]
        },
        {
          "name": "Assessment", "description": "Quiz and assignment",
          "lessons": [
            {
              "title": "Knowledge Check",
              "content_blocks": [{"block_type": "markdown", "content": "Quiz intro..."}, {"block_type": "image", "image_prompt": "quiz", "caption": "Quiz", "filename": "q1.png"}],
              "assignment": {"role": "student", "milestone": true, "milestone_number": 1, "quiz": {"title": "Level 1 Quiz", "questions": [{"question": "Q1?", "answer_options": [{"value": "A"}, {"value": "B"}, {"value": "C"}, {"value": "D"}], "correct_answer_index": 0}, {"question": "Q2?", "answer_options": [{"value": "A"}, {"value": "B"}, {"value": "C"}, {"value": "D"}], "correct_answer_index": 1}, {"question": "Q3?", "answer_options": [{"value": "A"}, {"value": "B"}, {"value": "C"}, {"value": "D"}], "correct_answer_index": 2}]}}
            },
            {
              "title": "Practical Assignment",
              "content_blocks": [{"block_type": "markdown", "content": "Assignment instructions..."}, {"block_type": "image", "image_prompt": "assignment", "caption": "Assignment", "filename": "a1.png"}],
              "assignment": {"role": "student", "milestone": true, "milestone_number": 2, "discussion": true, "completion_instructions": "Submit your work", "evaluation_criteria_names": ["Quality"], "checklist": [{"kind": "longText", "title": "Explain what you learned.", "optional": false}, {"kind": "link", "title": "Share a resource (optional).", "optional": true}]}
            }
          ]
        }
      ]
    }
  ]
}

CRITICAL REMINDERS:
- Generate EXACTLY 3 levels, each with EXACTLY 2 modules, each with EXACTLY 2 lessons
- Module 1: Two content-only lessons (NO assignment - mark as read)
- Module 2, Lesson 1: QUIZ assignment (NO evaluation_criteria_names, NO checklist)
- Module 2, Lesson 2: GRADED assignment (WITH evaluation_criteria_names + checklist, NO quiz)
- Quiz must have 3+ questions, each with 4 answer_options and correct_answer_index
- Quiz and evaluation_criteria are MUTUALLY EXCLUSIVE - NEVER on the same lesson

Respond with VALID JSON only. No text before/after.`;

    let courseData: GeneratedCourse;

    if (config.ai.provider === 'groq') {
      // Use Groq for fast, cost-effective generation
      logger.info(`Using Groq model: ${config.groq.model}`);
      
      const response = await groq.chat.completions.create({
        model: config.groq.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 16000,
        response_format: { type: 'json_object' }, // Groq JSON mode
      });

      const content = response.choices[0].message.content || '{}';
      logger.info(`Received ${content.length} characters from Groq`);
      
      // Parse and validate JSON
      courseData = JSON.parse(content);
      
    } else if (config.ai.provider === 'azure') {
      // Use Azure OpenAI with JSON mode
      logger.info(`Using Azure OpenAI model: ${config.azure.model}`);
      logger.info(`Azure deployment: ${config.azure.deployment}`);
      
      const response = await azureOpenAI.chat.completions.create({
        model: config.azure.deployment, // Use deployment name for Azure
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 16000,
        response_format: { type: 'json_object' }, // Azure JSON mode
      });

      const content = response.choices[0].message.content || '{}';
      logger.info(`Received ${content.length} characters from Azure OpenAI`);
      
      // Parse and validate JSON
      courseData = JSON.parse(content);
      
    } else {
      // Use OpenAI with Structured Outputs (guaranteed valid JSON)
      logger.info('Using OpenAI GPT-4 with Structured Outputs');
      
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-2024-08-06', // Required for structured outputs
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        response_format: {
          type: "json_schema",
          json_schema: courseSchema
        },
        temperature: 0.7,
        max_tokens: 16000,
      });

      const content = response.choices[0].message.content || '{}';
      logger.info(`Received ${content.length} characters from GPT-4`);
      
      // Parse the JSON - guaranteed to be valid by structured outputs
      courseData = JSON.parse(content);
    }
    
    // Log the structure for debugging
    logger.info(`Generated course: ${courseData.title}`);
    logger.info(`Levels: ${courseData.levels?.length || 0}`);
    
    // Validate critical fields - but don't throw, return the data for validation loop
    if (!courseData.title) {
      logger.warn('⚠️  AI did not generate a course title');
    }
    
    if (!courseData.levels || courseData.levels.length !== 3) {
      logger.warn(`⚠️  AI generated ${courseData.levels?.length || 0} levels instead of 3 (will retry)`);
    }
    
    logger.info('Course structure generated successfully');
    
    return courseData;
  } catch (error: any) {
    logger.error('Error generating course structure:', error);
    throw new Error(`Failed to generate course structure: ${error.message}`);
  }
}

/**
 * Generate course with automatic validation and retry
 * This ensures the course passes Ruby validation before saving
 */
export async function generateCourseWithValidation(
  topic: string,
  maxAttempts: number = 3
): Promise<GeneratedCourse> {
  let attempts = 0;
  let validationErrors: string[] = [];
  
  while (attempts < maxAttempts) {
    attempts++;
    logger.info(`🔄 Generation attempt ${attempts}/${maxAttempts}`);
    
    try {
      // Step 1: Generate course structure (with feedback if retry)
      logger.info('Step 1: Generating course structure...');
      const courseData = await generateCourseStructure(topic, validationErrors);
      
      // Step 1.5: Validate structure before proceeding
      const structureErrors: string[] = [];
      
      if (!courseData.title) {
        structureErrors.push('Course must have a title');
      }
      
      if (!courseData.levels || courseData.levels.length !== 3) {
        structureErrors.push(`Course must have EXACTLY 3 levels (found ${courseData.levels?.length || 0}). Generate 3 levels with unique numbers 1, 2, 3.`);
      }
      
      // Check each level has 2 modules with correct quiz/assignment layout
      if (courseData.levels) {
        courseData.levels.forEach((level, index) => {
          if (!level.modules || level.modules.length !== 2) {
            structureErrors.push(`Level ${index + 1} must have EXACTLY 2 modules (found ${level.modules?.length || 0})`);
          }
          
          if (level.modules) {
            // Module 1 (index 0): Should have NO assignments (content only)
            const mod1 = level.modules[0];
            if (mod1?.lessons) {
              mod1.lessons.forEach((lesson: any, lIdx: number) => {
                if (lesson.assignment) {
                  structureErrors.push(`Level ${index + 1}, Module 1, Lesson ${lIdx + 1} should NOT have an assignment (Module 1 is content-only, mark as read).`);
                }
              });
            }

            // Module 2 (index 1): Lesson 1 = quiz, Lesson 2 = graded assignment
            const mod2 = level.modules[1];
            if (mod2?.lessons) {
              if (mod2.lessons.length !== 2) {
                structureErrors.push(`Level ${index + 1}, Module 2 must have EXACTLY 2 lessons (found ${mod2.lessons.length})`);
              } else {
                // Lesson 1 of Module 2 must have a quiz
                const quizLesson = mod2.lessons[0];
                if (!quizLesson.assignment?.quiz?.title || !quizLesson.assignment?.quiz?.questions?.length) {
                  structureErrors.push(`Level ${index + 1}, Module 2, Lesson 1 MUST have a quiz assignment with title and 3+ questions.`);
                }
                if (quizLesson.assignment?.evaluation_criteria_names?.length > 0) {
                  structureErrors.push(`Level ${index + 1}, Module 2, Lesson 1 (quiz) must NOT have evaluation_criteria_names. Quiz and eval criteria are mutually exclusive.`);
                }

                // Lesson 2 of Module 2 must have a graded assignment (no quiz)
                const assignLesson = mod2.lessons[1];
                if (!assignLesson.assignment) {
                  structureErrors.push(`Level ${index + 1}, Module 2, Lesson 2 MUST have a graded assignment with evaluation_criteria_names and checklist.`);
                } else if (assignLesson.assignment.quiz) {
                  structureErrors.push(`Level ${index + 1}, Module 2, Lesson 2 (graded assignment) must NOT have a quiz. Quiz and eval criteria are mutually exclusive.`);
                }
              }
            }

            // Check each module has 2 lessons
            level.modules.forEach((module: any, modIndex: number) => {
              if (!module.lessons || module.lessons.length !== 2) {
                structureErrors.push(`Level ${index + 1}, Module ${modIndex + 1} must have EXACTLY 2 lessons (found ${module.lessons?.length || 0})`);
              }
            });
          }
        });
      }
      
      // If structure errors, retry immediately without generating images
      if (structureErrors.length > 0) {
        logger.warn(`❌ Structure validation failed on attempt ${attempts}/${maxAttempts}`);
        logger.warn(`Structure errors found: ${structureErrors.length}`);
        structureErrors.forEach((error, index) => {
          logger.warn(`  ${index + 1}. ${error}`);
        });
        
        validationErrors = structureErrors;
        
        if (attempts >= maxAttempts) {
          throw new Error(
            `Failed to generate valid course structure after ${maxAttempts} attempts. ` +
            `Errors: ${structureErrors.join('; ')}`
          );
        }
        
        logger.info(`🔧 Regenerating with structure feedback...`);
        continue; // Skip to next attempt
      }
      
      // Step 2: Generate images
      logger.info('Step 2: Generating images with DALL-E 3...');
      const courseWithImages = await generateAllCourseImages(courseData);
      
      // Step 3: Dry-run validation (don't save yet)
      logger.info('Step 3: Running dry-run validation...');
      const validation = await validateCourseWithRuby(courseWithImages);
      
      if (validation.success) {
        logger.info('✅ Validation passed! Course is ready to save.');
        return courseWithImages;
      }
      
      // Step 4: Validation failed, prepare feedback for next attempt
      logger.warn(`❌ Validation failed on attempt ${attempts}/${maxAttempts}`);
      logger.warn(`Errors found: ${validation.errors.length}`);
      validation.errors.forEach((error, index) => {
        logger.warn(`  ${index + 1}. ${error}`);
      });
      
      validationErrors = validation.errors;
      
      if (attempts >= maxAttempts) {
        throw new Error(
          `Failed to generate valid course after ${maxAttempts} attempts. ` +
          `Validation errors: ${validationErrors.join('; ')}`
        );
      }
      
      logger.info(`🔧 Regenerating with validation feedback...`);
      
    } catch (error: any) {
      // If this is the last attempt or a non-validation error, throw it
      if (attempts >= maxAttempts || !error.message.includes('validation')) {
        throw error;
      }
      
      // Otherwise, log and retry
      logger.warn(`Attempt ${attempts} failed: ${error.message}`);
      validationErrors = [error.message];
    }
  }
  
  throw new Error('Unexpected error in validation loop');
}

/**
 * Generate a single image using DALL-E 3
 * Returns null if billing limit reached (will use SVG placeholder instead)
 */
export async function generateImage(prompt: string, filename: string): Promise<string | null> {
  try {
    logger.info(`Skipping image generation for ${filename} - using SVG placeholder`);
    
    // Skip image generation - OpenAI account doesn't have DALL-E access
    // Return null to signal using SVG placeholder
    return null;
    
    /* Disabled - DALL-E not available
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: `Professional educational illustration: ${prompt}. Clean, modern design suitable for online learning.`,
      size: '1024x1024',
      quality: 'standard',
      n: 1,
    });

    const imageUrl = response.data?.[0]?.url;
    
    if (!imageUrl) {
      throw new Error('No image URL returned from DALL-E');
    }

    logger.info(`Image generated successfully: ${filename}`);
    return imageUrl;
    */
  } catch (error: any) {
    // Check if it's a billing limit error or model not available
    if (error.message && (error.message.includes('Billing hard limit') || error.message.includes('does not exist'))) {
      logger.warn(`⚠️  Image generation not available for ${filename} - will use SVG placeholder`);
      return null; // Signal to use placeholder
    }
    
    logger.error(`Error generating image ${filename}:`, error);
    return null; // Use placeholder on any error
  }
}

/**
 * Generate all images for a course (1 thumbnail + 12 lesson images)
 * Gracefully handles billing limits by using SVG placeholders
 */
export async function generateAllCourseImages(courseData: GeneratedCourse): Promise<GeneratedCourse> {
  try {
    logger.info('Using SVG placeholders for all images (DALL-E not available)');
    
    // Skip all image generation - use SVG placeholders
    // The MCP server will generate SVG placeholders automatically
    
    logger.info('✅ Course structure ready - SVG placeholders will be used for all images');
    
    return courseData;
  } catch (error: any) {
    logger.error('Error in image generation setup:', error);
    return courseData; // Continue with course creation
  }
}
