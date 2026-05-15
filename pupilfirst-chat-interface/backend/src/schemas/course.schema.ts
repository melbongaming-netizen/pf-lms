/**
 * JSON Schema for Pupilfirst Course Structure
 * Based on MCP server validation in pupilfirst-mcp-server/src/index.ts
 * This schema is used with OpenAI Structured Outputs to guarantee valid course generation
 */

export const courseSchema = {
  name: "course_structure",
  strict: false,  // Changed to false to allow optional fields
  schema: {
    type: "object",
    required: [
      "title",
      "description",
      "about",
      "thumbnail_prompt",
      "highlights",
      "evaluation_criteria",
      "create_community",
      "community_name",
      "cohort",
      "enroll_admin_as_coach",
      "enable_leaderboard",
      "featured",
      "public_signup",
      "public_preview",
      "progression_behavior",
      "progression_limit",
      "levels"
    ],
    properties: {
      title: {
        type: "string",
        description: "Course title (non-empty)"
      },
      description: {
        type: "string",
        description: "Short course description (non-empty)"
      },
      about: {
        type: "string",
        description: "Detailed about text (supports markdown)"
      },
      thumbnail_prompt: {
        type: "string",
        description: "Image generation prompt for course thumbnail"
      },
      highlights: {
        type: "array",
        description: "3-5 key highlights with icons",
        items: {
          type: "object",
          required: ["icon", "title", "description"],
          properties: {
            icon: {
              type: "string",
              description: "Icon identifier (e.g., academic-cap, badge-check, chart-bar, light-bulb)"
            },
            title: {
              type: "string",
              description: "Highlight title"
            },
            description: {
              type: "string",
              description: "Highlight description"
            }
          },
          additionalProperties: false
        }
      },
      evaluation_criteria: {
        type: "array",
        description: "4-6 grading criteria with labels",
        items: {
          type: "object",
          required: ["name", "max_grade", "grade_labels"],
          properties: {
            name: {
              type: "string",
              description: "Criterion name (e.g., Quality, Completeness)"
            },
            max_grade: {
              type: "number",
              description: "Maximum grade value (e.g., 2 means grades are 1 and 2)"
            },
            grade_labels: {
              type: "array",
              description: "Label for each grade from 1 to max_grade",
              items: {
                type: "object",
                required: ["grade", "label"],
                properties: {
                  grade: {
                    type: "number",
                    description: "Grade number"
                  },
                  label: {
                    type: "string",
                    description: "Label for this grade (e.g., Meets Expectations)"
                  }
                },
                additionalProperties: false
              }
            }
          },
          additionalProperties: false
        }
      },
      create_community: {
        type: "boolean",
        description: "Whether to create a discussion community"
      },
      community_name: {
        type: "string",
        description: "Name for the discussion community"
      },
      cohort: {
        type: "object",
        required: ["name", "description"],
        properties: {
          name: {
            type: "string",
            description: "Cohort name (e.g., Summer 2026)"
          },
          description: {
            type: "string",
            description: "Cohort description"
          },
          ends_at: {
            type: "string",
            description: "End date in ISO 8601 format (optional)"
          }
        },
        additionalProperties: false
      },
      enroll_admin_as_coach: {
        type: "boolean",
        description: "Whether to enroll admin as coach"
      },
      enable_leaderboard: {
        type: "boolean",
        description: "Whether to enable leaderboard"
      },
      featured: {
        type: "boolean",
        description: "Whether course appears on homepage"
      },
      public_signup: {
        type: "boolean",
        description: "Whether anyone can join without invite"
      },
      public_preview: {
        type: "boolean",
        description: "Whether curriculum is visible to non-enrolled students"
      },
      progression_behavior: {
        type: "string",
        enum: ["limited", "unlimited", "strict"],
        description: "Course progression behavior"
      },
      progression_limit: {
        type: "number",
        description: "Progression limit 0-4"
      },
      levels: {
        type: "array",
        description: "Course levels (EXACTLY 3 required)",
        items: {
          type: "object",
          required: ["name", "number", "modules"],
          properties: {
            name: {
              type: "string",
              description: "Level name (non-empty)"
            },
            number: {
              type: "number",
              description: "Level number (unique)"
            },
            description: {
              type: "string",
              description: "Level description (optional)"
            },
            unlock_at: {
              type: "string",
              description: "Unlock date in ISO 8601 format (optional)"
            },
            modules: {
              type: "array",
              description: "Modules in this level (EXACTLY 2 required per level)",
              items: {
                type: "object",
                required: ["name", "description", "lessons"],
                properties: {
                  name: {
                    type: "string",
                    description: "Module name (non-empty)"
                  },
                  description: {
                    type: "string",
                    description: "Module description"
                  },
                  lessons: {
                    type: "array",
                    description: "Lessons in this module (EXACTLY 2 required per module)",
                    items: {
                      type: "object",
                      required: ["title", "content_blocks"],
                      properties: {
                        title: {
                          type: "string",
                          description: "Lesson title (non-empty)"
                        },
                        description: {
                          type: "string",
                          description: "Lesson description (optional)"
                        },
                        content_blocks: {
                          type: "array",
                          description: "Content blocks (must have at least 1 markdown and 1 image block)",
                          items: {
                            type: "object",
                            required: ["block_type"],
                            properties: {
                              block_type: {
                                type: "string",
                                enum: ["markdown", "image"],
                                description: "Block type"
                              },
                              content: {
                                type: "string",
                                description: "Markdown content (required for markdown blocks)"
                              },
                              image_prompt: {
                                type: "string",
                                description: "Image generation prompt (required for image blocks)"
                              },
                              caption: {
                                type: "string",
                                description: "Image caption (required for image blocks)"
                              },
                              filename: {
                                type: "string",
                                description: "Image filename (required for image blocks)"
                              },
                              url: {
                                type: "string",
                                description: "Image URL (can be empty, will be filled)"
                              },
                              width: {
                                type: "string",
                                enum: ["Auto", "Full", "FourFifths", "ThreeFifths", "TwoFifths", "OneFifth"],
                                description: "Image width (for image blocks)"
                              }
                            },
                            additionalProperties: false
                          }
                        },
                        assignment: {
                          type: "object",
                          description: "Assignment (only for 1 lesson per module)",
                          required: ["role"],
                          properties: {
                            role: {
                              type: "string",
                              enum: ["student", "team"],
                              description: "Assignment role"
                            },
                            checklist: {
                              type: "array",
                              description: "Submission checklist items",
                              items: {
                                type: "object",
                                required: ["kind", "title", "optional"],
                                properties: {
                                  kind: {
                                    type: "string",
                                    enum: ["shortText", "longText", "link", "files", "multiChoice", "audio"],
                                    description: "Checklist item type"
                                  },
                                  title: {
                                    type: "string",
                                    description: "Question/prompt"
                                  },
                                  optional: {
                                    type: "boolean",
                                    description: "Whether this item is optional"
                                  },
                                  metadata: {
                                    type: "object",
                                    description: "Metadata for multiChoice (optional)",
                                    properties: {
                                      choices: {
                                        type: "array",
                                        items: {
                                          type: "string"
                                        }
                                      },
                                      allowMultiple: {
                                        type: "boolean"
                                      }
                                    },
                                    additionalProperties: false
                                  }
                                },
                                additionalProperties: false
                              }
                            },
                            quiz: {
                              type: "object",
                              description: "Quiz for this assignment",
                              required: ["title", "questions"],
                              properties: {
                                title: {
                                  type: "string",
                                  description: "Quiz title (REQUIRED)"
                                },
                                questions: {
                                  type: "array",
                                  description: "Quiz questions (min 1 required)",
                                  items: {
                                    type: "object",
                                    required: ["question", "answer_options", "correct_answer_index"],
                                    properties: {
                                      question: {
                                        type: "string",
                                        description: "Question text"
                                      },
                                      description: {
                                        type: "string",
                                        description: "Optional context"
                                      },
                                      answer_options: {
                                        type: "array",
                                        description: "Answer options",
                                        items: {
                                          type: "object",
                                          required: ["value"],
                                          properties: {
                                            value: {
                                              type: "string",
                                              description: "Answer text"
                                            },
                                            hint: {
                                              type: "string",
                                              description: "Hint shown after answering (optional)"
                                            }
                                          },
                                          additionalProperties: false
                                        }
                                      },
                                      correct_answer_index: {
                                        type: "number",
                                        description: "0-based index of correct answer"
                                      }
                                    },
                                    additionalProperties: false
                                  }
                                }
                              },
                              additionalProperties: false
                            },
                            milestone: {
                              type: "boolean",
                              description: "Whether this is a milestone assignment"
                            },
                            milestone_number: {
                              type: "number",
                              description: "Milestone number (required if milestone is true)"
                            },
                            completion_instructions: {
                              type: "string",
                              description: "Instructions for completion (optional)"
                            },
                            discussion: {
                              type: "boolean",
                              description: "Enable peer discussion (optional)"
                            },
                            allow_anonymous: {
                              type: "boolean",
                              description: "Allow anonymous submissions (optional)"
                            }
                          },
                          additionalProperties: false
                        },
                        visibility: {
                          type: "string",
                          enum: ["live", "draft", "archived"],
                          description: "Lesson visibility"
                        },
                        resubmittable: {
                          type: "boolean",
                          description: "Whether students can resubmit after rejection"
                        },
                        call_to_action: {
                          type: "string",
                          description: "Custom text for submission button (max 20 chars)"
                        }
                      },
                      additionalProperties: false
                    }
                  }
                },
                additionalProperties: false
              }
            }
          },
          additionalProperties: false
        }
      }
    },
    additionalProperties: false
  }
};
