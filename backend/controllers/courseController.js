const Course = require('../models/Course');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Review = require('../models/Review');
const Career = require('../models/Career');
const { ensureCourseMigrated } = require('../services/learningMigrationService');

// @desc    Get all courses with search, filters, sorting & pagination
// @route   GET /api/courses
// @access  Public
exports.getCourses = async (req, res, next) => {
  try {
    const {
      search,
      category,
      level,
      priceType, // 'free' or 'paid'
      sort,
      page = 1,
      limit = 12,
    } = req.query;

    const query = { published: true };

    // Search keyword
    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
        { categoryName: { $regex: search.trim(), $options: 'i' } },
        { tags: { $in: [new RegExp(search.trim(), 'i')] } },
      ];
    }

    // Category filter
    if (category && category !== 'all' && category !== 'All Categories') {
      query.categoryName = { $regex: new RegExp(`^${category}$`, 'i') };
    }

    // Level filter
    if (level && level !== 'all' && level !== 'All Levels') {
      query.level = level;
    }

    // Price type filter
    if (priceType === 'free') {
      query.isFree = true;
    } else if (priceType === 'paid') {
      query.isFree = false;
      query.price = { $gt: 0 };
    }

    // Sorting
    let sortOptions = { createdAt: -1 }; // default newest
    if (sort === 'popular' || sort === 'Most Popular') {
      sortOptions = { totalEnrolled: -1 };
    } else if (sort === 'rating' || sort === 'Highest Rated') {
      sortOptions = { rating: -1 };
    } else if (sort === 'price-low') {
      sortOptions = { price: 1 };
    } else if (sort === 'price-high') {
      sortOptions = { price: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Course.countDocuments(query);
    const courses = await Course.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit))
      .populate('instructor', 'name avatar bio');

    // Format courses matching DTO expected by frontend
    const formattedCourses = courses.map((c) => ({
      id: c._id,
      _id: c._id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      shortDescription: c.shortDescription || c.description.slice(0, 120),
      thumbnail: c.thumbnail,
      category: c.categoryName,
      department: c.department || '',
      level: c.level,
      duration: c.duration,
      instructor: c.instructor?.name || c.instructorName || 'INGAGE Faculty',
      instructorAvatar: c.instructor?.avatar || '',
      price: c.price,
      discountPrice: c.discountPrice || c.price,
      isFree: c.isFree,
      rating: c.rating || 5.0,
      reviewCount: c.reviewCount || 0,
      totalEnrolled: c.totalEnrolled || 0,
      totalLessons: c.totalLessons || 0,
      published: c.published,
      createdAt: c.createdAt,
    }));

    res.status(200).json({
      success: true,
      count: formattedCourses.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
      courses: formattedCourses,
      data: formattedCourses, // For compatibility
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single course with curriculum (modules & lessons)
// @route   GET /api/courses/:id
// @access  Public
exports.getCourseById = async (req, res, next) => {
  try {
    const courseId = req.params.id;
    let course = null;

    try {
      course = await Course.findOne({
        $or: [{ _id: courseId }, { id: courseId }, { slug: courseId }],
      });
    } catch {}

    if (!course) {
      try {
        course = await Course.findById(courseId);
      } catch {}
    }

    if (!course) {
      const Career = require('../models/Career');
      try {
        course = await Career.findOne({
          $or: [{ _id: courseId }, { id: courseId }, { slug: courseId }],
        });
      } catch {}

      if (!course) {
        try {
          course = await Career.findById(courseId);
        } catch {}
      }
    }

    if (!course) {
      // Auto-provision Career so it never 404s for any career compass role!
      const Career = require('../models/Career');
      const cleanTitle = String(courseId)
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      course = await Career.create({
        slug: String(courseId),
        title: cleanTitle,
        category: 'Technology',
        level: 'Intermediate',
        duration: '4 Weeks',
        active: true,
      });
    }

    const cId = String(course._id || course.id);
    await ensureCourseMigrated(course, [courseId, cId]);
    const activities = (await Activity.find({ courseId: cId }).sort({ displayOrder: 1 })).filter(
      (a) => a.published !== false
    );

    const curriculum = [
      {
        id: `course-${cId}`,
        _id: `course-${cId}`,
        title: course.title,
        description: course.description || '',
        order: 1,
        lessons: activities.map((a, idx) => ({
          id: a._id || a.id,
          _id: a._id || a.id,
          title: a.title,
          duration: a.duration || '10 min',
          type: a.type,
          isPreview: Boolean(a.isFreePreview),
          order: a.displayOrder || idx + 1,
        })),
      },
    ];

    // Fetch recent reviews
    let reviews = [];
    try {
      reviews = await Review.find({ course: cId, isApproved: true })
        .populate('student', 'name avatar')
        .sort({ createdAt: -1 })
        .limit(10);
    } catch {}

    const formattedCourse = {
      id: cId,
      _id: cId,
      title: course.title,
      description: course.description || course.shortDescription || '',
      shortDescription: course.shortDescription || course.description || '',
      thumbnail: course.thumbnail || course.imageUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
      previewVideo: course.previewVideo || '',
      category: course.categoryName || course.category || 'Technology',
      level: course.level || 'Intermediate',
      duration: course.duration || '4 Weeks',
      instructor: course.instructor?.name || course.instructorName || 'INGAGE Faculty',
      instructorBio: course.instructor?.bio || '',
      instructorAvatar: course.instructor?.avatar || '',
      price: course.price || 0,
      discountPrice: course.discountPrice || course.price || 0,
      isFree: Boolean(course.isFree),
      rating: course.rating || 5.0,
      reviewCount: course.reviewCount || 0,
      totalEnrolled: course.totalEnrolled || 0,
      totalLessons: course.totalLessons || 0,
      learningOutcomes: course.learningOutcomes || [],
      prerequisites: course.prerequisites || [],
      published: course.published !== false,
      curriculum,
      modules: curriculum,
      reviews: reviews.map((r) => ({
        id: r._id,
        studentName: r.student?.name || 'Student',
        studentAvatar: r.student?.avatar || '',
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
      createdAt: course.createdAt || new Date().toISOString(),
    };

    res.status(200).json({
      success: true,
      course: formattedCourse,
      data: formattedCourse,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create course
// @route   POST /api/courses
// @access  Private (Instructor or Admin)
exports.createCourse = async (req, res, next) => {
  try {
    const {
      title,
      description,
      shortDescription,
      categoryName,
      level,
      price,
      discountPrice,
      thumbnail,
      duration,
      learningOutcomes,
      prerequisites,
      tags,
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide course title and description',
      });
    }

    const course = await Course.create({
      title,
      description,
      shortDescription: shortDescription || description.slice(0, 150),
      instructor: req.user._id,
      instructorName: req.user.name,
      categoryName: categoryName || 'General',
      level: level || 'All Levels',
      price: Number(price) || 0,
      discountPrice: Number(discountPrice) || Number(price) || 0,
      isFree: Number(price) === 0,
      thumbnail:
        thumbnail ||
        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
      duration: duration || '10 Hours',
      learningOutcomes: Array.isArray(learningOutcomes) ? learningOutcomes : [],
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
      tags: Array.isArray(tags) ? tags : [],
      status: req.user.role === 'admin' ? 'published' : 'pending',
      published: req.user.role === 'admin',
    });

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Private (Instructor owner or Admin)
exports.updateCourse = async (req, res, next) => {
  try {
    let course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Check ownership
    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this course',
      });
    }

    course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Private (Instructor owner or Admin)
exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this course',
      });
    }

    const cId = String(course._id || course.id || req.params.id);
    const courseKeys = Array.from(
      new Set([String(req.params.id), cId, course.slug ? String(course.slug) : ''].filter(Boolean))
    );

    // Remove course from any Career path assignment
    const allCareers = await Career.find();
    for (const car of allCareers) {
      let changed = false;
      if (Array.isArray(car.courses)) {
        const before = car.courses.length;
        car.courses = car.courses.filter((x) => {
          const itemVal = String(typeof x === 'object' ? x.courseId || x.id || x._id : x);
          return !courseKeys.includes(itemVal);
        });
        if (car.courses.length !== before) changed = true;
      }
      if (Array.isArray(car.assignedCourses)) {
        const before = car.assignedCourses.length;
        car.assignedCourses = car.assignedCourses.filter((x) => {
          const itemVal = String(x.id || x.courseId || x._id);
          return !courseKeys.includes(itemVal);
        });
        if (car.assignedCourses.length !== before) changed = true;
      }
      if (changed) {
        car.assignedCoursesCount = Array.isArray(car.courses) ? car.courses.length : 0;
        await car.save();
      }
    }

    await Enrollment.deleteMany({ course: { $in: courseKeys } });
    await Activity.deleteMany({ courseId: { $in: courseKeys } });
    await ActivityProgress.deleteMany({ courseId: { $in: courseKeys } });
    await Course.findByIdAndDelete(course._id || course.id || req.params.id);

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all categories
// @route   GET /api/courses/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.status(200).json({
      success: true,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course access details for current user
// @route   GET /api/courses/:id/access
// @access  Public / Private (with optionalAuth)
exports.getCourseAccess = async (req, res, next) => {
  try {
    const courseId = String(req.params.id || '').trim();
    const userId = req.user ? String(req.user._id || req.user.id || '') : '';

    const courseDoc =
      (await Course.findOne({
        $or: [{ _id: courseId }, { id: courseId }, { slug: courseId }],
      })) || (await Course.findById(courseId));

    const cId = courseDoc ? String(courseDoc._id || courseDoc.id) : courseId;
    const cSlug = courseDoc?.slug ? String(courseDoc.slug) : '';

    if (courseDoc?.isFree === true) {
      return res.status(200).json({
        courseId: cId,
        hasAccess: true,
        accessType: 'FREE',
        progressPercentage: 0,
        completed: false,
        certificateAvailable: false,
      });
    }

    if (!userId) {
      return res.status(200).json({
        courseId: cId,
        hasAccess: false,
        accessType: 'NONE',
        progressPercentage: 0,
        completed: false,
        certificateAvailable: false,
      });
    }

    if (String(req.user?.role || '').toLowerCase() === 'admin') {
      return res.status(200).json({
        courseId: cId,
        hasAccess: true,
        accessType: 'ADMIN',
        progressPercentage: 0,
        completed: false,
        certificateAvailable: false,
      });
    }

    // Check direct enrollment across both student/user fields and id/slug keys
    const directCandidates = [
      { student: userId, course: cId },
      { user: userId, course: cId },
      ...(cSlug ? [{ student: userId, course: cSlug }, { user: userId, course: cSlug }] : []),
      ...(courseId !== cId && courseId !== cSlug
        ? [{ student: userId, course: courseId }, { user: userId, course: courseId }]
        : []),
    ];
    const enrollment = await Enrollment.findOne({ $or: directCandidates });
    if (enrollment && String(enrollment.status || '').toUpperCase() !== 'REVOKED') {
      return res.status(200).json({
        courseId: cId,
        hasAccess: true,
        accessType: 'DIRECT_COURSE',
        directEnrollmentId: enrollment._id,
        directStatus: enrollment.status || 'ACTIVE',
        progressPercentage: enrollment.progressPercentage || 0,
        completed: !!enrollment.completed,
        certificateAvailable: !!enrollment.certificate,
      });
    }

    // Check career path enrollment containing this course
    const careerEnrollments = await Enrollment.find({
      $or: [{ student: userId }, { user: userId }],
      isCareerPath: true,
    });
    for (const ce of careerEnrollments) {
      if (String(ce.status || '').toUpperCase() === 'REVOKED') continue;
      const career = await Career.findById(ce.career);
      if (!career) continue;
      const allCourseRefs = [
        ...(Array.isArray(career.courses) ? career.courses : []),
        ...(Array.isArray(career.assignedCourses) ? career.assignedCourses : []),
      ];
      const includes = allCourseRefs.some((c) => {
        const ref = String(typeof c === 'object' ? (c.courseId || c.id || c._id) : c || '');
        return ref === cId || (cSlug && ref === cSlug) || ref === courseId;
      });
      if (includes) {
        return res.status(200).json({
          courseId: cId,
          hasAccess: true,
          accessType: 'CAREER_PATH_INCLUDED',
          careerPathId: career._id,
          careerPathName: career.title,
          careerPathSlug: career.slug,
          progressPercentage: ce.progressPercentage || 0,
          completed: !!ce.completed,
          certificateAvailable: false,
        });
      }
    }

    res.status(200).json({
      courseId: cId,
      hasAccess: false,
      accessType: 'NONE',
      progressPercentage: 0,
      completed: false,
      certificateAvailable: false,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get full course curriculum and content with enrollment protection
// @route   GET /api/courses/:id/content
// @access  Public / Private (with optionalAuth)
exports.getCourseContent = async (req, res, next) => {
  try {
    const courseId = req.params.id;
    const userId = req.user?._id || req.user?.id;

    const course =
      (await Course.findOne({
        $or: [{ _id: courseId }, { id: courseId }, { slug: courseId }],
      }).populate('instructor', 'name avatar bio')) ||
      (await Course.findById(courseId).populate('instructor', 'name avatar bio'));

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    let isEnrolled = false;
    let enrollment = null;
    let completedLessonIds = [];

    if (userId) {
      enrollment = await Enrollment.findOne({
        $or: [
          { student: userId, course: courseId },
          { user: userId, course: courseId },
          { student: userId, course: course._id },
        ],
      });
      if (enrollment && enrollment.status !== 'revoked') {
        isEnrolled = true;
        if (Array.isArray(enrollment.completedLessons)) {
          completedLessonIds = enrollment.completedLessons.map((l) => String(l.lesson || l.video || l));
        }
      }
      if (req.user?.role === 'admin') {
        isEnrolled = true;
      }
    }
    if (course.isFree) {
      isEnrolled = true;
    }

    await ensureCourseMigrated(course, [courseId, String(course._id)]);
    const rawActivities = await Activity.find({ courseId: String(course._id) }).sort({ displayOrder: 1 });
    const publishedActivities = (rawActivities || []).filter((a) => a.published !== false);

    const progRows = userId
      ? await ActivityProgress.find({ userId: String(userId), courseId: String(course._id) })
      : [];
    const completedIds = progRows.filter((p) => p.completed).map((p) => String(p.activityId));

    const activityItems = publishedActivities.map((a, idx) => {
      const aId = String(a._id || a.id);
      const isUnlocked = isEnrolled || Boolean(a.isFreePreview);
      return {
        id: aId,
        title: a.title,
        description: a.description || '',
        lessonType: a.type,
        type: a.type,
        contentUrl: isUnlocked ? (a.videoUrl || a.documentUrl || null) : null,
        duration: a.duration || '10 min',
        durationSeconds: Number(a.durationSeconds || 600),
        freePreview: Boolean(a.isFreePreview),
        locked: !isUnlocked,
        required: a.type === 'CHECK' || a.isRequired !== false,
        displayOrder: a.displayOrder || idx + 1,
        completed: completedIds.includes(aId),
      };
    });

    const sections = [
      {
        id: `course-${course._id}`,
        title: course.title,
        description: course.description || '',
        displayOrder: 1,
        lessons: activityItems,
      },
    ];

    res.status(200).json({
      id: course._id,
      title: course.title,
      slug: course.slug || '',
      description: course.description,
      category: course.categoryName,
      level: course.level,
      duration: course.duration,
      instructor: course.instructor?.name || course.instructorName || 'INGAGE Faculty',
      price: course.price,
      finalPrice: course.discountPrice || course.price,
      isEnrolled,
      progressPercentage:
        activityItems.length > 0
          ? Math.min(100, Math.round((completedIds.length / activityItems.length) * 100))
          : enrollment?.progressPercentage || 0,
      completedLessonIds: completedIds,
      sections,
    });
  } catch (error) {
    next(error);
  }
};


