import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Validate course with Ruby without saving to database (dry-run)
 * Returns validation errors if any
 */
export async function validateCourseWithRuby(
  courseData: any
): Promise<{ success: boolean; errors: string[] }> {
  let client: Client | null = null;
  
  try {
    logger.info('Running dry-run validation (no database changes)...');
    
    // Add dry_run flag to course data
    const dryRunData = {
      ...courseData,
      _dry_run: true  // Special flag for Ruby script
    };
    
    const mcpServerPath = path.resolve(__dirname, '../../../..', config.mcpServer.path);
    logger.info(`MCP server path: ${mcpServerPath}`);
    
    const nodePath = process.execPath || '/usr/bin/node';
    
    // Check if paths exist
    if (!existsSync(mcpServerPath)) {
      throw new Error(`MCP server directory not found: ${mcpServerPath}`);
    }
    if (!existsSync(path.join(mcpServerPath, 'build/index.js'))) {
      throw new Error(`MCP server build/index.js not found in: ${mcpServerPath}`);
    }
    
    // Create MCP client
    client = new Client(
      {
        name: 'pupilfirst-chat-backend',
        version: '1.0.0',
      },
      {
        capabilities: {},
      }
    );

    // Create stdio transport
    const transport = new StdioClientTransport({
      command: nodePath,
      args: ['build/index.js'],
      env: {
        ...process.env,
        PUPILFIRST_URL: config.pupilfirst.url,
        // Don't skip validation in dry-run mode - we want real validation
      },
      cwd: mcpServerPath,
    });

    // Connect to MCP server
    logger.info('Connecting to MCP server for dry-run validation...');
    await client.connect(transport);

    // Call the create_course_content tool with dry_run flag
    const result = await client.callTool({
      name: 'create_course_content',
      arguments: dryRunData,
    });

    // Close the connection
    await client.close();
    
    // Parse the result
    if (result.content && Array.isArray(result.content) && result.content.length > 0) {
      const textContent = result.content[0];
      
      if (textContent.type === 'text') {
        const fullText = textContent.text;
        
        try {
          const parsed = JSON.parse(fullText);
          
          // Check if validation failed
          if (parsed.success === false && parsed.validation_errors) {
            logger.info(`Dry-run validation failed with ${parsed.validation_errors.length} errors`);
            return {
              success: false,
              errors: parsed.validation_errors
            };
          }
          
          // Check if this was a successful dry-run
          if (parsed.dry_run === true && parsed.success === true) {
            logger.info('Dry-run validation passed!');
            return { success: true, errors: [] };
          }
          
          // Unexpected success format
          logger.warn('Unexpected dry-run response format, assuming success');
          return { success: true, errors: [] };
        } catch (e: any) {
          logger.error('Failed to parse dry-run response:', e);
          throw new Error(`Invalid dry-run response: ${fullText.substring(0, 200)}`);
        }
      }
    }
    
    logger.warn('Unexpected result format from dry-run validation');
    return { success: true, errors: [] };
  } catch (error: any) {
    logger.error('Error in dry-run validation:', error);
    
    // Try to close client if it exists
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        logger.error('Error closing MCP client:', closeError);
      }
    }
    
    // If error message contains validation errors, extract them
    if (error.message && error.message.includes('validation failed')) {
      const match = error.message.match(/Errors: (.+)/);
      if (match) {
        const errors = match[1].split(', ');
        return { success: false, errors };
      }
    }
    
    throw error;
  }
}

/**
 * Call MCP server to create course in Pupilfirst
 */
