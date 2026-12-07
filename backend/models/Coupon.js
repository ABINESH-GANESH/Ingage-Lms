const { createFirestoreModel } = require('../config/firestoreModel');

const Coupon = createFirestoreModel('coupons');

module.exports = Coupon;
