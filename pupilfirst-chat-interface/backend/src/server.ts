import express from 'express';
import cors from 'cors';
import compression from 'compression';
import { config, validateConfig } from './config/index.js';
import { logger } from './utils/logger.js';
import {
  securityHeaders,
  validateRequest,
  errorHandler,
  notFoundHandler,
} from './middleware/security.js';
import courseRoutes from './routes/course.routes.js';

// Validate configuration
try {
  validateConfig();
  logger.info('Configuration validated successfully');
} catch (error: any) {
  logger.error('Configuration validation failed:', error);
  process.exit(1);
}

// Create Express app
const app = express();

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(securityHeaders);
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Compression middleware
app.use(compression());

// Request validation
app.use(validateRequest);

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Routes
app.use('/api/courses', courseRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Pupilfirst AI Course Creator API',
    version: '1.0.0',
    endpoints: {
      health: '/api/courses/health',
      createCourse: 'POST /api/courses/create',
    },
  });
});

// Error handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const server = app.listen(config.port, () => {
  logger.info(`🚀 Server running on port ${config.port}`);
  logger.info(`📚 Environment: ${config.nodeEnv}`);
  logger.info(`🔗 CORS origin: ${config.cors.origin}`);
  logger.info(`🎓 Pupilfirst URL: ${config.pupilfirst.url}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  server.closeAllConnections && server.closeAllConnections();
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  server.closeAllConnections && server.closeAllConnections();
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

// Unhandled rejection handler
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export default app;
