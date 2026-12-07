const Project = require('../models/Project');

// @desc    Get all active projects
// @route   GET /api/projects
// @access  Public
exports.getProjects = async (req, res, next) => {
  try {
    const { industry, category } = req.query;
    const query = { active: true };

    if (industry && industry !== 'All') {
      query.industry = industry;
    }
    if (category && category !== 'All') {
      query.category = category;
    }

    const projects = await Project.find(query);
    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
};

// @desc    Get project by slug
// @route   GET /api/projects/:slug
// @access  Public
exports.getProjectBySlug = async (req, res, next) => {
  try {
    let project = await Project.findOne({ slug: req.params.slug });
    if (!project) {
      project = await Project.findById(req.params.slug);
    }
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

