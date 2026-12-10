const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Activity = require('../models/Activity');
const Certificate = require('../models/Certificate');

// @desc    Enroll in a course
// @route   POST /api/enrollments
// @access  Private (Student)
exports.enrollCourse = async (req, res, next) => {
  try {
    const { courseId } = req.body;

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Please provide courseId' });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
    });

    if (existingEnrollment) {
      return res.status(200).json({
        success: true,
        message: 'Already enrolled in this course',
        enrollment: existingEnrollment,
      });
    }

    // Count total activities in this course
    const totalActivities = await Activity.countDocuments({ courseId: String(courseId), published: true });

    // First activity as lastAccessedActivityId
    const firstActivity = await Activity.findOne({ courseId: String(courseId) }).sort({ displayOrder: 1 });

    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: courseId,
      totalLessonsCount: totalActivities,
      lastAccessedLesson: firstActivity?._id,
      lastAccessedActivityId: firstActivity?._id,
    });

    // Increment course totalEnrolled count
    await Course.findByIdAndUpdate(courseId, { $inc: { totalEnrolled: 1 } });

    res.status(201).json({
      success: true,
      message: 'Successfully enrolled in course',
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all courses enrolled by current user
// @route   GET /api/enrollments/my-courses (or /api/my-learning)
// @access  Private
exports.getMyEnrolledCourses = async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const userId = String(req.user._id || req.user.id || '');
    const enrollments = await Enrollment.find({
      $or: [{ student: userId }, { user: userId }],
    })
      .populate({
        path: 'course',
        select: 'title slug thumbnail categoryName level duration instructorName instructor price rating totalLessons totalActivities',
        populate: { path: 'instructor', select: 'name avatar' },
      })
      .populate('certificate', 'certificateNumber verificationCode issueDate pdfUrl')
      .sort({ lastAccessedAt: -1 });

    const seenCourseIds = new Set();
    const formatted = enrollments
      .filter((e) => {
        if (!e || !e.course || typeof e.course !== 'object') return false;
        const cId = String(e.course._id || e.course.id || '');
        if (!cId || !e.course.title) return false;
        if (String(e.status || '').toUpperCase() === 'REVOKED') return false;
        if (seenCourseIds.has(cId)) return false;
        seenCourseIds.add(cId);
        return true;
      })
      .map((e) => {
        const progress = Math.min(100, Math.max(0, Number(e.progressPercentage || 0)));
        const isDone = Boolean(e.completed || progress >= 100);
        return {
          id: e._id,
          enrollmentId: e._id,
          courseId: e.course._id,
          courseTitle: e.course.title,
          title: e.course.title,
          courseSlug: e.course.slug || e.course._id,
          thumbnail: e.course.thumbnail,
          category: e.course.categoryName || e.course.category || 'Technology',
          level: e.course.level || 'Intermediate',
          duration: e.course.duration || '4 Weeks',
          instructor: e.course.instructor?.name || e.course.instructorName || 'INGAGE Faculty',
          status: isDone ? 'COMPLETED' : 'ACTIVE',
          progress,
          progressPercentage: progress,
          completedLessons: e.completedLessonsCount || 0,
          totalLessons: e.totalLessonsCount || e.course.totalActivities || e.course.totalLessons || 1,
          completed: isDone,
          completedAt: e.completedAt,
          enrolledAt: e.enrolledAt || e.createdAt,
          lastAccessedAt: e.lastAccessedAt,
          accessType: e.careerPathId ? 'CAREER_PATH_INCLUDED' : 'DIRECT_COURSE',
          careerPathId: e.careerPathId || null,
          certificate: e.certificate,
        };
      });

    if (req.originalUrl && req.originalUrl.includes('my-enrollments')) {
      return res.status(200).json(formatted);
    }

    res.status(200).json({
      success: true,
      count: formatted.length,
      enrollments: formatted,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check enrollment status for a course
// @route   GET /api/enrollments/check/:courseId
// @access  Private
exports.checkEnrollment = async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: req.params.courseId,
    });

    res.status(200).json({
      success: true,
      isEnrolled: !!enrollment,
      enrollment,
    });
  } catch (error) {
    next(error);
  }
};

