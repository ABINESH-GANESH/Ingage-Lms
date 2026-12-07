const express = require('express');
const router = express.Router();
const {
  validateCoupon,
  createOrder,
  createCareerOrder,
  verifyPayment,
  getMyPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

// Coupon validation
router.post('/coupon/validate', protect, validateCoupon);
router.post('/validate', protect, validateCoupon);

// Course order creation
router.post('/create-order', protect, createOrder);
router.post('/order', protect, createOrder);

// Career path order creation
router.post('/career/create', protect, createCareerOrder);
router.post('/career/order', protect, createCareerOrder);

// Payment signature verification
router.post('/verify', protect, verifyPayment);

// My payments history
router.get('/my-payments', protect, getMyPayments);

module.exports = router;
