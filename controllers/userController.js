// controllers/userController.js
const nodemailer = require('nodemailer');

const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const moment = require('moment'); // Import moment for date manipulation
const bcrypt = require('bcrypt');
const businessModel = require('../models/businessModel');
const tutorModel = require('../models/tutorModel');
const organizationModel = require('../models/organizationModel');
const logger = require('../utils/logger');



// Create transporter for nodemailer using SMTP configuration
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER, // SMTP username
        pass: process.env.SMTP_PASS,  // SMTP password
    },
});

// Signup function with email verification
exports.signup = async (req, res) => {
    const { email, password, role } = req.body;
  // Input validation
    if (!email || !password || !role) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
    }
    if (email.length > 50) {
        return res.status(400).json({ error: 'Email must be between 8 - 50 character' });
    }
    // Password strength validation
    if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }
    if (password.length > 100) {
        return res.status(400).json({ error: 'Password must be between 8 - 100 character' });
    }
    // Role validation
    const validRoles = ['tutor', 'business', 'organization'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }
    try {
        // Check if user already exists
        const existingUser = await userModel.getUserByEmail(email);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Create a new user
        const userId = await userModel.createUser(email, password, role);

        // Generate a verification token
        const token = await userModel.generateVerificationToken(userId);

        // Send verification email
        const verificationLink = `${process.env.BASE_URL}/verify-email?token=${token}`;
        console.log(verificationLink);
        // Nodemailer email options
const mailOptions = {
    from: '"Valcify" <no-reply@valcify.com>', // Sender address
    to: email, // List of receivers
    subject: 'Welcome to Valcify - Please Verify Your Account', // Subject line
    text: `Welcome to Valcify! Please verify your email by clicking the link: ${verificationLink}`, // Plain text body
    html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Valcify - Account Verification</title>
    <style>
        body {
            font-family: 'Roboto', Arial, sans-serif;
            line-height: 1.6;
            color: #333333;
            margin: 0;
            padding: 0;
            background-color: #f5f5f5;
        }
        .container {
            max-width: 600px;
            margin: 20px auto;
            background-color: #ffffff;
            border: 1px solid #e0e0e0;
        }
        .header {
            background-color: #3f51b5;
            padding: 20px;
            text-align: center;
        }
        .logo {
            max-width: 200px;
            height: auto;
        }
        .content {
            padding: 30px;
            background-color: #ffffff;
        }
        h1 {
            color: #3f51b5;
            font-size: 24px;
            font-weight: 300;
            margin-bottom: 20px;
        }
        p {
            margin-bottom: 15px;
        }
        .button {
            display: inline-block;
            background-color: #3f51b5;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 24px;
            border-radius: 4px;
            font-weight: bold;
            margin-top: 20px;
        }
        .footer {
            background-color: #f5f5f5;
            color: #757575;
            text-align: center;
            padding: 20px;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <img src="https://valcify.com/logo.png" alt="Valcify Logo" class="logo">
        </div>
        <div class="content">
            <h1>Welcome to Valcify</h1>
            <p>Thank you for signing up with Valcify. We're excited to have you on board!</p>
            <p>To get started, please verify your email address by clicking the button below:</p>
            <p style="text-align: center;">
                <a href="${verificationLink}" class="button">Verify Your Email</a>
            </p>
            <p>If the button above doesn't work, you can also copy and paste the following link into your browser:</p>
            <p style="word-break: break-all;">${verificationLink}</p>
            <p>If you didn't create an account with Valcify, please ignore this email.</p>
            <p>Best regards,<br>The Valcify Team</p>
        </div>
        <div class="footer">
            <p>&copy; 2023 Valcify. All rights reserved.</p>
            <p>This is an automated email, please do not reply.</p>
        </div>
    </div>
</body>
</html>
    `, // HTML body
};

        // Send email using nodemailer
        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                console.error('Error sending email:', error);
                return res.status(500).json({ error: 'Email sending failed' });
            }
            console.log('Email sent: %s', info.messageId);
           

 // res.status(200).json({ data }); 
        const token = jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ token, userId, message: 'User created successfully. Please verify your email.' });

     })} catch (error) {
        logger.error('Error in signup:', { error: error.message, stack: error.stack });
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Verify email endpoint
exports.verifyEmail = async (req, res) => {
    const { token } = req.query;

    try {
        // Verify the token
        const tokenData = await userModel.verifyToken(token);

        if (!tokenData) {
            return res.status(400).json({ error: 'Invalid or expired token' });
        }

        // Mark email as verified
        await userModel.verifyEmail(tokenData.user_id);

        res.send(`
            <!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Email Verification Successful</title>
    <style>
        body {
            font-family: 'Roboto', Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background-color: #ffffff;
            color: #000000;
        }
        .container {
            text-align: center;
            padding: 2rem;
            max-width: 90%;
            width: 400px;
        }
        h1 {
            font-size: 2rem;
            font-weight: 300;
            margin-bottom: 1rem;
        }
        p {
            margin-top: 1rem;
            font-size: 1rem;
            line-height: 1.5;
        }
        #countdown {
            font-weight: bold;
            color: #3f51b5; /* Indigo */
        }
        a {
            color: #3f51b5; /* Indigo */
            text-decoration: none;
            transition: opacity 0.3s ease;
        }
        a:hover {
            opacity: 0.7;
        }
        .divider {
            height: 1px;
            background-color: #e0e0e0;
            margin: 2rem 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Email Verified</h1>
        <p>Your email has been successfully verified.</p>
        <div class="divider"></div>
        <p>Redirecting to signup page in <span id="countdown">3</span> seconds</p>
        <p>If you are not redirected, <a href="/signup">click here</a>.</p>
    </div>

    <script>
        let count = 3;
        const countdownElement = document.getElementById('countdown');
        const countdownTimer = setInterval(() => {
            count--;
            countdownElement.textContent = count;
            if (count <= 0) {
                clearInterval(countdownTimer);
                window.location.href = 'https://valcify.com/signup';
            }
        }, 1000);
    </script>
</body>
</html>
            
            
            `);
    } catch (error) {
        console.error('Error in verifyEmail:', error);
        res.status(500).json({ error: 'Server error' });
    }
};




// controllers/userController.js

// Fetch user and associated details
exports.getUserDetails = async (req, res) => {
    const userId = req.user.userId; // Get userId from token

    try {
        // Fetch user email from users table
        const userDetails = await userModel.getUserEmail(userId);

        // Fetch user association
        const association = await userModel.getUserAssociation(userId);

        let associatedDetails = {};

        if (association.type === 'tutor') {
            associatedDetails = await tutorModel.getTutorDetails(userId);
        } else if (association.type === 'business') {
            associatedDetails = await businessModel.getBusinessDetails(userId);
        } else if (association.type === 'organization') {
            associatedDetails = await organizationModel.getOrganizationDetails(userId);
        } else {
            return res.status(404).json({ error: 'No association found' });
        }

        res.json({
            email: userDetails.email,
            associationType: association.type,
            associatedDetails
        });
    } catch (error) {
        console.error('Error in getUserDetails:', error);
        res.status(500).json({ error: 'Server error' });
    }
};


// Controller to check user associations
exports.checkUserAssociation = async (req, res) => {
    const userId = req.user.userId; // Get userId from token

    try {
        const association = await userModel.getUserAssociation(userId);

        if (association.type) {
            res.json({
                type: association.type,
                data: association.data
            });
        } else {
            res.status(404).json({ message: 'No association found' });
        }
    } catch (error) {
        console.error('Error in checkUserAssociation:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
// Update information function
exports.updateInformation = async (req, res) => {
    const userId = req.user.userId; // Get userId from token
    const {  phoneNumber, address, website } = req.body;

    try {
        
        // Validate input
        if ( !phoneNumber || !address || !website) {
            return res.status(400).json({ error: 'All fields are required' });
        }



 // Phone number validation
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phoneNumber)) {
        return res.status(400).json({ error: 'Invalid phone number format. Must be 10 digits.' });
    }

    // Website URL validation
    const urlRegex = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
    if (!urlRegex.test(website)) {
        return res.status(400).json({ error: 'Invalid website URL format' });
    }









        
        // Check user association to determine which table to update
        const association = await userModel.getUserAssociation(userId);

        if (association.type === 'tutor') {
            await tutorModel.updateTutorInformation(userId, { phoneNumber, address, website });
        } else if (association.type === 'business') {
            await businessModel.updateBusinessInformation(userId, { phoneNumber, address, website });
        } else if (association.type === 'organization') {
            await organizationModel.updateOrganizationInformation(userId, { phoneNumber, address, website });
        } else {
            return res.status(404).json({ error: 'Invalid association type' });
        }

        res.json({ message: 'Information updated successfully' });
    } catch (error) {
        console.error('Error in updateInformation:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
// Change password function
exports.changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId; // Get userId from the token

    // Input validation
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Both current and new passwords are required' });
    }

    // New password strength validation
    if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters long' });
    }
  if (newPassword.length > 50) {
        return res.status(400).json({ error: 'New password must be between 8 - 50 character' });
    }
    // Check if new password is different from current password
    if (currentPassword === newPassword) {
        return res.status(400).json({ error: 'New password must be different from the current password' });
    }

    try {
        // Fetch the user by ID
        const user = await userModel.getUserById(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Compare the provided current password with the stored hash
        const isMatch = await bcrypt.compare(currentPassword, user.password_hash);

        if (!isMatch) {
            return res.status(400).json({ error: 'Current password is incorrect' });
        }

        // If current password is correct, hash the new password
        const newPasswordHash = await bcrypt.hash(newPassword, 10);

        // Update the user's password in the database
        await userModel.updatePassword(userId, newPasswordHash);

        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Error in changePassword:', error);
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
};



exports.checkSubscription = async (req, res) => {
    const userId = req.user.userId;

    try {
        // Fetch user subscription details from the model
        const  plan_details = await userModel.getUserSubscriptionDetails(userId);

       // const { plan_id, end_date } = await userModel.getUserSubscriptionDetails(userId);

        if (!plan_details) {
            return res.status(400).json({ error: 'Subscription details are not available' });
        }
        const { plan_id, end_date } = plan_details;

        const now = moment();
        const endDate = moment(end_date);
        const isExpired = now.isAfter(endDate);
        const daysRemaining = endDate.diff(now, 'days');

        // Convert days remaining to years if greater than 90
        let remaining;
        if (daysRemaining > 90) {
            const yearsRemaining = (daysRemaining / 365).toFixed(2);
            remaining = `${yearsRemaining} years`;
        } else {
            remaining = `${daysRemaining} days`;
        }

        res.json({
            isExpired,
            plan_id: plan_id,
            remaining
        });
    } catch (error) {
        console.error('Error in checkSubscription:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};