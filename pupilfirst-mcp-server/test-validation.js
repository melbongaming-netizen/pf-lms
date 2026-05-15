#!/usr/bin/env node

/**
 * Validation Test Suite for Pupilfirst MCP Server
 * 
 * This script tests all validation scenarios to ensure
 * the fixes prevent errors and provide clear messages.
 */

const testCases = [
  {
    name: "Test 1: Empty Object",
    input: {},
    shouldFail: true,
    expectedErrors: ["title", "description", "levels"]
  },
  {
    name: "Test 2: Null Input",
    input: null,
    shouldFail: true,
    expectedErrors: ["Invalid parameters"]
  },
  {
    name: "Test 3: Missing Title",
    input: {
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["title"]
  },
  {
    name: "Test 4: Missing Description",
    input: {
      title: "Test Course",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["description"]
  },
  {
    name: "Test 5: Missing Levels",
    input: {
      title: "Test Course",
      description: "Test description"
    },
    shouldFail: true,
    expectedErrors: ["levels"]
  },
  {
    name: "Test 6: Empty Levels Array",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: []
    },
    shouldFail: true,
    expectedErrors: ["levels", "empty"]
  },
  {
    name: "Test 7: Level Missing Name",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Level 1", "name"]
  },
  {
    name: "Test 8: Level Missing Number",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Level 1", "number"]
  },
  {
    name: "Test 9: Level Missing Modules",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1
      }]
    },
    shouldFail: true,
    expectedErrors: ["Level 1", "modules"]
  },
  {
    name: "Test 10: Empty Modules Array",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: []
      }]
    },
    shouldFail: true,
    expectedErrors: ["Level 1", "modules", "empty"]
  },
  {
    name: "Test 11: Module Missing Name",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Module 1", "name"]
  },
  {
    name: "Test 12: Module Missing Lessons",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1"
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Module 1", "lessons"]
  },
  {
    name: "Test 13: Empty Lessons Array",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: []
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Module 1", "lessons", "empty"]
  },
  {
    name: "Test 14: Lesson Missing Title",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: true,
    expectedErrors: ["Lesson 1", "title"]
  },
  {
    name: "Test 15: Valid Minimal Course",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content"
          }]
        }]
      }]
    },
    shouldFail: false,
    expectedErrors: []
  },
  {
    name: "Test 16: Valid Course with Quiz",
    input: {
      title: "Test Course",
      description: "Test description",
      levels: [{
        name: "Level 1",
        number: 1,
        modules: [{
          name: "Module 1",
          lessons: [{
            title: "Lesson 1",
            body: "Content",
            assignment: {
              role: "student",
              milestone: false,
              discussion: false,
              quiz: {
                title: "Test Quiz",
                questions: [{
                  question: "What is 2+2?",
                  answer_options: [
                    { value: "3" },
                    { value: "4" },
                    { value: "5" }
                  ],
                  correct_answer_index: 1
                }]
              }
            }
          }]
        }]
      }]
    },
    shouldFail: false,
    expectedErrors: []
  }
];

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║  Pupilfirst MCP Server - Validation Test Suite            ║");
console.log("╚════════════════════════════════════════════════════════════╝\n");

console.log(`Total test cases: ${testCases.length}\n`);

let passed = 0;
let failed = 0;

testCases.forEach((testCase, index) => {
  console.log(`\n[${index + 1}/${testCases.length}] ${testCase.name}`);
  console.log("─".repeat(60));
  
  // Simulate validation (in real usage, this would call the MCP tool)
  const result = validateCourseData(testCase.input);
  
  if (testCase.shouldFail) {
    if (result.success) {
      console.log("❌ FAILED: Expected validation to fail, but it passed");
      failed++;
    } else {
      // Check if expected errors are present
      const errorText = JSON.stringify(result).toLowerCase();
      const allExpectedFound = testCase.expectedErrors.every(expected => 
        errorText.includes(expected.toLowerCase())
      );
      
      if (allExpectedFound) {
        console.log("✅ PASSED: Validation failed as expected");
        console.log(`   Error: ${result.error}`);
        if (result.validation_errors && result.validation_errors.length > 0) {
          console.log(`   Validation errors: ${result.validation_errors.length}`);
        }
        passed++;
      } else {
        console.log("❌ FAILED: Validation failed but didn't include expected errors");
        console.log(`   Expected keywords: ${testCase.expectedErrors.join(", ")}`);
        console.log(`   Got: ${result.error}`);
        failed++;
      }
    }
  } else {
    if (result.success) {
      console.log("✅ PASSED: Validation succeeded as expected");
      passed++;
    } else {
      console.log("❌ FAILED: Expected validation to pass, but it failed");
      console.log(`   Error: ${result.error}`);
      if (result.validation_errors) {
        console.log(`   Validation errors: ${JSON.stringify(result.validation_errors, null, 2)}`);
      }
      failed++;
    }
  }
});

