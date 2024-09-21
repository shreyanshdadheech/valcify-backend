const multer = require('multer');
const tutorModel = require('../models/tutorModel');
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
    { name: 'identityProof', maxCount: 1 },
    { name: 'educationalQualifications', maxCount: 1 },
    { name: 'additionalDocuments', maxCount: 1 }
]);


exports.registerTutor = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message || 'File upload failed'});
        }

        const { fullName, phoneNumber, address, website, bankAccountFullName, bankAccountNumber, bankIfscCode, plan } = req.body;
        const userId = req.user.userId; // Assume user is already authenticated
        const registrationProof = req.files['registrationProof'][0];
        const identityProof = req.files['identityProof'][0];
        const educationalQualifications = req.files['educationalQualifications'] ? req.files['educationalQualifications'][0] : null;
        const additionalDocuments = req.files['additionalDocuments'] ? req.files['additionalDocuments'][0] : null;

        try {
            // Step 1: Check if the user is already a tutor
            const existingTutor = await tutorModel.getTutorByUserId(userId); // You need a method in your tutorModel
            if (existingTutor) {
                return res.status(400).json({ error: 'User is already registered as a tutor.' });
            }
            // console.log({
            //     userId,
            //     fullName,
            //     phoneNumber,     
            //     address,
            //     website : website ? website : null,
            //     registrationProof: registrationProof.buffer,
            //     identityProof: identityProof.buffer,
            //     educationalQualifications: educationalQualifications ? educationalQualifications.buffer : null,
            //     additionalDocuments: additionalDocuments ? additionalDocuments.buffer : null,
            //     bankAccountFullName,
            //     bankAccountNumber,
            //     bankIfscCode,
            //     plan: 'Free'
            // })
            // Insert tutor information
            await tutorModel.createTutor({
                 userId,
                fullName,
                phoneNumber,     
                address,
                website : website ? website : null,
                registrationProof: registrationProof.buffer,
                identityProof: identityProof.buffer,
                educationalQualifications: educationalQualifications ? educationalQualifications.buffer : null,
                additionalDocuments: additionalDocuments ? additionalDocuments.buffer : null,
                bankAccountFullName,
                bankAccountNumber,
                bankIfscCode,
                plan: 'Free'
            });

            // Update user KYC status
            await userModel.updateKycStatus(userId, 'Applied');

            // Insert KYC details
            await kycModel.applyKyc({
                userId,
                appliedDate: new Date(),
                status: 'Applied'
            });

            res.status(201).json({ message: 'Tutor registered successfully, KYC applied' });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Server error' });
        }
    });
};