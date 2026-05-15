/**
 * Pupilfirst Course Validation Rules
 * 
 * These rules are extracted from:
 * 1. Ruby validation in pupilfirst-mcp-server/src/course_generator.ts
 * 2. TypeScript schema in backend/src/schemas/course.schema.ts
 * 3. MCP server tool description in pupilfirst-mcp-server/src/index.ts
 * 
 * These rules are added to the AI prompt to ensure courses pass validation on first attempt.
 */

export const VALIDATION_RULES = {
  /**
   * CRITICAL STRUCTURE RULES (Enforced by Ruby + TypeScript)
   * These are STRICTLY enforced and cannot be violated
   */
  STRUCTURE: [
    'Course MUST have EXACTLY 3 levels (no more, no less)',
    'Each level MUST have EXACTLY 2 modules/chapters (6 modules total)',
    'Each module MUST have EXACTLY 2 lessons/topics (12 lessons total)',
    'Level numbers must be unique (1, 2, 3)',
  ],

  /**
   * CONTENT QUALITY RULES (Enforced by Ruby validation)
   * These ensure professional, comprehensive content
   */
  CONTENT: [
    'Each module MUST contain at least 1000 words of markdown content total',
    'Word count is calculated by counting words in ALL markdown blocks across both lessons in the module',
    'Distribute words across lessons: Lesson 1 should have 500+ words, Lesson 2 should have 500+ words',
    'Use proper markdown formatting: headings (##, ###), paragraphs, bullet points, code blocks',
    'Write detailed explanations with examples, use cases, and practical applications',
    'Content must be educational and comprehensive, not just summaries',
  ],

  /**
   * LESSON STRUCTURE RULES (Enforced by Ruby validation)
   * Each lesson must follow this pattern
   */
  LESSONS: [
    'Each lesson MUST have at least 1 markdown content block',
    'Each lesson MUST have at least 1 image content block',
    'Image blocks MUST have image_prompt field for DALL-E 3 generation',
    'Image blocks MUST have caption field',
    'Image blocks MUST have filename field',
    'Markdown blocks MUST have content field with actual markdown text',
  ],

  /**
   * ASSIGNMENT RULES (Enforced by Ruby validation)
   * Critical for course functionality
   */
  ASSIGNMENTS: [
    'Each module MUST have EXACTLY 1 assignment (in one of the 2 lessons)',
    'Lesson 1 in each module: "Mark as read" (no assignment)',
    'Lesson 2 in each module: Assignment with quiz and milestone',
    'Assignment MUST have role field (set to "student" or "team")',
    'Assignment MUST have milestone field set to true',
    'Assignment MUST have milestone_number field (1, 2, 3, 4, 5, 6 for 6 modules)',
  ],

  /**
   * QUIZ RULES (Enforced by Ruby + TypeScript)
   * Every assignment must have a quiz
   */
  QUIZZES: [
    'Each module MUST have at least 1 quiz (attached to the assignment)',
    'Quiz MUST have title field (REQUIRED - cannot be empty)',
    'Quiz MUST have questions array with at least 3 questions',
    'Each question MUST have question field (the question text)',
    'Each question MUST have answer_options array (at least 2 options)',
    'Each question MUST have correct_answer_index field (0-based index)',
    'Answer options MUST have value field (the answer text)',
  ],

  /**
   * MILESTONE RULES (Enforced by Ruby validation)
   * For tracking student progress
   */
  MILESTONES: [
    'Each module MUST have at least 1 milestone assignment',
    'Milestone assignments appear in Reports > Overview > Milestones section',
    'Set milestone=true on the assignment in lesson 2 of each module',
    'Set milestone_number to 1, 2, 3, 4, 5, 6 (one per module)',
  ],

  /**
   * COURSE METADATA RULES (Enforced by TypeScript schema)
   * Required fields for course creation
   */
  METADATA: [
    'Course MUST have title field (non-empty string)',
    'Course MUST have description field (non-empty string)',
    'Course MUST have about field (detailed markdown text)',
    'Course MUST have thumbnail_prompt field for image generation',
    'Course MUST have 3-5 highlights with icon, title, description',
    'Course MUST have 4-6 evaluation_criteria with name, max_grade, grade_labels',
    'Course MUST have cohort object with name and description',
  ],

  /**
   * COMMON VALIDATION FAILURES (Learn from past errors)
   * These are the most common reasons courses fail validation
   */
  COMMON_FAILURES: [
    'FAILURE: "Module must have 1000+ words (found 750)" - Write more detailed content',
    'FAILURE: "Module must have at least one quiz" - Add quiz to assignment in lesson 2',
    'FAILURE: "Module must have at least one milestone" - Set milestone=true on assignment',
    'FAILURE: "Lesson must have at least one image" - Add image block to every lesson',
    'FAILURE: "Quiz title is required" - Add title field to quiz object',
  ],
};

