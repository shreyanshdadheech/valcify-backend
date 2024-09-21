const razorpay = require('razorpay');
const paymentModel = require('../models/paymentModel');
const subscriptionModel = require('../models/subscriptionModel');
const planModel = require('../models/planModel');
const userModel = require('../models/userModel');
const crypto = require('crypto');

const instance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Function to create an order
exports.createOrder = async (req, res) => {
  const { userId, planId } = req.body;

  if (!userId || !planId) {
    return res.status(400).json({ error: 'User ID and Plan ID are required' });
  }

  try {
    const plan = await planModel.getPlanById(planId);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const options = {
      amount: plan.price * 100, // Amount in paise
      currency: 'INR',
      receipt: `order_${userId}_${planId}`,
      payment_capture: 0, // Manual capture
    };

    const order = await instance.orders.create(options);

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'An error occurred while creating the order. Please try again later.' });
  }
};

// Function to verify payment and handle subscription
exports.verifyPayment = async (req, res) => {
  const { userId, planName, amount, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

  if (!userId || !planName || !amount || !razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing required payment information' });
  }

  try {
    // Map planName to planId
    let planId = 0;
    if (planName === 'Valcify') {
      planId = 1; // Monthly plan
    } else if (planName === 'Valcify+') {
      planId = 2; // Yearly plan
    } else {
      return res.status(400).json({ error: 'Invalid plan name' });
    }

    // Verify Razorpay signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      // Fetch payment details from Razorpay
      const payment = await instance.payments.fetch(razorpay_payment_id);

      // Check if payment is authorized
      if (payment.status === 'authorized') {
        // Capture payment manually
        const captureResponse = await instance.payments.capture(razorpay_payment_id, amount);

        if (captureResponse.status === 'captured') {
          
          
          
          const currentSubscription = await subscriptionModel.getSubscriptionByUserId(userId);
          const currentDate = new Date();
          let newExpiryDate;

         
          if (planName === 'Valcify') {
            newExpiryDate = new Date(currentDate.setDate(currentDate.getDate() + 365));
          } else if (planName === 'Valcify+') {
          
            newExpiryDate = new Date(currentDate.setDate(currentDate.getDate() + 365));
          }

          if (currentSubscription) {
            const currentEndDate = new Date(currentSubscription.end_date);

           
            if (currentEndDate > new Date()) {
              newExpiryDate = new Date(currentEndDate.setDate(currentEndDate.getDate() + 365));
            }

          
            await subscriptionModel.updateSubscription(userId, planId, newExpiryDate);
          } else {
           
            await subscriptionModel.createSubscription(userId, planId, new Date(), newExpiryDate);
          }

         
          await paymentModel.createPayment(razorpay_payment_id, userId, planId, amount, 'Successful', razorpay_order_id);

          // Update user plan
          await userModel.updatePlan(userId, planName);

          res.json({ status: 'Payment successful', subscriptionEndDate: newExpiryDate });
        } else {
          // Capture failed
          await paymentModel.createPayment(razorpay_payment_id, userId, planId, amount, 'Failed', razorpay_order_id);
          res.status(400).json({ status: 'Payment capture failed' });
        }
      } else {
        // Payment not authorized
        await paymentModel.createPayment(razorpay_payment_id, userId, planId, amount, 'Failed', razorpay_order_id);
        res.status(400).json({ status: 'Payment not authorized' });
      }
    } else {
      // Signature mismatch
      await paymentModel.createPayment(razorpay_payment_id, userId, planId, amount, 'Failed', razorpay_order_id);
      res.status(400).json({ status: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Verification Error:', error);
    res.status(500).json({ status: 'An error occurred during payment verification. Please contact support.' });
  }
};

