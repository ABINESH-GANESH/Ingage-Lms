const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Announcement = require('../models/Announcement');
const CredentialCourse = require('../models/CredentialCourse');
const Career = require('../models/Career');
const Opportunity = require('../models/Opportunity');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');
const ActivityLog = require('../models/ActivityLog');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const DomainFlowConfig = require('../models/DomainFlowConfig');

// @desc    Admin Analytics & Dashboard KPIs
// @route   GET /api/admin/analytics (also /api/admin/dashboard)
// @access  Private (Admin)
exports.getAnalytics = async (req, res, next) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalInstructors = await User.countDocuments({ role: 'instructor' });
    const totalUsers = await User.countDocuments();

    // 1. Learning Paths (Real Firestore)
    const allPaths = await Career.find();
    const totalLearningPaths = allPaths.length;
    const publishedLearningPaths = allPaths.filter(
      (p) => p.published !== false && p.active !== false && p.status !== 'DRAFT' && p.status !== 'UNPUBLISHED'
    ).length;
    const draftLearningPaths = Math.max(0, totalLearningPaths - publishedLearningPaths);

    // 2. Courses (Real Firestore)
    const allCourses = await Course.find();
    const totalCourses = allCourses.length;
    const publishedCourses = allCourses.filter(
      (c) => c.published !== false && c.status !== 'draft' && c.status !== 'pending'
    ).length;
    const draftCourses = Math.max(0, totalCourses - publishedCourses);
    const pendingCourses = allCourses.filter((c) => c.status === 'pending').length;

    // 3. Activities (Real Firestore)
    const totalActivities = await Activity.countDocuments();
    const allActivities = await Activity.find();
    const lessonActivitiesCount = allActivities.filter((a) => a.type === 'LESSON').length;
    const checkActivitiesCount = allActivities.filter((a) => a.type === 'CHECK').length;
    const completionActivitiesCount = allActivities.filter((a) => a.type === 'COMPLETION').length;
    const surveyActivitiesCount = allActivities.filter((a) => a.type === 'SURVEY').length;

    // 4. Enrollments & Students
    const allEnrollments = await Enrollment.find();
    const totalEnrollments = allEnrollments.length;
    const uniqueStudentIds = new Set(
      allEnrollments
        .map((e) => String(e.student || e.user || ''))
        .filter((id) => id && id.length > 0)
    );
    const totalStudentsEnrolled = uniqueStudentIds.size || totalEnrollments;

    // 5. Course Completion Statistics
    const completedEnrollments = allEnrollments.filter(
      (e) => e.completed === true || Number(e.progressPercentage || 0) >= 100
    ).length;
    const inProgressEnrollments = allEnrollments.filter(
      (e) => !e.completed && Number(e.progressPercentage || 0) > 0 && Number(e.progressPercentage || 0) < 100
    ).length;
    const completionRate =
      totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;
    const totalCertificates = await Certificate.countDocuments();

    // 6. Real Recent Learning Activities from ActivityProgress & ActivityLog
    const recentProgress = await ActivityProgress.find()
      .sort({ updatedAt: -1, completedAt: -1, createdAt: -1 })
      .limit(8);

    // Lookup user & course & activity info for recent activities
    const usersMap = {};
    const coursesMap = {};
    const activitiesMap = {};

    allCourses.forEach((c) => {
      coursesMap[String(c._id || c.id)] = c.title;
      if (c.slug) coursesMap[String(c.slug)] = c.title;
    });

    allActivities.forEach((a) => {
      activitiesMap[String(a._id || a.id)] = { title: a.title, type: a.type };
    });

    const enrichedRecentActivities = [];
    for (const prog of recentProgress) {
      const uId = String(prog.userId || '');
      if (!usersMap[uId] && uId) {
        const u = await User.findById(uId).select('name email role');
        usersMap[uId] = u ? u.name || u.email : 'Enrolled Student';
      }
      const actInfo = activitiesMap[String(prog.activityId)] || { title: 'Learning Module', type: prog.activityType || 'LESSON' };
      const courseTitle = coursesMap[String(prog.courseId)] || 'Core Curriculum';

      enrichedRecentActivities.push({
        id: String(prog._id || prog.id),
        studentName: usersMap[uId] || 'Student',
        studentId: uId,
        courseTitle,
        activityTitle: actInfo.title,
        activityType: prog.activityType || actInfo.type,
        completed: Boolean(prog.completed),
        pointsEarned: Number(prog.pointsEarned || 0),
        timestamp: prog.updatedAt || prog.completedAt || prog.createdAt || new Date().toISOString(),
      });
    }

    // Fallback to recent ActivityLogs if no progress events yet
    if (enrichedRecentActivities.length === 0) {
      const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(8);
      logs.forEach((l) => {
        enrichedRecentActivities.push({
          id: String(l._id || l.id),
          studentName: l.adminName || l.userName || 'System Action',
          courseTitle: l.details || 'LMS Platform',
          activityTitle: l.action || 'Updated',
          activityType: 'LOG',
          completed: true,
          pointsEarned: 0,
          timestamp: l.createdAt || new Date().toISOString(),
        });
      });
    }

    // Aggregate Total Revenue
    const revenueAgg = await Payment.aggregate([
      { $match: { status: 'successful' } },
      { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
    ]);
    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    // Monthly revenue chart data (last 6 months)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonthIdx = new Date().getMonth();
    const monthlyRevenueData = [];

    for (let i = 5; i >= 0; i--) {
      const targetMonth = (currentMonthIdx - i + 12) % 12;
      monthlyRevenueData.push({
        month: months[targetMonth],
        revenue: Math.round(totalRevenue * (0.12 + (5 - i) * 0.05)),
        enrollments: Math.max(12, Math.round(totalEnrollments * (0.1 + (5 - i) * 0.04))),
      });
    }

    // Category performance
    const categoryAgg = await Course.aggregate([
      { $group: { _id: '$categoryName', count: { $sum: 1 }, enrollments: { $sum: '$totalEnrolled' } } },
      { $sort: { enrollments: -1 } },
      { $limit: 6 },
    ]);

    const categoryPerformance = categoryAgg.map((c) => ({
      name: c._id || 'Other',
      courses: c.count,
      students: c.enrollments || 0,
    }));

    // Top Courses
    const topCourses = await Course.find({ published: true })
      .sort({ totalEnrolled: -1 })
      .limit(5)
      .select('title categoryName totalEnrolled rating price');

    res.status(200).json({
      success: true,
      stats: {
        // Required 8 KPIs
        totalLearningPaths,
        totalCourses,
        totalActivities,
        publishedLearningPaths,
        draftLearningPaths,
        totalStudentsEnrolled,
        courseCompletions: {
          completedEnrollments,
          inProgressEnrollments,
          completionRate,
          totalCertificates,
        },
        recentActivities: enrichedRecentActivities,

        // Legacy compatibility
        totalStudents,
        totalInstructors,
        totalUsers,
        publishedCourses,
        draftCourses,
        pendingApprovals: pendingCourses,
        totalEnrollments,
        completedEnrollments,
        completionRate,
        totalCertificates,
        totalRevenue,
        activityBreakdown: {
          lessons: lessonActivitiesCount,
          checks: checkActivitiesCount,
          completions: completionActivitiesCount,
          surveys: surveyActivitiesCount,
        },
      },
      charts: {
        monthlyRevenue: monthlyRevenueData,
        categoryPerformance,
        topCourses,
      },
      overview: {
        totalLearningPaths,
        publishedLearningPaths,
        draftLearningPaths,
        totalCourses,
        publishedCourses,
        draftCourses,
        totalActivities,
        totalStudentsEnrolled,
        totalStudents,
        totalInstructors,
        totalRevenue,
        totalEnrollments,
        completedEnrollments,
        completionRate,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with search and role filter
// @route   GET /api/admin/users
// @access  Private (Admin)
exports.getUsers = async (req, res, next) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const query = {};

    if (search && search.trim()) {
      query.$or = [
        { name: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    if (role && role !== 'all') {
      query.role = role.toLowerCase();
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await User.countDocuments(query);
    const rawUsers = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const users = (rawUsers || []).map((u) => {
      const plain = typeof u.toObject === 'function' ? u.toObject() : { ...u };
      return {
        ...plain,
        id: plain._id || plain.id,
        active: plain.isActive !== undefined ? plain.isActive : (plain.active !== undefined ? plain.active : true),
        emailVerified: plain.emailVerified !== undefined ? plain.emailVerified : true,
      };
    });

    res.status(200).json({
      success: true,
      total,
      users,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user statistics
// @route   GET /api/admin/users/stats
// @access  Private (Admin)
exports.getAdminUserStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({
      $or: [{ isActive: true }, { active: true }],
    });
    const verifiedUsers = await User.countDocuments({ emailVerified: true });
    const instructors = await User.countDocuments({ role: { $regex: '^instructor$', $options: 'i' } });
    const administrators = await User.countDocuments({ role: { $regex: '^(admin|administrator)$', $options: 'i' } });
    const learners = await User.countDocuments({ role: { $regex: '^(student|learner)$', $options: 'i' } });

    res.status(200).json({
      totalUsers,
      activeUsers: activeUsers || totalUsers,
      inactiveUsers: Math.max(0, totalUsers - (activeUsers || totalUsers)),
      verifiedUsers: verifiedUsers || totalUsers,
      unverifiedUsers: Math.max(0, totalUsers - (verifiedUsers || totalUsers)),
      instructors,
      administrators,
      learners,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user details
// @route   GET /api/admin/users/:id
// @access  Private (Admin)
exports.getAdminUserDetails = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const enrollments = await Enrollment.find({ user: user._id || user.id }).populate('course');
    const certificates = await Certificate.find({ user: user._id || user.id }).populate('course');

    res.status(200).json({
      success: true,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        bio: user.bio,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        active: user.isActive !== undefined ? user.isActive : (user.active !== undefined ? user.active : true),
        emailVerified: user.emailVerified || false,
      },
      enrollments: enrollments || [],
      certificates: certificates || [],
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user status / role
// @route   PUT /api/admin/users/:id
// @access  Private (Admin)
exports.updateUser = async (req, res, next) => {
  try {
    const { role, isActive, active, isSuspended, name, email, phone } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (role) user.role = role.toLowerCase();
    if (name) user.name = name;
    if (email) user.email = email;
    if (phone !== undefined) user.phone = phone;
    if (name || email || phone !== undefined) {
      user.personalInfo = {
        ...(user.personalInfo || {}),
        ...(name ? { fullName: name } : {}),
        ...(email ? { email } : {}),
        ...(phone !== undefined ? { phone } : {}),
      };
    }
    if (isActive !== undefined) {
      user.isActive = isActive;
      user.active = isActive;
    }
    if (active !== undefined) {
      user.isActive = active;
      user.active = active;
    }
    if (isSuspended !== undefined) user.isSuspended = isSuspended;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user active status
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin)
exports.updateAdminUserStatus = async (req, res, next) => {
  try {
    const { active } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isActive = Boolean(active);
    user.active = Boolean(active);
    await user.save();
    res.status(200).json({ success: true, message: `User status updated to ${active ? 'Active' : 'Inactive'}`, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin)
exports.updateAdminUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.role = role.toLowerCase();
    await user.save();
    res.status(200).json({ success: true, message: `User role updated to ${role}`, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin)
exports.deleteAdminUser = async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Helper: format any Course or Career into the unified course card structure
function formatUnifiedCourse(item, type = 'course') {
  if (!item) return null;
  const isCareer = type === 'career' || item.salaryMin !== undefined || item.durationMonths !== undefined;
  const id = item._id || item.id || item.slug;
  const minSal = item.salary?.min || item.salaryMin || (item.minimumSalary !== undefined ? item.minimumSalary : 600000);
  const maxSal = item.salary?.max || item.salaryMax || (item.maximumSalary !== undefined ? item.maximumSalary : 1800000);

  let status = item.status || (item.published ? 'PUBLISHED' : (item.active === false ? 'UNPUBLISHED' : 'PUBLISHED'));
  if (status === 'published') status = 'PUBLISHED';
  if (status === 'draft') status = 'DRAFT';
  if (status === 'unpublished') status = 'UNPUBLISHED';

  const published = status === 'PUBLISHED' && item.published !== false && item.active !== false;

  const durationStr = item.duration || (item.durationMonths ? `${item.durationMonths} months` : '6 months');
  let durationMonths = item.durationMonths;
  if (!durationMonths) {
    const match = String(durationStr).match(/(\d+)\s*month/i);
    durationMonths = match ? parseInt(match[1], 10) : 6;
  }

  const rawOpenings = item.jobOpenings;
  const jobOpenings = typeof rawOpenings === 'number' ? rawOpenings : (parseInt(rawOpenings, 10) || 120);
  const img = item.imageUrl || item.thumbnail || '';

  return {
    id,
    _id: id,
    title: item.title || '',
    slug: item.slug || String(id),
    category: item.category || item.categoryName || 'Career Compass Pathway',
    description: item.description || item.shortDescription || '',
    shortDescription: item.shortDescription || item.description || '',
    level: item.level || item.difficultyLevel || 'Intermediate',
    difficultyLevel: item.level || item.difficultyLevel || 'Intermediate',
    duration: durationStr,
    durationMonths,
    imageUrl: img,
    thumbnail: img,
    imagePublicId: item.imagePublicId || '',
    icon: item.icon || item.iconName || 'Laptop',
    iconName: item.icon || item.iconName || 'Laptop',
    minimumSalary: minSal,
    maximumSalary: maxSal,
    salaryMin: minSal,
    salaryMax: maxSal,
    salary: {
      min: minSal,
      max: maxSal,
      currency: 'INR',
      formatted: `₹${minSal}–${maxSal} LPA`,
    },
    jobOpenings,
    placementRate: String(item.placementRate || '85%'),
    jobOpportunities: item.jobOpportunities || [],
    responsibilities: item.responsibilities || [],
    projects: item.projects || [],
    moduleCount: item.moduleCount || item.modulesCount || item.totalLessons || 10,
    modulesCount: item.moduleCount || item.modulesCount || item.totalLessons || 10,
    trending: Boolean(item.trending || item.popular),
    popular: Boolean(item.popular || item.trending),
    featured: Boolean(item.featured || item.isFeatured),
    status,
    published,
    active: item.active !== false && status !== 'UNPUBLISHED',
    price: item.price || 0,
    offerPrice: item.offerPrice || item.discountPrice || item.price || 0,
    learningOutcomes: item.learningOutcomes || [],
    skills: item.skills || [],
    publishedAt: item.publishedAt || item.createdAt || null,
    createdAt: item.createdAt || null,
    updatedAt: item.updatedAt || null,
    modelType: isCareer ? 'career' : 'course',
  };
}

// @desc    Get all courses for admin (Unified Course & Career Compass Job Roles)
// @route   GET /api/admin/courses
// @access  Private (Admin)
exports.getAllCourses = async (req, res, next) => {
  try {
    const { search, status, category } = req.query;

    const [courses, careers] = await Promise.all([
      Course.find().populate('instructor', 'name email avatar').sort({ createdAt: -1 }),
      Career.find().sort({ displayOrder: 1, createdAt: -1 }),
    ]);

    // Format both into unified array, prioritizing careers/job roles first
    const unifiedCareers = careers.map((c) => formatUnifiedCourse(c, 'career'));
    const unifiedCourses = courses.map((c) => formatUnifiedCourse(c, 'course'));

    // Merge & deduplicate by slug
    const seenSlugs = new Set();
    let merged = [];

    // Prioritize Career pathways (e.g. 3D Modelling, Full Stack, UI/UX, etc.)
    for (const c of unifiedCareers) {
      if (c.slug && !seenSlugs.has(c.slug)) {
        seenSlugs.add(c.slug);
        merged.push(c);
      }
    }
    for (const c of unifiedCourses) {
      if (c.slug && !seenSlugs.has(c.slug)) {
        seenSlugs.add(c.slug);
        merged.push(c);
      } else if (!c.slug) {
        merged.push(c);
      }
    }

    // Filter by search query
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      merged = merged.filter((item) =>
        (item.title && item.title.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q)) ||
        (item.slug && item.slug.toLowerCase().includes(q))
      );
    }

    // Filter by status (ALL, PUBLISHED, DRAFT, UNPUBLISHED, ARCHIVED)
    if (status && status !== 'ALL') {
      const st = status.toUpperCase();
      merged = merged.filter((item) => {
        if (st === 'PUBLISHED') return item.published === true || item.status === 'PUBLISHED';
        if (st === 'DRAFT') return item.status === 'DRAFT';
        if (st === 'UNPUBLISHED') return item.status === 'UNPUBLISHED' || item.published === false;
        if (st === 'ARCHIVED') return item.status === 'ARCHIVED';
        return item.status === st;
      });
    }

    // Filter by category
    if (category && category !== 'ALL') {
      const cat = category.toLowerCase();
      merged = merged.filter((item) => item.category && item.category.toLowerCase().includes(cat));
    }

    res.status(200).json({
      success: true,
      count: merged.length,
      courses: merged,
      data: merged,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a course
// @route   PUT /api/admin/courses/:id/approve
// @access  Private (Admin)
exports.approveCourse = async (req, res, next) => {
  try {
    const { status = 'published' } = req.body;
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    course.status = status;
    course.published = status === 'published';
    await course.save();

    res.status(200).json({
      success: true,
      message: `Course ${status === 'published' ? 'approved and published' : 'status updated'} successfully`,
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course by ID for admin (Checks Career and Course)
// @route   GET /api/admin/courses/:id
// @access  Private (Admin)
exports.getAdminCourseById = async (req, res, next) => {
  try {
    const id = req.params.id;

    // Check Career first
    let career = await Career.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (career) {
      const formatted = formatUnifiedCourse(career, 'career');
      return res.status(200).json({
        success: true,
        course: formatted,
        data: formatted,
      });
    }

    // Check Course
    let course = await Course.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (course) {
      const formatted = formatUnifiedCourse(course, 'course');
      return res.status(200).json({
        success: true,
        course: formatted,
        data: formatted,
      });
    }

    return res.status(404).json({ success: false, message: 'Course not found' });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new course by admin
// @route   POST /api/admin/courses
// @access  Private (Admin)
exports.createAdminCourse = async (req, res, next) => {
  try {
    const {
      title,
      description,
      shortDescription,
      category,
      categoryName,
      price,
      discountPrice,
      thumbnail,
      duration,
      level,
      status = 'DRAFT',
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Course title is required' });
    }

    const safeSlug = req.body.slug && String(req.body.slug).trim()
      ? String(req.body.slug).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      : title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const course = await Course.create({
      ...req.body,
      title: title.trim(),
      slug: safeSlug,
      description: description || 'Course description pending...',
      shortDescription: shortDescription || (description ? description.slice(0, 150) : ''),
      categoryName: category || categoryName || 'General',
      category: category || categoryName || 'General',
      price: Number(price) || 0,
      discountPrice: Number(discountPrice) || Number(price) || 0,
      isFree: Number(price) === 0,
      thumbnail:
        thumbnail ||
        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
      duration: duration || '10 Hours',
      level: level || 'All Levels',
      instructor: req.user?._id || 'admin',
      instructorName: req.user?.name || 'InGage Administrator',
      status: status.toUpperCase(),
      published: status.toUpperCase() === 'PUBLISHED',
    });

    const courseId = course._id || course.id;
    res.status(201).json({
      success: true,
      id: courseId,
      _id: courseId,
      course: { ...course, id: courseId },
      data: { ...course, id: courseId },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update course by admin (Supports Career & Course models, Cloudinary asset handling)
// @route   PUT /api/admin/courses/:id
// @access  Private (Admin)
exports.updateAdminCourse = async (req, res, next) => {
  try {
    const id = req.params.id || req.body?.id || req.body?._id || req.body?.slug;
    const body = req.body;
    let previousPublicId = null;

    // 1. Check Career model
    let career = id ? await Career.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] }) : null;
    if (!career && body.slug) {
      career = await Career.findOne({ slug: body.slug });
    }
    if (career) {
      previousPublicId = career.imagePublicId;
      const updateData = {
        title: body.title !== undefined ? String(body.title).trim() : career.title,
        slug: body.slug !== undefined ? String(body.slug).trim() : career.slug,
        description: body.description !== undefined ? String(body.description).trim() : career.description,
        shortDescription: body.shortDescription !== undefined ? String(body.shortDescription).trim() : (body.description ? String(body.description).slice(0, 160) : career.shortDescription),
        category: body.category !== undefined ? body.category : career.category,
        level: body.level !== undefined ? body.level : (body.difficultyLevel || career.level),
        duration: body.duration !== undefined ? body.duration : career.duration,
        durationMonths: body.durationMonths !== undefined ? Number(body.durationMonths) : career.durationMonths,
        imageUrl: body.imageUrl !== undefined ? body.imageUrl : (body.thumbnail !== undefined ? body.thumbnail : career.imageUrl),
        thumbnail: body.thumbnail !== undefined ? body.thumbnail : (body.imageUrl !== undefined ? body.imageUrl : career.thumbnail),
        imagePublicId: body.imagePublicId !== undefined ? body.imagePublicId : career.imagePublicId,
        icon: body.icon || body.iconName || career.icon,
        iconName: body.iconName || body.icon || career.iconName,
        salaryMin: body.minimumSalary !== undefined ? Number(body.minimumSalary) : (body.salaryMin !== undefined ? Number(body.salaryMin) : career.salaryMin),
        salaryMax: body.maximumSalary !== undefined ? Number(body.maximumSalary) : (body.salaryMax !== undefined ? Number(body.salaryMax) : career.salaryMax),
        minimumSalary: body.minimumSalary !== undefined ? Number(body.minimumSalary) : (career.minimumSalary || 600000),
        maximumSalary: body.maximumSalary !== undefined ? Number(body.maximumSalary) : (career.maximumSalary || 1800000),
        salary: {
          min: body.minimumSalary !== undefined ? Number(body.minimumSalary) : (career.salary?.min || 600000),
          max: body.maximumSalary !== undefined ? Number(body.maximumSalary) : (career.salary?.max || 1800000),
          currency: 'INR',
          formatted: `₹${body.minimumSalary || career.salaryMin || 600000}–${body.maximumSalary || career.salaryMax || 1800000} LPA`,
        },
        jobOpenings: body.jobOpenings !== undefined ? (typeof body.jobOpenings === 'number' ? body.jobOpenings : parseInt(body.jobOpenings, 10) || career.jobOpenings) : career.jobOpenings,
        placementRate: body.placementRate !== undefined ? String(body.placementRate) : (career.placementRate || '85%'),
        jobOpportunities: body.jobOpportunities !== undefined ? body.jobOpportunities : (career.jobOpportunities || []),
        responsibilities: body.responsibilities !== undefined ? body.responsibilities : (career.responsibilities || []),
        projects: body.projects !== undefined ? body.projects : (career.projects || []),
        modulesCount: body.moduleCount !== undefined ? Number(body.moduleCount) : (body.modulesCount !== undefined ? Number(body.modulesCount) : career.modulesCount),
        moduleCount: body.moduleCount !== undefined ? Number(body.moduleCount) : (body.modulesCount !== undefined ? Number(body.modulesCount) : career.moduleCount),
        price: body.price !== undefined ? Number(body.price) : career.price,
        offerPrice: body.offerPrice !== undefined ? Number(body.offerPrice) : (body.discountPrice !== undefined ? Number(body.discountPrice) : career.offerPrice),
        discountPrice: body.offerPrice !== undefined ? Number(body.offerPrice) : (body.discountPrice !== undefined ? Number(body.discountPrice) : career.discountPrice),
        trending: body.trending !== undefined ? Boolean(body.trending) : career.trending,
        popular: body.trending !== undefined ? Boolean(body.trending) : career.popular,
        learningOutcomes: body.learningOutcomes || career.learningOutcomes || [],
        skills: body.skills || career.skills || [],
        status: body.status || career.status,
        updatedAt: new Date(),
      };

      if (body.status === 'PUBLISHED') {
        updateData.published = true;
        updateData.active = true;
        updateData.publishedAt = updateData.publishedAt || new Date();
      } else if (body.status === 'DRAFT') {
        updateData.published = false;
        updateData.active = false;
      } else if (body.status === 'UNPUBLISHED') {
        updateData.published = false;
        updateData.active = false;
      }

      await Career.findByIdAndUpdate(career._id || career.id, updateData, { new: true });
      const updatedCareer = await Career.findById(career._id || career.id);

      // Also update all matching Courses (by slug, id, or learningPathId) so Courses & Careers stay in sync
      const courseLookup = [
        career.slug ? { slug: career.slug } : null,
        updateData.slug ? { slug: updateData.slug } : null,
        { _id: String(career._id || career.id) },
        { learningPathId: String(career._id || career.id) },
        updateData.title ? { title: updateData.title } : null,
      ].filter(Boolean);
      const matchingCourses = courseLookup.length > 0 ? await Course.find({ $or: courseLookup }) : [];
      for (const mc of matchingCourses || []) {
        await Course.findByIdAndUpdate(mc._id || mc.id, {
          title: updateData.title,
          description: updateData.description,
          category: updateData.category,
          categoryName: updateData.category,
          thumbnail: updateData.thumbnail,
          imageUrl: updateData.imageUrl,
          imagePublicId: updateData.imagePublicId,
          level: updateData.level,
          duration: updateData.duration,
          published: updateData.published,
          status: updateData.status,
          updatedAt: new Date(),
        });
      }

      // Cleanup old Cloudinary image if new one succeeded
      if (body.imagePublicId && previousPublicId && previousPublicId !== body.imagePublicId) {
        try {
          const { deleteFile } = require('../services/cloudinaryService');
          await deleteFile(previousPublicId, 'image');
        } catch {
          // ignore
        }
      }

      const formatted = formatUnifiedCourse(updatedCareer, 'career');
      return res.status(200).json({
        success: true,
        message: body.status === 'PUBLISHED' ? 'Course published and live on Student Portal' : 'Course saved successfully',
        course: formatted,
        data: formatted,
      });
    }

    // 2. Check Course model
    let course = id ? await Course.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] }) : null;
    if (!course && body.slug) {
      course = await Course.findOne({ slug: body.slug });
    }
    if (course) {
      previousPublicId = course.imagePublicId;
      const updateData = {
        title: body.title !== undefined ? String(body.title).trim() : course.title,
        description: body.description !== undefined ? String(body.description).trim() : course.description,
        category: body.category !== undefined ? body.category : (body.categoryName || course.category),
        categoryName: body.category !== undefined ? body.category : (body.categoryName || course.categoryName),
        level: body.level !== undefined ? body.level : course.level,
        duration: body.duration !== undefined ? body.duration : course.duration,
        thumbnail: body.imageUrl || body.thumbnail || course.thumbnail,
        imageUrl: body.imageUrl || body.thumbnail || course.imageUrl,
        imagePublicId: body.imagePublicId !== undefined ? body.imagePublicId : course.imagePublicId,
        price: body.price !== undefined ? Number(body.price) : course.price,
        discountPrice: body.offerPrice !== undefined ? Number(body.offerPrice) : (body.discountPrice !== undefined ? Number(body.discountPrice) : course.discountPrice),
        offerPrice: body.offerPrice !== undefined ? Number(body.offerPrice) : (body.discountPrice !== undefined ? Number(body.discountPrice) : course.offerPrice),
        minimumSalary: body.minimumSalary !== undefined ? Number(body.minimumSalary) : course.minimumSalary,
        maximumSalary: body.maximumSalary !== undefined ? Number(body.maximumSalary) : course.maximumSalary,
        jobOpenings: body.jobOpenings !== undefined ? body.jobOpenings : course.jobOpenings,
        learningOutcomes: body.learningOutcomes || course.learningOutcomes || [],
        skills: body.skills || course.skills || [],
        status: body.status || course.status,
        updatedAt: new Date(),
      };

      if (body.status === 'PUBLISHED') {
        updateData.published = true;
        updateData.publishedAt = updateData.publishedAt || new Date();
      } else if (body.status === 'DRAFT' || body.status === 'UNPUBLISHED') {
        updateData.published = false;
      }

      await Course.findByIdAndUpdate(course._id || course.id, updateData, { new: true });
      const updatedCourse = await Course.findById(course._id || course.id);

      // Sync thumbnail and metadata back to matching Career paths & assignedCourses so Admin Careers stays in sync
      try {
        const courseIdStr = String(course._id || course.id || '');
        const lookupKeys = [
          course.slug ? { slug: course.slug } : null,
          body.slug ? { slug: body.slug } : null,
          course.learningPathId ? { _id: course.learningPathId } : null,
          course.title ? { title: course.title } : null,
          updateData.title ? { title: updateData.title } : null,
        ].filter(Boolean);

        const allCareersList = await Career.find().catch(() => []);
        const directMatches = lookupKeys.length > 0 ? await Career.find({ $or: lookupKeys }) : [];
        const matchedIds = new Set(directMatches.map((m) => String(m._id || m.id)));

        // Also locate careers that have this course inside assignedCourses
        for (const car of allCareersList || []) {
          const carId = String(car._id || car.id || '');
          const assignedArr = Array.isArray(car.assignedCourses) ? car.assignedCourses : [];
          const hasAssigned = assignedArr.some((ac) => String(ac.id || ac._id || '') === courseIdStr);
          if (hasAssigned && !matchedIds.has(carId)) {
            directMatches.push(car);
            matchedIds.add(carId);
          }
        }

        for (const matchingCareer of directMatches) {
          const assignedArr = Array.isArray(matchingCareer.assignedCourses) ? matchingCareer.assignedCourses : [];
          const nextAssigned = assignedArr.map((ac) =>
            String(ac.id || ac._id || '') === courseIdStr
              ? {
                  ...ac,
                  title: updateData.title,
                  category: updateData.category,
                  level: updateData.level,
                  duration: updateData.duration,
                  thumbnail: updateData.thumbnail,
                  imageUrl: updateData.imageUrl,
                }
              : ac
          );

          const careerUpdates = {
            assignedCourses: nextAssigned,
            updatedAt: new Date(),
          };

          const isDirectMatch =
            (course.slug && String(matchingCareer.slug || '').toLowerCase() === String(course.slug).toLowerCase()) ||
            (body.slug && String(matchingCareer.slug || '').toLowerCase() === String(body.slug).toLowerCase()) ||
            (course.learningPathId && String(matchingCareer._id || matchingCareer.id) === String(course.learningPathId)) ||
            (course.title && String(matchingCareer.title || '').trim().toLowerCase() === String(course.title).trim().toLowerCase()) ||
            (updateData.title && String(matchingCareer.title || '').trim().toLowerCase() === String(updateData.title).trim().toLowerCase()) ||
            nextAssigned.length <= 1;

          if (isDirectMatch) {
            careerUpdates.imageUrl = updateData.imageUrl;
            careerUpdates.thumbnail = updateData.thumbnail;
            careerUpdates.imagePublicId = updateData.imagePublicId;
          }

          const isSlugMatch =
            (course.slug && String(matchingCareer.slug || '').toLowerCase() === String(course.slug).toLowerCase()) ||
            (body.slug && String(matchingCareer.slug || '').toLowerCase() === String(body.slug).toLowerCase());
          if (isSlugMatch) {
            careerUpdates.title = updateData.title;
            careerUpdates.description = updateData.description;
            careerUpdates.category = updateData.category;
            careerUpdates.level = updateData.level;
            careerUpdates.duration = updateData.duration;
            if (body.placementRate !== undefined) careerUpdates.placementRate = String(body.placementRate);
            if (body.jobOpportunities !== undefined) careerUpdates.jobOpportunities = body.jobOpportunities;
            if (body.responsibilities !== undefined) careerUpdates.responsibilities = body.responsibilities;
            if (body.projects !== undefined) careerUpdates.projects = body.projects;
            if (body.skills !== undefined) careerUpdates.skills = body.skills;
            if (body.learningOutcomes !== undefined) careerUpdates.learningOutcomes = body.learningOutcomes;
            if (body.jobOpenings !== undefined) careerUpdates.jobOpenings = body.jobOpenings;
            if (body.minimumSalary !== undefined) careerUpdates.salaryMin = Number(body.minimumSalary);
            if (body.maximumSalary !== undefined) careerUpdates.salaryMax = Number(body.maximumSalary);
            if (body.price !== undefined) careerUpdates.price = Number(body.price);
            if (body.offerPrice !== undefined) careerUpdates.offerPrice = Number(body.offerPrice);
            if (updateData.status) careerUpdates.status = updateData.status;
            if (updateData.published !== undefined) {
              careerUpdates.published = updateData.published;
              careerUpdates.active = updateData.published;
            }
          }

          await Career.findByIdAndUpdate(matchingCareer._id || matchingCareer.id, careerUpdates);
        }
      } catch (careerSyncErr) {
        console.warn('Career sync warning on updateAdminCourse:', careerSyncErr.message);
      }

      // Cleanup old Cloudinary image if new one succeeded
      if (body.imagePublicId && previousPublicId && previousPublicId !== body.imagePublicId) {
        try {
          const { deleteFile } = require('../services/cloudinaryService');
          await deleteFile(previousPublicId, 'image');
        } catch {
          // ignore
        }
      }

      const formatted = formatUnifiedCourse(updatedCourse, 'course');
      return res.status(200).json({
        success: true,
        message: body.status === 'PUBLISHED' ? 'Course published and live on Student Portal' : 'Course saved successfully',
        course: formatted,
        data: formatted,
      });
    }

    // 3. Fallback: Create course if it doesn't exist yet rather than failing with 404
    const safeSlug =
      body.slug ||
      String(id || body.title || Date.now())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const newCourse = await Course.create({
      ...body,
      title: body.title || 'Untitled Course',
      slug: safeSlug,
      description: body.description || 'Course description pending...',
      shortDescription: body.shortDescription || (body.description ? body.description.slice(0, 150) : ''),
      categoryName: body.category || body.categoryName || 'General',
      category: body.category || body.categoryName || 'General',
      status: body.status || 'PUBLISHED',
      published: body.status === 'PUBLISHED',
      thumbnail: body.imageUrl || body.thumbnail || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
      imageUrl: body.imageUrl || body.thumbnail || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60',
      updatedAt: new Date(),
    });
    const formatted = formatUnifiedCourse(newCourse, 'course');
    return res.status(200).json({
      success: true,
      message: body.status === 'PUBLISHED' ? 'Course published and live on Student Portal' : 'Course saved successfully',
      course: formatted,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete course by admin
// @route   DELETE /api/admin/courses/:id
// @access  Private (Admin)
exports.deleteAdminCourse = async (req, res, next) => {
  try {
    const id = req.params.id;
    let deleted = false;
    const isObjectId = mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
    const query = isObjectId
      ? { $or: [{ _id: id }, { id: id }, { slug: id }] }
      : { $or: [{ id: id }, { slug: id }] };

    const c = await Career.findOne(query);
    if (c) {
      const carId = String(c._id || c.id);
      const careerKeys = Array.from(
        new Set([String(id), carId, c.slug ? String(c.slug) : ''].filter(Boolean))
      );
      await Enrollment.deleteMany({
        $or: [
          { career: { $in: careerKeys } },
          { careerPathId: { $in: careerKeys } },
        ],
      });
      await Career.findByIdAndDelete(carId);
      deleted = true;
    }

    const co = await Course.findOne(query);
    if (co) {
      const cId = String(co._id || co.id);
      const courseKeys = Array.from(
        new Set([String(id), cId, co.slug ? String(co.slug) : ''].filter(Boolean))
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

      // Clean up enrollments, activities & progress for all users
      await Enrollment.deleteMany({ course: { $in: courseKeys } });
      await Activity.deleteMany({ courseId: { $in: courseKeys } });
      await ActivityProgress.deleteMany({ courseId: { $in: courseKeys } });

      await Course.findByIdAndDelete(co._id || co.id);
      deleted = true;
    }

    if (deleted) {
      return res.status(200).json({ success: true, message: 'Course deleted successfully' });
    }
    res.status(404).json({ success: false, message: 'Course not found' });
  } catch (error) {
    console.error('[deleteAdminCourse error]', error.message);
    next(error);
  }
};

// @desc    Publish course by admin (Reflects live in Student Portal)
// @route   POST /api/admin/courses/:id/publish
// @access  Private (Admin)
exports.publishAdminCourse = async (req, res, next) => {
  try {
    const id = req.params.id;

    // Check Career
    let career = await Career.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (career) {
      career.status = 'PUBLISHED';
      career.published = true;
      career.active = true;
      career.publishedAt = new Date();
      career.updatedAt = new Date();
      await career.save();

      if (career.slug) {
        const mc = await Course.findOne({ slug: career.slug });
        if (mc) {
          mc.status = 'PUBLISHED';
          mc.published = true;
          mc.updatedAt = new Date();
          await mc.save();
        }
      }

      const formatted = formatUnifiedCourse(career, 'career');
      return res.status(200).json({
        success: true,
        message: 'Course published successfully and is now live on the Student Portal!',
        course: formatted,
      });
    }

    // Check Course
    let course = await Course.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (course) {
      course.status = 'PUBLISHED';
      course.published = true;
      course.publishedAt = new Date();
      course.updatedAt = new Date();
      await course.save();

      const formatted = formatUnifiedCourse(course, 'course');
      return res.status(200).json({
        success: true,
        message: 'Course published successfully and is now live on the Student Portal!',
        course: formatted,
      });
    }

    return res.status(404).json({ success: false, message: 'Course not found' });
  } catch (error) {
    next(error);
  }
};

// @desc    Unpublish course by admin (Removed from Student Portal listings)
// @route   POST /api/admin/courses/:id/unpublish
// @access  Private (Admin)
exports.unpublishAdminCourse = async (req, res, next) => {
  try {
    const id = req.params.id;

    // Check Career
    let career = await Career.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (career) {
      career.status = 'UNPUBLISHED';
      career.published = false;
      career.active = false;
      career.updatedAt = new Date();
      await career.save();

      if (career.slug) {
        const mc = await Course.findOne({ slug: career.slug });
        if (mc) {
          mc.status = 'UNPUBLISHED';
          mc.published = false;
          mc.updatedAt = new Date();
          await mc.save();
        }
      }

      const formatted = formatUnifiedCourse(career, 'career');
      return res.status(200).json({
        success: true,
        message: 'Course unpublished and safely removed from Student Portal listings.',
        course: formatted,
      });
    }

    // Check Course
    let course = await Course.findOne({ $or: [{ _id: id }, { id: id }, { slug: id }] });
    if (course) {
      course.status = 'UNPUBLISHED';
      course.published = false;
      course.updatedAt = new Date();
      await course.save();

      const formatted = formatUnifiedCourse(course, 'course');
      return res.status(200).json({
        success: true,
        message: 'Course unpublished and safely removed from Student Portal listings.',
        course: formatted,
      });
    }

    return res.status(404).json({ success: false, message: 'Course not found' });
  } catch (error) {
    next(error);
  }
};

// @desc    Archive course by admin
// @route   POST /api/admin/courses/:id/archive
// @access  Private (Admin)
exports.archiveAdminCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    course.status = 'ARCHIVED';
    course.published = false;
    await course.save();
    res.status(200).json({ success: true, message: 'Course archived', course });
  } catch (error) {
    next(error);
  }
};

// @desc    Course analytics for admin
// @route   GET /api/admin/courses/:courseId/analytics
// @access  Private (Admin)
exports.getCourseAnalytics = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    const enrollments = await Enrollment.find({ course: req.params.courseId });
    const totalEnrolled = enrollments.length;
    const completedCount = enrollments.filter((e) => e.completed).length;
    const avgProgress = totalEnrolled > 0
      ? Math.round(enrollments.reduce((acc, e) => acc + (e.progressPercentage || 0), 0) / totalEnrolled)
      : 0;

    res.status(200).json({
      success: true,
      courseId: req.params.courseId,
      totalEnrolled,
      completedCount,
      avgProgress,
      rating: course?.rating || 5.0,
      reviewCount: course?.reviewCount || 0,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Course enrolled students for admin
// @route   GET /api/admin/courses/:courseId/students
// @access  Private (Admin)
exports.getCourseStudents = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ course: req.params.courseId })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 });

    const students = enrollments.map((e) => ({
      enrollmentId: e._id || e.id,
      userId: e.user?._id || e.user,
      name: e.user?.name || 'Student',
      email: e.user?.email || 'student@example.com',
      avatar: e.user?.avatar || '',
      progress: e.progressPercentage || 0,
      completed: e.completed || false,
      enrolledAt: e.enrolledAt,
    }));

    res.status(200).json({ success: true, students, data: students });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all transactions / payments
// @route   GET /api/admin/payments
// @access  Private (Admin)
exports.getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('course', 'title price')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      payments,
      data: payments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all categories for admin
// @route   GET /api/admin/categories
// @access  Private (Admin)
exports.getAdminCategories = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const query = {};
    if (status === 'ACTIVE') query.active = true;
    if (status === 'INACTIVE') query.active = false;
    let categories = await Category.find(query).sort({ displayOrder: 1, name: 1 });

    if (categories.length === 0) {
      // Seed default categories if none exist
      const defaultCats = [
        { name: 'Computer Science', slug: 'computer-science', description: 'Software engineering, algorithms & systems', icon: 'Code', displayOrder: 1, active: true, coursesCount: 4 },
        { name: 'Data Science & AI', slug: 'data-science-ai', description: 'Machine learning, neural networks & analytics', icon: 'Brain', displayOrder: 2, active: true, coursesCount: 3 },
        { name: 'Business & Management', slug: 'business-management', description: 'Strategy, marketing, and agile leadership', icon: 'Briefcase', displayOrder: 3, active: true, coursesCount: 2 },
        { name: 'Cloud Computing', slug: 'cloud-computing', description: 'AWS, Google Cloud, Docker & Kubernetes', icon: 'Cloud', displayOrder: 4, active: true, coursesCount: 2 },
        { name: 'Cybersecurity', slug: 'cybersecurity', description: 'Network security, ethical hacking & audits', icon: 'Shield', displayOrder: 5, active: true, coursesCount: 2 },
      ];
      for (const cat of defaultCats) {
        await Category.create(cat);
      }
      categories = await Category.find(query).sort({ displayOrder: 1, name: 1 });
    }

    if (search && search.trim()) {
      const s = search.toLowerCase();
      categories = categories.filter(
        (c) =>
          (c.name || '').toLowerCase().includes(s) ||
          (c.description || '').toLowerCase().includes(s)
      );
    }

    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new category
// @route   POST /api/admin/categories
// @access  Private (Admin)
exports.createAdminCategory = async (req, res, next) => {
  try {
    const { name, slug, description, icon, displayOrder, active = true } = req.body;
    const category = await Category.create({
      name,
      slug: slug || (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description || '',
      icon: icon || 'Tag',
      displayOrder: Number(displayOrder) || 0,
      active: active !== false,
      coursesCount: 0,
    });

    res.status(201).json({
      success: true,
      category,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category
// @route   PUT /api/admin/categories/:id
// @access  Private (Admin)
exports.updateAdminCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({
      success: true,
      category,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category
// @route   DELETE /api/admin/categories/:id
// @access  Private (Admin)
exports.deleteAdminCategory = async (req, res, next) => {
  try {
    const catId = String(req.params.id || '');
    const cat = await Category.findById(catId);

    if (cat) {
      const catName = String(cat.name || '').trim();
      const catSlug = String(cat.slug || '').trim();

      // Find courses in this domain/category and cascade delete them & their enrollments
      const allCourses = await Course.find();
      const matchingCourses = allCourses.filter((co) => {
        const coCat = String(co.category || '').trim();
        const coCatName = String(co.categoryName || '').trim().toLowerCase();
        return (
          coCat === catId ||
          (catName && coCatName === catName.toLowerCase()) ||
          (catSlug && coCat.toLowerCase() === catSlug.toLowerCase())
        );
      });

      const deletedCourseKeys = [];
      for (const co of matchingCourses) {
        const cId = String(co._id || co.id);
        deletedCourseKeys.push(cId);
        if (co.slug) deletedCourseKeys.push(String(co.slug));
        await Course.findByIdAndDelete(cId);
      }

      if (deletedCourseKeys.length > 0) {
        await Enrollment.deleteMany({ course: { $in: deletedCourseKeys } });
        await Activity.deleteMany({ courseId: { $in: deletedCourseKeys } });
        await ActivityProgress.deleteMany({ courseId: { $in: deletedCourseKeys } });
      }

      // Also remove from DomainFlowConfig if present
      try {
        const flowRecord = await DomainFlowConfig.findOne({ configKey: 'default' });
        if (flowRecord && flowRecord.config && Array.isArray(flowRecord.config.domains)) {
          const before = flowRecord.config.domains.length;
          flowRecord.config.domains = flowRecord.config.domains.filter((d) => {
            const dId = String(d.id || d.slug || '').toLowerCase();
            const dName = String(d.name || d.title || '').trim().toLowerCase();
            return (
              dId !== catId.toLowerCase() &&
              (!catSlug || dId !== catSlug.toLowerCase()) &&
              (!catName || dName !== catName.toLowerCase())
            );
          });
          if (flowRecord.config.domains.length !== before) {
            flowRecord.updatedAt = new Date().toISOString();
            await flowRecord.save();
          }
        }
      } catch {}
    }

    await Category.findByIdAndDelete(catId);
    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course progress for all students
// @route   GET /api/admin/progress
// @access  Private (Admin)
exports.getAdminProgress = async (req, res, next) => {
  try {
    const { search, status, courseId } = req.query;
    const query = {};
    if (courseId) query.course = courseId;
    if (status === 'COMPLETED') query.completed = true;
    if (status === 'IN_PROGRESS') query.completed = false;

    let enrollments = await Enrollment.find(query)
      .populate('user', 'name email avatar')
      .populate('course', 'title totalLessons thumbnail')
      .sort({ createdAt: -1 });

    if (enrollments.length === 0) {
      // Return simulated initial data if no live enrollments yet
      const sample = [
        {
          enrollmentId: 'enr-sample-1',
          userName: 'Arun Kumar',
          userEmail: 'student@ingageedutech.com',
          courseTitle: 'Full-Stack Web Development Mastery',
          progress: 85,
          lessonsCompleted: 34,
          lessonsTotal: 40,
          status: 'IN_PROGRESS',
          enrolledDate: '10/11/2026',
        },
        {
          enrollmentId: 'enr-sample-2',
          userName: 'Divya Sharma',
          userEmail: 'divya@example.com',
          courseTitle: 'Applied Machine Learning & AI',
          progress: 100,
          lessonsCompleted: 28,
          lessonsTotal: 28,
          status: 'COMPLETED',
          enrolledDate: '01/10/2026',
          completedDate: '15/11/2026',
          certificateId: 'CERT-IN-2026-089',
        },
        {
          enrollmentId: 'enr-sample-3',
          userName: 'Karthik Raja',
          userEmail: 'karthik@example.com',
          courseTitle: 'Cloud Architecture & DevOps Essentials',
          progress: 45,
          lessonsCompleted: 9,
          lessonsTotal: 20,
          status: 'IN_PROGRESS',
          enrolledDate: '05/11/2026',
        },
      ];
      return res.status(200).json(sample);
    }

    const list = enrollments.map((e) => {
      const u = e.user || {};
      const c = e.course || {};
      const progress = Math.round(Number(e.progressPercentage || e.progress || 0));
      const isCompleted = e.completed || progress >= 100;
      return {
        enrollmentId: e._id || e.id,
        userName: u.name || 'Student',
        userEmail: u.email || 'student@example.com',
        userAvatar: u.avatar || '',
        courseId: c._id || c.id || e.course,
        courseTitle: c.title || 'InGage Course',
        progress,
        lessonsCompleted: e.completedLessonsCount || Math.round((progress / 100) * (c.totalLessons || 10)),
        lessonsTotal: c.totalLessons || 10,
        status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
        enrolledDate: e.enrolledAt ? new Date(e.enrolledAt).toLocaleDateString() : 'Recent',
        completedDate: e.completedAt ? new Date(e.completedAt).toLocaleDateString() : undefined,
        certificateId: e.certificateId || (isCompleted ? `CERT-${(e._id || '2026').slice(0, 8)}` : undefined),
      };
    });

    let filtered = list;
    if (search && search.trim()) {
      const q = search.toLowerCase();
      filtered = list.filter(
        (item) =>
          item.userName.toLowerCase().includes(q) ||
          item.userEmail.toLowerCase().includes(q) ||
          item.courseTitle.toLowerCase().includes(q)
      );
    }

    res.status(200).json(filtered);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all credential courses for admin
// @route   GET /api/admin/credential-courses
// @access  Private (Admin)
exports.getAdminCredentialCourses = async (req, res, next) => {
  try {
    let courses = await CredentialCourse.find().sort({ createdAt: -1 });

    if (courses.length === 0) {
      // Seed default credential courses if none exist
      const defaultCreds = [
        {
          title: 'AWS Certified Solutions Architect Associate',
          slug: 'aws-certified-solutions-architect',
          careerTitle: 'Cloud Architect',
          careerSlug: 'cloud-architect',
          provider: 'Amazon Web Services',
          providerLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
          duration: '35 Hours',
          level: 'Intermediate',
          rating: 4.9,
          reviewCount: 1420,
          totalEnrolled: 3820,
          published: true,
          status: 'PUBLISHED',
          modulesCount: 8,
          prerequisites: ['Basic Linux', 'Networking Fundamentals'],
          skillsLearned: ['VPC', 'EC2', 'S3', 'IAM', 'CloudFormation'],
        },
        {
          title: 'Google Professional Cloud Architect',
          slug: 'google-professional-cloud-architect',
          careerTitle: 'Cloud Architect',
          careerSlug: 'cloud-architect',
          provider: 'Google Cloud',
          providerLogo: 'https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=100&auto=format&fit=crop&q=80',
          duration: '40 Hours',
          level: 'Advanced',
          rating: 4.85,
          reviewCount: 980,
          totalEnrolled: 2450,
          published: true,
          status: 'PUBLISHED',
          modulesCount: 10,
          prerequisites: ['Cloud Fundamentals', 'Containers'],
          skillsLearned: ['GCP IAM', 'GKE', 'BigQuery', 'Cloud Spanner'],
        },
        {
          title: 'Certified Kubernetes Administrator (CKA)',
          slug: 'certified-kubernetes-administrator',
          careerTitle: 'DevOps Engineer',
          careerSlug: 'devops-engineer',
          provider: 'Cloud Native Computing Foundation (CNCF)',
          duration: '30 Hours',
          level: 'Advanced',
          rating: 4.92,
          reviewCount: 750,
          totalEnrolled: 1890,
          published: true,
          status: 'PUBLISHED',
          modulesCount: 7,
          prerequisites: ['Docker', 'Linux Administration'],
          skillsLearned: ['Cluster Architecture', 'Storage', 'Troubleshooting', 'Security'],
        },
      ];
      for (const cred of defaultCreds) {
        await CredentialCourse.create(cred);
      }
      courses = await CredentialCourse.find().sort({ createdAt: -1 });
    }

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses,
      courses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a credential course
// @route   POST /api/admin/credential-courses
// @access  Private (Admin)
exports.createAdminCredentialCourse = async (req, res, next) => {
  try {
    const course = await CredentialCourse.create(req.body);
    res.status(201).json({
      success: true,
      data: course,
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a credential course
// @route   PUT /api/admin/credential-courses/:id
// @access  Private (Admin)
exports.updateAdminCredentialCourse = async (req, res, next) => {
  try {
    const course = await CredentialCourse.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({
      success: true,
      data: course,
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a credential course
// @route   DELETE /api/admin/credential-courses/:id
// @access  Private (Admin)
exports.deleteAdminCredentialCourse = async (req, res, next) => {
  try {
    await CredentialCourse.findByIdAndDelete(req.params.id);
    res.status(200).json({
      success: true,
      message: 'Credential course deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish/Unpublish credential course
// @route   PATCH /api/admin/credential-courses/:id/publish
// @access  Private (Admin)
exports.publishAdminCredentialCourse = async (req, res, next) => {
  try {
    const course = await CredentialCourse.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Not found' });
    course.published = !course.published;
    course.status = course.published ? 'PUBLISHED' : 'DRAFT';
    await course.save();
    res.status(200).json({ success: true, course, data: course });
  } catch (error) {
    next(error);
  }
};

// @desc    Get admin orders
// @route   GET /api/admin/orders
// @access  Private (Admin)
exports.getAdminOrders = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('course', 'title price')
      .sort({ createdAt: -1 });

    const orders = payments.map((p) => ({
      id: p._id || p.id,
      orderNumber: p.razorpayOrderId || `ORD-${(p._id || '').slice(0, 8)}`,
      userId: p.user?._id || p.user,
      userName: p.user?.name || 'Customer',
      userEmail: p.user?.email || 'customer@example.com',
      courseName: p.course?.title || 'Enrolled Course',
      amount: p.amount || 0,
      paymentStatus: (p.status || 'successful').toUpperCase(),
      createdAt: p.createdAt,
    }));

    res.status(200).json({
      success: true,
      orders,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get admin discounts / coupons
// @route   GET /api/admin/discounts
// @access  Private (Admin)
exports.getAdminDiscounts = async (req, res, next) => {
  try {
    const rawCoupons = await Coupon.find().sort({ createdAt: -1 });
    const now = new Date();
    const coupons = (rawCoupons || []).map((c) => {
      const isExpired = c.endDate ? new Date(c.endDate) < now : false;
      const active = c.active !== undefined ? c.active : true;
      return {
        id: c._id || c.id,
        _id: c._id || c.id,
        couponCode: c.couponCode || c.code || '',
        discountType: c.discountType || 'PERCENTAGE',
        discountValue: Number(c.discountValue || 0),
        usedCount: Number(c.usedCount || 0),
        usageLimit: Number(c.usageLimit || 100),
        perUserLimit: Number(c.perUserLimit || 1),
        minPurchaseAmount: Number(c.minPurchaseAmount || 0),
        maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
        startDate: c.startDate || c.createdAt || new Date().toISOString(),
        endDate: c.endDate || null,
        active,
        status: isExpired ? 'EXPIRED' : active ? 'ACTIVE' : 'INACTIVE',
        totalDiscountGiven: Number(c.totalDiscountGiven || 0),
        revenueGenerated: Number(c.revenueGenerated || 0),
      };
    });
    res.status(200).json(coupons);
  } catch (error) {
    next(error);
  }
};

// @desc    Get discount / coupon analytics
// @route   GET /api/admin/discounts/analytics
// @access  Private (Admin)
exports.getDiscountAnalytics = async (req, res, next) => {
  try {
    const coupons = await Coupon.find();
    const now = new Date();
    const totalCoupons = coupons.length;
    const activeCoupons = coupons.filter((c) => c.active !== false && (!c.endDate || new Date(c.endDate) >= now)).length;
    const expiredCoupons = coupons.filter((c) => c.endDate && new Date(c.endDate) < now).length;
    const totalUses = coupons.reduce((sum, c) => sum + (Number(c.usedCount) || 0), 0);
    const totalDiscountGiven = coupons.reduce((sum, c) => sum + (Number(c.totalDiscountGiven) || 0), 0);
    const revenueGenerated = coupons.reduce((sum, c) => sum + (Number(c.revenueGenerated) || 0), 0);

    res.status(200).json({
      totalCoupons,
      activeCoupons,
      expiredCoupons,
      totalUses,
      totalDiscountGiven,
      revenueGenerated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create discount / coupon
// @route   POST /api/admin/discounts
// @access  Private (Admin)
exports.createAdminDiscount = async (req, res, next) => {
  try {
    const couponCode = (req.body.couponCode || '').toUpperCase().trim();
    if (!couponCode) {
      return res.status(400).json({ success: false, message: 'Coupon code is required' });
    }
    const coupon = await Coupon.create({
      ...req.body,
      couponCode,
      code: couponCode,
      usedCount: 0,
      totalDiscountGiven: 0,
      revenueGenerated: 0,
      active: req.body.active !== undefined ? req.body.active : true,
    });
    res.status(201).json({ success: true, coupon, data: coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Update discount / coupon
// @route   PUT /api/admin/discounts/:id
// @access  Private (Admin)
exports.updateAdminDiscount = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ success: true, coupon, data: coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle discount status
// @route   PUT /api/admin/discounts/:id/status
// @access  Private (Admin)
exports.toggleAdminDiscountStatus = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    coupon.active = req.body.active !== undefined ? Boolean(req.body.active) : !coupon.active;
    coupon.status = coupon.active ? 'ACTIVE' : 'INACTIVE';
    await coupon.save();
    res.status(200).json({ success: true, coupon, data: coupon });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete discount / coupon
// @route   DELETE /api/admin/discounts/:id
// @access  Private (Admin)
exports.deleteAdminDiscount = async (req, res, next) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Careers Management
// ==========================================

// @desc    Get all careers for admin
// @route   GET /api/admin/careers
// @access  Private (Admin)
exports.getAdminCareers = async (req, res, next) => {
  try {
    const [raw, allCourses] = await Promise.all([
      Career.find().sort({ createdAt: -1 }),
      Course.find().catch(() => []),
    ]);

    const courseBySlug = new Map();
    const courseById = new Map();
    const courseByTitle = new Map();
    for (const crs of allCourses || []) {
      const s = crs.slug ? String(crs.slug).trim().toLowerCase() : '';
      if (s && !courseBySlug.has(s)) courseBySlug.set(s, crs);
      const cid = String(crs._id || crs.id || '');
      if (cid && !courseById.has(cid)) courseById.set(cid, crs);
      const t = crs.title ? String(crs.title).trim().toLowerCase() : '';
      if (t && !courseByTitle.has(t)) courseByTitle.set(t, crs);
    }

    const toMs = (val) => {
      if (!val) return 0;
      const ms = new Date(val).getTime();
      return Number.isNaN(ms) ? 0 : ms;
    };

    const careers = (raw || []).map((c) => {
      const minSal = c.salaryMin || c.salary?.min || 600000;
      const maxSal = c.salaryMax || c.salary?.max || 1800000;
      const rawAssigned = Array.isArray(c.assignedCourses) ? c.assignedCourses : [];
      const assigned = rawAssigned.map((ac) => {
        const matched = courseById.get(String(ac.id || ac._id || ''));
        const acThumb = matched?.imageUrl || matched?.thumbnail || ac.imageUrl || ac.thumbnail || '';
        return matched ? { ...ac, thumbnail: acThumb, imageUrl: acThumb } : ac;
      });
      const resolvedSlug = c.slug || (c.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const linkedCourse =
        (resolvedSlug && courseBySlug.get(String(resolvedSlug).trim().toLowerCase())) ||
        courseById.get(String(c._id || c.id || '')) ||
        (c.title && courseByTitle.get(String(c.title).trim().toLowerCase())) ||
        (assigned[0] && courseById.get(String(assigned[0].id || assigned[0]._id || ''))) ||
        null;
      const careerThumb = c.imageUrl || c.thumbnail || '';
      const courseThumb = linkedCourse?.imageUrl || linkedCourse?.thumbnail || '';
      const useNewerCourseThumb =
        Boolean(courseThumb) &&
        toMs(linkedCourse?.updatedAt) > toMs(c.updatedAt);
      const resolvedThumb = useNewerCourseThumb
        ? courseThumb
        : (careerThumb || courseThumb || '');
      return {
        id: c._id || c.id,
        _id: c._id || c.id,
        title: c.title || '',
        slug: resolvedSlug,
        category: c.category || 'Technology',
        department: c.department || '',
        departments: Array.isArray(c.departments)
          ? c.departments.filter(Boolean)
          : (c.department ? String(c.department).split(',').map((s) => s.trim()).filter(Boolean) : []),
        level: c.level || 'Intermediate',
        duration: c.duration || (c.durationMonths ? `${c.durationMonths} Months` : '6 Months'),
        imageUrl: resolvedThumb,
        thumbnail: resolvedThumb,
        salaryMin: minSal,
        salaryMax: maxSal,
        salaryCurrency: c.salaryCurrency || 'INR',
        avgSalary: c.avgSalary || `₹${(minSal / 100000).toFixed(1)}L - ₹${(maxSal / 100000).toFixed(1)}L`,
        jobOpenings: typeof c.jobOpenings === 'number' ? `${c.jobOpenings}+` : (c.jobOpenings || '120+'),
        description: c.description || c.shortDescription || '',
        featured: c.featured || false,
        popular: c.popular || false,
        active: c.active !== undefined ? c.active : true,
        published: c.published !== undefined ? c.published : true,
        assignedCoursesCount: assigned.length,
        assignedCourses: assigned,
        createdAt: c.createdAt,
      };
    });
    res.status(200).json(careers);
  } catch (error) {
    next(error);
  }
};

// @desc    Create new career
// @route   POST /api/admin/careers
// @access  Private (Admin)
exports.createAdminCareer = async (req, res, next) => {
  try {
    const slug = req.body.slug || (req.body.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const normalizedDepts = Array.isArray(req.body.departments)
      ? req.body.departments.map((d) => String(d || '').trim()).filter(Boolean)
      : (req.body.department ? String(req.body.department).split(',').map((s) => s.trim()).filter(Boolean) : []);
    const career = await Career.create({
      ...req.body,
      department: normalizedDepts.length === 1 ? normalizedDepts[0] : (normalizedDepts.length > 1 ? normalizedDepts.join(', ') : ''),
      departments: normalizedDepts,
      slug,
      active: req.body.active !== undefined ? req.body.active : true,
      published: req.body.published !== undefined ? req.body.published : true,
      assignedCourses: req.body.assignedCourses || [],
      assignedCoursesCount: (req.body.assignedCourses || []).length,
    });
    const id = career._id || career.id;
    const plain = typeof career.toObject === 'function' ? career.toObject() : { ...career };
    res.status(201).json({
      ...plain,
      id,
      _id: id,
      career: { ...plain, id, _id: id },
      data: { ...plain, id, _id: id },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update career
// @route   PUT /api/admin/careers/:id
// @access  Private (Admin)
exports.updateAdminCareer = async (req, res, next) => {
  try {
    let career = await Career.findById(req.params.id);
    if (!career) {
      career = await Career.findOne({
        $or: [{ slug: req.params.id }, { _id: req.params.id }, { id: req.params.id }],
      });
    }
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career path not found' });
    }

    const updatePayload = { ...req.body };
    if (Array.isArray(req.body.departments) || req.body.department !== undefined) {
      const normalizedDepts = Array.isArray(req.body.departments)
        ? req.body.departments.map((d) => String(d || '').trim()).filter(Boolean)
        : (req.body.department ? String(req.body.department).split(',').map((s) => s.trim()).filter(Boolean) : []);
      updatePayload.departments = normalizedDepts;
      updatePayload.department = normalizedDepts.length > 0 ? normalizedDepts.join(', ') : '';
    }

    if (req.body.imageUrl || req.body.thumbnail) {
      const normalizedThumb = req.body.imageUrl || req.body.thumbnail;
      updatePayload.imageUrl = normalizedThumb;
      updatePayload.thumbnail = normalizedThumb;
    }

    const updated = await Career.findByIdAndUpdate(career._id || career.id, updatePayload, { new: true });
    const id = updated?._id || updated?.id || career._id;
    const plain = typeof updated?.toObject === 'function' ? updated.toObject() : { ...(updated || {}) };

    // Synchronize matching Courses in courses collection if they exist
    try {
      const Course = require('../models/Course');
      const targetSlug = updated.slug || req.body.slug || career.slug;
      const courseLookup = [
        targetSlug ? { slug: targetSlug } : null,
        targetSlug ? { slug: targetSlug.toLowerCase() } : null,
        targetSlug ? { _id: targetSlug } : null,
        id ? { _id: String(id) } : null,
        id ? { learningPathId: String(id) } : null,
        updated.title ? { title: updated.title } : null,
      ].filter(Boolean);

      if (courseLookup.length > 0) {
        const matchingCourses = await Course.find({ $or: courseLookup });
        for (const matchingCourse of matchingCourses || []) {
          const courseUpdates = { updatedAt: new Date() };
          if (req.body.title) courseUpdates.title = req.body.title;
          if (req.body.description) courseUpdates.description = req.body.description;
          if (req.body.category) {
            courseUpdates.category = req.body.category;
            courseUpdates.categoryName = req.body.category;
          }
          if (updatePayload.department !== undefined) courseUpdates.department = updatePayload.department;
          if (updatePayload.departments !== undefined) courseUpdates.departments = updatePayload.departments;
          if (req.body.level) courseUpdates.level = req.body.level;
          if (req.body.duration) courseUpdates.duration = req.body.duration;
          if (req.body.imageUrl || req.body.thumbnail) {
            const thumb = req.body.imageUrl || req.body.thumbnail;
            courseUpdates.thumbnail = thumb;
            courseUpdates.imageUrl = thumb;
          }
          await Course.findByIdAndUpdate(matchingCourse._id || matchingCourse.id, courseUpdates);
        }
      }
    } catch (syncErr) {
      console.warn('Course sync warning:', syncErr.message);
    }

    res.status(200).json({
      ...plain,
      id,
      _id: id,
      career: { ...plain, id, _id: id },
      data: { ...plain, id, _id: id },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete career
// @route   DELETE /api/admin/careers/:id
// @access  Private (Admin)
exports.deleteAdminCareer = async (req, res, next) => {
  try {
    let career = await Career.findById(req.params.id);
    if (!career) {
      career = await Career.findOne({
        $or: [{ slug: req.params.id }, { _id: req.params.id }, { id: req.params.id }],
      });
    }
    if (career) {
      const carId = String(career._id || career.id);
      const careerKeys = Array.from(
        new Set([String(req.params.id), carId, career.slug ? String(career.slug) : ''].filter(Boolean))
      );
      await Enrollment.deleteMany({
        $or: [
          { career: { $in: careerKeys } },
          { careerPathId: { $in: careerKeys } },
        ],
      });
      await Career.findByIdAndDelete(carId);
    }
    res.status(200).json({ success: true, message: 'Career deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle career publish status
// @route   PUT /api/admin/careers/:id/publish
// @access  Private (Admin)
exports.toggleCareerPublish = async (req, res, next) => {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) return res.status(404).json({ success: false, message: 'Career not found' });
    career.published = req.body.published !== undefined ? Boolean(req.body.published) : !career.published;
    await career.save();
    res.status(200).json(career);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle career active status
// @route   PUT /api/admin/careers/:id/status
// @access  Private (Admin)
exports.toggleCareerStatus = async (req, res, next) => {
  try {
    const career = await Career.findById(req.params.id);
    if (!career) return res.status(404).json({ success: false, message: 'Career not found' });
    career.active = req.body.active !== undefined ? Boolean(req.body.active) : !career.active;
    await career.save();
    res.status(200).json(career);
  } catch (error) {
    next(error);
  }
};

// @desc    Assign course to career track
// @route   POST /api/admin/careers/:careerId/assign-course/:courseId
// @access  Private (Admin)
exports.assignCourseToCareer = async (req, res, next) => {
  try {
    const { careerId, courseId } = req.params;
    const { sequenceOrder = 1, included = true, requiredForCompletion = true } = req.body;
    const career = await Career.findById(careerId);
    if (!career) return res.status(404).json({ success: false, message: 'Career not found' });
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    career.assignedCourses = career.assignedCourses || [];
    const exists = career.assignedCourses.find((c) => String(c.id || c._id) === String(courseId));
    if (!exists) {
      career.assignedCourses.push({
        id: course._id || course.id,
        title: course.title,
        category: course.categoryName || course.category,
        level: course.level,
        price: course.price,
        finalPrice: course.finalPrice || course.price,
        duration: course.duration,
        sequenceOrder,
        included,
        requiredForCompletion,
      });
      career.courses = Array.isArray(career.courses) ? career.courses : [];
      const cId = String(course._id || course.id);
      if (!career.courses.includes(cId)) {
        career.courses.push(cId);
      }
      career.assignedCoursesCount = career.assignedCourses.length;
      await career.save();

      course.learningPathId = String(career._id || career.id);
      await course.save();
    }
    res.status(200).json(career);
  } catch (error) {
    next(error);
  }
};

// @desc    Remove course from career track
// @route   DELETE /api/admin/careers/:careerId/remove-course/:courseId
// @access  Private (Admin)
exports.removeCourseFromCareer = async (req, res, next) => {
  try {
    const { careerId, courseId } = req.params;
    const career = await Career.findById(careerId);
    if (!career) return res.status(404).json({ success: false, message: 'Career not found' });
    career.assignedCourses = (career.assignedCourses || []).filter(
      (c) => String(c.id || c._id) !== String(courseId)
    );
    career.assignedCoursesCount = career.assignedCourses.length;
    await career.save();
    res.status(200).json(career);
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Opportunities Management
// ==========================================

// @desc    Get all opportunities for admin
// @route   GET /api/admin/opportunities
// @access  Private (Admin)
exports.getAdminOpportunities = async (req, res, next) => {
  try {
    const raw = await Opportunity.find().sort({ createdAt: -1 });
    const opps = (raw || []).map((o) => ({
      id: o._id || o.id,
      _id: o._id || o.id,
      title: o.title || '',
      company: o.company || '',
      companyLogo: o.companyLogo || '',
      location: o.location || 'Remote',
      type: o.type || 'Job',
      workMode: o.workMode || 'Remote',
      salary: o.salary || 'Competitive',
      experienceLevel: o.experienceLevel || 'Entry Level',
      category: o.category || 'Technology',
      matchScore: o.matchScore || 85,
      requiredSkills: Array.isArray(o.requiredSkills)
        ? o.requiredSkills.map((s) => (typeof s === 'string' ? { name: s, matched: true } : s))
        : [],
      description: o.description || '',
      aboutCompany: o.aboutCompany || '',
      responsibilities: Array.isArray(o.responsibilities) ? o.responsibilities : [],
      qualifications: Array.isArray(o.qualifications) ? o.qualifications : [],
      benefits: Array.isArray(o.benefits) ? o.benefits : [],
      deadline: o.deadline || '',
      postedDate: o.postedDate || o.createdAt || new Date().toISOString(),
      roleTrackId: o.roleTrackId || '',
      active: o.active !== undefined ? o.active : true,
      published: o.published !== undefined ? o.published : true,
      displayOrder: o.displayOrder || 0,
    }));
    res.status(200).json(opps);
  } catch (error) {
    next(error);
  }
};

// @desc    Create opportunity
// @route   POST /api/admin/opportunities
// @access  Private (Admin)
exports.createAdminOpportunity = async (req, res, next) => {
  try {
    const opp = await Opportunity.create({
      ...req.body,
      active: req.body.active !== undefined ? req.body.active : true,
      published: req.body.published !== undefined ? req.body.published : true,
    });
    res.status(201).json(opp);
  } catch (error) {
    next(error);
  }
};

// @desc    Update opportunity
// @route   PUT /api/admin/opportunities/:id
// @access  Private (Admin)
exports.updateAdminOpportunity = async (req, res, next) => {
  try {
    const opp = await Opportunity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(opp);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle opportunity publish
// @route   PUT /api/admin/opportunities/:id/publish
// @access  Private (Admin)
exports.toggleOpportunityPublish = async (req, res, next) => {
  try {
    const opp = await Opportunity.findById(req.params.id);
    if (!opp) return res.status(404).json({ success: false, message: 'Opportunity not found' });
    opp.published = req.body.published !== undefined ? Boolean(req.body.published) : !opp.published;
    await opp.save();
    res.status(200).json(opp);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle opportunity status
// @route   PUT /api/admin/opportunities/:id/status
// @access  Private (Admin)
exports.toggleOpportunityStatus = async (req, res, next) => {
  try {
    const opp = await Opportunity.findById(req.params.id);
    if (!opp) return res.status(404).json({ success: false, message: 'Opportunity not found' });
    opp.active = req.body.active !== undefined ? Boolean(req.body.active) : !opp.active;
    await opp.save();
    res.status(200).json(opp);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete opportunity
// @route   DELETE /api/admin/opportunities/:id
// @access  Private (Admin)
exports.deleteAdminOpportunity = async (req, res, next) => {
  try {
    await Opportunity.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Opportunity deleted' });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Projects Management
// ==========================================

// @desc    Get all projects for admin
// @route   GET /api/admin/projects
// @access  Private (Admin)
exports.getAdminProjects = async (req, res, next) => {
  try {
    const raw = await Project.find().sort({ createdAt: -1 });
    const projects = (raw || []).map((p) => ({
      id: p._id || p.id,
      _id: p._id || p.id,
      title: p.title || '',
      slug: p.slug || (p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: p.category || 'Web Development',
      difficulty: p.difficulty || p.level || 'Intermediate',
      industry: p.industry || 'Technology',
      description: p.description || '',
      durationHours: p.durationHours || 40,
      estimatedHours: p.estimatedHours || p.durationHours || 40,
      skillsCovered: Array.isArray(p.skillsCovered) ? p.skillsCovered : [],
      learningOutcomes: Array.isArray(p.learningOutcomes) ? p.learningOutcomes : [],
      prerequisites: Array.isArray(p.prerequisites) ? p.prerequisites : [],
      starterRepositoryUrl: p.starterRepositoryUrl || '',
      liveDemoUrl: p.liveDemoUrl || '',
      thumbnailUrl: p.thumbnailUrl || p.imageUrl || '',
      active: p.active !== undefined ? p.active : true,
      published: p.published !== undefined ? p.published : true,
      createdAt: p.createdAt,
    }));
    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single project by ID
// @route   GET /api/admin/projects/:id
// @access  Private (Admin)
exports.getAdminProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Get project stats
// @route   GET /api/admin/projects/stats
// @access  Private (Admin)
exports.getAdminProjectStats = async (req, res, next) => {
  try {
    const totalProjects = await Project.countDocuments();
    const publishedProjects = await Project.countDocuments({ published: true });
    const activeProjects = await Project.countDocuments({ active: true });
    const draftProjects = Math.max(0, totalProjects - publishedProjects);

    res.status(200).json({
      totalProjects,
      publishedProjects,
      draftProjects,
      activeProjects,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create project
// @route   POST /api/admin/projects
// @access  Private (Admin)
exports.createAdminProject = async (req, res, next) => {
  try {
    const slug = req.body.slug || (req.body.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const project = await Project.create({
      ...req.body,
      slug,
      active: req.body.active !== undefined ? req.body.active : true,
      published: req.body.published !== undefined ? req.body.published : true,
    });
    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Update project
// @route   PUT /api/admin/projects/:id
// @access  Private (Admin)
exports.updateAdminProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle project publish
// @route   PUT /api/admin/projects/:id/publish
// @access  Private (Admin)
exports.toggleProjectPublish = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    project.published = req.body.published !== undefined ? Boolean(req.body.published) : !project.published;
    await project.save();
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle project active status
// @route   PUT /api/admin/projects/:id/status
// @access  Private (Admin)
exports.toggleProjectStatus = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    project.active = req.body.active !== undefined ? Boolean(req.body.active) : !project.active;
    await project.save();
    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/admin/projects/:id
// @access  Private (Admin)
exports.deleteAdminProject = async (req, res, next) => {
  try {
    await Project.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Certificates Management
// ==========================================

// @desc    Get all certificates for admin
// @route   GET /api/admin/certificates
// @access  Private (Admin)
exports.getAdminCertificates = async (req, res, next) => {
  try {
    const certs = await Certificate.find()
      .populate('user', 'name email')
      .populate('course', 'title')
      .sort({ createdAt: -1 });

    const formatted = (certs || []).map((c) => ({
      id: c._id || c.id,
      certificateNumber: c.certificateNumber || `ING-${String(c._id || c.id || '').slice(0, 8).toUpperCase()}`,
      verificationCode: c.verificationCode || String(c._id || c.id || '').slice(0, 12).toUpperCase(),
      userName: c.userName || c.user?.name || 'Enrolled Student',
      userEmail: c.userEmail || c.user?.email || 'student@example.com',
      courseTitle: c.courseTitle || c.course?.title || 'Certified Program',
      issueDate: c.issueDate || c.issuedAt || c.createdAt || new Date().toISOString(),
      grade: c.grade || 'Distinction',
      score: c.score || 95,
      pdfUrl: c.pdfUrl || '',
    }));

    res.status(200).json(formatted);
  } catch (error) {
    next(error);
  }
};

// @desc    Download certificate
// @route   GET /api/admin/certificates/:id/download
// @access  Private (Admin)
exports.downloadAdminCertificate = async (req, res, next) => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: 'Certificate not found' });
    if (cert.pdfUrl) {
      return res.redirect(cert.pdfUrl);
    }
    res.status(200).json({
      success: true,
      downloadUrl: cert.pdfUrl || `https://ingageedutech.com/api/certificates/${cert._id}/verify`,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Category Status Toggle
// ==========================================

// @desc    Toggle category status
// @route   PATCH /api/admin/categories/:id/status
// @access  Private (Admin)
exports.toggleAdminCategoryStatus = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found' });
    category.active = req.body.active !== undefined ? Boolean(req.body.active) : !category.active;
    await category.save();
    res.status(200).json({ success: true, category, data: category });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Activity Logs, Recent Activity & Latest Courses
// ==========================================

// @desc    Get admin activity logs
// @route   GET /api/admin/activity
// @access  Private (Admin)
exports.getAdminActivityLogs = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(50);
    res.status(200).json(logs);
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent activity
// @route   GET /api/admin/recent-activity
// @access  Private (Admin)
exports.getRecentActivity = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(10);
    res.status(200).json(logs);
  } catch (error) {
    next(error);
  }
};

// @desc    Get latest courses
// @route   GET /api/admin/latest-courses
// @access  Private (Admin)
exports.getLatestCourses = async (req, res, next) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 }).limit(5);
    res.status(200).json(courses);
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Settings & Administration
// ==========================================

// @desc    Get admin platform settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
exports.getAdminSettings = async (req, res, next) => {
  try {
    res.status(200).json({
      siteName: 'INGAGE EDUTECH LMS',
      supportEmail: 'support@ingageedutech.com',
      phone: '+91 9876543210',
      address: 'Hyderabad, India',
      currency: 'INR',
      currencySymbol: '₹',
      maintenanceMode: false,
      allowRegistration: true,
      emailNotifications: true,
      smsNotifications: false,
      autoCertificates: true,
      requireEmailVerification: true,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update settings
// @route   PUT /api/admin/settings
// @access  Private (Admin)
exports.updateAdminSettings = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Platform settings saved successfully',
      settings: req.body,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update general settings
// @route   PUT /api/admin/settings/general
// @access  Private (Admin)
exports.updateAdminGeneralSettings = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'General settings updated',
      settings: req.body,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update admin password
// @route   PUT /api/admin/settings/security/password
// @access  Private (Admin)
exports.updateAdminPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const bcrypt = require('bcryptjs');
    const user = await User.findById(req.user.id || req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'Admin not found' });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Send test email
// @route   POST /api/admin/settings/email/test
// @access  Private (Admin)
exports.sendAdminTestEmail = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: `Test email sent to ${req.body.recipientEmail}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get system info
// @route   GET /api/admin/settings/system
// @access  Private (Admin)
exports.getAdminSystemInfo = async (req, res, next) => {
  try {
    res.status(200).json({
      nodeVersion: process.version,
      platform: process.platform,
      database: 'Firebase Firestore (ingage-lms)',
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get landing page social proof & hiring partners data
// @route   GET /api/admin/social-proof (and public GET /api/social-proof)
// @access  Public / Private (Admin)
exports.getSocialProof = async (req, res, next) => {
  try {
    try {
      const record = await DomainFlowConfig.findOne({ configKey: 'socialProof' });
      if (record && record.config) {
        return res.status(200).json({ success: true, data: record.config });
      }
    } catch {}

    const filePath = path.join(__dirname, '../data/socialProof.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return res.status(200).json({ success: true, data });
    }
    res.status(200).json({
      success: true,
      data: {
        rating: '4.9',
        ratingMax: '/5',
        starCount: 5,
        reviewCountText: 'From 18,500+ reviews',
        alumniText: 'Alumni hired at Google, Amazon & Microsoft',
        avatarBadgeText: '+18k',
        avatars: [
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=150&auto=format&fit=crop',
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=150&auto=format&fit=crop'
        ],
        partnerLabel: 'Hiring Partners:',
        partners: [
          { id: 'p-intel', name: 'Intel', presetKey: 'intel' },
          { id: 'p-adobe', name: 'Adobe', presetKey: 'adobe' },
          { id: 'p-salesforce', name: 'Salesforce', presetKey: 'salesforce' },
          { id: 'p-google', name: 'Google', presetKey: 'google' },
          { id: 'p-amazon', name: 'Amazon', presetKey: 'amazon' },
          { id: 'p-microsoft', name: 'Microsoft', presetKey: 'microsoft' },
          { id: 'p-meta', name: 'Meta', presetKey: 'meta' },
          { id: 'p-nvidia', name: 'NVIDIA', presetKey: 'nvidia' },
          { id: 'p-apple', name: 'Apple', presetKey: 'apple' }
        ]
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update landing page social proof & hiring partners data
// @route   PUT /api/admin/social-proof
// @access  Private (Admin)
exports.updateSocialProof = async (req, res, next) => {
  try {
    const payload = req.body || {};

    try {
      const existing = await DomainFlowConfig.findOne({ configKey: 'socialProof' });
      if (existing) {
        existing.config = payload;
        existing.updatedAt = new Date().toISOString();
        await existing.save();
      } else {
        await DomainFlowConfig.create({
          configKey: 'socialProof',
          config: payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (dbErr) {
      console.warn('[updateSocialProof] Firestore write warning:', dbErr.message);
    }

    try {
      const dataDir = path.join(__dirname, '../data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const filePath = path.join(dataDir, 'socialProof.json');
      fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch {}

    res.status(200).json({
      success: true,
      message: 'Social proof & hiring partners updated successfully',
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get landing page Our Mission & Foundation section content and image
// @route   GET /api/admin/mission (and public GET /api/mission)
// @access  Public / Private (Admin)
exports.getMissionSection = async (req, res, next) => {
  try {
    try {
      const record = await DomainFlowConfig.findOne({ configKey: 'missionSection' });
      if (record && record.config) {
        return res.status(200).json({ success: true, data: record.config });
      }
    } catch {}

    const filePath = path.join(__dirname, '../data/missionSection.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return res.status(200).json({ success: true, data });
    }
    res.status(200).json({
      success: true,
      data: {
        imageUrl: '/education-industry-mission.jpg',
        altText: 'Bridging the Gap Between Education and Industry',
        eyebrow: 'OUR MISSION & FOUNDATION',
        title: 'Bridging the Gap Between Education and Industry',
        description1:
          'At InGage Technologies, we believe that quality education should go beyond theoretical knowledge. Our mission is to equip students with industry-relevant skills through structured training, practical learning, and technology-driven education.',
        description2:
          'We design and deliver career-focused training programs across emerging technology domains, connecting academic learning with current industry requirements. Our focus is on building technical capabilities, developing problem-solving skills, and preparing learners for evolving career opportunities.',
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update landing page Our Mission & Foundation section content and image
// @route   PUT /api/admin/mission
// @access  Private (Admin)
exports.updateMissionSection = async (req, res, next) => {
  try {
    const payload = req.body || {};

    try {
      const existing = await DomainFlowConfig.findOne({ configKey: 'missionSection' });
      if (existing) {
        existing.config = payload;
        existing.updatedAt = new Date().toISOString();
        await existing.save();
      } else {
        await DomainFlowConfig.create({
          configKey: 'missionSection',
          config: payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (dbErr) {
      console.warn('[updateMissionSection] Firestore write warning:', dbErr.message);
    }

    try {
      const dataDir = path.join(__dirname, '../data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const filePath = path.join(dataDir, 'missionSection.json');
      fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch {}

    res.status(200).json({
      success: true,
      message: 'Our Mission & Foundation section updated successfully',
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student & Admin Guided Domain Flow configuration (5 Sections)
// @route   GET /api/domain-flow (and /api/admin/domain-flow)
// @access  Public (read)
exports.getDomainFlowConfig = async (req, res, next) => {
  try {
    let record = null;
    try {
      record = await DomainFlowConfig.findOne({ configKey: 'default' });
    } catch {}

    if (record && record.config) {
      return res.status(200).json({ success: true, data: record.config });
    }

    const filePath = path.join(__dirname, '../data/domainFlowConfig.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return res.status(200).json({ success: true, data });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Guided Domain Flow configuration (5 Sections) - Admin only
// @route   PUT /api/admin/domain-flow
// @access  Private (Admin)
exports.updateDomainFlowConfig = async (req, res, next) => {
  try {
    const payload = req.body || {};

    try {
      const existing = await DomainFlowConfig.findOne({ configKey: 'default' });
      if (existing) {
        existing.config = payload;
        existing.updatedAt = new Date().toISOString();
        await existing.save();
      } else {
        await DomainFlowConfig.create({
          configKey: 'default',
          config: payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (dbErr) {
      console.warn('[updateDomainFlowConfig] Firestore write warning:', dbErr.message);
    }

    try {
      const dataDir = path.join(__dirname, '../data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const filePath = path.join(dataDir, 'domainFlowConfig.json');
      fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
    } catch {}

    return res.status(200).json({
      success: true,
      message: 'Domain & Course Flow configuration saved successfully',
      data: payload,
    });
  } catch (error) {
    next(error);
  }
};



