const db = require('../config/dbConfig');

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
    const [rows] = await db.query(
      'SELECT * FROM subscriptions WHERE user_id = ? AND status = ?',
      [userId, 'Active']
    );
    return rows[0];
  } catch (error) {
    throw new Error('Error fetching subscription by user ID: ' + error.message);
  }
};

// Update an existing subscription
exports.updateSubscription = async (userId, planId, newEndDate) => {
  try {
    const [result] = await db.query(
      'UPDATE subscriptions SET plan_id = ?, end_date = ? WHERE user_id = ? AND status = ?',
      [planId, newEndDate, userId, 'Active']
    );
    return result.affectedRows;
  } catch (error) {
    throw new Error('Error updating subscription: ' + error.message);
  }
};

// Cancel subscription
exports.cancelSubscription = async (userId) => {
  try {
    const [result] = await db.query(
      'UPDATE subscriptions SET status = ? WHERE user_id = ? AND status = ?',
      ['Cancelled', userId, 'Active']
    );
    return result.affectedRows;
  } catch (error) {
    throw new Error('Error cancelling subscription: ' + error.message);
  }
};
