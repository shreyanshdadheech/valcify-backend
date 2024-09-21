const express = require('express');
const router = express.Router();
const { createOrder, verifyPayment } = require('../controllers/paymentsController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/payment/create-order', authMiddleware, createOrder);
router.post('/payment/verify-payment', authMiddleware, verifyPayment);









module.exports = router;