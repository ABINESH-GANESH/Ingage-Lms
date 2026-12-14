const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Career = require('../models/Career');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

// Robust helper to find Career by slug, case-insensitive regex, title, or ObjectId without throwing CastError
async function findCareerBySlugOrId(identifier) {
  if (!identifier) return null;
  const str = String(identifier).trim();

  // 1. Exact slug match
  let career = await Career.findOne({ slug: str });
  if (career) return career;

  // 2. Case-insensitive slug or title
  career = await Career.findOne({
    $or: [
      { slug: str.toLowerCase() },
      { slug: { $regex: new RegExp(`^${str}$`, 'i') } },
      { title: { $regex: new RegExp(`^${str}$`, 'i') } },
      { slug: { $regex: str.replace(/-/g, '.*'), $options: 'i' } },
    ],
  });
  if (career) return career;

  // 3. If valid ObjectId, safe findById
  if (mongoose.isValidObjectId(str)) {
    try {
      career = await Career.findById(str);
      if (career) return career;
    } catch {}
  }

  // 4. Try matching Course model
  try {
    const course = await Course.findOne({
      $or: [
        { slug: str },
        { slug: str.toLowerCase() },
        { slug: { $regex: new RegExp(`^${str}$`, 'i') } },
        { title: { $regex: new RegExp(`^${str}$`, 'i') } },
      ],
    });
    if (course) {
      career = await Career.findOne({ slug: course.slug });
      if (!career) {
        career = await Career.create({
          title: course.title,
          slug: course.slug,
          description: course.description,
          shortDescription: course.description ? course.description.slice(0, 150) : '',
          category: course.categoryName || 'Software Engineering',
          level: course.level || 'Intermediate',
          duration: course.duration || '6 Months',
          imageUrl: course.thumbnail || course.imageUrl || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
          icon: 'Laptop',
          active: true,
          published: true,
          status: 'PUBLISHED',
          salaryMin: 600000,
          salaryMax: 1800000,
          jobOpenings: 150,
          modulesCount: 10,
        });
      }
      return career;
    }
  } catch {}

  // 5. Auto-provision Career so it never 404s
  try {
    const cleanTitle = str
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    career = await Career.create({
      title: cleanTitle.length <= 4 ? `${cleanTitle} Developer` : cleanTitle,
      slug: str.toLowerCase(),
      description: `Comprehensive master pathway for ${cleanTitle} featuring end-to-end industry curricula, live project workflows, and hands-on modules.`,
      shortDescription: `Master ${cleanTitle} from foundation to advanced engineering.`,
      category: 'Software Engineering',
      level: 'Beginner to Advanced',
      duration: '6 Months',
      salaryMin: 600000,
      salaryMax: 1600000,
      jobOpenings: 180,
      modulesCount: 10,
      active: true,
      published: true,
      status: 'PUBLISHED',
      icon: 'Laptop',
      imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
    });
    return career;
  } catch {
    return await Career.findOne({ slug: str.toLowerCase() });
  }
}

