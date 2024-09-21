const multer = require('multer');
const certificateModel = require('../models/certificateModel');
const userModel = require('../models/userModel');
const fs = require('fs').promises;
const path = require('path');
const fsExtra = require('fs-extra');
const util = require('util');
const NodeCache = require('node-cache');

// Define allowed MIME types
const allowedMimeTypes = ['image/png', 'image/jpg', 'image/jpeg', 'application/pdf'];
const sanitizeFileName = (fileName) => {
    return fileName.replace(/[^a-z0-9.]/gi, '_').toLowerCase();
};
// Configure multer for file uploads
// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    const uploadPath = 'uploads/';
    await fsExtra.ensureDir(uploadPath); // Ensure the directory exists
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const sanitizedFileName = sanitizeFileName(file.originalname);
    cb(null, Date.now() + '-' + sanitizedFileName);
}
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit to 5 MB
  fileFilter: (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type! Please upload a valid file.'), false);
  }
},
}).single('certificateFile');
const uploadAsync = util.promisify(upload);

// Configure cache
const myCache = new NodeCache({ stdTTL: 100, checkperiod: 120 });

exports.issueCertificate = async (req, res) => {
    try {
        await uploadAsync(req, res);
        const certificateData = req.body;
        certificateData.user_id = req.user.userId;

        const existingCertificate = await certificateModel.getCertificateById(certificateData.certificateNumber);
        if (existingCertificate) {
            return res.status(403).json({ error: 'Certificate Number is already in use!' });
        }

        const { plan_name } = await userModel.getPlanByUserId(req.user.userId);
        if (plan_name !== "Valcify+" && plan_name !== "Valcify") {
            return res.status(400).json({ error: 'You don\'t have a valid plan' });
        }
        if(req.file && plan_name!=="Valcify+"){
            return res.status(403).json({ message: 'You do not have permission to upload files.' });

        }
        if (req.file && plan_name === "Valcify+") {
            certificateData.certificateFile = req.file.path;
        } else if (certificateData.certificateLink) {
            certificateData.certificateLink = certificateData.certificateLink;
        } else {
            return res.status(400).json({ error: 'Either a certificate file or a certificate link must be provided' });
        }

        const certificateId = await certificateModel.createCertificate(certificateData);
        res.status(201).json({ message: 'Certificate issued successfully', certificateId });
    } catch (err) {
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ error: 'File upload error: ' + err.message });
        } else {
            console.error('Error issuing certificate:', err);
            return res.status(500).json({ error: 'Failed to issue certificate: ' + err.message });
        }
    }
};

//shivay-jewels-ring-1

exports.updateCertificate = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        
        const certificate = await certificateModel.getCertificateById(id);
        if (!certificate) {
            return res.status(404).json({ error: 'Certificate not found' });
        }
        
        if (certificate.user_id !== req.user.userId) {
            return res.status(403).json({ error: 'You do not have permission to update this certificate' });
        }

        const updated = await certificateModel.updateCertificate(id, updates);
        if (!updated) {
            return res.status(500).json({ error: 'Failed to update certificate' });
        }
        res.json({ message: 'Certificate updated successfully' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

exports.getCertificate = async (req, res) => {
    try {
        const cacheKey = `certificate_${req.params.id}`;
        let certificate = myCache.get(cacheKey);

        if (!certificate) {
            certificate = await certificateModel.getCertificateById(req.params.id);
            myCache.set(cacheKey, certificate);
        }

        if (!certificate) {
            return res.status(404).json({ error: 'Certificate not found' });
        }

        if (certificate.user_id !== req.user.userId) {
            return res.status(403).json({ error: 'You do not have permission to view this certificate' });
        }

        if (certificate.certificateFile) {
            return res.sendFile(path.resolve(certificate.certificateFile));
        }

        res.json(certificate);
    } catch (error) {
        console.error('Error retrieving certificate:', error);
        res.status(500).json({ error: 'Failed to retrieve certificate: ' + error.message });
    }
};

exports.deleteCertificate = async (req, res) => {
    try {
        const certificate = await certificateModel.getCertificateById(req.params.id);
        if (!certificate) {
            return res.status(404).json({ error: 'Certificate not found' });
        }

        if (certificate.user_id !== req.user.userId) {
            return res.status(403).json({ error: 'You do not have permission to delete this certificate' });
        }

        const deleted = await certificateModel.deleteCertificate(req.params.id);
        if (!deleted) {
            return res.status(500).json({ error: 'Failed to delete certificate' });
        }
        res.json({ message: 'Certificate deleted successfully' });
    } catch (error) {
        console.error('Error deleting certificate:', error);
        res.status(500).json({ error: 'Failed to delete certificate' });
    }
};


exports.getAllCertificates = async (req, res) => {
    try {
        const userId = req.user.userId;

        const certificates = await certificateModel.getAllCertificates(userId);
        // Filter certificates based on user_id
        res.json(certificates);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve certificates' });
    }
};

exports.approveCertificate = async (req, res) => {
    try {
        const { id } = req.params;
        const approved = await certificateModel.approveCertificate(id);
        if (!approved) {
            return res.status(404).json({ error: 'Certificate not found' });
        }
        res.json({ message: 'Certificate approved successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to approve certificate' });
    }
};

exports.revokeCertificate = async (req, res) => {
    try {
        const { id } = req.params;
        const revoked = await certificateModel.revokeCertificate(id);
        if (!revoked) {
            return res.status(404).json({ error: 'Certificate not found' });
        }
        res.json({ message: 'Certificate revoked successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to revoke certificate' });
    }
};

exports.verifyCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    
    const certificate = await certificateModel.getCertificateByNumberOrUniqueId(id);
 

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    res.json(certificate);
  } catch (error) {
    console.error('Error verifying certificate:', error);
    res.status(500).json({ error: 'Failed to verify certificate: ' + error.message });
  }
};
