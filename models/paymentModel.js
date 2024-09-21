const db = require('../config/dbConfig');

// Record a payment
exports.createPayment = async (paymentId, userId, planId, amount, status, transactionId) => {
   try {
    const [result] = await db.query(
      'INSERT INTO payments (razorpay_payment_id, user_id, plan_id, amount, status, transaction_id) VALUES (?, ?, ?, ?, ?, ?)',
      [paymentId, userId, planId, amount, status, transactionId] // Ensure this order matches the SQL query
    );
    return result.insertId;
  } catch (error) {
    console.error('SQL Error:', error.sqlMessage, 'SQL:', error.sql);
    throw new Error('Error recording payment: ' + error.message);
  }
};