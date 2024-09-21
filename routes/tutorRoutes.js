const express = require('express');
const { registerTutor } = require('../controllers/tutorController');
const authMiddleware = require('../middleware/authMiddleware'); // JWT-based authentication middleware

const router = express.Router();

// Route to register a tutor
router.post(
  '/user/tutor',
  authMiddleware,  // Authentication middleware
  registerTutor    // Controller function to handle registration
);

module.exports = router;