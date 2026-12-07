const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');

const generateCertificateId = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let certId = 'ING-';
  for (let i = 0; i < 8; i++) {
    certId += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return certId;
};

function formatCert(c) {
  return {
    id: String(c._id || c.id),
    _id: String(c._id || c.id),
    certificateNumber: c.certificateNumber,
    verificationCode: c.verificationCode,
    studentName: c.studentName,
    courseId: c.course?._id || c.course,
    courseTitle: c.courseTitle || c.course?.title || 'Course',
    courseName: c.courseTitle || c.course?.title || 'Course',
    badgeTitle: c.badgeTitle || `${c.courseTitle || 'Course'} Badge`,
    courseCategory: c.course?.categoryName || 'EdTech',
    courseDuration: c.course?.duration || '10 Hours',
    instructor: c.instructorName || 'INGAGE EDUTECH Faculty',
    completionDate: c.completionDate,
    formattedDate: new Date(c.completionDate || c.issueDate || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    issuedAt: c.issueDate,
    status: c.status || 'valid',
    verificationUrl: `/certificate/verify/${c.verificationCode}`,
    downloadUrl: `/api/certificates/${c._id}/download`,
  };
}

// @desc    Get all certificates earned by logged-in student
// @route   GET /api/certificates/my-certificates or /api/certificates/my
// @access  Private
exports.getMyCertificates = async (req, res, next) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const certificates = await Certificate.find({
      $or: [{ student: userId }, { user: userId }],
    })
      .populate('course', 'title categoryName thumbnail duration instructorName')
      .sort({ issueDate: -1 });

    const formatted = certificates.map(formatCert);
    res.status(200).json({
      success: true,
      certificates: formatted,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single certificate by ID
// @route   GET /api/certificates/:id
// @access  Private
exports.getCertificateById = async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id).populate(
      'course',
      'title categoryName thumbnail duration instructorName'
    );
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }
    res.status(200).json(formatCert(cert));
  } catch (error) {
    next(error);
  }
};

// @desc    Get student certificate for a specific course
// @route   GET /api/certificates/course/:courseId
// @access  Private
exports.getCourseCertificate = async (req, res, next) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { courseId } = req.params;
    const cert = await Certificate.findOne({
      $or: [
        { student: userId, course: String(courseId) },
        { user: userId, course: String(courseId) },
      ],
    }).populate('course', 'title categoryName thumbnail duration instructorName');

    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found for this course yet.' });
    }
    res.status(200).json(formatCert(cert));
  } catch (error) {
    next(error);
  }
};

// @desc    Generate certificate for completed course
// @route   POST /api/certificates/generate (or /generate/:courseId or /claim/:courseId)
// @access  Private (Student)
exports.generateCertificate = async (req, res, next) => {
  try {
    const courseId = req.params.courseId || req.body.courseId;
    const studentId = String(req.user._id || req.user.id);

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Please provide courseId' });
    }

    const enrollment = await Enrollment.findOne({
      $or: [
        { student: studentId, course: String(courseId) },
        { user: studentId, course: String(courseId) },
      ],
    });
    if (!enrollment) {
      return res.status(403).json({ success: false, message: 'You are not enrolled in this course.' });
    }

    if ((enrollment.progressPercentage || 0) < 100 && !enrollment.completed) {
      return res.status(400).json({
        success: false,
        message: `Course is only ${enrollment.progressPercentage || 0}% completed. Complete all required activities to unlock your certificate.`,
      });
    }

    const existingCert = await Certificate.findOne({
      $or: [
        { student: studentId, course: String(courseId) },
        { user: studentId, course: String(courseId) },
      ],
    });
    if (existingCert) {
      return res.status(200).json(formatCert(existingCert));
    }

    const course = await Course.findById(courseId).populate('instructor', 'name');
    const user = await User.findById(studentId);

    const certificateNumber = generateCertificateId();
    const verificationCode = 'VER-' + Math.random().toString(36).substring(2, 10).toUpperCase();

    const certificate = await Certificate.create({
      student: studentId,
      user: studentId,
      course: String(courseId),
      instructor: course?.instructor?._id || 'admin',
      certificateNumber,
      verificationCode,
      studentName: user?.name || 'Student',
      userName: user?.name || 'Student',
      userEmail: user?.email || '',
      courseTitle: course?.title || 'Course',
      badgeTitle: `${course?.title || 'Course'} Completion Badge`,
      instructorName: course?.instructor?.name || course?.instructorName || 'INGAGE EDUTECH Faculty',
      completionDate: enrollment.completedAt || new Date().toISOString(),
      issueDate: new Date().toISOString(),
      status: 'valid',
    });

    enrollment.certificate = certificate._id;
    await enrollment.save();

    res.status(201).json(formatCert(certificate));
  } catch (error) {
    next(error);
  }
};

// @desc    Public verification of certificate
// @route   GET /api/certificates/verify/:certificateId (or ?code=)
// @access  Public
exports.verifyCertificate = async (req, res, next) => {
  try {
    const queryCode = req.params.certificateId || req.query.code;

    if (!queryCode) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: 'Please provide a valid certificate ID or verification code.',
      });
    }

    const cert = await Certificate.findOne({
      $or: [
        { certificateNumber: queryCode.trim() },
        { verificationCode: queryCode.trim() },
      ],
    }).populate('course', 'title categoryName duration');

    if (!cert) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: 'No active INGAGE EDUTECH certificate found matching this verification code.',
      });
    }

    res.status(200).json({
      success: true,
      valid: cert.status === 'valid',
      status: cert.status,
      certificateNumber: cert.certificateNumber,
      verificationCode: cert.verificationCode,
      studentName: cert.studentName,
      courseName: cert.courseTitle,
      badgeTitle: cert.badgeTitle || `${cert.courseTitle} Badge`,
      courseCategory: cert.course?.categoryName || 'Professional Technology',
      courseDuration: cert.course?.duration || '10 Hours',
      instructor: cert.instructorName,
      completionDate: cert.completionDate,
      issueDate: cert.issueDate,
      formattedDate: new Date(cert.completionDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    });
  } catch (error) {
    next(error);
  }
};
