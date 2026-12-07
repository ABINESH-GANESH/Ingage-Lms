const { createFirestoreModel } = require('../config/firestoreModel');

const Review = createFirestoreModel('reviews');

module.exports = Review;
