console.log of website give this "VM3791:1 
 POST https://api.valcify.com/api/payment/create-order 404 (Not Found)
VM3788:1 Failed to create order: 
AxiosError {message: 'Request failed with status code 404', name: 'AxiosError', code: 'ERR_BAD_REQUEST', config: {…}, request: XMLHttpRequest, …}
﻿

" this is my payment controller "const razorpay = require('razorpay');
const paymentModel = require('../models/paymentModel');
const subscriptionModel = require('../models/subscriptionModel');
const planModel = require('../models/planModel');
const userModel = require('../models/userModel');

const instance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.createOrder = async (req, res) => {
  const { planId } = req.body;
  const userId = req.user.userId;

  try {
    const plan = await planModel.getPlanById(planId);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const options = {
      amount: plan.price * 100, 
      currency: 'INR',
      receipt: `order_${userId}_${planId}`,
      payment_capture: 1, // Auto capture payment
    };

    const order = await instance.orders.create(options);

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyPayment = async (req, res) => {
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
  const userId = req.user.userId;

  try {
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
.update(body.toString())
.digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid signature sent!' });
    }

    const planId = razorpay_order_id.split('_')[2];
    const plan = await planModel.getPlanById(planId);
    if (!plan) throw new Error('Plan not found');

    // Record payment
    const paymentId = await paymentModel.createPayment(userId, planId, plan.price, razorpay_payment_id, 'Successful');

    // Create subscription
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setFullYear(startDate.getFullYear() + 1);
    await subscriptionModel.createSubscription(userId, planId, startDate, endDate);

    // Update user's plan
    await userModel.updatePlan(userId, plan.plan_name);

    res.json({ status: 'Payment successful', paymentId });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: 'Payment verification failed' });
  }
};" this is my subscriptionMode "const db = require('../config/dbConfig');

// Create a subscription
exports.createSubscription = async (userId, planId, startDate, endDate) => {
  try {
    const [result] = await db.query(
      'INSERT INTO subscriptions (user_id, plan_id, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
      [userId, planId, startDate, endDate, 'Active']
    );
    return result.insertId;
  } catch (error) {
    throw new Error('Error creating subscription: ' + error.message);
  }
};

// Get subscription by user ID
exports.getSubscriptionByUserId = async (userId) => {
  try {
    const [rows] = await db.query('SELECT * FROM subscriptions WHERE user_id = ? AND status = ?', [userId, 'Active']);
    return rows[0];
  } catch (error) {
    throw new Error('Error fetching subscription by user ID: ' + error.message);
  }
};
" this is my planModel "const db = require('../config/dbConfig');

// Get plan by ID
exports.getPlanById = async (planId) => {
  try {
    const [rows] = await db.query('SELECT * FROM plans WHERE plan_id = ?', [planId]);
    return rows[0];
  } catch (error) {
    throw new Error('Error fetching plan by ID: ' + error.message);
  }
};

// Get all plans
exports.getAllPlans = async () => {
  try {
    const [rows] = await db.query('SELECT * FROM plans');
    return rows;
  } catch (error) {
    throw new Error('Error fetching plans: ' + error.message);
  }
};
" this is my paymentModel "const db = require('../config/dbConfig');

// Record a payment
exports.createPayment = async (userId, planId, amount, transactionId, status) => {
  try {
    const [result] = await db.query(
      'INSERT INTO payments (user_id, plan_id, amount, transaction_id, status) VALUES (?, ?, ?, ?, ?)',
      [userId, planId, amount, transactionId, status]
    );
    return result.insertId;
  } catch (error) {
    throw new Error('Error recording payment: ' + error.message);
  }
};
" this is my userModel "// models/userModel.js
const db = require('../config/dbConfig');

// Get user by email
exports.getUserByEmail = async (email) => {
  try {
    // Use a query that retrieves user rows
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0]; // Return the first row if it exists
  } catch (error) {
    throw new Error('Error fetching user by email: ' + error.message);
  }
};

// Create a new user
exports.createUser = async (email, passwordHash, role) => {
  try {
    // Use a query to insert user and retrieve the insert ID
    const [result] = await db.query('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)', [email, passwordHash, role]);
    return result.insertId; // Return the insert ID
  } catch (error) {
    throw new Error('Error creating user: ' + error.message);
  }
};

// Get user by ID
exports.getUserById = async (userId) => {
    try {
        // Adjust 'id' to match your actual column name
        const [rows] = await db.query('SELECT * FROM users WHERE user_id = ?', [userId]);
        console.log('Rows fetched:', rows); // Debugging line
        return rows[0]; // Make sure this is returning the correct object
    } catch (error) {
        throw new Error('Error fetching user by ID: ' + error.message);
    }
};


// Update KYC status in the users table
exports.updateKycStatus = async (userId, status) => {
    await db.execute(
        `UPDATE users SET kyc_status = ? WHERE user_id = ?`,
        [status, userId]
    );
};


// Update user's plan
exports.updatePlan = async (userId, planName) => {
  try {
    await db.execute('UPDATE users SET plan_name = ? WHERE user_id = ?', [planName, userId]);
  } catch (error) {
    throw new Error('Error updating user plan: ' + error.message);
  }
};
" this is my userRoute "// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const { signup, getUserProfile,checkStatus } = require('../controllers/userController');
const validateSignup = require('../middleware/validateSignup');
const checkExistingUser = require('../middleware/checkExistingUser');
const hashPassword = require('../middleware/hashPassword');
const authMiddleware = require('../middleware/authMiddleware');


router.post(
  '/user/signup',

  validateSignup,      // Middleware to validate the input
  checkExistingUser,    // Middleware to check if the user already exists
      hashPassword,         // Middleware to hash the password

  signup // Finally, the controller to handle user creation
);

router.get('/user/profile', authMiddleware, getUserProfile);

router.get('/user/check-status',authMiddleware,checkStatus);


module.exports = router;"