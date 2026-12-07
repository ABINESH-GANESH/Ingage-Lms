const Program = require('../models/Program');

// @desc    Get all company programs
// @route   GET /api/programs
// @access  Public
exports.getPrograms = async (req, res, next) => {
  try {
    const { type } = req.query;
    const query = { isActive: true };

    if (type) {
      query.type = type;
    }

    const programs = await Program.find(query)
      .populate('relatedCourses', 'title thumbnail duration')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: programs.length,
      programs,
      data: programs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single program by slug or ID
// @route   GET /api/programs/:idOrSlug
// @access  Public
exports.getProgram = async (req, res, next) => {
  try {
    const param = req.params.idOrSlug;
    let program = null;

    if (param.match(/^[0-9a-fA-F]{24}$/)) {
      program = await Program.findById(param).populate('relatedCourses');
    } else {
      program = await Program.findOne({ slug: param }).populate('relatedCourses');
    }

    if (!program) {
      return res.status(404).json({ success: false, message: 'Program not found' });
    }

    res.status(200).json({
      success: true,
      program,
      data: program,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create program
// @route   POST /api/programs
// @access  Private (Admin)
exports.createProgram = async (req, res, next) => {
  try {
    const {
      title,
      type,
      description,
      learningOutcomes,
      duration,
      eligibility,
      coordinator,
      coordinatorEmail,
      banner,
      isFree,
      price,
    } = req.body;

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const program = await Program.create({
      title,
      slug,
      type,
      description,
      learningOutcomes: learningOutcomes || [],
      duration: duration || '12 Weeks',
      eligibility: eligibility || 'Open to all engineering & IT students',
      coordinator: coordinator || 'INGAGE EDUTECH Academic Council',
      coordinatorEmail: coordinatorEmail || 'programs@ingageedutech.com',
      banner: banner || 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&auto=format&fit=crop&q=80',
      isFree: isFree !== undefined ? isFree : true,
      price: price || 0,
    });

    res.status(201).json({
      success: true,
      message: 'Program created successfully',
      program,
    });
  } catch (error) {
    next(error);
  }
};

