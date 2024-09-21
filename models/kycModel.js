const db = require('../config/dbConfig');

// Insert KYC application details
exports.applyKyc = async (kycData) => {
    const { userId, appliedDate, status } = kycData;

    await db.execute(
        `INSERT INTO kyc_details (user_id, applied_date, status) VALUES (?, ?, ?)`,
        [userId, appliedDate, status]
    );
    await db.execute(
        `UPDATE users SET kyc_applied_date = ? WHERE user_id = ?`,
        [appliedDate, userId]
    );
};