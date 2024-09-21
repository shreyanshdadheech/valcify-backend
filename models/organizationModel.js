const db = require('../config/dbConfig');
// models/organizationModel.js

// Update organization information
exports.updateOrganizationInformation = async (userId, { phoneNumber, address, website }) => {
    try {
        await db.execute(
            'UPDATE organizations SET phone_number = ?, address = ?, website = ? WHERE user_id = ?',
            [phoneNumber, address, website, userId]
        );
    } catch (error) {
        throw new Error('Error updating organization information: ' + error.message);
    }
};
// Fetch organization details
exports.getOrganizationDetails = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT phone_number, address, website FROM organizations WHERE user_id = ?', [userId]);
        return rows[0] || {};
    } catch (error) {
        throw new Error('Error fetching organization details: ' + error.message);
    }
};

// Fetch an organization by user ID
exports.getOrganizationByUserId = async (userId) => {
    try {
        const [rows] = await db.execute('SELECT * FROM organizations WHERE user_id = ?', [userId]);
        return rows[0];
    } catch (error) {
        throw new Error('Error fetching organization by user ID: ' + error.message);
    }
};

// Insert a new organization into the database
exports.createOrganization = async (organizationData) => {
    const {
        userId, organizationName, registrationNumber, address, website, phoneNumber, organizationType,
        registrationProof, addressProof, additionalDocuments,plan
    } = organizationData;

    try {
        await db.execute(
            `INSERT INTO organizations 
            (user_id, organization_name, registration_number, address, website, phone_number, organization_type, 
            registration_proof, address_proof, additional_documents,plan) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?,?)`,
            [
                userId, organizationName, registrationNumber, address, website, phoneNumber, organizationType,
                registrationProof, addressProof, additionalDocuments,plan
            ]
        );
        console.log('Organization successfully created');
    } catch (error) {
        console.error('Error creating organization:', error);
        throw new Error('Error creating organization: ' + error.message);
    }
};

// Update an existing organization
exports.updateOrganization = async (userId, organizationData) => {
    const {
        organizationName, registrationNumber, address, website, phoneNumber, organizationType,
        registrationProof, addressProof, additionalDocuments
    } = organizationData;

    try {
        await db.execute(
            `UPDATE organizations SET 
            organization_name = ?, registration_number = ?, address = ?, website = ?, phone_number = ?, 
            organization_type = ?, registration_proof = ?, address_proof = ?, additional_documents = ? , plan = ? 
            WHERE user_id = ?`,
            [
                organizationName, registrationNumber, address, website, phoneNumber, organizationType,
                registrationProof, addressProof, additionalDocuments, userId
            ]
        );
        console.log('Organization successfully updated');
    } catch (error) {
        console.error('Error updating organization:', error);
        throw new Error('Error updating organization: ' + error.message);
    }
};