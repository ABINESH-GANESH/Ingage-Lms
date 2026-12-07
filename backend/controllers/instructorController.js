const Course = require('../models/Course');
const Activity = require('../models/Activity');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Payment = require('../models/Payment');
const InstructorPayout = require('../models/InstructorPayout');

// @desc    Get instructor dashboard overview & KPIs
// @route   GET /api/instructor/stats
// @access  Private (Instructor)
exports.getInstructorStats = async (req, res, next) => {
  try {
    const instructorId = req.user._id;

    const totalCourses = await Course.countDocuments({ instructor: instructorId });
    const publishedCourses = await Course.countDocuments({
      instructor: instructorId,
      published: true,
    });
    const draftCourses = await Course.countDocuments({
      instructor: instructorId,
      published: false,
    });

    // Courses by instructor
    const courses = await Course.find({ instructor: instructorId }).select('_id price totalEnrolled');
    const courseIds = courses.map((c) => c._id);

    const totalEnrollments = courses.reduce((sum, c) => sum + (c.totalEnrolled || 0), 0);

    // Calculate instructor revenue (70% share of course sales)
    const successfulPayments = await Payment.find({
      course: { $in: courseIds },
      status: 'successful',
    });

    const grossSales = successfulPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const instructorEarnings = Math.round(grossSales * 0.7);

    // Pending assignments needing grading
    const pendingSubmissions = await Submission.countDocuments({
      course: { $in: courseIds },
      status: { $in: ['Submitted', 'Pending', 'Under Review'] },
    });

    res.status(200).json({
      success: true,
      stats: {
        totalCourses,
        publishedCourses,
        draftCourses,
        totalEnrollments,
        totalStudents: totalEnrollments,
        revenue: instructorEarnings,
        grossSales,
        pendingAssignments: pendingSubmissions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all courses created by this instructor
// @route   GET /api/instructor/courses
// @access  Private (Instructor)
exports.getInstructorCourses = async (req, res, next) => {
  try {
    const courses = await Course.find({ instructor: req.user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get students enrolled in instructor courses
// @route   GET /api/instructor/students
// @access  Private (Instructor)
exports.getInstructorStudents = async (req, res, next) => {
  try {
    const myCourses = await Course.find({ instructor: req.user._id }).select('_id');
    const courseIds = myCourses.map((c) => c._id);

    const enrollments = await Enrollment.find({ course: { $in: courseIds } })
      .populate('student', 'name email avatar xp currentStreak')
      .populate('course', 'title categoryName')
      .sort({ lastAccessedAt: -1 });

    const students = enrollments.map((e) => ({
      enrollmentId: e._id,
      studentId: e.student?._id,
      name: e.student?.name || 'Student',
      email: e.student?.email,
      avatar: e.student?.avatar,
      xp: e.student?.xp,
      currentStreak: e.student?.currentStreak,
      courseTitle: e.course?.title,
      progress: e.progressPercentage,
      completed: e.completed,
      enrolledAt: e.enrolledAt,
      lastActive: e.lastAccessedAt,
    }));

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending submissions for instructor's courses
// @route   GET /api/instructor/submissions/pending
// @access  Private (Instructor)
exports.getPendingSubmissions = async (req, res, next) => {
  try {
    const myCourses = await Course.find({ instructor: req.user._id }).select('_id');
    const courseIds = myCourses.map((c) => c._id);

    const submissions = await Submission.find({
      course: { $in: courseIds },
      status: { $in: ['Submitted', 'Pending', 'Under Review'] },
    })
      .populate('student', 'name email avatar')
      .populate('course', 'title')
      .populate('assignment', 'title totalMarks passingMarks deadline')
      .sort({ submittedAt: 1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get instructor earnings & payouts
// @route   GET /api/instructor/earnings
// @access  Private (Instructor)
exports.getInstructorEarnings = async (req, res, next) => {
  try {
    const myCourses = await Course.find({ instructor: req.user._id });
    const courseIds = myCourses.map((c) => c._id);

    const payments = await Payment.find({
      course: { $in: courseIds },
      status: 'successful',
    }).populate('course', 'title price');

    const totalGross = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalEarned = Math.round(totalGross * 0.7);

    const payouts = await InstructorPayout.find({ instructor: req.user._id }).sort({ requestedAt: -1 });
    const paidOut = payouts
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    const pendingPayout = totalEarned - paidOut;

    res.status(200).json({
      success: true,
      earnings: {
        totalGross,
        totalEarned,
        paidOut,
        pendingPayout,
        salesCount: payments.length,
      },
      payouts,
      transactions: payments.slice(0, 20),
    });
  } catch (error) {
    next(error);
  }
};

