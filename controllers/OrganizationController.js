const multer = require('multer');
const organizationModel = require('../models/organizationModel');
const userModel = require('../models/userModel'); // Ensure you have this model to interact with the users table
const kycModel = require('../models/kycModel'); // You may need a model for KYC operations

// Define allowed MIME types
const allowedMimeTypes = ['image/png', 'image/jpg', 'image/jpeg', 'application/pdf'];

const storage = multer.memoryStorage(); // Store files in memory (for now)
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Max file size: 5MB
  fileFilter: (req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true); // Accept the file
    } else {
      cb(new Error('Invalid file type. Only PNG, JPG, JPEG, and PDF are allowed.'));
    }
  }
}).fields([
    { name: 'registrationProof', maxCount: 1 },
    { name: 'addressProof', maxCount: 1 },
    { name: 'additionalDocuments', maxCount: 1 }
]);











exports.registerOrganization = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message || 'File upload failed' });
        }

        const { organizationName, registrationNumber, address, website, phoneNumber, organizationType } = req.body;
        const userId = req.user.userId; // Assume user is already authenticated
        const registrationProof = req.files['registrationProof'][0];
        const addressProof = req.files['addressProof'][0];
        const additionalDocuments = req.files['additionalDocuments'] ? req.files['additionalDocuments'][0] : null;

        try {
            // Step 1: Check if the organization is already registered
            const existingOrganization = await organizationModel.getOrganizationByUserId(userId); // You need a method in your organizationModel
            if (existingOrganization) {
                return res.status(400).json({ error: 'Organization is already registered.' });
            }

            // Insert organization information
            await organizationModel.createOrganization({
                userId,
                organizationName,
                registrationNumber,
                address,
                website,
                phoneNumber,
                organizationType,
                registrationProof: registrationProof.buffer,
                addressProof: addressProof.buffer,
                additionalDocuments: additionalDocuments ? additionalDocuments.buffer : null
            });

            // Update user KYC status
            await userModel.updateKycStatus(userId, 'Applied');

            // Insert KYC details
            await kycModel.applyKyc({
                userId,
                appliedDate: new Date(),
                status: 'Applied'
            });

            res.status(201).json({ message: 'Organization registered successfully, KYC applied' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Server error' });
        }
    });
};