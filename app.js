const express = require('express');
const app = express();

// Your middleware and configurations
const helmet = require('helmet');
app.use(helmet());

const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Other middleware (compression, error handlers, etc.)

module.exports = app; // Export the app
