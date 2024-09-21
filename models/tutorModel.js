const db = require('../config/dbConfig');


// models/tutorModel.js

// Update tutor information
exports.updateTutorInformation = async (userId, { phoneNumber, address, website }) => {
    try {
        await db.execute(
            'UPDATE tutors SET phone_number = ?, address = ?, website = ? WHERE user_id = ?',
            [phoneNumber, address, website, userId]
        );
    } catch (error) {
        throw new Error('Error updating tutor information: ' + error.message);
    }
};
// Fetch tutor details
exports.getTutorDetails = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT phone_number, address, website FROM tutors WHERE user_id = ?', [userId]);
        return rows[0] || {};
    } catch (error) {
        throw new Error('Error fetching tutor details: ' + error.message);
    }
};

exports.getTutorByUserId = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT * FROM tutors WHERE user_id = ?', [userId]);
        return rows[0];
    } catch (error) {
        throw new Error('Error fetching tutor by user ID: ' + error.message);
    }
};

// Insert a new tutor into the database
exports.createTutor = async (tutorData) => {
    const {
        userId, fullName, phoneNumber, address, website, registrationProof, identityProof,
        educationalQualifications, additionalDocuments, bankAccountFullName, bankAccountNumber, bankIfscCode, plan
    } = tutorData;

    try {
        await db.execute(
            `INSERT INTO tutors 
            (user_id, full_name, phone_number, address, website, registration_proof, identity_proof, 
            educational_qualifications, additional_documents, bank_account_full_name, bank_account_number, 
            bank_ifsc_code, plan) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId, fullName, phoneNumber, address, website, registrationProof, identityProof,
                educationalQualifications, additionalDocuments, bankAccountFullName, bankAccountNumber, bankIfscCode, plan
            ]
        );
        console.log('Tutor successfully created');
    } catch (error) {
        console.error('Error creating tutor:', error);
        throw new Error('Error creating tutor: ' + error.message);
    }
};


// Insert a new tutor into the database
exports.updateTutor = async (userId, tutorData) => {
    const {
        fullName, phoneNumber, address, website, registrationProof, identityProof,
        educationalQualifications, additionalDocuments, bankAccountFullName, bankAccountNumber, bankIfscCode, plan
    } = tutorData;

    try {
        await db.execute(
            `UPDATE tutors SET 
            full_name = ?, phone_number = ?, address = ?, website = ?, registration_proof = ?, 
            identity_proof = ?, educational_qualifications = ?, additional_documents = ?, 
            bank_account_full_name = ?, bank_account_number = ?, bank_ifsc_code = ?, plan = ? 
            WHERE user_id = ?`,
            [
                fullName, phoneNumber, address, website, registrationProof, identityProof,
                educationalQualifications, additionalDocuments, bankAccountFullName, bankAccountNumber, bankIfscCode, plan, userId
            ]
        );
        console.log('Tutor successfully updated');
    } catch (error) {
        console.error('Error updating tutor:', error);
        throw new Error('Error updating tutor: ' + error.message);
    }
};