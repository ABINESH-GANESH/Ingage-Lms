const Career = require('../models/Career');
const Project = require('../models/Project');

// @desc    Get explore navigation data (careers & projects)
// @route   GET /api/explore
// @access  Public
exports.getExploreData = async (req, res, next) => {
  try {
    const [careers, projects] = await Promise.all([
      Career.find({ active: true }),
      Project.find({ active: true }),
    ]);

    const formattedCareers = careers.slice(0, 10).map((c, idx) => ({
      id: c._id || c.id || idx + 1,
      title: c.title,
      slug: c.slug,
      category: c.category || 'Engineering',
      trending: !!c.popular,
      icon: c.icon || 'Laptop',
    }));

    const formattedProjects = projects.slice(0, 10).map((p, idx) => ({
      id: p._id || p.id || idx + 1,
      title: p.title,
      slug: p.slug,
      category: p.category || 'Full Stack',
      industry: p.industry || 'Tech',
    }));

    res.status(200).json({
      careers: formattedCareers,
      projects: formattedProjects,
    });
  } catch (error) {
    next(error);
  }
};

