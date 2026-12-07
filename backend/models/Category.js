const { createFirestoreModel } = require('../config/firestoreModel');

const Category = createFirestoreModel('categories');

module.exports = Category;
