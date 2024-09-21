const db = require('../config/dbConfig');
// models/businessModel.js

// Update business information
exports.updateBusinessInformation = async (userId, { phoneNumber, address, website }) => {
    try {
        await db.execute(
            'UPDATE businesses SET phone_number = ?, address = ?, website = ? WHERE user_id = ?',
            [phoneNumber, address, website, userId]
        );
    } catch (error) {
        throw new Error('Error updating business information: ' + error.message);
    }
};
// Fetch business details
exports.getBusinessDetails = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT phone_number, address, website FROM businesses WHERE user_id = ?', [userId]);
        return rows[0] || {};
    } catch (error) {
        throw new Error('Error fetching business details: ' + error.message);
    }
};

// Fetch a business by user ID
exports.getBusinessByUserId = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT * FROM businesses WHERE user_id = ?', [userId]);
        return rows[0];
    } catch (error) {
        throw new Error('Error fetching business by user ID: ' + error.message);
    }
};

// Insert a new business into the database
exports.createBusiness = async (businessData) => {
    const {
        userId, businessName, registrationNumber, address, website, phoneNumber, taxId, businessType,
        registrationProof, addressProof, additionalDocuments, plan
    } = businessData;

    try {
        await db.execute(
            `INSERT INTO businesses 
            (user_id, business_name, registration_number, address, website, phone_number, tax_id, business_type, 
            registration_proof, address_proof, additional_documents, plan) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                businessName ,
                registrationNumber ,
                address ,
                website ,
                phoneNumber ,
                taxId ,
                businessType ,
                registrationProof ,
                addressProof ,
                additionalDocuments ,
                plan 
            ]
        );
        console.log('Business successfully created');
    } catch (error) {
        console.error('Error creating business:', error);
        throw new Error('Error creating business: ' + error.message);
    }
};

// Update an existing business
exports.updateBusiness = async (userId, businessData) => {
    const {
        businessName, registrationNumber, address, website, phoneNumber, taxId, businessType,
        registrationProof, addressProof, additionalDocuments, plan
    } = businessData;

    try {
        await db.execute(
            `UPDATE businesses SET 
            business_name = ?, registration_number = ?, address = ?, website = ?, phone_number = ?, 
            tax_id = ?, business_type = ?, registration_proof = ?, address_proof = ?, additional_documents = ?, plan = ? 
            WHERE user_id = ?`,
            [
                businessName || null,
                registrationNumber || null,
                address || null,
                website || null,
                phoneNumber || null,
                taxId || null,
                businessType || null,
                registrationProof || null,
                addressProof || null,
                additionalDocuments || null,
                plan || null,
                userId
            ]
        );
        console.log('Business successfully updated');
    } catch (error) {
        console.error('Error updating business:', error);
        throw new Error('Error updating business: ' + error.message);
    }
};