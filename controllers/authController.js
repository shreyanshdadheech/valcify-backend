// controllers/authController.js
const nodemailer = require('nodemailer');

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { 
  getUserByEmail, 
  generatePasswordResetToken, 
  validatePasswordResetToken, 
  deletePasswordResetToken,
  updatePassword
} = require('../models/userModel');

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

exports.login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
        const user = await getUserByEmail(email);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'An error occurred during login. Please try again later.' });
    }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await getUserByEmail(email);
    if (!user) {
      // We don't want to reveal whether an email exists in our system
      return res.json({ message: 'If a user with that email exists, a password reset link has been sent.' });
    }

    const token = await generatePasswordResetToken(user.user_id);
    
    const resetUrl = `https://api.valcify.com/newpassword?token=${token}`;
    const mailData = {
      from: '"Valcify" <noreply@valcify.com>', // Sender address
      to: email,
      subject: 'Password Reset',
      text: `Please click on the following link to reset your password: ${resetUrl}`
    };

    // Send email using nodemailer
    transporter.sendMail(mailData, (error, info) => {
      if (error) {
        console.error('Error sending email:', error);
        return res.status(500).json({ error: 'Error sending email' });
      }
      console.log('Email sent: ' + info.response);
      res.json({ message: 'If a user with that email exists, a password reset link has been sent.' });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};
exports.resetPassword = async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  try {
    const tokenData = await validatePasswordResetToken(token);
    if (!tokenData) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await updatePassword(tokenData.user_id, hashedPassword);
    await deletePasswordResetToken(token);

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyResetToken = async (req, res) => {
  const { token } = req.body;

  try {
    const tokenData = await validatePasswordResetToken(token);
    if (!tokenData) {
        return res.status(400).json({ error: 'Invalid or expired token' });
    }
    res.json({ message: 'Token is valid' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};