const express = require('express');
const router = express.Router();
const { submitContactEnquiry } = require('../controllers/contactController');

router.post('/', submitContactEnquiry);

module.exports = router;
