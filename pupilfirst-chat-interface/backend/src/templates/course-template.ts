/**
 * Course Template
 * This template guarantees correct structure every time
 * AI only fills in the content, not the structure
 * 
 * MANDATORY: Every assignment has:
 *   - A submission checklist (longText + link)
 *   - Evaluation criteria linked for grading
 *   - Peer discussion enabled
 *   - Quiz questions
 *   - Milestone status
 * 
 * MANDATORY: Community discussion is created and linked to the course
 */

export function createCourseTemplate(topic: string, aiContent: any) {
  return {
    title: aiContent.title || `${topic} Course`,
    description: aiContent.description || `Learn ${topic} from basics to advanced`,
    about: aiContent.about || `A comprehensive course on ${topic}`,
    thumbnail_prompt: aiContent.thumbnail_prompt || `Professional course thumbnail for ${topic}`,
    
    highlights: [
      {
        icon: "academic-cap",
        title: aiContent.highlights?.[0]?.title || "Comprehensive Learning",
        description: aiContent.highlights?.[0]?.description || "Master all concepts"
      },
      {
        icon: "badge-check",
        title: aiContent.highlights?.[1]?.title || "Practical Projects",
        description: aiContent.highlights?.[1]?.description || "Build real-world projects"
      },
      {
        icon: "chart-bar",
        title: aiContent.highlights?.[2]?.title || "Track Progress",
        description: aiContent.highlights?.[2]?.description || "Monitor your learning"
      }
    ],
    
    evaluation_criteria: [
      {
        name: "Quality",
        max_grade: 2,
        grade_labels: [
          { grade: 1, label: "Needs Improvement" },
          { grade: 2, label: "Meets Expectations" }
        ]
      },
      {
        name: "Completeness",
        max_grade: 2,
        grade_labels: [
          { grade: 1, label: "Incomplete" },
          { grade: 2, label: "Complete" }
        ]
      },
      {
        name: "Accuracy",
        max_grade: 2,
        grade_labels: [
          { grade: 1, label: "Some Errors" },
          { grade: 2, label: "Accurate" }
        ]
      },
      {
        name: "Presentation",
        max_grade: 2,
        grade_labels: [
          { grade: 1, label: "Basic" },
          { grade: 2, label: "Professional" }
        ]
      }
    ],
    
    // MANDATORY: Create community for peer discussion on every lesson
    create_community: true,
    community_name: `${topic} Community`,
    cohort: {
      name: "Main Cohort 2026",
      description: "Primary learning cohort"
    },
    enroll_admin_as_coach: true,
    enable_leaderboard: false,
    featured: true,
    public_signup: false,
    public_preview: false,
    progression_behavior: "limited",
    progression_limit: 0,
    
    // GUARANTEED STRUCTURE: 3 levels, 2 modules each, 2 lessons each = 12 lessons
    // Every module's 2nd lesson has a graded assignment with discussion enabled
    levels: [
      // ══════════════════════════════════════════════════
      // LEVEL 1: Beginner
      // ══════════════════════════════════════════════════
      {
        number: 1,
        name: aiContent.levels?.[0]?.name || "Beginner Level",
        modules: [
          // ── LEVEL 1, MODULE 1 ─────────────────────────
          {
            name: aiContent.levels?.[0]?.modules?.[0]?.name || "Introduction",
            description: aiContent.levels?.[0]?.modules?.[0]?.description || "Getting started",
            lessons: [
              // LESSON 1 (Mark as read — no assignment)
              {
                title: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[0]?.title || "Welcome",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[0]?.content || "Welcome to the course. This lesson introduces you to the basics."
                  },
                  {
                    block_type: "image",
                    image_prompt: `Introduction to ${topic}`,
                    caption: "Course Introduction",
                    filename: "intro-1.png"
                  }
                ]
              },
              // LESSON 2 (Assignment + Quiz + Discussion)
              {
                title: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[1]?.title || "First Steps",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[1]?.content || "Learn the fundamental concepts."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} fundamentals`,
                    caption: "Fundamentals",
                    filename: "lesson-1-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 1,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness"],
                  completion_instructions: `Complete the quiz and submit your understanding of the introductory concepts of ${topic}. Share your thoughts in the discussion section.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Explain the key introductory concepts of ${topic} in your own words. What did you find most interesting and why?`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Share a resource (article, video, or documentation) related to this topic that you found helpful.",
                      optional: true
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[1]?.quiz_title || `${topic} Basics Quiz`,
                    questions: aiContent.levels?.[0]?.modules?.[0]?.lessons?.[1]?.questions || [
                      {
                        question: `What is the primary purpose of ${topic}?`,
                        answer_options: [
                          { value: "To automate repetitive tasks" },
                          { value: "To understand core principles" },
                          { value: "To build practical skills" }
                        ],
                        correct_answer_index: 1
                      }
                    ]
                  }
                }
              }
            ]
          },
          // ── LEVEL 1, MODULE 2 ─────────────────────────
          {
            name: aiContent.levels?.[0]?.modules?.[1]?.name || "Core Concepts",
            description: aiContent.levels?.[0]?.modules?.[1]?.description || "Essential knowledge",
            lessons: [
              {
                title: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[0]?.title || "Key Principles",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[0]?.content || "Understanding key principles."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} principles`,
                    caption: "Key Principles",
                    filename: "lesson-2-1.png"
                  }
                ]
              },
              {
                title: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[1]?.title || "Practice",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[1]?.content || "Practice what you learned."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} practice`,
                    caption: "Practice",
                    filename: "lesson-2-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 2,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness", "Accuracy"],
                  completion_instructions: `Demonstrate your understanding of the core concepts by completing the quiz and writing a detailed response. Engage with your peers in the discussion.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Describe the core concepts you learned in this module. How do they relate to each other?`,
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `Provide a practical example of how you would apply these core concepts in a real scenario.`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Share a link to any additional resource or project that demonstrates these concepts.",
                      optional: true
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[1]?.quiz_title || `Core Concepts Quiz`,
                    questions: aiContent.levels?.[0]?.modules?.[1]?.lessons?.[1]?.questions || [
                      {
                        question: `Which of the following best describes a core concept in ${topic}?`,
                        answer_options: [
                          { value: "A theoretical framework" },
                          { value: "A practical methodology" },
                          { value: "Both theoretical and practical elements" }
                        ],
                        correct_answer_index: 2
                      }
                    ]
                  }
                }
              }
            ]
          }
        ]
      },
      // ══════════════════════════════════════════════════
      // LEVEL 2: Intermediate
      // ══════════════════════════════════════════════════
      {
        number: 2,
        name: aiContent.levels?.[1]?.name || "Intermediate Level",
        modules: [
          // ── LEVEL 2, MODULE 1 ─────────────────────────
          {
            name: aiContent.levels?.[1]?.modules?.[0]?.name || "Advanced Topics",
            description: aiContent.levels?.[1]?.modules?.[0]?.description || "Deeper understanding",
            lessons: [
              {
                title: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[0]?.title || "Advanced Concepts",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[0]?.content || "Exploring advanced concepts."
                  },
                  {
                    block_type: "image",
                    image_prompt: `Advanced ${topic}`,
                    caption: "Advanced Concepts",
                    filename: "lesson-3-1.png"
                  }
                ]
              },
              {
                title: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[1]?.title || "Application",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[1]?.content || "Apply advanced concepts."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} application`,
                    caption: "Application",
                    filename: "lesson-3-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 3,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness", "Accuracy"],
                  completion_instructions: `Apply the advanced concepts you've learned by completing the tasks below. Share your approach in the discussion.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Explain how the advanced concepts build upon the fundamentals you learned in Level 1.`,
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `Describe a scenario where you would apply these advanced concepts. What challenges might you face?`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Provide a link to a project, code repository, or document that demonstrates your application of these concepts.",
                      optional: false
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[1]?.quiz_title || `Advanced Topics Quiz`,
                    questions: aiContent.levels?.[1]?.modules?.[0]?.lessons?.[1]?.questions || [
                      {
                        question: `How do advanced concepts in ${topic} differ from the basics?`,
                        answer_options: [
                          { value: "They are completely unrelated" },
                          { value: "They build upon and extend the fundamentals" },
                          { value: "They replace the fundamentals entirely" }
                        ],
                        correct_answer_index: 1
                      }
                    ]
                  }
                }
              }
            ]
          },
          // ── LEVEL 2, MODULE 2 ─────────────────────────
          {
            name: aiContent.levels?.[1]?.modules?.[1]?.name || "Real-World Examples",
            description: aiContent.levels?.[1]?.modules?.[1]?.description || "Practical applications",
            lessons: [
              {
                title: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[0]?.title || "Case Studies",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[0]?.content || "Real-world case studies."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} case studies`,
                    caption: "Case Studies",
                    filename: "lesson-4-1.png"
                  }
                ]
              },
              {
                title: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[1]?.title || "Projects",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[1]?.content || "Build real projects."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} projects`,
                    caption: "Projects",
                    filename: "lesson-4-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 4,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness", "Accuracy", "Presentation"],
                  completion_instructions: `Analyze the case studies and build a mini-project. Submit your work and discuss your approach with peers.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Analyze one of the case studies presented in this module. What were the key takeaways?`,
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `Describe your mini-project: what did you build, and what technologies or methods did you use?`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Submit the link to your project (GitHub repo, live demo, or document).",
                      optional: false
                    },
                    {
                      kind: "files",
                      title: "Upload screenshots or files demonstrating your project output.",
                      optional: true
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[1]?.quiz_title || `Real-World Quiz`,
                    questions: aiContent.levels?.[1]?.modules?.[1]?.lessons?.[1]?.questions || [
                      {
                        question: `What is the most important lesson from the case studies?`,
                        answer_options: [
                          { value: "Theory is more important than practice" },
                          { value: "Real-world applications often require adapting concepts" },
                          { value: "Case studies are not relevant" }
                        ],
                        correct_answer_index: 1
                      }
                    ]
                  }
                }
              }
            ]
          }
        ]
      },
      // ══════════════════════════════════════════════════
      // LEVEL 3: Advanced
      // ══════════════════════════════════════════════════
      {
        number: 3,
        name: aiContent.levels?.[2]?.name || "Advanced Level",
        modules: [
          // ── LEVEL 3, MODULE 1 ─────────────────────────
          {
            name: aiContent.levels?.[2]?.modules?.[0]?.name || "Expert Techniques",
            description: aiContent.levels?.[2]?.modules?.[0]?.description || "Master level skills",
            lessons: [
              {
                title: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[0]?.title || "Expert Methods",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[0]?.content || "Expert-level methods."
                  },
                  {
                    block_type: "image",
                    image_prompt: `Expert ${topic}`,
                    caption: "Expert Methods",
                    filename: "lesson-5-1.png"
                  }
                ]
              },
              {
                title: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[1]?.title || "Mastery",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[1]?.content || "Achieve mastery."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} mastery`,
                    caption: "Mastery",
                    filename: "lesson-5-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 5,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness", "Accuracy", "Presentation"],
                  completion_instructions: `Demonstrate your mastery of expert-level techniques. Submit a detailed analysis and engage in peer review through the discussion.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Explain the expert techniques you've mastered. How do they differ from intermediate-level approaches?`,
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `Design a solution to a complex problem using these expert techniques. Describe your approach step by step.`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Submit a link to your implementation or detailed write-up.",
                      optional: false
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[1]?.quiz_title || `Expert Techniques Quiz`,
                    questions: aiContent.levels?.[2]?.modules?.[0]?.lessons?.[1]?.questions || [
                      {
                        question: `What distinguishes an expert-level approach from a beginner approach in ${topic}?`,
                        answer_options: [
                          { value: "Using more complex tools" },
                          { value: "Deeper understanding and nuanced application of concepts" },
                          { value: "Working faster" }
                        ],
                        correct_answer_index: 1
                      }
                    ]
                  }
                }
              }
            ]
          },
          // ── LEVEL 3, MODULE 2 ─────────────────────────
          {
            name: aiContent.levels?.[2]?.modules?.[1]?.name || "Final Project",
            description: aiContent.levels?.[2]?.modules?.[1]?.description || "Capstone project",
            lessons: [
              {
                title: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[0]?.title || "Project Planning",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[0]?.content || "Plan your final project."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} project planning`,
                    caption: "Project Planning",
                    filename: "lesson-6-1.png"
                  }
                ]
              },
              {
                title: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[1]?.title || "Project Completion",
                content_blocks: [
                  {
                    block_type: "markdown",
                    content: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[1]?.content || "Complete your final project."
                  },
                  {
                    block_type: "image",
                    image_prompt: `${topic} final project`,
                    caption: "Final Project",
                    filename: "lesson-6-2.png"
                  }
                ],
                assignment: {
                  role: "student",
                  milestone: true,
                  milestone_number: 6,
                  discussion: true,
                  evaluation_criteria_names: ["Quality", "Completeness", "Accuracy", "Presentation"],
                  completion_instructions: `This is your capstone project. Submit your final work, including all deliverables. Discuss your journey and findings with the community.`,
                  checklist: [
                    {
                      kind: "longText",
                      title: `Provide a comprehensive summary of your capstone project. What problem did you solve and what was your approach?`,
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `What were the biggest challenges you faced during this project? How did you overcome them?`,
                      optional: false
                    },
                    {
                      kind: "link",
                      title: "Submit the final link to your completed project (GitHub repo, live deployment, or portfolio).",
                      optional: false
                    },
                    {
                      kind: "files",
                      title: "Upload your project deliverables (presentation slides, documentation, screenshots, etc.).",
                      optional: false
                    },
                    {
                      kind: "longText",
                      title: `Reflect on your learning journey throughout this entire course. What are 3 key takeaways?`,
                      optional: true
                    }
                  ],
                  quiz: {
                    title: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[1]?.quiz_title || `Final Assessment`,
                    questions: aiContent.levels?.[2]?.modules?.[1]?.lessons?.[1]?.questions || [
                      {
                        question: `What is the most important aspect of completing a capstone project in ${topic}?`,
                        answer_options: [
                          { value: "Speed of completion" },
                          { value: "Demonstrating comprehensive understanding through practical application" },
                          { value: "Using the most complex tools available" }
                        ],
                        correct_answer_index: 1
                      }
                    ]
                  }
                }
              }
            ]
          }
        ]
      }
    ]
  };
}
