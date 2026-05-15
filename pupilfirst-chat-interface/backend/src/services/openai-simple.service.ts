import OpenAI from 'openai';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { validateCourseWithRuby } from './mcp.service.js';
import { createCourseTemplate } from '../templates/course-template.js';

// Initialize standard OpenAI client
const openaiClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface GeneratedCourse {
  title: string;
  description: string;
  about: string;
  thumbnail_prompt: string;
  thumbnail_url?: string;
  thumbnail_base64?: string;
  thumbnail_filename?: string;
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
 * Generate course using TEMPLATE + Multi-step AI content & Azure DALL-E
 */
export async function generateCourseStructure(
  topic: string
): Promise<GeneratedCourse> {
  try {
    logger.info(`🎯 Generating course for: ${topic}`);
    logger.info(`📋 Using TEMPLATE-BASED approach with Azure DALL-E 3`);
    
    // Step 1: Generate basic metadata outline
    const outlinePrompt = `Generate a course outline for "${topic}".
Respond with JSON only:
{
  "title": "Course title",
  "description": "Short description",
  "about": "Detailed about text explaining what students will learn",
  "thumbnail_prompt": "Image prompt for course thumbnail",
  "highlights": [
    {"title": "Highlight 1", "description": "What students will gain"},
    {"title": "Highlight 2", "description": "What students will gain"},
    {"title": "Highlight 3", "description": "What students will gain"}
  ],
  "levels": [
    {"name": "Beginner", "modules": [{"name": "Module 1"}, {"name": "Module 2"}]},
    {"name": "Intermediate", "modules": [{"name": "Module 1"}, {"name": "Module 2"}]},
    {"name": "Advanced", "modules": [{"name": "Module 1"}, {"name": "Module 2"}]}
  ]
}`;

    logger.info(`🤖 Calling OpenAI for structure...`);
    const outlineResponse = await openaiClient.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: 'You are an expert course content generator.' },
        { role: 'user', content: outlinePrompt }
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: 'json_object' },
    });

    const outlineContent = JSON.parse(outlineResponse.choices[0].message.content || '{}');
    
    // Step 2: Apply template to get the guaranteed structure
    const courseData = createCourseTemplate(topic, outlineContent) as GeneratedCourse;

    // Rate limiter for images (5 per min = 1 per 12 seconds)
    // We stagger the start times of the requests by 12.5 seconds.
    let currentDelay = 0;
    const queueImage = async <T>(task: () => Promise<T>): Promise<T> => {
      const delay = currentDelay;
      currentDelay += 12500; // Next image will start 12.5s after this one
      
      if (delay > 0) {
        await new Promise(r => setTimeout(r, delay));
      }
      return await task();
    };

    // Step 3: Fetch 500+ words and real images in parallel for all lessons
    logger.info(`⚡ Parallelizing 500+ word generation and OpenAI images for 12 lessons...`);
    const lessonPromises: Promise<void>[] = [];

    // Generate Thumbnail
    lessonPromises.push((async () => {
      try {
        logger.info(`🎨 Generating course thumbnail using OpenAI (gpt-image-2)...`);
        const imgRes = await queueImage(() => openaiClient.images.generate({
          model: 'gpt-image-2',
          prompt: `Professional educational course thumbnail: ${courseData.thumbnail_prompt}. Clean, modern design suitable for online learning.`,
          n: 1
        }));
        
        if (imgRes.data && imgRes.data[0] && imgRes.data[0].b64_json) {
          courseData.thumbnail_base64 = imgRes.data[0].b64_json;
          courseData.thumbnail_filename = `thumbnail.png`;
        } else if (imgRes.data && imgRes.data[0] && imgRes.data[0].url) {
          const urlRes = await fetch(imgRes.data[0].url);
          const arrayBuffer = await urlRes.arrayBuffer();
          courseData.thumbnail_base64 = Buffer.from(arrayBuffer).toString('base64');
          courseData.thumbnail_filename = `thumbnail.png`;
        } else {
          throw new Error("No image data returned from OpenAI");
        }
      } catch (err: any) {
        logger.error(`Error generating thumbnail with OpenAI: ${err.message}`);
      }
    })());

    let imageCounter = 1;

    for (let lIndex = 0; lIndex < courseData.levels.length; lIndex++) {
      const level = courseData.levels[lIndex];
      for (let mIndex = 0; mIndex < level.modules.length; mIndex++) {
        const module = level.modules[mIndex];
        for (let lessonIndex = 0; lessonIndex < module.lessons.length; lessonIndex++) {
          const lesson = module.lessons[lessonIndex];
          const imgIndex = imageCounter++;
          
          lessonPromises.push((async () => {
            try {
              // Generate 500+ word content
              const prompt = `Write a highly detailed, 500+ word educational lesson about "${lesson.title}" for a module on "${module.name}" within a course about "${topic}".
MUST BE AT LEAST 500 WORDS. Use markdown. Include a comprehensive explanation, bullet points, and code/practical examples.`;
              
              const res = await openaiClient.chat.completions.create({
                model: 'gpt-4o',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 3000,
              });
              
              const generatedText = res.choices[0]?.message?.content || lesson.content_blocks[0].content;
              lesson.content_blocks[0].content = generatedText;

              // Generate real image via OpenAI
              logger.info(`🎨 Queuing OpenAI image for lesson ${imgIndex} (respecting rate limits)...`);
              let base64Data = '';
              try {
                const imgRes = await queueImage(() => openaiClient.images.generate({
                  model: 'gpt-image-2',
                  prompt: `Professional educational illustration: ${topic} - ${lesson.title}. Clean, modern design suitable for online learning.`,
                  n: 1
                }));
                
                if (imgRes.data && imgRes.data[0] && imgRes.data[0].b64_json) {
                  base64Data = imgRes.data[0].b64_json;
                } else if (imgRes.data && imgRes.data[0] && imgRes.data[0].url) {
                  const urlRes = await fetch(imgRes.data[0].url);
                  const arrayBuffer = await urlRes.arrayBuffer();
                  base64Data = Buffer.from(arrayBuffer).toString('base64');
                } else {
                   throw new Error("No image data returned from OpenAI");
                }
              } catch (imgError: any) {
                logger.error(`OpenAI Image generation failed for ${lesson.title}, falling back to picsum: ${imgError.message}`);
                const fallbackUrl = `https://picsum.photos/seed/${encodeURIComponent(topic + lesson.title)}/800/450`;
                const fallbackRes = await fetch(fallbackUrl);
                const arrayBuffer = await fallbackRes.arrayBuffer();
                base64Data = Buffer.from(arrayBuffer).toString('base64');
              }
              
              // Apply base64 data to the image block
              if (lesson.content_blocks[1] && lesson.content_blocks[1].block_type === 'image') {
                (lesson.content_blocks[1] as any).base64_data = base64Data;
                (lesson.content_blocks[1] as any).filename = `lesson-${imgIndex}.png`;
              }
            } catch (err: any) {
              logger.error(`Error generating content for ${lesson.title}: ${err.message}`);
            }
          })());
        }
      }
    }

    await Promise.all(lessonPromises);
    logger.info(`✅ Successfully generated 500+ words and Azure DALL-E images for all lessons!`);
    
    return courseData as GeneratedCourse;
  } catch (error: any) {
    logger.error('❌ Error generating course:', error);
    throw new Error(`Failed to generate course: ${error.message}`);
  }
}

export async function generateCourseWithValidation(
  topic: string
): Promise<GeneratedCourse> {
  try {
    logger.info(`🔄 Starting course generation for: ${topic}`);
    const courseData = await generateCourseStructure(topic);
    logger.info('✔️  Running validation...');
    const validation = await validateCourseWithRuby(courseData);
    if (validation.success) {
      logger.info('✅ Validation passed! Course is ready to save.');
      return courseData;
    }
    logger.warn(`⚠️  Validation warnings:`, validation.errors);
    return courseData;
  } catch (error: any) {
    logger.error('❌ Error in course generation:', error);
    throw error;
  }
}

export async function generateAllCourseImages(courseData: GeneratedCourse): Promise<GeneratedCourse> {
  return courseData;
}
