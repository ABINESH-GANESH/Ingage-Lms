const ContactEnquiry = require('../models/ContactEnquiry');

// @desc    Submit a Contact & Enquiry form
// @route   POST /api/contact
// @access  Public
exports.submitContactEnquiry = async (req, res, next) => {
  try {
    const {
      enquiryCategory,
      fullName,
      email,
      countryCode,
      phone,
      roleType,
      organization,
      interestedCourse,
      participants,
      message,
      attachmentUrl,
      attachmentName,
      attachmentSize,
    } = req.body || {};

    if (!fullName || !String(fullName).trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (!phone || !String(phone).trim()) {
      return res.status(400).json({ success: false, message: 'Phone number is required.' });
    }
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message and requirements are required.' });
    }

    const enquiry = await ContactEnquiry.create({
      enquiryCategory: String(enquiryCategory || 'General Enquiry').trim(),
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      countryCode: String(countryCode || '+91').trim(),
      phone: String(phone).trim(),
      roleType: String(roleType || 'Student').trim(),
      organization: String(organization || '').trim(),
      interestedCourse: String(interestedCourse || '').trim(),
      participants: String(participants || '').trim(),
      message: String(message).trim(),
      attachmentUrl: attachmentUrl ? String(attachmentUrl).trim() : '',
      attachmentName: attachmentName ? String(attachmentName).trim() : '',
      attachmentSize: Number(attachmentSize || 0),
      status: 'NEW',
      createdAt: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you for contacting InGage! Your enquiry has been submitted successfully. Our team will get back to you.',
      id: enquiry._id || enquiry.id,
    });
  } catch (error) {
    next(error);
  }
};
