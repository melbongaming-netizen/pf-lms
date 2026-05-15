import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // AI Provider Selection
  ai: {
    provider: process.env.AI_PROVIDER || 'azure', // 'groq', 'openai', or 'azure'
  },
  
  // OpenAI (for image generation with DALL-E 3)
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
  },
  
  // Azure OpenAI (for course structure generation)
  azure: {
    apiVersion: process.env.AZURE_CHAT_API_VERSION || '2025-01-01-preview',
    endpoint: process.env.AZURE_CHAT_ENDPOINT || '',
    deployment: process.env.AZURE_CHAT_DEPLOYMENT || 'gpt-4o',
    model: process.env.AZURE_CHAT_MODEL || 'gpt-4o',
    apiKey: process.env.AZURE_CHAT_KEY || '',
  },
  
  // Groq (for fast, cost-effective text generation)
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', // Fast and capable model
  },
  
  // MCP Server
  mcpServer: {
    path: process.env.MCP_SERVER_PATH || 'pupilfirst-mcp-server',
  },
  
  // Pupilfirst
  pupilfirst: {
    url: process.env.PUPILFIRST_URL || 'http://localhost:3000',
  },
  
  // Security
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3002',
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  
  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
} as const;

// Validation
export function validateConfig(): void {
  const errors: string[] = [];
  
  // Check AI provider configuration
  if (config.ai.provider === 'groq') {
    if (!config.groq.apiKey) {
      errors.push('GROQ_API_KEY is required when AI_PROVIDER=groq');
    }
  } else if (config.ai.provider === 'openai') {
    if (!config.openai.apiKey) {
      errors.push('OPENAI_API_KEY is required when AI_PROVIDER=openai');
    }
  } else if (config.ai.provider === 'azure') {
    if (!config.azure.apiKey) {
      errors.push('AZURE_CHAT_KEY is required when AI_PROVIDER=azure');
    }
    if (!config.azure.endpoint) {
      errors.push('AZURE_CHAT_ENDPOINT is required when AI_PROVIDER=azure');
    }
    if (!config.azure.deployment) {
      errors.push('AZURE_CHAT_DEPLOYMENT is required when AI_PROVIDER=azure');
    }
  } else {
    errors.push(`Invalid AI_PROVIDER: ${config.ai.provider}. Must be 'groq', 'openai', or 'azure'`);
  }
  
  // OpenAI is always needed for image generation (DALL-E 3)
  if (!config.openai.apiKey && (config.ai.provider === 'groq' || config.ai.provider === 'azure')) {
    console.warn('⚠️  OPENAI_API_KEY not set - image generation will use SVG placeholders');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}
