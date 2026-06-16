#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import pg from "pg";

const { Pool } = pg;
import { generateCourse, CourseData } from "./course_generator.js";
import { manageCourse, ManageCoursePayload, executeRailsScript } from "./course_manager.js";

// Environment configuration
const PUPILFIRST_URL = process.env.PUPILFIRST_URL || "http://localhost:3000";
const POSTGRES_CONFIG = {
  host: process.env.POSTGRES_HOST || "localhost",
  port: parseInt(process.env.POSTGRES_PORT || "5432"),
  user: process.env.POSTGRES_USER || "pupilfirst",
  password: process.env.POSTGRES_PASSWORD || "pupilfirst",
  database: process.env.POSTGRES_DB || "pupilfirst_evaluation",
};

// PostgreSQL connection pool
const pool = new Pool({
  ...POSTGRES_CONFIG,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 3,
});

// Prevent unhandled pool errors from crashing the process
pool.on('error', (err) => {
  console.error('[MCP Server] PostgreSQL pool error (non-fatal):', err.message);
});

// Tool definitions
const TOOLS: Tool[] = [
  {
    name: "check_pupilfirst_status",
    description: "Check if Pupilfirst LMS is running and accessible",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_system_info",
    description: "Get system information including database status and version",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_users",
    description: "List available demo users (admin and students)",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of users to return (default: 10)",
        },
      },
    },
  },
  {
    name: "query_database",
    description: "Execute a read-only SQL query on the Pupilfirst database",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "SQL SELECT query to execute (read-only)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_schools",
    description: "Get list of schools in the Pupilfirst instance",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_courses",
    description: "Get list of courses available in Pupilfirst",
    inputSchema: {
      type: "object",
      properties: {
        school_id: {
          type: "number",
          description: "Filter courses by school ID (optional)",
        },
      },
    },
  },
  {
    name: "get_api_docs",
    description: "Get information about Pupilfirst API endpoints and usage",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "create_course_content",
    description:
      "Create a complete new course in Pupilfirst LMS.\\nMANDATORY RULES YOU MUST FOLLOW:\\n1. You MUST generate exactly 3 levels.\\n2. You MUST generate exactly 2 modules (chapters/target group) per level.\\n3. Every single module (target group) MUST have exactly 2 topics (lessons) inside (total 12 lessons).\\n4. Every single module MUST contain Markdown content with 500+ words in total.\\n5. You MUST format the markdown content properly with paragraphs, headings (##, ###), and bullet points to ensure the UI looks good.\\n6. Every single module MUST contain EXACTLY ONE Assignment, placed in exactly one of the 2 lessons. The other lesson MUST be 'Mark as read' (no assignment). The lesson with the assignment should also contain the Quiz and be the Milestone.\\n7. BEFORE calling this tool, you MUST physically generate exactly 13 images using your generate_image tool (1 thumbnail + 12 lesson images). Every lesson MUST contain an Image block with the absolute file path set in the `url` field.\\nIf you fail to meet these rules, the backend will instantly reject the course payload. Do NOT generate anything else.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Title of the course" },
        description: {
          type: "string",
          description: "Short description of the course",
        },
        progression_behavior: {
          type: "string",
          enum: ["limited", "unlimited", "strict"],
          description:
            "Course progression behavior (default: 'limited')",
        },
        progression_limit: {
          type: "number",
          description: "Progression limit 0-4 (default: 0)",
        },
        public_signup: {
          type: "boolean",
          description:
            "Whether anyone can join this course without an invite (default: false). Maps to publicSignup in GraphQL.",
        },
        public_preview: {
          type: "boolean",
          description:
            "Whether the curriculum is visible to non-enrolled students (default: false). Maps to publicPreview in GraphQL.",
        },
        featured: {
          type: "boolean",
          description:
            "Whether the course appears on the school homepage (default: true). Maps to featured in GraphQL.",
        },
        about: {
          type: "string",
          description:
            "Detailed about text (supports markdown). Shown on the course landing page.",
        },
        highlights: {
          type: "array",
          description:
            "Key learning outcomes displayed on the course landing page. Each has icon, title, description.",
          items: {
            type: "object",
            properties: {
              icon: {
                type: "string",
                description:
                  "Icon identifier (e.g. 'academic-cap', 'badge-check', 'chart-bar', 'light-bulb')",
              },
              title: {
                type: "string",
                description: "Highlight title (e.g. 'Hands-on Projects')",
              },
              description: {
                type: "string",
                description: "Short description of the highlight",
              },
            },
            required: ["icon", "title", "description"],
          },
        },
        processing_url: {
          type: "string",
          description:
            "Webhook/payment processing URL. Called when students enroll (optional).",
        },
        enable_leaderboard: {
          type: "boolean",
          description:
            "Enable the leaderboard for this course (default: false).",
        },
        create_community: {
          type: "boolean",
          description:
            "If true, creates a discussion community linked to this course (enables the Discuss tab on lessons)",
        },
        community_name: {
          type: "string",
          description:
            "Name for the discussion community (defaults to course title + ' Community')",
        },
        cohort: {
          type: "object",
          description:
            "Cohort configuration. Shown in Reports > Overview header. If omitted, a 'Default Cohort' is created.",
          properties: {
            name: {
              type: "string",
              description: "Cohort name (e.g. 'Summer 2026', 'Batch 1')",
            },
            description: {
              type: "string",
              description: "Cohort description",
            },
            ends_at: {
              type: "string",
              description:
                "End date in ISO 8601 format. If set and in the past, cohort shows as 'ended'",
            },
          },
        },
        enroll_admin_as_coach: {
          type: "boolean",
          description:
            "If true, enrolls the admin user as a Faculty/Coach for this course. Coaches can review submissions and provide feedback in Reports > Submissions.",
        },
        thumbnail_prompt: {
          type: "string",
          description:
            "Image generation prompt for course thumbnail. Used by IDEs that support image generation (e.g., Windsurf, Antigravity). Example: 'A professional course thumbnail showing [topic] with modern design'",
        },
        thumbnail_url: {
          type: "string",
          description:
            "Direct URL to course thumbnail image (if already generated or provided by user). If both thumbnail_prompt and thumbnail_url are provided, thumbnail_url takes precedence.",
        },
        evaluation_criteria: {
          type: "array",
          description:
            "Grading rubrics for the course. Each criterion has a name, max grade, and labels for each grade level. Referenced by assignments.",
          items: {
            type: "object",
            properties: {
              name: {
                type: "string",
                description:
                  "Criterion name (e.g. 'Quality', 'Completeness')",
              },
              max_grade: {
                type: "number",
                description:
                  "Maximum grade value (e.g. 2 means grades are 1 and 2)",
              },
              grade_labels: {
                type: "array",
                description:
                  "Label for each grade from 1 to max_grade",
                items: {
                  type: "object",
                  properties: {
                    grade: { type: "number" },
                    label: {
                      type: "string",
                      description:
                        "e.g. 'Meets Expectations', 'Exceeds Expectations'",
                    },
                  },
                  required: ["grade", "label"],
                },
              },
            },
            required: ["name", "max_grade", "grade_labels"],
          },
        },
        levels: {
          type: "array",
          description: "Course levels (ordered by number)",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Level name" },
              number: { type: "number", description: "Level number (unique)" },
              description: {
                type: "string",
                description: "Optional level description",
              },
              unlock_at: {
                type: "string",
                description:
                  "Optional unlock date in ISO 8601 format. Level is locked until this date.",
              },
              modules: {
                type: "array",
                description: "Modules (target groups) in this level",
                items: {
                  type: "object",
                  properties: {
                    name: { type: "string", description: "Module name" },
                    description: {
                      type: "string",
                      description: "Module description",
                    },
                    lessons: {
                      type: "array",
                      description: "Lessons (targets) in this module",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string", description: "Lesson title" },
                          description: {
                            type: "string",
                            description: "Short lesson description",
                          },
                          visibility: {
                            type: "string",
                            enum: ["live", "draft", "archived"],
                            description:
                              "Lesson visibility: 'live' (default, visible to students), 'draft' (hidden), or 'archived' (removed from curriculum)",
                          },
                          body: {
                            type: "string",
                            description:
                              "Simple markdown body (shorthand for a single markdown content block)",
                          },
                          content_blocks: {
                            type: "array",
                            description:
                              "Rich content blocks for the Learn tab. Supports markdown, embeds, images, audio, and files.",
                            items: {
                              type: "object",
                              properties: {
                                block_type: {
                                  type: "string",
                                  enum: ["markdown", "embed", "image", "audio", "file"],
                                  description:
                                    "Block type: 'markdown' for text, 'embed' for YouTube/Vimeo, 'image' for images, 'audio' for audio files, 'file' for downloadable files",
                                },
                                content: {
                                  type: "string",
                                  description:
                                    "For markdown: markdown text. For embed: YouTube/Vimeo URL. Not used for image/audio/file blocks.",
                                },
                                caption: {
                                  type: "string",
                                  description:
                                    "Image caption (required for image blocks)",
                                },
                                filename: {
                                  type: "string",
                                  description:
                                    "Filename (required for image/audio/file blocks)",
                                },
                                url: {
                                  type: "string",
                                  description:
                                    "URL to the resource (required for image/audio/file blocks)",
                                },
                                width: {
                                  type: "string",
                                  enum: ["Auto", "Full", "FourFifths", "ThreeFifths", "TwoFifths", "OneFifth"],
                                  description:
                                    "Display width for image blocks (default: Auto)",
                                },
                                image_prompt: {
                                  type: "string",
                                  description:
                                    "Image generation prompt for IDE image generation (optional, for image blocks)",
                                },
                                title: {
                                  type: "string",
                                  description:
                                    "Title for audio/file blocks",
                                },
                              },
                              required: ["block_type"],
                            },
                          },
                          assignment: {
                            type: "object",
                            description:
                              "Assignment config (Submissions & Feedback tab). Omit entirely for 'Mark as read' lessons.",
                            properties: {
                              role: {
                                type: "string",
                                enum: ["student", "team"],
                                description:
                                  "'student' for individual, 'team' for group (default: 'student')",
                              },
                              milestone: {
                                type: "boolean",
                                description: "Whether this is a milestone assignment. Milestones appear in Reports > Overview > Milestones section.",
                              },
                              milestone_number: {
                                type: "number",
                                description:
                                  "Milestone number (required if milestone is true). Shown as M1, M2, etc. in Reports > Overview.",
                              },
                              discussion: {
                                type: "boolean",
                                description:
                                  "Enable peer discussion on submissions",
                              },
                              allow_anonymous: {
                                type: "boolean",
                                description: "Allow anonymous submissions",
                              },
                              completion_instructions: {
                                type: "string",
                                description:
                                  "Instructions for students on how to complete",
                              },
                              checklist: {
                                type: "array",
                                description:
                                  "Submission form items. Kinds: shortText, longText, link, files, multiChoice, audio",
                                items: {
                                  type: "object",
                                  properties: {
                                    kind: {
                                      type: "string",
                                      enum: [
                                        "shortText",
                                        "longText",
                                        "link",
                                        "files",
                                        "multiChoice",
                                        "audio",
                                      ],
                                    },
                                    title: {
                                      type: "string",
                                      description:
                                        "Question/prompt (supports Markdown)",
                                    },
                                    optional: { type: "boolean" },
                                    metadata: {
                                      type: "object",
                                      description:
                                        "Required for multiChoice. Example: { choices: ['A', 'B'], allowMultiple: false }",
                                      properties: {
                                        choices: {
                                          type: "array",
                                          items: { type: "string" },
                                        },
                                        allowMultiple: { type: "boolean" },
                                      },
                                    },
                                  },
                                  required: ["kind", "title", "optional"],
                                },
                              },
                              evaluation_criteria_names: {
                                type: "array",
                                items: { type: "string" },
                                description:
                                  "Names of evaluation criteria to attach for grading. Powers the 'Average Grades' section in Reports > Overview.",
                              },
                              prerequisite_targets: {
                                type: "array",
                                items: { type: "string" },
                                description:
                                  "Titles of prerequisite lessons that must be completed before this assignment. The referenced lessons must exist in the same course.",
                              },
                              quiz: {
                                type: "object",
                                description:
                                  "Quiz configuration. If provided, the assignment becomes quiz-based.",
                                properties: {
                                  title: { type: "string" },
                                  questions: {
                                    type: "array",
                                    items: {
                                      type: "object",
                                      properties: {
                                        question: {
                                          type: "string",
                                          description:
                                            "Question text (supports Markdown and code blocks)",
                                        },
                                        description: {
                                          type: "string",
                                          description: "Optional context",
                                        },
                                        answer_options: {
                                          type: "array",
                                          items: {
                                            type: "object",
                                            properties: {
                                              value: {
                                                type: "string",
                                                description: "Answer text",
                                              },
                                              hint: {
                                                type: "string",
                                                description:
                                                  "Hint shown after answering",
                                              },
                                            },
                                            required: ["value"],
                                          },
                                        },
                                        correct_answer_index: {
                                          type: "number",
                                          description:
                                            "0-based index of correct answer in answer_options",
                                        },
                                      },
                                      required: [
                                        "question",
                                        "answer_options",
                                        "correct_answer_index",
                                      ],
                                    },
                                  },
                                },
                                required: ["title", "questions"],
                              },
                            },
                            required: ["role"],
                          },
                          resubmittable: {
                            type: "boolean",
                            description:
                              "Whether students can resubmit after rejection (default: true). When false, rejected submissions in Reports are final.",
                          },
                          call_to_action: {
                            type: "string",
                            description:
                              "Custom text for the submission button (max 20 chars, e.g. 'Submit Project')",
                          },
                          review_checklist: {
                            type: "array",
                            description:
                              "Coach review checklist. Guides coaches when grading submissions in Reports > Submissions.",
                            items: {
                              type: "object",
                              properties: {
                                title: {
                                  type: "string",
                                  description: "Review question/criterion",
                                },
                                result: {
                                  type: "array",
                                  items: {
                                    type: "object",
                                    properties: {
                                      title: {
                                        type: "string",
                                        description: "Result title (e.g. 'Good', 'Needs Work')",
                                      },
                                      feedback: {
                                        type: "string",
                                        description: "Optional template feedback inserted when coach selects this result",
                                      },
                                    },
                                    required: ["title"],
                                  },
                                  description:
                                    "Possible result options the coach can select",
                                },
                              },
                              required: ["title", "result"],
                            },
                          },
                        },
                        required: ["title"],
                      },
                    },
                  },
                  required: ["name", "lessons"],
                },
              },
            },
            required: ["name", "number", "modules"],
          },
        },
      },
      required: ["title", "description", "levels"],
    },
  },
  {
    name: "manage_course_content",
    description: "Update an existing Pupilfirst course. Includes curriculum management (lessons, modules, levels), course settings (criteria, cohorts, community, coaches), and calendar events.",
    inputSchema: {
      type: "object",
      properties: {
        course_name: {
          type: "string",
          description: "Name of the course to manage (exact match required).",
        },
        action: {
          type: "string",
          enum: [
            "update_course", "archive_course", "unarchive_course",
            "update_course_thumbnail", "update_course_cover",
            "update_lesson", "add_lesson", "delete_lesson",
            "add_module", "update_module", "delete_module",
            "add_level", "update_level", "delete_level",
            "add_evaluation_criterion", "update_evaluation_criterion", "update_cohort",
            "manage_community", "enroll_coach", "create_calendar_event",
            "update_calendar_event", "delete_calendar_event",
            "create_students", "update_student", "dropout_student", "reactivate_student",
            "replace_image", "add_image_to_lesson", "remove_image_from_lesson"
          ],
          description: "Action to perform on the course.",
        },
        params: {
          type: "object",
          description: "Action-specific parameters.",
          properties: {
            base64_data: { type: "string", description: "Base64 encoded image data (for update_course_thumbnail, update_course_cover, replace_image, add_image_to_lesson)" },
            filename: { type: "string", description: "Filename of the image (for update_course_thumbnail, update_course_cover, replace_image, add_image_to_lesson)" },
            lesson_title: { type: "string", description: "Target lesson title to update or delete (for update_lesson, delete_lesson, replace_image, add_image_to_lesson, remove_image_from_lesson)" },
            new_title: { type: "string", description: "New title (for update_lesson, update_calendar_event)" },
            description: { type: "string", description: "Description to update (for update_lesson, add_lesson, create_calendar_event, update_calendar_event, update_course)" },
            body: { type: "string", description: "Markdown body content to replace the entire lesson content (for update_lesson, add_lesson). This will delete existing blocks." },
            append_body: { type: "string", description: "Markdown body content to append to the existing lesson content (for update_lesson). Use this instead of body to just add extra words/content." },
            content_blocks: { type: "array", description: "Array of content blocks to replace the lesson content (for update_lesson, add_lesson). This will delete existing blocks." },
            calendar_name: { type: "string", description: "Name of the calendar (for create_calendar_event)" },
            title: { type: "string", description: "Title of the calendar event, lesson, or module (for create_calendar_event, add_lesson, add_module)" },
            start_time: { type: "string", description: "Start time in ISO 8601 (for create_calendar_event, update_calendar_event)" },
            end_time: { type: "string", description: "End time in ISO 8601 (for create_calendar_event, update_calendar_event)" },
            color: { type: "string", description: "Color of the calendar event (for create_calendar_event, update_calendar_event)" },
            link_url: { type: "string", description: "URL for the calendar event (for create_calendar_event, update_calendar_event)" },
            link_title: { type: "string", description: "Title for the calendar event link (for create_calendar_event, update_calendar_event)" },
            name: { type: "string", description: "Name for community, course, or evaluation criterion (for manage_community, update_course, add_evaluation_criterion)" },
            remove: { type: "boolean", description: "Whether to remove the community (for manage_community)" },
            assignment: { type: "object", description: "Assignment data (for update_lesson, add_lesson). Use { discussion: true } to enable community discussion for the lesson. Can also include role, milestone, etc." },
            module_name: { type: "string", description: "Target module name (for add_lesson, update_module, delete_module)" },
            level_name: { type: "string", description: "Target level name (for add_module, update_level, delete_level)" },
            level_number: { type: "number", description: "Target level number (for add_module, update_level, delete_level)" },
            event_title: { type: "string", description: "Title of the calendar event to update or delete (for update_calendar_event, delete_calendar_event)" },
            visibility: { type: "string", enum: ["live", "draft", "archived"], description: "Visibility (for update_lesson, add_lesson)" }
          }
        },
      },
      required: ["course_name", "action", "params"],
    },
  },
  {
    name: "execute_rails_script",
    description: "Execute arbitrary Ruby/ActiveRecord code directly on the Pupilfirst Rails backend. Use this for dynamic, unconstrained 'free will' course management operations that don't fit into the standard CRUD actions.",
    inputSchema: {
      type: "object",
      properties: {
        course_name: {
          type: "string",
          description: "Name of the course being operated on (for logging/context)."
        },
        ruby_script: {
          type: "string",
          description: "Raw Ruby script to execute. The script will be automatically wrapped in a JSON response wrapper and transaction for safety. The script MUST return a hash at the end of its execution block (e.g. { success: true, message: 'Done' }) which will be serialized to JSON."
        }
      },
      required: ["ruby_script"]
    }
  }
];

