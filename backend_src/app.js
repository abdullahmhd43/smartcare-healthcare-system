require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { xss } = require('express-xss-sanitizer');
const path = require('path');
const logger = require('./utils/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorMiddleware');

const app = express();

// =====================================================
// SECURITY MIDDLEWARE
// =====================================================

// Helmet - sets secure HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS
app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// =====================================================
// BODY PARSING
// =====================================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// XSS protection
app.use(xss());

// =====================================================
// REQUEST LOGGING
// =====================================================
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.originalUrl} - ${req.ip}`);
  next();
});

// =====================================================
// STATIC FILES (uploads)
// =====================================================
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// =====================================================
// HEALTH CHECK
// =====================================================
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Healthcare API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// =====================================================
// ROUTES
// =====================================================
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api', require('./routes/apiRoutes'));

// =====================================================
// ERROR HANDLING
// =====================================================
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;