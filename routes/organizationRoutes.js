const express = require('express');
const { registerOrganization } = require('../controllers/OrganizationController');
const authMiddleware = require('../middleware/authMiddleware'); // JWT-based authentication middleware

const router = express.Router();

// Route to register an organization
router.post(
  '/user/organization',
  authMiddleware,  // Authentication middleware
  registerOrganization    // Controller function to handle registration
);

module.exports = router;