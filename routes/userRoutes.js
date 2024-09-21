// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const {verifyEmail, signup, getUserProfile,checkStatus,checkSubscription , changePassword, checkUserAssociation,updateInformation ,getUserDetails} = require('../controllers/userController');
const validateSignup = require('../middleware/validateSignup');
const checkExistingUser = require('../middleware/checkExistingUser');
const hashPassword = require('../middleware/hashPassword');
const authMiddleware = require('../middleware/authMiddleware');
const Joi = require('joi');
const { sendContactMessage } = require('../controllers/contactController');
const asyncWrapper = require('../utils/asyncWrapper');

const signupSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(50).required(),
  role: Joi.string().valid('tutor', 'business', 'organization').required()
});

router.post(
  '/user/signup',

  validateSignup,      // Middleware to validate the input
  checkExistingUser,    // Middleware to check if the user already exists
      hashPassword,         // Middleware to hash the password

  asyncWrapper(signup) // Finally, the controller to handle user creation
);
router.get('/user/verify-email', verifyEmail); // New route for email verification

router.get('/user/details', authMiddleware, getUserDetails);

router.get('/user/profile', authMiddleware, getUserProfile);

router.get('/user/check-status',authMiddleware,checkStatus);

router.get('/user/check-subscription',authMiddleware,checkSubscription);
router.post('/contact', sendContactMessage);


router.post('/user/change-password', authMiddleware, changePassword);

// New route for checking user association
router.get('/user/check-association', authMiddleware, checkUserAssociation);

// New route for updating user information
router.post('/user/update-information', authMiddleware, updateInformation);

router.post('/user/signup', async (req, res, next) => {
  try {
    const { error } = signupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    // Proceed with signup logic
  } catch (error) {
    next(error);
  }
});

module.exports = router;