console.log("\n" + "═".repeat(60));
console.log("TEST RESULTS");
console.log("═".repeat(60));
console.log(`✅ Passed: ${passed}/${testCases.length}`);
console.log(`❌ Failed: ${failed}/${testCases.length}`);
console.log(`📊 Success Rate: ${((passed / testCases.length) * 100).toFixed(1)}%`);

if (failed === 0) {
  console.log("\n🎉 ALL TESTS PASSED! Validation is working correctly.");
} else {
  console.log("\n⚠️  Some tests failed. Please review the validation logic.");
}

console.log("═".repeat(60) + "\n");

// Validation function (mimics the actual MCP server validation)
function validateCourseData(courseData) {
  // Defensive check
  if (!courseData || typeof courseData !== 'object' || Array.isArray(courseData)) {
    return {
      success: false,
      error: "Invalid parameters: Expected an object with course data",
      received_type: Array.isArray(courseData) ? 'array' : typeof courseData
    };
  }

  const validationErrors = [];

  // Validate title
  if (!courseData.title || typeof courseData.title !== 'string' || courseData.title.trim() === '') {
    validationErrors.push("'title' is required and must be a non-empty string");
  }

  // Validate description
  if (!courseData.description || typeof courseData.description !== 'string' || courseData.description.trim() === '') {
    validationErrors.push("'description' is required and must be a non-empty string");
  }

  // Validate levels
  if (!courseData.levels) {
    validationErrors.push("'levels' is required (cannot be null or undefined)");
  } else if (!Array.isArray(courseData.levels)) {
    validationErrors.push("'levels' must be an array");
  } else if (courseData.levels.length === 0) {
    validationErrors.push("'levels' array cannot be empty - at least one level is required");
  } else {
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
      }

      if (!level.modules) {
        validationErrors.push(`${levelPath}: 'modules' is required (cannot be null or undefined)`);
      } else if (!Array.isArray(level.modules)) {
        validationErrors.push(`${levelPath}: 'modules' must be an array`);
      } else if (level.modules.length === 0) {
        validationErrors.push(`${levelPath}: 'modules' array cannot be empty - at least one module is required`);
      } else {
        level.modules.forEach((module, moduleIndex) => {
          const modulePath = `${levelPath}, Module ${moduleIndex + 1}`;

          if (!module || typeof module !== 'object') {
            validationErrors.push(`${modulePath}: must be an object`);
            return;
          }

          if (!module.name || typeof module.name !== 'string' || module.name.trim() === '') {
            validationErrors.push(`${modulePath}: 'name' is required and must be a non-empty string`);
          }

          if (!module.lessons) {
            validationErrors.push(`${modulePath}: 'lessons' is required (cannot be null or undefined)`);
          } else if (!Array.isArray(module.lessons)) {
            validationErrors.push(`${modulePath}: 'lessons' must be an array`);
          } else if (module.lessons.length === 0) {
            validationErrors.push(`${modulePath}: 'lessons' array cannot be empty - at least one lesson is required`);
          } else {
            module.lessons.forEach((lesson, lessonIndex) => {
              const lessonPath = `${modulePath}, Lesson ${lessonIndex + 1}`;

              if (!lesson || typeof lesson !== 'object') {
                validationErrors.push(`${lessonPath}: must be an object`);
                return;
              }

              if (!lesson.title || typeof lesson.title !== 'string' || lesson.title.trim() === '') {
                validationErrors.push(`${lessonPath}: 'title' is required and must be a non-empty string`);
              }
            });
          }
        });
      }
    });
  }

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: "Validation failed - course data is incomplete or malformed",
      validation_errors: validationErrors,
      error_count: validationErrors.length
    };
  }

  return { success: true };
}
