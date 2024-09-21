// models/userModel.js
const db = require('../config/dbConfig');
const crypto = require('crypto'); // For generating tokens

const moment = require('moment'); // Import moment for date manipulation

// Generate a password reset token
exports.generatePasswordResetToken = async (userId) => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresInMilliseconds = Date.now() + 3600000; // Token expires in 1 hour
  const expires = new Date(expiresInMilliseconds).toISOString().slice(0, 19).replace('T', ' ');

  try {
    await db.execute(
      'INSERT INTO password_reset_tokens (user_id, token, expires) VALUES (?, ?, ?)',
      [userId, token, expires]
    );
    return token;
  } catch (error) {
    throw new Error('Error generating password reset token: ' + error.message);
  }
};
// Validate the password reset token
exports.validatePasswordResetToken = async (token) => {
  try {
    const currentTime = new Date().toISOString().slice(0, 19).replace('T', ' '); // MySQL-friendly format
    console.log('token:', token); // Debugging

    const [rows] = await db.execute(
      'SELECT * FROM password_reset_tokens WHERE token = ? AND expires > ?',
      [token, currentTime] // Compare with current time
    );

    console.log('Rows fetched:', rows); // Debugging
    return rows[0] || null;
  } catch (error) {
    throw new Error('Error validating password reset token: ' + error.message);
  }
};


// Delete used password reset token
exports.deletePasswordResetToken = async (token) => {
  try {
    await db.execute('DELETE FROM password_reset_tokens WHERE token = ?', [token]);
  } catch (error) {
    throw new Error('Error deleting password reset token: ' + error.message);
  }
};

















// Generate a unique verification token
exports.generateVerificationToken = async (userId) => {
  const token = crypto.randomBytes(32).toString('hex');
    const expiresInMilliseconds = Date.now() + 3600000; // Token expires in 1 hour
    const expires = new Date(expiresInMilliseconds).toISOString().slice(0, 19).replace('T', ' '); // MySQL-friendly format
console.log('Expires:', expires);

    try {
        await db.execute(
            'INSERT INTO email_verifications (user_id, token, expires) VALUES (?, ?, ?)',
            [userId, token, expires]
        );
        return token;
    } catch (error) {
        throw new Error('Error generating verification token: ' + error.message);
    }
};

// Validate the verification token
exports.verifyToken = async (token) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM email_verifications WHERE token = ? AND expires > ?',
            [token, Date.now()]
        );
        return rows[0] || null;
    } catch (error) {
        throw new Error('Error validating token: ' + error.message);
    }
};

// Mark email as verified
exports.verifyEmail = async (userId) => {
    try {
        await db.execute(
            'UPDATE users SET email_verified = 1 WHERE user_id = ?',
            [userId]
        );
    } catch (error) {
        throw new Error('Error verifying email: ' + error.message);
    }
};

exports.updateUserEmail = async (userId, email) => {
    try {
        await db.execute(
            'UPDATE users SET email = ? WHERE user_id = ?',
            [email, userId]
        );
    } catch (error) {
        throw new Error('Error updating user email: ' + error.message);
    }
};
// Function to check user's association with various tables
exports.getUserAssociation = async (userId) => {
    try {
        // Check in tutor table
        const [tutorRows] = await db.query('SELECT * FROM tutors WHERE user_id = ?', [userId]);
        if (tutorRows.length > 0) return { type: 'tutor', data: tutorRows[0] };

        // Check in business table
        const [businessRows] = await db.query('SELECT * FROM businesses WHERE user_id = ?', [userId]);
        if (businessRows.length > 0) return { type: 'business', data: businessRows[0] };

        // Check in organisation table
        const [organisationRows] = await db.query('SELECT * FROM organizations WHERE user_id = ?', [userId]);
        if (organisationRows.length > 0) return { type: 'organisation', data: organisationRows[0] };

        // No association found
        return { type: null, data: null };
    } catch (error) {
        throw new Error('Error checking user association: ' + error.message);
    }
};

// Get user email by id
exports.getUserEmail = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT email FROM users WHERE user_id = ?', [userId]);
        return rows[0] || {};
    } catch (error) {
        throw new Error('Error fetching user email: ' + error.message);
    }
};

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


// Get plan by userID
exports.getPlanByUserId = async (userId) => {
    try {
        // Adjust 'id' to match your actual column name
        const [rows] = await db.query('SELECT plan_name FROM users WHERE user_id = ?', [userId]);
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
    console.log(userId,"\ngap",planName)
    await db.execute('UPDATE users SET plan_name = ? WHERE user_id = ?', [planName, userId]);
  } catch (error) {
    throw new Error('Error updating user plan: ' + error.message);
  }
};


exports.getUserSubscriptionDetails = async (userId) => {
    try {
        const query = 'SELECT plan_id, end_date FROM subscriptions WHERE user_id = ?';
        const [rows] = await db.execute(query, [userId]);
        return rows[0] || null; // Assuming user_id is unique and returns a single row
    } catch (error) {
        throw new Error('Database query failed');
    }
};


// Update user's password in the database
exports.updatePassword = async (userId, newPasswordHash) => {
    try {
        await db.execute('UPDATE users SET password_hash = ? WHERE user_id = ?', [newPasswordHash, userId]);
    } catch (error) {
        throw new Error('Error updating password: ' + error.message);
    }
};
