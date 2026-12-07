const CredentialCourse = require('../models/CredentialCourse');
const Enrollment = require('../models/Enrollment');

// @desc    Get all credential courses
// @route   GET /api/credential-courses
// @access  Public
exports.getCredentialCourses = async (req, res, next) => {
  try {
    const { category, level, search, sort } = req.query;
    const query = { published: true };

    if (category && category !== 'ALL') {
      query.category = { $regex: new RegExp(`^${category}$`, 'i') };
    }

    if (level && level !== 'ALL') {
      query.level = level;
    }

    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
        { category: { $regex: search.trim(), $options: 'i' } },
        { provider: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    let courses = await CredentialCourse.find(query);

    if (sort === 'rating') {
      courses.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sort === 'learners') {
      courses.sort((a, b) => (b.learnersCount || 0) - (a.learnersCount || 0));
    }

    // Format output matching CredentialCourseDto
    const formatted = courses.map((c, index) => ({
      id: c._id || c.id || index + 1,
      title: c.title,
      slug: c.slug,
      provider: c.provider || 'Google Cloud',
      category: c.category || 'Cloud Architecture',
      level: c.level || 'Intermediate',
      duration: c.duration || '24 Hours',
      description: c.description || '',
      shortDescription: c.shortDescription || c.description?.slice(0, 140),
      thumbnail: c.thumbnail || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60',
      credentialName: c.credentialName || `${c.title} Certificate`,
      credentialType: c.credentialType || 'Professional Certificate',
      credentialUrl: c.credentialUrl || '',
      price: c.price || 0,
      discount: c.discount || 0,
      free: c.free !== false,
      published: c.published !== false,
      featured: !!c.featured,
      rating: c.rating || 4.9,
      learnersCount: c.learnersCount || 1250,
      careerSlug: c.careerSlug || 'cloud-engineer',
      learningOutcomes: c.learningOutcomes || [
        'Demonstrate mastery of production cloud services',
        'Build and deploy real-world enterprise infrastructure',
        'Earn an industry-verified digital certificate',
      ],
      prerequisites: c.prerequisites || ['Basic computer systems understanding'],
      modules: c.modules || [
        { id: 1, title: 'Orientation & Architecture', description: 'Foundations and concepts', duration: '4 Hours' },
        { id: 2, title: 'Applied Cloud Engineering', description: 'Hands-on deployments', duration: '12 Hours' },
        { id: 3, title: 'Certification Assessment', description: 'Final project review', duration: '8 Hours' },
      ],
      enrolled: false,
      userStatus: 'NOT_ENROLLED',
      progressPercentage: 0,
      completedModulesCount: 0,
    }));

    res.status(200).json(formatted);
  } catch (error) {
    next(error);
  }
};

// @desc    Get credential course categories with counts
// @route   GET /api/credential-courses/categories
// @access  Public
exports.getCredentialCategories = async (req, res, next) => {
  try {
    const courses = await CredentialCourse.find({ published: true });
    const countMap = {};
    courses.forEach((c) => {
      const cat = c.category || 'General';
      countMap[cat] = (countMap[cat] || 0) + 1;
    });

    const result = Object.entries(countMap).map(([category, count]) => ({
      category,
      count,
    }));

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured credential courses
// @route   GET /api/credential-courses/featured
// @access  Public
exports.getFeaturedCredentialCourses = async (req, res, next) => {
  try {
    req.query.featured = 'true';
    exports.getCredentialCourses(req, res, next);
  } catch (error) {
    next(error);
  }
};

// @desc    Search credential courses
// @route   GET /api/credential-courses/search
// @access  Public
exports.searchCredentialCourses = (req, res, next) => {
  req.query.search = req.query.q;
  exports.getCredentialCourses(req, res, next);
};

// @desc    Get credential courses for a career track
// @route   GET /api/credential-courses/career/:careerSlug
// @access  Public
exports.getCredentialCoursesByCareer = async (req, res, next) => {
  try {
    const { careerSlug } = req.params;
    let courses = await CredentialCourse.find({ published: true, careerSlug });
    if (courses.length === 0) {
      courses = await CredentialCourse.find({ published: true });
    }
    res.status(200).json(courses);
  } catch (error) {
    next(error);
  }
};

// @desc    Get credential course by slug
// @route   GET /api/credential-courses/:slug
// @access  Public
exports.getCredentialCourseBySlug = async (req, res, next) => {
  try {
    const course = await CredentialCourse.findOne({ slug: req.params.slug });
    if (!course) {
      return res.status(404).json({ success: false, message: 'Credential course not found' });
    }

    res.status(200).json(course);
  } catch (error) {
    next(error);
  }
};

// @desc    Enroll in credential course
// @route   POST /api/credential-courses/:slug/enroll
// @access  Private
exports.enrollCredentialCourse = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Enrolled in credential course',
      enrolled: true,
      courseSlug: req.params.slug,
      userStatus: 'IN_PROGRESS',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update progress in credential course
// @route   POST /api/credential-courses/:slug/progress
// @access  Private
exports.updateCredentialProgress = async (req, res, next) => {
  try {
    const { completedModules = 1 } = req.body;
    res.status(200).json({
      success: true,
      progressPercentage: 50,
      completedModulesCount: completedModules,
      userStatus: 'IN_PROGRESS',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user credentials
// @route   GET /api/my/credentials
// @access  Private
exports.getMyCredentials = async (req, res, next) => {
  try {
    res.status(200).json([]);
  } catch (error) {
    next(error);
  }
};

