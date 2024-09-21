const multer = require('multer');
const businessModel = require('../models/businessModel');
const userModel = require('../models/userModel'); // Ensure you have this model to interact with the users table
const kycModel = require('../models/kycModel'); // Ensure you have this model for KYC operations

// Define allowed MIME types
const allowedMimeTypes = ['image/png', 'image/jpg', 'image/jpeg', 'application/pdf'];
const storage = multer.memoryStorage(); // Store files in memory (for now)

const upload  = multer({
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

exports.registerBusiness = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message || 'File upload failed' });
        }

        const { businessName, registrationNumber, address, website, phoneNumber, taxId, businessType, plan } = req.body;
        const userId = req.user.userId; // Assume user is already authenticated
        const registrationProof = req.files['registrationProof'][0];
        const addressProof = req.files['addressProof'] ? req.files['addressProof'][0] : null;
        const additionalDocuments = req.files['additionalDocuments'] ? req.files['additionalDocuments'][0] : null;

        try {
            // Step 1: Check if the business is already registered
            const existingBusiness = await businessModel.getBusinessByUserId(userId);
            if (existingBusiness) {
                return res.status(400).json({ error: 'Business is already registered.' });
            }

            // Insert business information
            await businessModel.createBusiness({
                userId,
                businessName,
                registrationNumber,
                address,
                website : website ? website : null,
                phoneNumber,
                taxId,
                businessType,
                registrationProof: registrationProof.buffer,
                addressProof: addressProof.buffer,
                additionalDocuments: additionalDocuments ? additionalDocuments.buffer : null,
                plan:  'Free' // Default to 'Free' if no plan is provided
            });

            // Update user KYC status
            await userModel.updateKycStatus(userId, 'Applied');

            // Insert KYC details
            await kycModel.applyKyc({
                userId,
                appliedDate: new Date(),
                status: 'Applied'
            });

            res.status(201).json({ message: 'Business registered successfully, KYC applied' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Server error' });
        }
    });
};