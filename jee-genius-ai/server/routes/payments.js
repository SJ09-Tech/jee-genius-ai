const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error("FATAL ERROR: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables must be defined in production!");
    process.exit(1);
  } else {
    console.warn("WARNING: Razorpay credentials are missing. Payment routes will fall back to placeholders for development.");
  }
}

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: RAZORPAY_KEY_SECRET || 'rzp_secret_placeholder',
});

// Create an order
router.post('/create-order', auth, async (req, res) => {
  try {
    const { plan } = req.body; // 'pro' or 'annual'
    const amount = plan === 'annual' ? 199900 : 19900; // in paise

    const options = {
      amount,
      currency: 'INR',
      receipt: `receipt_${req.user.userId}_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (err) {
    console.error('Razorpay Error:', err);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
});

// Verify payment webhook/callback
router.post('/verify', auth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;

    const sign = razorpay_order_id + '|' + razorpay_payment_id;
    const secret = RAZORPAY_KEY_SECRET || 'rzp_secret_placeholder';
    const expectedSign = crypto
      .createHmac('sha256', secret)
      .update(sign.toString())
      .digest('hex');

    if (razorpay_signature === expectedSign) {
      // Payment is valid, upgrade the user
      await prisma.user.update({
        where: { id: req.user.userId },
        data: { plan: plan }
      });

      res.json({ success: true, message: 'Payment verified successfully' });
    } else {
      res.status(400).json({ error: 'Invalid payment signature' });
    }
  } catch (err) {
    console.error('Verification Error:', err);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

module.exports = router;