/**
 * Format validation rules as a numbered list for AI prompts
 */
export function formatValidationRulesForPrompt(): string {
  const allRules: string[] = [];
  
  // Add structure rules
  allRules.push('=== STRUCTURE RULES (CRITICAL) ===');
  VALIDATION_RULES.STRUCTURE.forEach(rule => allRules.push(rule));
  
  // Add content rules
  allRules.push('');
  allRules.push('=== CONTENT QUALITY RULES (CRITICAL) ===');
  VALIDATION_RULES.CONTENT.forEach(rule => allRules.push(rule));
  
  // Add lesson rules
  allRules.push('');
  allRules.push('=== LESSON STRUCTURE RULES ===');
  VALIDATION_RULES.LESSONS.forEach(rule => allRules.push(rule));
  
  // Add assignment rules
  allRules.push('');
  allRules.push('=== ASSIGNMENT RULES (CRITICAL) ===');
  VALIDATION_RULES.ASSIGNMENTS.forEach(rule => allRules.push(rule));
  
  // Add quiz rules
  allRules.push('');
  allRules.push('=== QUIZ RULES (CRITICAL) ===');
  VALIDATION_RULES.QUIZZES.forEach(rule => allRules.push(rule));
  
  // Add milestone rules
  allRules.push('');
  allRules.push('=== MILESTONE RULES ===');
  VALIDATION_RULES.MILESTONES.forEach(rule => allRules.push(rule));
  
  // Add metadata rules
  allRules.push('');
  allRules.push('=== COURSE METADATA RULES ===');
  VALIDATION_RULES.METADATA.forEach(rule => allRules.push(rule));
  
  // Add common failures
  allRules.push('');
  allRules.push('=== LEARN FROM PAST FAILURES ===');
  VALIDATION_RULES.COMMON_FAILURES.forEach(rule => allRules.push(rule));
  
  // Number all rules
  return allRules.map((rule, index) => {
    if (rule.startsWith('===')) {
      return `\n${rule}`;
    }
    return `${index}. ${rule}`;
  }).join('\n');
}

/**
 * Get a concise summary of critical rules for system prompt
 */
export function getCriticalRulesSummary(): string {
  return `
CRITICAL VALIDATION RULES (STRICTLY ENFORCED):

STRUCTURE: EXACTLY 3 levels, 2 modules/level, 2 lessons/module (12 total)
CONTENT: 1000+ words/module (count ALL markdown blocks in both lessons)
ASSIGNMENTS: 1/module in lesson 2, MUST have quiz + milestone=true + milestone_number
QUIZZES: MUST have title field + 3+ questions with answer_options + correct_answer_index
IMAGES: 1/lesson with image_prompt, caption, filename
METADATA: title, description, about, thumbnail_prompt, 3-5 highlights, 4-6 criteria

COMMON FAILURES:
- "Module needs 1000+ words (found 750)" → Write 500+ words per lesson
- "Quiz title required" → Add title field to quiz object
- "Module needs milestone" → Set milestone=true on lesson 2 assignment

If you violate ANY rule, course will be REJECTED and regenerated.
`.trim();
}

/**
 * Get validation rules for retry feedback (concise version)
 */
export function getRetryInstructions(errors: string[]): string {
  const instructions: string[] = [];
  
  errors.forEach(error => {
    if (error.includes('must contain at least') && error.includes('words')) {
      const match = error.match(/found (\d+)/);
      const currentWords = match ? parseInt(match[1]) : 0;
      const needed = 1000 - currentWords;
      instructions.push(`Add ${needed} words (examples, code, explanations)`);
    }
    
    if (error.includes('must contain at least one quiz')) {
      instructions.push('Add quiz with title + 3 questions to lesson 2 assignment');
    }
    
    if (error.includes('must contain at least one milestone')) {
      instructions.push('Set milestone=true + milestone_number on lesson 2 assignment');
    }
    
    if (error.includes('must contain at least one image')) {
      instructions.push('Add image block with image_prompt, caption, filename');
    }
    
    if (error.includes('must contain at least one assignment')) {
      instructions.push('Add assignment to lesson 2 with quiz + milestone');
    }
  });
  
  return instructions.join('\n');
}