// Server instance
export const server = new Server(
  {
    name: "pupilfirst-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "check_pupilfirst_status": {
        try {
          const response = await axios.get(PUPILFIRST_URL, {
            timeout: 5000,
          });
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    status: "running",
                    url: PUPILFIRST_URL,
                    statusCode: response.status,
                    message: "Pupilfirst LMS is accessible",
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    status: "error",
                    url: PUPILFIRST_URL,
                    message: `Cannot connect to Pupilfirst: ${error.message}`,
                    hint: "Make sure Docker containers are running with 'docker compose up'",
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "get_system_info": {
        try {
          const client = await pool.connect();
          const versionResult = await client.query("SELECT version()");
          const dbSizeResult = await client.query(
            "SELECT pg_size_pretty(pg_database_size($1)) as size",
            [POSTGRES_CONFIG.database]
          );
          const tableCountResult = await client.query(
            "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"
          );
          client.release();

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    database: {
                      version: versionResult.rows[0].version,
                      size: dbSizeResult.rows[0].size,
                      tables: tableCountResult.rows[0].count,
                      name: POSTGRES_CONFIG.database,
                    },
                    pupilfirst: {
                      url: PUPILFIRST_URL,
                      environment: "development",
                    },
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    error: `Database connection failed: ${error.message}`,
                    hint: "Ensure PostgreSQL container is running",
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "list_users": {
        const limit = (args as any)?.limit || 10;
        try {
          const client = await pool.connect();
          const result = await client.query(
            `SELECT id, email, name, created_at 
             FROM users 
             ORDER BY id 
             LIMIT $1`,
            [limit]
          );
          client.release();

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    users: result.rows,
                    count: result.rows.length,
                    demo_accounts: {
                      admin: "admin@example.com",
                      student: "student1@example.com",
                    },
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { error: `Failed to fetch users: ${error.message}` },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "query_database": {
        const query = (args as any)?.query;
        if (!query) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { error: "Query parameter is required" },
                  null,
                  2
                ),
              },
            ],
          };
        }

        // Security: Only allow SELECT queries
        if (!query.trim().toUpperCase().startsWith("SELECT")) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    error: "Only SELECT queries are allowed for security reasons",
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }

        try {
          const client = await pool.connect();
          const result = await client.query(query);
          client.release();

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    rows: result.rows,
                    rowCount: result.rowCount,
                    fields: result.fields.map((f: any) => ({
                      name: f.name,
                      dataType: f.dataTypeID,
                    })),
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { error: `Query execution failed: ${error.message}` },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "get_schools": {
        try {
          const client = await pool.connect();
          const result = await client.query(
            "SELECT id, name, created_at FROM schools ORDER BY id"
          );
          client.release();

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    schools: result.rows,
                    count: result.rows.length,
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { error: `Failed to fetch schools: ${error.message}` },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "get_courses": {
        const schoolId = (args as any)?.school_id;
        try {
          const client = await pool.connect();
          let query = "SELECT id, name, description, created_at FROM courses";
          const params: any[] = [];

          if (schoolId) {
            query += " WHERE school_id = $1";
            params.push(schoolId);
          }

          query += " ORDER BY id";

          const result = await client.query(query, params);
          client.release();

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    courses: result.rows,
                    count: result.rows.length,
                  },
                  null,
                  2
                ),
              },
            ],
          };
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  { error: `Failed to fetch courses: ${error.message}` },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      case "get_api_docs": {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  api_documentation: {
                    base_url: PUPILFIRST_URL,
                    graphql_endpoint: `${PUPILFIRST_URL}/graphql`,
                    documentation_url: "https://docs.pupilfirst.com/developers/api",
                    authentication: {
                      type: "API Token",
                      header: "Authorization: Bearer YOUR_API_TOKEN",
                      note: "API tokens can be generated from the school admin panel",
                    },
                    common_endpoints: {
                      graphql: {
                        url: "/graphql",
                        method: "POST",
                        description: "GraphQL API for querying and mutating data",
                      },
                      health: {
                        url: "/health",
                        method: "GET",
                        description: "Health check endpoint",
                      },
                    },
                    demo_credentials: {
                      admin: {
                        email: "admin@example.com",
                        access: "Full administrative access",
                      },
                      student: {
                        email: "student1@example.com",
                        access: "Student view and capabilities",
                      },
                    },
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "create_course_content": {
        try {
          // DEFENSIVE CHECK: Ensure args exists and is a valid object
          if (!args || typeof args !== 'object' || Array.isArray(args)) {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      success: false,
                      error: "Invalid parameters: Expected an object with course data",
                      received_type: Array.isArray(args) ? 'array' : typeof args,
                      hint: "Please provide a valid course object with title, description, and levels. See the tool's inputSchema for the complete structure."
                    },
                    null,
                    2
                  ),
                },
              ],
              isError: true
            };
          }

          const courseData = args as unknown as CourseData;
          
          // Comprehensive validation of required fields
          const validationErrors: string[] = [];
          
          // Validate top-level required fields
          if (!courseData.title || typeof courseData.title !== 'string' || courseData.title.trim() === '') {
            validationErrors.push("'title' is required and must be a non-empty string");
          }
          
          if (!courseData.description || typeof courseData.description !== 'string' || courseData.description.trim() === '') {
            validationErrors.push("'description' is required and must be a non-empty string");
          }
          
          // Validate levels array
          if (!courseData.levels) {
            validationErrors.push("'levels' is required (cannot be null or undefined)");
          } else if (!Array.isArray(courseData.levels)) {
            validationErrors.push("'levels' must be an array");
          } else if (courseData.levels.length === 0) {
            validationErrors.push("'levels' array cannot be empty - at least one level is required");
          } else {
            // Validate each level's structure
            courseData.levels.forEach((level, levelIndex) => {
              const levelPath = `Level ${levelIndex + 1}`;
              
              if (!level || typeof level !== 'object') {
                validationErrors.push(`${levelPath}: must be an object`);
                return;
              }
              
              if (!level.name || typeof level.name !== 'string' || level.name.trim() === '') {
                validationErrors.push(`${levelPath}: 'name' is required and must be a non-empty string`);
              }
              
              if (level.number === undefined || level.number === null) {
                validationErrors.push(`${levelPath}: 'number' is required`);
              } else if (typeof level.number !== 'number') {
                validationErrors.push(`${levelPath}: 'number' must be a number`);
              }
              
              // Validate modules array
              if (!level.modules) {
                validationErrors.push(`${levelPath}: 'modules' is required (cannot be null or undefined)`);
              } else if (!Array.isArray(level.modules)) {
                validationErrors.push(`${levelPath}: 'modules' must be an array`);
              } else if (level.modules.length === 0) {
                validationErrors.push(`${levelPath}: 'modules' array cannot be empty - at least one module is required`);
              } else {
                // Validate each module's structure
                level.modules.forEach((module, moduleIndex) => {
                  const modulePath = `${levelPath}, Module ${moduleIndex + 1}`;
                  
                  if (!module || typeof module !== 'object') {
                    validationErrors.push(`${modulePath}: must be an object`);
                    return;
                  }
                  
                  if (!module.name || typeof module.name !== 'string' || module.name.trim() === '') {
                    validationErrors.push(`${modulePath}: 'name' is required and must be a non-empty string`);
                  }
                  
                  // Validate lessons array
                  if (!module.lessons) {
                    validationErrors.push(`${modulePath}: 'lessons' is required (cannot be null or undefined)`);
                  } else if (!Array.isArray(module.lessons)) {
                    validationErrors.push(`${modulePath}: 'lessons' must be an array`);
                  } else if (module.lessons.length === 0) {
                    validationErrors.push(`${modulePath}: 'lessons' array cannot be empty - at least one lesson is required`);
                  } else {
                    // Validate each lesson's structure
                    module.lessons.forEach((lesson, lessonIndex) => {
                      const lessonPath = `${modulePath}, Lesson ${lessonIndex + 1}`;
                      
                      if (!lesson || typeof lesson !== 'object') {
                        validationErrors.push(`${lessonPath}: must be an object`);
                        return;
                      }
                      
                      if (!lesson.title || typeof lesson.title !== 'string' || lesson.title.trim() === '') {
                        validationErrors.push(`${lessonPath}: 'title' is required and must be a non-empty string`);
                      }
                      
                      // Validate assignment if present
                      if (lesson.assignment) {
                        if (typeof lesson.assignment !== 'object') {
                          validationErrors.push(`${lessonPath}: 'assignment' must be an object`);
                        } else {
                          if (!lesson.assignment.role) {
                            validationErrors.push(`${lessonPath}: assignment 'role' is required`);
                          } else if (!['student', 'team'].includes(lesson.assignment.role)) {
                            validationErrors.push(`${lessonPath}: assignment 'role' must be 'student' or 'team'`);
                          }
                          
                          // Validate quiz structure if present
                          if (lesson.assignment.quiz) {
                            if (!lesson.assignment.quiz.title) {
                              validationErrors.push(`${lessonPath}: quiz 'title' is required`);
                            }
                            if (!lesson.assignment.quiz.questions || !Array.isArray(lesson.assignment.quiz.questions)) {
                              validationErrors.push(`${lessonPath}: quiz 'questions' must be an array`);
                            } else if (lesson.assignment.quiz.questions.length === 0) {
                              validationErrors.push(`${lessonPath}: quiz must have at least one question`);
                            }
                          }
                        }
                      }
                    });
                  }
                });
              }
            });
          }
          
          // If validation errors exist, return them immediately with clear guidance
          if (validationErrors.length > 0) {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      success: false,
                      error: "Validation failed - course data is incomplete or malformed",
                      validation_errors: validationErrors,
                      error_count: validationErrors.length,
                      hint: "All required fields must be provided with correct types. Review the validation errors above and the tool's inputSchema for the complete structure.",
                      required_structure: {
                        title: "string (required)",
                        description: "string (required)",
                        levels: "array of level objects (required, min 1)",
                        level_structure: {
                          name: "string (required)",
                          number: "number (required)",
                          modules: "array of module objects (required, min 1)"
                        },
                        module_structure: {
                          name: "string (required)",
                          lessons: "array of lesson objects (required, min 1)"
                        },
                        lesson_structure: {
                          title: "string (required)"
                        }
                      }
                    },
                    null,
                    2
                  ),
                },
              ],
              isError: true
            };
          }
          
          const result = await generateCourse(courseData);
          
          if (result.success) {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      success: true,
                      message: `Successfully created course '${courseData.title}'`,
                      course_id: result.course_id,
                      details: result.details
                    },
                    null,
                    2
                  ),
                },
              ],
            };
          } else {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      success: false,
                      error: result.error || "Unknown error creating course",
                      validation_errors: result.validation_errors,
                      hint: result.hint
                    },
                    null,
                    2
                  ),
                },
              ],
              isError: true
            };
          }
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: `Failed to execute course generator: ${error.message}` }, null, 2),
              },
            ],
            isError: true
          };
        }
      }

      case "manage_course_content": {
        try {
          const payload = args as unknown as ManageCoursePayload;
          const result = await manageCourse(payload);
          
          if (result.success) {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(result, null, 2),
                },
              ],
            };
          } else {
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      success: false,
                      error: result.error || "Unknown error managing course"
                    },
                    null,
                    2
                  ),
                },
              ],
              isError: true
            };
          }
        } catch (error: any) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: `Failed to execute course manager: ${error.message}` }, null, 2),
              },
            ],
            isError: true
          };
        }
      }

      case "execute_rails_script": {
        try {
          const payload = args as unknown as { course_name?: string, ruby_script: string };
          const result = await executeRailsScript(payload);
          
          if (result.success) {
            return {
              content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
            };
          } else {
            return {
              content: [{ type: "text", text: JSON.stringify({ success: false, error: result.error || "Unknown error executing script" }, null, 2) }],
              isError: true
            };
          }
        } catch (error: any) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: `Failed to execute rails script: ${error.message}` }, null, 2) }],
            isError: true
          };
        }
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Unknown tool: ${name}` }, null, 2),
            },
          ],
        };
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { error: `Tool execution failed: ${error.message}` },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// ─────────────────────────────────────────────────────────────
// Process-level crash protection
// ─────────────────────────────────────────────────────────────

process.on('uncaughtException', (err) => {
  console.error('[MCP Server] Uncaught exception (recovered):', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('[MCP Server] Unhandled rejection (recovered):', reason);
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Pupilfirst MCP Server running on stdio");
}

if (process.env.SSE_MODE !== 'true') {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}
