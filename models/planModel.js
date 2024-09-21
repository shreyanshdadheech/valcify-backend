const db = require('../config/dbConfig');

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
