my initial userModel is this "// models/userModel.js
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
" userController "// controllers/userController.js
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

// Signup function
exports.signup = async (req, res) => {
    const { email, password, role } = req.body;

    try {
        // Check if user already exists
        const existingUser = await userModel.getUserByEmail(email);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Create a new user
        const userId = await userModel.createUser(email, password, role);

        // Generate JWT
        const token = jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

        // Send response with token and userId
        res.status(201).json({ token, userId, message: 'User created successfully' });
    } catch (error) {
        console.error('Error in signup:', error);
        res.status(500).json({ error: 'Server error' });
    }
};

// Get user profile function
exports.getUserProfile = async (req, res) => {
    try {
        const userId = req.user.userId; // Get userId from token
        console.log('UserID from token:', userId); // Debugging line

        const user = await userModel.getUserById(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
             userId: user.user_id, // Include user_id in the response
        });
    } catch (error) {
        console.error('Error in getUserProfile:', error);
        res.status(500).json({ error: 'Server error', details: error.message }); // Provide more details
    }
};

exports.checkStatus = async (req, res) => {
    const userId = req.user.userId; // Assuming user ID is added to request by auth middleware

    try {
        const user = await userModel.getUserById(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (user.kyc_status === 'Pending') {
            return res.json({ redirectTo: `/register/${user.role}` });
        } else if (user.kyc_status === 'Applied') {
            return res.json({ redirectTo: '/registrationsuccess' });
        } else if (user.kyc_status === 'Approved') {
            if (user.plan_name === 'Free') {
                return res.json({ redirectTo: '/pricing' });
            } else if (user.plan_name === 'Valcify' || user.plan_name === 'Valcify+') {
                return res.json({ redirectTo: '/dashboard' });
            }
        }
        res.status(400).json({ error: 'Invalid KYC status or plan' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
};" userRoute "// routes/userRoutes.js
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


module.exports = router;" PaymentModel.js -> "const db = require('../config/dbConfig');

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
" subscriptionModel.js "const db = require('../config/dbConfig');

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
"  planModel.js "const db = require('../config/dbConfig');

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
"  paymentsController.js "const razorpay = require('razorpay');
const paymentModel = require('../models/paymentModel');
const subscriptionModel = require('../models/subscriptionModel');
const planModel = require('../models/planModel');

// Initialize Razorpay instance
const instance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Create an order and return the order ID
exports.createOrder = async (req, res) => {
  const { planId } = req.body;
  const userId = req.user.userId; // Get userId from token

  try {
    // Fetch plan details
    const plan = await planModel.getPlanById(planId);

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Create Razorpay order
    const options = {
      amount: plan.price * 100, // Amount in paise
      currency: 'INR',
      receipt: `${userId}_${planId}`,
    };

    const order = await instance.orders.create(options);

    res.json({ orderId: order.id });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Verify and record payment
exports.verifyPayment = async (req, res) => {
  const { paymentId, orderId, signature } = req.body;
  const userId = req.user.userId; // Get userId from token

  try {
    const planId = orderId.split('_')[1]; // Extract planId from orderId
    const plan = await planModel.getPlanById(planId);

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Verify payment signature
    const generatedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (generatedSignature !== signature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    // Record payment
    await paymentModel.createPayment(userId, planId, plan.price, paymentId, 'Successful');

    // Create subscription
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setFullYear(startDate.getFullYear() + 1);

    await subscriptionModel.createSubscription(userId, planId, startDate, endDate);

    // Update user plan
    await userModel.updatePlan(userId, plan.plan_name);

    res.json({ message: 'Payment verified and subscription created' });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
" paymentRoutes.js "const express = require('express');
const router = express.Router();
const { createOrder, verifyPayment } = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/payment/create-order', authMiddleware, createOrder);
router.post('/payment/verify', authMiddleware, verifyPayment);

module.exports = router;
" the sql database "-- Users Table
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('tutor', 'organization', 'business', 'admin') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    kyc_status ENUM('Pending','Applied', 'Approved', 'Rejected') DEFAULT 'Pending',
    kyc_applied_date DATE
    plan_name ENUM('Free','Valcify', 'Valcify+') DEFAULT 'Free';

);

-- Tutors Table
CREATE TABLE tutors (
    tutor_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    address TEXT,
    website VARCHAR(255),
    registration_proof LONGBLOB,
    identity_proof LONGBLOB,
    educational_qualifications LONGBLOB,
    additional_documents LONGBLOB,
    bank_account_full_name VARCHAR(255),
    bank_account_number VARCHAR(20),
    bank_ifsc_code VARCHAR(11),
    plan VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Businesses Table
CREATE TABLE businesses (
    business_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    business_name VARCHAR(255) NOT NULL,
    registration_number VARCHAR(100),
    address TEXT,
    website VARCHAR(255),
    phone_number VARCHAR(15) NOT NULL,
    tax_id VARCHAR(50),
    business_type ENUM('proprietorship', 'partnership', 'llp', 'publicLimited'),
    registration_proof LONGBLOB,
    address_proof LONGBLOB,
    additional_documents LONGBLOB,
    plan VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Organizations Table
CREATE TABLE organizations (
    organization_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    organization_name VARCHAR(255) NOT NULL,
    registration_number VARCHAR(100),
    address TEXT,
    website VARCHAR(255),
    phone_number VARCHAR(15) NOT NULL,
    organization_type ENUM('nonProfit', 'NGO', 'corporate', 'other'),
    registration_proof LONGBLOB,
    address_proof LONGBLOB,
    additional_documents LONGBLOB,
    plan VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Certificates Table
CREATE TABLE certificates (
    certificate_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    certificate_number VARCHAR(100) NOT NULL UNIQUE,
    certificate_description TEXT NOT NULL,
    recipient_name VARCHAR(255) NOT NULL,
    issue_date DATE NOT NULL,
    issuer_name VARCHAR(255) NOT NULL,
    certificate_link VARCHAR(255),
    certificate_file LONGBLOB,
    template_title VARCHAR(255),
    template_description TEXT,
    template_font VARCHAR(50),
    template_text_color VARCHAR(7),
    certificate_unique_id VARCHAR(50) NOT NULL UNIQUE,
    status ENUM('Valid', 'Invalid') DEFAULT 'Valid',
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- KYC Details Table
CREATE TABLE kyc_details (
    kyc_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    applied_date DATE NOT NULL,
    status ENUM('Pending','Applied', 'Approved', 'Rejected') DEFAULT 'Pending',
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Verifications Table
CREATE TABLE verifications (
    verification_id INT AUTO_INCREMENT PRIMARY KEY,
    certificate_id INT NOT NULL,
    verification_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    verified_by_admin_id INT,
    status ENUM('Verified', 'Unverified') DEFAULT 'Unverified',
    FOREIGN KEY (certificate_id) REFERENCES certificates(certificate_id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by_admin_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- Plans Table
CREATE TABLE plans (
    plan_id INT AUTO_INCREMENT PRIMARY KEY,
    plan_name VARCHAR(50) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,  -- Price in dollars ($60/year or $99/year)
    description TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions Table
CREATE TABLE subscriptions (
    subscription_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    plan_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('Active', 'Expired', 'Cancelled') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
);

-- Payments Table
CREATE TABLE payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    plan_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,  -- Total payment in dollars
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Successful', 'Failed', 'Pending') NOT NULL,
    transaction_id VARCHAR(100) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
);

-- Audit Logs Table
CREATE TABLE audit_logs (
    audit_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    action VARCHAR(255) NOT NULL,
    details TEXT,
    action_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- Summary Statistics View
CREATE VIEW summary_statistics AS
SELECT 
    (SELECT COUNT(*) FROM certificates) AS net_issued_certificates,
    (SELECT COUNT(*) FROM users WHERE kyc_status = 'Approved') AS net_active_accounts,
    (SELECT COUNT(*) FROM kyc_details WHERE status = 'Pending') AS net_pending_kyc,
    (SELECT COUNT(*) FROM certificates WHERE issue_date >= CURDATE() - INTERVAL 30 DAY) AS recently_issued_certificates;



-----------------------
For creating user and getting external access to phpmyadmin
drop user user@localhost;
drop user user@%;
flush privileges;

CREATE USER 'user'@'localhost' IDENTIFIED BY "$0m3th1n9R4nd0m";

CREATE USER 'user'@'%' IDENTIFIED BY "$0m3th1n9R4nd0m";

GRANT ALL ON *.* TO 'user'@'localhost';

GRANT ALL ON *.* TO 'user'@'%';
" which cannot be changed now this is Pricing.jsx "import { useState } from "react";
import { Link } from "react-router-dom";

const Pricing = () => {
  const [showFullDescription1, setShowFullDescription1] = useState(false);
  const [showFullDescription2, setShowFullDescription2] = useState(false);

  let description1 = "Best for small businesses and tutors who need certification and verification without upload capabilities. Upload links provided by users will be manually validated by our team.";
  if (!showFullDescription1) {
    description1 = description1.substring(0, 90) + "...";
  }

  let description2 = "Ideal for larger enterprises needing advanced features and full control over certificate uploads. Includes all the benefits of the Standard Plan plus direct upload capabilities.";
  if (!showFullDescription2) {
    description2 = description2.substring(0, 90) + "...";
  }

  return (
    <div className="min-h-screen  py-20">
      <div className="container mx-auto ">
        <h1 className="text-4xl font-mono     mb-16">Pricing Plans</h1>
 
        <div className="flex flex-wrap justify-center gap-12">
          {/* Standard Plan */}
          <div className="bg-white border border-gray-200 shadow-lg rounded-xl p-8 w-full md:w-1/2 lg:w-[40%]">
            <h2 className="text-3xl font-semibold text-center mb-4">Standard Plan</h2>
            <p className="text-xl text-center text-gray-600 mb-6">For Small Businesses & Tutors</p>
            <p className="text-lg text-gray-700 mb-4">{description1}</p>
            <button
              onClick={() => setShowFullDescription1(!showFullDescription1)}
              className="text-indigo-500 hover:text-indigo-600 mb-4 block text-center"
            >
              {showFullDescription1 ? 'Show Less' : 'Show More'}
            </button>
            <ol className="mb-6 list-disc ml-4">
              <li className="text-lg font-medium mb-2">Unlimited Certificate Issuance</li>
              <li className="text-lg font-medium mb-2">Manual Upload Link Validation</li>
              <li className="text-lg font-medium mb-2">Basic Verification Tools</li>
              <li className="text-lg font-medium mb-4">Email Support</li>
              <p className="text-2xl font-bold mt-10">Price: $60/year</p>
            </ol>
            <div className="flex justify-center">
              <button className="bg-black text-white py-3 px-8 rounded-lg font-medium hover:bg-gray-800 transition duration-300">
                Get Valcify
              </button>
            </div>
          </div>

          {/* Enterprise Plan */}
          <div className="bg-gray-900 border border-gray-200 shadow-lg rounded-xl p-8 w-full md:w-1/2 lg:w-[40%] text-white">
            <h2 className="text-3xl font-semibold text-center mb-4">Enterprise Plan</h2>
            <p className="text-xl text-center text-gray-300 mb-6">For Large Enterprises & Organizations</p>
            <p className="text-lg text-gray-300 mb-4">{description2}</p>
            <button
              onClick={() => setShowFullDescription2(!showFullDescription2)}
              className="text-indigo-400 hover:text-indigo-500 mb-4 block text-center"
            >
              {showFullDescription2 ? 'Show Less' : 'Show More'}
            </button>
            <ol className="mb-6 list-disc ml-4">
              <li className="text-lg font-medium mb-2">Unlimited Certificate Issuance</li>
              <li className="text-lg font-medium mb-2">Direct Certificate Upload</li>
              <li className="text-lg font-medium mb-2">Advanced Verification Tools</li>
              <li className="text-lg font-medium mb-4">Priority Support</li>
              <p className="text-2xl font-bold mt-10">Price: $99/year</p>
            </ol>
            <div className="flex justify-center">
              <button className="bg-white text-black py-3 px-8 rounded-lg font-medium hover:bg-gray-200 transition duration-300">
                Get Valcify+
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;" tell me if i am using razorpay how to make it work so that data gets send to the plan , subsciption , payments table and user table  with plan_name gets updated also to make sure that the styling is intact at pricing.jsx and the valcify will get a subsciption of $60/year and valcify+ gets the subsciption of $99/year? 