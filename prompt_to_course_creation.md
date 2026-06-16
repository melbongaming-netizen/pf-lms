# Detailed Flow: Prompt to Course Creation

This document explains the detailed flow of how a user prompt leads to the creation of a course in the Pupilfirst system. Each step is broken down with references to the relevant files and the purpose of each stage.

---

## **1. User Prompt**

### **Description**:
The process begins when a user provides a prompt, such as:
> "Create a Python programming course."

### **Purpose**:
The prompt serves as the input for the system to determine the user's intent and generate the course structure.

### **Relevant File**:
- **[course.controller.ts](pupilfirst-master/pupilfirst-chat-interface/backend/src/controllers/course.controller.ts)**
  - Function: `chatWithCourse`
  - **Purpose**: Receives the user prompt via an HTTP request and logs the input.

---

## **2. Intent Classification**

### **Description**:
The system uses OpenAI's API to classify the intent of the prompt. For example, the intent could be "create" (to create a new course) or "manage" (to update an existing course).

### **Purpose**:
To determine the appropriate action based on the user's input.

### **Relevant File**:
- **[course.controller.ts](pupilfirst-master/pupilfirst-chat-interface/backend/src/controllers/course.controller.ts)**
  - Function: `chatWithCourse`
  - **Purpose**: Sends the prompt to OpenAI for intent classification.
- **[openai-simple.service.js](pupilfirst-master/pupilfirst-chat-interface/backend/src/services/openai-simple.service.js)**
  - **Purpose**: Handles communication with OpenAI.

---

## **3. Course Generation**

### **Description**:
Once the intent is classified as "create," the system generates a course structure based on the prompt. This includes levels, modules, lessons, and other components.

### **Purpose**:
To create a structured representation of the course content.

### **Relevant File**:
- **[course.controller.ts](pupilfirst-master/pupilfirst-chat-interface/backend/src/controllers/course.controller.ts)**
  - Function: `generateCourseWithValidation`
  - **Purpose**: Generates the course structure and validates it.
- **[course_generator.ts](pupilfirst-master/pupilfirst-mcp-server/src/course_generator.ts)**
  - **Purpose**: Implements the logic for generating the course structure.

---

## **4. Validation**

### **Description**:
The generated course undergoes two layers of validation:
1. **TypeScript Validation**: Ensures the structure, types, and required fields are correct.
2. **Ruby Validation**: Checks deep business logic, such as the number of levels, modules, and lessons.

### **Purpose**:
To ensure the course adheres to all requirements and is free of errors before saving to the database.

### **Relevant Files**:
- **[course_generator.ts](pupilfirst-master/pupilfirst-mcp-server/src/course_generator.ts)**
  - **Purpose**: Implements Ruby-level validation.
- **[index.ts](pupilfirst-master/pupilfirst-mcp-server/src/index.ts)**
  - **Purpose**: Implements TypeScript-level validation.

---

## **5. Database Creation**

### **Description**:
If all validations pass, the course is saved to the database. This includes creating levels, modules, lessons, and other associated data.

### **Purpose**:
To persist the course data so it can be accessed and managed by users.

### **Relevant File**:
- **[course_generator.ts](pupilfirst-master/pupilfirst-mcp-server/src/course_generator.ts)**
  - **Purpose**: Handles database operations for saving the course.

---

## **6. Feedback Loop (If Validation Fails)**

### **Description**:
If validation fails, the system provides detailed error messages to the user or retries with improved content based on the errors.

### **Purpose**:
To ensure the course meets all requirements and to improve the user experience by automating retries.

### **Relevant Files**:
- **[course.controller.ts](pupilfirst-master/pupilfirst-chat-interface/backend/src/controllers/course.controller.ts)**
  - Function: `generateCourseWithValidation`
  - **Purpose**: Handles retries and error messages.
- **[PRODUCTION_SOLUTION_IMPLEMENTED.md](Files/PRODUCTION_SOLUTION_IMPLEMENTED.md)**
  - **Purpose**: Documents the feedback loop implementation.

---

## **7. Validation Details**

### **How Validations Are Created**:
Validations are implemented in two layers:
1. **TypeScript Validation**:
   - Defined in the `index.ts` file of the MCP server.
   - Ensures that the input adheres to the schema, including required fields, data types, and structure.
   - Example Rules:
     - `title` and `description` must be non-empty strings.
     - `levels` must be an array with at least one level.

2. **Ruby Validation**:
   - Defined in the `course_generator.ts` file.
   - Implements deep business logic to ensure the course meets specific requirements.
   - Example Rules:
     - A course must have exactly 3 levels.
     - Each level must have 2 modules.
     - Each module must have 2 lessons, assignments, quizzes, and images.

### **Who Checks the Validations**:
- **TypeScript Validation**:
  - Checked during the initial processing of the course data in the MCP server.
  - Ensures that invalid data does not proceed to the Ruby layer.
- **Ruby Validation**:
  - Checked during the dry-run or final creation phase in the `course_generator.ts` file.
  - Ensures that the course adheres to all business rules before saving to the database.

### **When Validations Happen**:
1. **TypeScript Validation**:
   - Happens immediately after the course structure is generated by OpenAI.
   - Ensures that the data is well-formed before proceeding to the next step.
2. **Ruby Validation**:
   - Happens during the dry-run phase (if `_dry_run` is enabled).
   - Ensures that the course meets all business rules without touching the database.
   - Final validation occurs before saving the course to the database.

### **How the API Understands Validations**:
- The API uses a combination of schemas and validation functions to enforce rules:
  1. **Schema Definition**:
     - The input schema defines the required fields and their types.
     - Example: `title` (string), `levels` (array of objects).
  2. **Validation Functions**:
     - TypeScript functions validate the schema and structure.
     - Ruby functions validate the business logic.

### **How Validations Are Created**:
- **TypeScript Layer**:
  - Validation rules are written as functions that check the input data against the schema.
  - Example: `validateCourseInput` function in `index.ts`.
- **Ruby Layer**:
  - Validation rules are written as Ruby methods that check the course data.
  - Example: `validateCourseStructure` method in `course_generator.ts`.

### **Relevant Files**:
- **[index.ts](pupilfirst-master/pupilfirst-mcp-server/src/index.ts)**:
  - Implements TypeScript validation.
- **[course_generator.ts](pupilfirst-master/pupilfirst-mcp-server/src/course_generator.ts)**:
  - Implements Ruby validation.

### **Why Validations Are Needed**:
- To ensure data integrity and consistency.
- To prevent invalid data from being saved to the database.
- To provide clear error messages to the user.

---

## **Summary of the Flow**

1. **User Prompt**: Input from the user.
2. **Intent Classification**: Determines the action (create or manage).
3. **Course Generation**: Creates the course structure.
4. **Validation**: Ensures the course meets all requirements.
5. **Database Creation**: Saves the course to the database.
6. **Feedback Loop**: Handles validation errors and retries.

This flow ensures that courses are created with high-quality content and adhere to strict validation rules.