// @desc    Get job roles (backward compatibility for LandingPage & Career Explorer)
// @route   GET /api/career/job-roles
// @access  Public (Only Published Courses for Students)
exports.getJobRoles = async (req, res, next) => {
  try {
    const careers = await Career.find();

    // Strict filter: only active and published courses visible in Student Portal
    const publishedCareers = careers.filter(
      (c) =>
        c.active !== false &&
        c.published !== false &&
        c.status !== 'DRAFT' &&
        c.status !== 'UNPUBLISHED' &&
        c.status !== 'ARCHIVED'
    );

    // Format as JobRoleDto
    const jobRoles = publishedCareers.map((c, index) => {
      const minSal = c.salary?.min || (c.salaryMin || (c.minimumSalary !== undefined ? c.minimumSalary : 600000));
      const maxSal = c.salary?.max || (c.salaryMax || (c.maximumSalary !== undefined ? c.maximumSalary : 1800000));
      return {
        id: c._id || c.id || index + 1,
        title: c.title,
        slug: c.slug,
        description: c.description || c.shortDescription || '',
        imageUrl: c.imageUrl || c.thumbnail || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
        iconName: c.icon || c.iconName || 'Laptop',
        difficultyLevel: c.level || c.difficultyLevel || 'Intermediate',
        durationMonths: c.durationMonths || 6,
        minimumSalary: minSal,
        maximumSalary: maxSal,
        jobOpenings: typeof c.jobOpenings === 'number' ? c.jobOpenings : parseInt(c.jobOpenings, 10) || 120,
        moduleCount: c.modulesCount || c.moduleCount || 10,
        trending: Boolean(c.popular || c.trending),
      };
    });

    res.status(200).json(jobRoles);
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated and filtered careers
// @route   GET /api/careers
// @access  Public
exports.getCareers = async (req, res, next) => {
  try {
    const {
      search,
      keyword,
      category,
      level,
      department,
      featured,
      popular,
      page = 0,
      size = 20,
      sortBy = 'displayOrder',
      sortDir = 'asc',
    } = req.query;

    const query = { active: true };
    const term = search || keyword;

    if (term && term.trim()) {
      query.$or = [
        { title: { $regex: term.trim(), $options: 'i' } },
        { description: { $regex: term.trim(), $options: 'i' } },
        { category: { $regex: term.trim(), $options: 'i' } },
        { department: { $regex: term.trim(), $options: 'i' } },
      ];
    }

    if (category && category !== 'ALL') {
      query.category = { $regex: new RegExp(`^${category}$`, 'i') };
    }

    if (featured === 'true' || featured === true) {
      query.featured = true;
    }

    if (popular === 'true' || popular === true) {
      query.popular = true;
    }

    const rawCareers = await Career.find(query);

    // Only return published & active courses to students, plus flexible Stage & Department matching
    const stageTarget = level && String(level).toUpperCase() !== 'ALL' ? String(level).trim().toLowerCase() : '';
    const deptTarget = department && String(department).toUpperCase() !== 'ALL' ? String(department).trim().toLowerCase() : '';

    const allCareers = rawCareers.filter((c) => {
      if (
        c.active === false ||
        c.published === false ||
        c.status === 'DRAFT' ||
        c.status === 'UNPUBLISHED' ||
        c.status === 'ARCHIVED'
      ) {
        return false;
      }

      if (stageTarget) {
        const cLevel = String(c.level || '').toLowerCase();
        if (stageTarget === 'beginner') {
          if (!cLevel.includes('beginner') && !cLevel.includes('introductory') && !cLevel.includes('all')) {
            return false;
          }
        } else if (stageTarget === 'intermediate') {
          if (!cLevel.includes('intermediate') && !cLevel.includes('beginner to advanced') && !cLevel.includes('all')) {
            return false;
          }
        } else if (stageTarget === 'advanced') {
          if (!cLevel.includes('advanced') && !cLevel.includes('all')) {
            return false;
          }
        } else if (!cLevel.includes(stageTarget)) {
          return false;
        }
      }

      if (deptTarget) {
        const splitDept = String(c.department || '')
          .split(',')
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean);
        const explicitDepts = Array.from(
          new Set([
            ...splitDept,
            ...(Array.isArray(c.departments) ? c.departments.map((d) => String(d).trim().toLowerCase()).filter(Boolean) : []),
          ])
        );
        if (explicitDepts.length > 0) {
          const matchedExplicit =
            explicitDepts.includes(deptTarget) ||
            explicitDepts.includes('all');
          if (!matchedExplicit) return false;
        }
      }

      return true;
    });

    // Sorting
    allCareers.sort((a, b) => {
      const fieldA = a[sortBy] ?? 0;
      const fieldB = b[sortBy] ?? 0;
      if (typeof fieldA === 'string') {
        return sortDir === 'asc' ? fieldA.localeCompare(fieldB) : fieldB.localeCompare(fieldA);
      }
      return sortDir === 'asc' ? fieldA - fieldB : fieldB - fieldA;
    });

    const pageNum = Number(page) || 0;
    const pageSize = Number(size) || 20;
    const totalElements = allCareers.length;
    const totalPages = Math.ceil(totalElements / pageSize) || 1;
    const start = pageNum * pageSize;
    const paged = allCareers.slice(start, start + pageSize);

    // Format content as CareerDto
    const formattedContent = paged.map((c, index) => {
      const minSal = c.salary?.min || (c.salaryMin || 600000);
      const maxSal = c.salary?.max || (c.salaryMax || 1800000);
      return {
        id: c._id || c.id || index + 1,
        title: c.title,
        slug: c.slug,
        category: c.category || 'Engineering',
        department: c.department || '',
        departments: Array.isArray(c.departments) && c.departments.length > 0
          ? c.departments
          : (c.department ? String(c.department).split(',').map((s) => s.trim()).filter(Boolean) : []),
        price: c.price !== undefined ? Number(c.price) : undefined,
        description: c.description || '',
        shortDescription: c.shortDescription || c.description?.slice(0, 120),
        level: c.level || 'Intermediate',
        duration: c.duration || '6 Months',
        salary: {
          min: minSal,
          max: maxSal,
          currency: 'INR',
          formatted: `₹${(minSal / 100000).toFixed(1)} - ${(maxSal / 100000).toFixed(1)} LPA`,
        },
        imageUrl: c.imageUrl || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
        icon: c.icon || 'Laptop',
        featured: !!c.featured,
        popular: !!c.popular,
        active: c.active !== false,
        displayOrder: c.displayOrder || 1,
        jobOpenings: String(c.jobOpenings || '120+'),
        modulesCount: c.modulesCount || 10,
        certificationName: c.certificationName || `${c.title} Professional Certificate`,
        skills: Array.isArray(c.skills) ? c.skills : ['Architecture', 'Cloud', 'APIs'],
      };
    });

    res.status(200).json({
      content: formattedContent,
      pageNumber: pageNum,
      pageSize,
      totalElements,
      totalPages,
      last: pageNum >= totalPages - 1,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Search careers
// @route   GET /api/careers/search
// @access  Public
exports.searchCareers = (req, res, next) => {
  req.query.search = req.query.keyword;
  exports.getCareers(req, res, next);
};

// @desc    Get career categories
// @route   GET /api/careers/categories
// @access  Public
exports.getCareerCategories = async (req, res, next) => {
  try {
    const careers = await Career.find({ active: true });
    const set = new Set();
    careers.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    res.status(200).json(Array.from(set));
  } catch (error) {
    next(error);
  }
};

// @desc    Get career detail by slug or ID
// @route   GET /api/careers/slug/:slug or /api/careers/:id
// @access  Public
exports.getCareerBySlugOrId = async (req, res, next) => {
  try {
    const param = req.params.slug || req.params.id;
    const career = await findCareerBySlugOrId(param);

    if (!career) {
      return res.status(404).json({ success: false, message: 'Career path not found' });
    }

    // Attach sample courses, projects, roadmap if not defined
    const minSal = career.salary?.min || (career.salaryMin || 600000);
    const maxSal = career.salary?.max || (career.salaryMax || 1800000);

    const detail = {
      id: career._id || career.id,
      title: career.title,
      slug: career.slug,
      category: career.category || 'Software Engineering',
      description: career.description || '',
      shortDescription: career.shortDescription || career.description?.slice(0, 140),
      level: career.level || 'Intermediate',
      duration: career.duration || '6 Months',
      salary: {
        min: minSal,
        max: maxSal,
        currency: 'INR',
        formatted: `₹${(minSal / 100000).toFixed(1)} - ${(maxSal / 100000).toFixed(1)} LPA`,
      },
      imageUrl: career.imageUrl || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
      icon: career.icon || 'Laptop',
      price: career.price || 4999,
      originalPrice: career.originalPrice || 9999,
      discountPercent: career.discountPercent || 50,
      featured: !!career.featured,
      popular: !!career.popular,
      active: career.active !== false,
      displayOrder: career.displayOrder || 1,
      jobOpenings: String(career.jobOpenings || '250+'),
      placementRate: String(career.placementRate || '85%'),
      modulesCount: career.modulesCount || 12,
      certificationName: career.certificationName || `${career.title} Certified Specialist`,
      skills: career.skills || [
        { id: 1, skillName: 'System Architecture', skillType: 'CORE', displayOrder: 1 },
        { id: 2, skillName: 'Cloud Deployments', skillType: 'CORE', displayOrder: 2 },
        { id: 3, skillName: 'RESTful API Engineering', skillType: 'CORE', displayOrder: 3 },
      ],
      responsibilities: career.responsibilities || [
        { id: 1, responsibility: 'Architect and develop robust full-stack software solutions.', displayOrder: 1 },
        { id: 2, responsibility: 'Collaborate with cross-functional engineering teams on feature delivery.', displayOrder: 2 },
        { id: 3, responsibility: 'Ensure high performance, scalability, and code maintainability.', displayOrder: 3 },
      ],
      roadmap: career.roadmap || [
        { id: 1, title: 'Phase 1: Foundations & Architecture', description: 'Master foundational syntax and systems patterns.', duration: '4 Weeks', displayOrder: 1 },
        { id: 2, title: 'Phase 2: Deep Dive Engineering', description: 'Hands-on project development and cloud services.', duration: '8 Weeks', displayOrder: 2 },
        { id: 3, title: 'Phase 3: Production Capstone', description: 'Deploy an enterprise application with CI/CD and monitoring.', duration: '4 Weeks', displayOrder: 3 },
      ],
      projects: career.projects || [
        { id: 1, title: 'Enterprise Cloud Microservices App', description: 'Production-ready full stack platform with OAuth and telemetry.', difficulty: 'Advanced', technologies: 'React, Node, Cloud', displayOrder: 1 },
      ],
      courses: career.courses || [],
      jobOpportunities: career.jobOpportunities || [
        { id: 1, title: `${career.title}`, company: 'Global Tech Corp', location: 'Bangalore / Remote', type: 'Full-time', salary: '₹14 - 18 LPA', displayOrder: 1 },
      ],
      stats: {
        courseCount: Array.isArray(career.courses) ? career.courses.length : 4,
        projectCount: Array.isArray(career.projects) ? career.projects.length : 3,
        jobOpportunityCount: Array.isArray(career.jobOpportunities) ? career.jobOpportunities.length : 12,
        skillCount: Array.isArray(career.skills) ? career.skills.length : 8,
      },
      createdAt: career.createdAt,
      updatedAt: career.updatedAt,
    };

    res.status(200).json(detail);
  } catch (error) {
    next(error);
  }
};

// @desc    Get stats for a career
// @route   GET /api/careers/:id/stats
// @access  Public
exports.getCareerStats = async (req, res, next) => {
  try {
    const career = await findCareerBySlugOrId(req.params.id);
    if (!career) {
      return res.status(200).json({
        courseCount: 4,
        projectCount: 2,
        jobOpportunityCount: 15,
        skillCount: 8,
      });
    }

    res.status(200).json({
      courseCount: Array.isArray(career.courses) ? career.courses.length : 4,
      projectCount: Array.isArray(career.projects) ? career.projects.length : 2,
      jobOpportunityCount: Array.isArray(career.jobOpportunities) ? career.jobOpportunities.length : 15,
      skillCount: Array.isArray(career.skills) ? career.skills.length : 8,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course enrollment status
// @route   GET /api/courses/:courseId/enrollment-status
// @access  Public / Private
exports.getCourseEnrollmentStatus = async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!req.user) {
      return res.status(200).json({
        courseId,
        enrolled: false,
        enrollmentStatus: 'NOT_LOGGED_IN',
        paymentStatus: null,
        progress: 0,
        courseAccess: false,
        completed: false,
      });
    }

    const userId = String(req.user._id || req.user.id || '');
    const enrollment = await Enrollment.findOne({
      $or: [
        { student: userId, course: courseId },
        { user: userId, course: courseId },
      ],
    });

    if (!enrollment) {
      return res.status(200).json({
        courseId,
        enrolled: false,
        enrollmentStatus: 'NOT_ENROLLED',
        paymentStatus: null,
        progress: 0,
        courseAccess: false,
        completed: false,
      });
    }

    res.status(200).json({
      courseId,
      enrolled: true,
      enrollmentStatus: enrollment.completed ? 'COMPLETED' : 'ENROLLED',
      paymentStatus: 'PAID',
      progress: enrollment.progressPercentage || 0,
      courseAccess: true,
      completed: !!enrollment.completed,
    });
  } catch (error) {
    next(error);
  }
};

// Admin Career Controllers
exports.getAdminCareers = async (req, res, next) => {
  try {
    const careers = await Career.find();
    res.status(200).json(careers);
  } catch (error) {
    next(error);
  }
};

exports.createAdminCareer = async (req, res, next) => {
  try {
    const slug = req.body.slug || req.body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = await Career.create({ ...req.body, slug, active: true });
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
};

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

    const updated = await Career.findByIdAndUpdate(career._id || career.id, req.body, { new: true });

    // Synchronize matching Course
    try {
      const Course = require('../models/Course');
      const targetSlug = updated.slug || req.body.slug || career.slug;
      if (targetSlug) {
        const matchingCourse = await Course.findOne({
          $or: [{ slug: targetSlug }, { slug: targetSlug.toLowerCase() }, { _id: targetSlug }],
        });
        if (matchingCourse) {
          const courseUpdates = {};
          if (req.body.title) courseUpdates.title = req.body.title;
          if (req.body.description) courseUpdates.description = req.body.description;
          if (req.body.category) courseUpdates.category = req.body.category;
          if (req.body.level) courseUpdates.level = req.body.level;
          if (req.body.duration) courseUpdates.duration = req.body.duration;
          if (req.body.imageUrl || req.body.thumbnail) {
            courseUpdates.thumbnail = req.body.imageUrl || req.body.thumbnail;
          }
          await Course.findByIdAndUpdate(matchingCourse._id, courseUpdates);
        }
      }
    } catch (syncErr) {
      console.warn('Course sync warning:', syncErr.message);
    }

    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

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

// @desc    Get career path access status
// @route   GET /api/careers/:slugOrId/access
// @access  Public / Private (with optionalAuth)
exports.getCareerAccess = async (req, res, next) => {
  try {
    const slugOrId = req.params.slugOrId;
    const userId = String(req.user?._id || req.user?.id || '');

    const career = await findCareerBySlugOrId(slugOrId);
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career path not found' });
    }

    if (!userId) {
      return res.status(200).json({
        careerId: career._id,
        careerTitle: career.title,
        careerSlug: career.slug,
        enrolled: false,
        status: 'NOT_ENROLLED',
        progressPercentage: 0,
        completed: false,
        certificateAvailable: false,
        courses: [],
      });
    }

    const cId = String(career._id || career.id);
    const cSlug = career.slug ? String(career.slug) : '';

    const careerEnrollment = userId
      ? await Enrollment.findOne({
          $or: [
            { student: userId, career: cId },
            { user: userId, career: cId },
            ...(cSlug ? [{ student: userId, career: cSlug }, { user: userId, career: cSlug }] : []),
          ],
        })
      : null;

    const isEnrolled = Boolean(
      careerEnrollment && String(careerEnrollment.status || '').toUpperCase() !== 'REVOKED'
    );

    let coursesStatus = [];
    const careerCoursesList = [
      ...(Array.isArray(career.courses) ? career.courses : []),
      ...(Array.isArray(career.assignedCourses) ? career.assignedCourses : []),
    ];
    const seenIds = new Set();
    for (const cid of careerCoursesList) {
      const courseId = String(typeof cid === 'object' ? (cid.courseId || cid.id || cid._id) : cid || '');
      if (!courseId || seenIds.has(courseId)) continue;
      seenIds.add(courseId);
      const courseDoc = await Course.findById(courseId);
      const cEnroll = userId
        ? await Enrollment.findOne({
            $or: [
              { student: userId, course: courseId },
              { user: userId, course: courseId },
            ],
          })
        : null;
      coursesStatus.push({
        courseId,
        courseTitle: courseDoc ? courseDoc.title : 'Career Course',
        isIncluded: true,
        isRequiredForCompletion: true,
        progress: cEnroll ? (cEnroll.progressPercentage || 0) : 0,
        completed: cEnroll ? !!cEnroll.completed : false,
      });
    }

    const totalRequired = coursesStatus.length;
    const completedCount = coursesStatus.filter((c) => c.completed).length;
    const progress = totalRequired > 0 ? Math.round((completedCount / totalRequired) * 100) : (careerEnrollment?.progressPercentage || 0);

    res.status(200).json({
      careerId: career._id,
      careerTitle: career.title,
      careerSlug: career.slug,
      enrolled: isEnrolled,
      status: isEnrolled ? (careerEnrollment.status || 'ACTIVE') : 'NOT_ENROLLED',
      progressPercentage: progress,
      completed: isEnrolled && (progress === 100 || !!careerEnrollment.completed),
      certificateAvailable: isEnrolled && (progress === 100 || !!careerEnrollment.completed),
      requiredCoursesCount: totalRequired,
      completedRequiredCoursesCount: completedCount,
      courses: coursesStatus,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Claim career completion certificate
// @route   POST /api/careers/:careerId/claim-certificate
// @access  Private
exports.claimCareerCertificate = async (req, res, next) => {
  try {
    const careerId = req.params.careerId;
    const career = await findCareerBySlugOrId(careerId);
    if (!career) {
      return res.status(404).json({ success: false, message: 'Career path not found' });
    }

    const certNumber = 'ING-CAR-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString().slice(-4);
    const verifyCode = Math.random().toString(36).substring(2, 10).toUpperCase();

    res.status(200).json({
      success: true,
      certificateNumber: certNumber,
      verificationCode: verifyCode,
      courseName: career.title,
      issueDate: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's career enrollments
// @route   GET /api/careers/my-enrollments
// @access  Private
exports.getMyCareerEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({
      student: req.user._id,
      isCareerPath: true,
    }).populate('career');

    const formatted = enrollments
      .filter((e) => e.career)
      .map((e) => ({
        id: e._id,
        careerId: e.career._id,
        title: e.career.title,
        slug: e.career.slug,
        category: e.career.category || 'Career Path',
        level: e.career.level || 'Intermediate',
        duration: e.career.duration || '6 Months',
        status: e.status || 'ACTIVE',
        progressPercentage: e.progressPercentage || 0,
        enrolledAt: e.enrolledAt || e.createdAt,
        completedAt: e.completedAt,
      }));

    res.status(200).json(formatted);
  } catch (error) {
    next(error);
  }
};

// @desc    Get Explore Career Paths Hero Section content & stats
// @route   GET /api/careers/hero
// @access  Public
exports.getCareerHeroSection = async (req, res, next) => {
  try {
    const filePath = path.join(__dirname, '../data/careerHero.json');
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return res.status(200).json({ success: true, data });
    }
    return res.status(200).json({
      success: true,
      data: {
        title: 'Explore Career Paths',
        subtitle:
          'Discover in-demand careers with structured learning paths designed to take you from beginner to job-ready professional.',
        bgColor: '#8DB600',
        stat1Value: '50,000+',
        stat1Label: 'Active Learners',
        stat2Value: '180,000+',
        stat2Label: 'Job Openings',
        stat3Value: '4.8/5',
        stat3Label: 'Average Rating',
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Explore Career Paths Hero Section content & stats
// @route   PUT /api/admin/careers/hero or PUT /api/careers/hero
// @access  Private (Admin)
exports.updateCareerHeroSection = async (req, res, next) => {
  try {
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const filePath = path.join(dataDir, 'careerHero.json');
    const existing = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : {};
    const updated = {
      ...existing,
      ...req.body,
    };
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 2), 'utf8');

    return res.status(200).json({
      success: true,
      message: 'Career paths hero section updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};