export async function createCourseInPupilfirst(courseData: any): Promise<any> {
  let client: Client | null = null;
  
  try {
    logger.info('Calling MCP server to create course in Pupilfirst');
    
    const mcpServerPath = path.resolve(__dirname, '../../../..', config.mcpServer.path);
    logger.info(`Resolved MCP server path: ${mcpServerPath}`);
    
    // Get node path from environment or use default
    const nodePath = process.execPath || '/usr/bin/node';
    logger.info(`Using node path: ${nodePath}`);
    
    // Check if paths exist
    if (!existsSync(mcpServerPath)) {
      throw new Error(`MCP server directory not found: ${mcpServerPath}`);
    }
    if (!existsSync(path.join(mcpServerPath, 'build/index.js'))) {
      throw new Error(`MCP server build/index.js not found in: ${mcpServerPath}`);
    }
    
    // Create MCP client
    client = new Client(
      {
        name: 'pupilfirst-chat-backend',
        version: '1.0.0',
      },
      {
        capabilities: {},
      }
    );

    // Create stdio transport
    const transport = new StdioClientTransport({
      command: nodePath,
      args: ['build/index.js'],
      env: {
        ...process.env,
        PUPILFIRST_URL: config.pupilfirst.url,
        // Production mode - full validation enabled
      },
      cwd: mcpServerPath,
    });

    // Connect to MCP server
    logger.info('Connecting to MCP server...');
    await client.connect(transport);
    logger.info('Connected to MCP server successfully');

    // Call the create_course_content tool
    logger.info('Calling create_course_content tool...');
    const result = await client.callTool({
      name: 'create_course_content',
      arguments: courseData,
    });

    logger.info('MCP tool call completed');
    logger.info(`Result type: ${typeof result}`);
    logger.info(`Result content length: ${(result.content as any[])?.length || 0}`);
    
    // Close the connection
    await client.close();
    
    // Parse the result
    if (result.content && Array.isArray(result.content) && result.content.length > 0) {
      const textContent = result.content[0];
      logger.info(`Content type: ${textContent.type}`);
      
      if (textContent.type === 'text') {
        const fullText = textContent.text;
        logger.info(`Full response: ${fullText}`);
        
        try {
          const parsed = JSON.parse(fullText);
          
          // Check if there were validation errors
          if (parsed.success === false) {
            logger.error('MCP server validation failed');
            logger.error(`Error: ${parsed.error}`);
            if (parsed.validation_errors && Array.isArray(parsed.validation_errors)) {
              logger.error('Validation errors:');
              parsed.validation_errors.forEach((err: string) => logger.error(`  - ${err}`));
              throw new Error(`Course validation failed: ${parsed.error}. Errors: ${parsed.validation_errors.join(', ')}`);
            } else {
              throw new Error(`Course validation failed: ${parsed.error}`);
            }
          }
          
          logger.info('Course created successfully in Pupilfirst');
          return parsed;
        } catch (e: any) {
          if (e.message.includes('validation failed')) {
            throw e;
          }
          logger.info('Response is not JSON, returning as message');
          return { success: true, message: fullText };
        }
      }
    }
    
    logger.warn('Unexpected result format from MCP server');
    return { success: true, result };
  } catch (error: any) {
    logger.error('Error calling MCP server:', error);
    
    // Try to close client if it exists
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        logger.error('Error closing MCP client:', closeError);
      }
    }
    
    throw error;
  }
}

/**
 * Check if Pupilfirst is running
 */
export async function checkPupilfirstStatus(): Promise<boolean> {
  try {
    const response = await fetch(config.pupilfirst.url, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch (error) {
    logger.warn('Pupilfirst is not accessible');
    return false;
  }
}

/**
 * Manage an existing course via MCP manage_course_content tool
 * Supports: calendar events, lesson updates, module/level changes, 
 * student management, community management, coach enrollment, etc.
 */
export async function manageCourseViaMcp(payload: {
  course_name: string;
  action: string;
  params: Record<string, any>;
}): Promise<any> {
  let client: Client | null = null;

  try {
    logger.info(`Managing course "${payload.course_name}" — action: ${payload.action}`);

    const mcpServerPath = path.resolve(__dirname, '../../../..', config.mcpServer.path);
    const nodePath = process.execPath || '/usr/bin/node';

    if (!existsSync(mcpServerPath)) {
      throw new Error(`MCP server directory not found: ${mcpServerPath}`);
    }
    if (!existsSync(path.join(mcpServerPath, 'build/index.js'))) {
      throw new Error(`MCP server build/index.js not found in: ${mcpServerPath}`);
    }

    client = new Client(
      { name: 'pupilfirst-chat-backend', version: '1.0.0' },
      { capabilities: {} }
    );

    const transport = new StdioClientTransport({
      command: nodePath,
      args: ['build/index.js'],
      env: { ...process.env, PUPILFIRST_URL: config.pupilfirst.url },
      cwd: mcpServerPath,
    });

    await client.connect(transport);
    logger.info('Connected to MCP server for management action');

    const toolName = payload.action === 'execute_rails_script' ? 'execute_rails_script' : 'manage_course_content';

    const result = await client.callTool({
      name: toolName,
      arguments: payload.action === 'execute_rails_script' ? { course_name: payload.course_name, ruby_script: payload.params.ruby_script } : payload,
    });

    await client.close();

    if (result.content && Array.isArray(result.content) && result.content.length > 0) {
      const textContent = result.content[0];
      if (textContent.type === 'text') {
        try {
          const parsed = JSON.parse(textContent.text);
          if (parsed.success === false) {
            throw new Error(parsed.error || 'Management action failed');
          }
          logger.info(`Management action "${payload.action}" completed successfully`);
          return parsed;
        } catch (e: any) {
          // If JSON parsing fails, we assume it's just raw text output and wrap it,
          // BUT if we explicitly threw an error above (meaning success === false), we MUST rethrow it.
          if (e.message !== 'Unexpected token' && !e.message.includes('JSON')) {
            throw e;
          }
          return { success: true, message: textContent.text };
        }
      }
    }

    return { success: true };
  } catch (error: any) {
    logger.error('Error in management action:', error);
    if (client) {
      try { await client.close(); } catch (_) {}
    }
    throw error;
  }
}

