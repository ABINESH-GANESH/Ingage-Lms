const Razorpay = require('razorpay');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const key_id = process.env.RAZORPAY_KEY_ID || '';
const key_secret = process.env.RAZORPAY_KEY_SECRET || '';

const razorpay =
  key_id && key_secret
    ? new Razorpay({
        key_id,
        key_secret,
      })
    : null;

module.exports = {
  razorpay,
  key_id,
  key_secret,
};

