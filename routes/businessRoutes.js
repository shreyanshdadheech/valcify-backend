const express = require('express');
const { registerBusiness } = require('../controllers/businessController');
const authMiddleware = require('../middleware/authMiddleware'); // JWT-based authentication middleware

const router = express.Router();

// Route to register a business
router.post(
  '/user/business',
  authMiddleware,  // Authentication middleware
  registerBusiness    // Controller function to handle registration
);

module.exports = router;