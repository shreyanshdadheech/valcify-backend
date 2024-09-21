const express = require('express');
const { verifyCertificate,issueCertificate, updateCertificate, getAllCertificates, getCertificate, deleteCertificate, approveCertificate, revokeCertificate } = require('../controllers/certificateController');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();

// Route for issuing a certificate with file upload
router.post('/certificate/issue', authMiddleware, issueCertificate);

router.put('/certificate/update/:id', authMiddleware, updateCertificate);

router.get('/certificates', authMiddleware, getAllCertificates);

router.get('/certificate/:id', getCertificate);
router.get('/verify/:id', verifyCertificate);
router.delete('/certificate/:id', authMiddleware, deleteCertificate);

// New routes for approve and revoke actions
router.post('/certificates/approve/:id', authMiddleware, approveCertificate);

router.post('/certificates/revoke/:id', authMiddleware, revokeCertificate);

module.exports = router;