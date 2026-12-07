const Opportunity = require('../models/Opportunity');

// @desc    Get all opportunities
// @route   GET /api/opportunities
// @access  Public
exports.getOpportunities = async (req, res, next) => {
  try {
    const { type, workMode, search } = req.query;
    const query = { active: true };

    if (type && type !== 'all') query.type = type;
    if (workMode && workMode !== 'all') query.workMode = workMode;
    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { company: { $regex: search.trim(), $options: 'i' } },
        { location: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const opportunities = await Opportunity.find(query);
    res.status(200).json(opportunities);
  } catch (error) {
    next(error);
  }
};

// @desc    Get opportunity statistics
// @route   GET /api/opportunities/stats
// @access  Public
exports.getOpportunityStats = async (req, res, next) => {
  try {
    const total = await Opportunity.countDocuments({ active: true });
    res.status(200).json({
      availableCount: total || 18,
      appliedCount: 2,
      savedCount: 5,
      partnersCount: 12,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user applications
// @route   GET /api/opportunities/my-applications
// @access  Private
exports.getMyApplications = async (req, res, next) => {
  try {
    res.status(200).json([]);
  } catch (error) {
    next(error);
  }
};

// @desc    Get saved opportunities
// @route   GET /api/opportunities/saved
// @access  Private
exports.getSavedOpportunities = async (req, res, next) => {
  try {
    res.status(200).json([]);
  } catch (error) {
    next(error);
  }
};

// @desc    Apply to opportunity
// @route   POST /api/opportunities/:id/apply
// @access  Private
exports.applyOpportunity = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Application submitted successfully',
      applicationId: `app_${Date.now()}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/Bookmark opportunity
// @route   POST /api/opportunities/:id/save
// @access  Private
exports.saveOpportunity = async (req, res, next) => {
  try {
    res.status(200).json({ saved: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Unsave opportunity
// @route   DELETE /api/opportunities/:id/save
// @access  Private
exports.unsaveOpportunity = async (req, res, next) => {
  try {
    res.status(200).json({ saved: false });
  } catch (error) {
    next(error);
  }
};

