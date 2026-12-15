const CourseJob = require('../models/CourseJob');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const { findCourseDoc, findCareerDoc, ensurePathMigrated } = require('../services/learningMigrationService');

/**
 * Resolve Course or Career (Job Role Learning Path) document by identifier.
 */
async function resolveCourseOrCareer(identifier) {
  if (!identifier) return null;
  let doc = await findCourseDoc(identifier);
  if (!doc) {
    doc = await findCareerDoc(identifier);
  }
  return doc;
}

/**
 * Generate sensible default starter jobs tailored to a course's title or category.
 */
function getDefaultStarterJobs(course) {
  const cTitle = course?.title || 'Technical Course';
  const cLower = cTitle.toLowerCase();
  const cId = String(course?._id || course?.id || '');
  const cSlug = course?.slug || '';

  if (cLower.includes('network') || cLower.includes('cloud') || cLower.includes('it') || cLower.includes('infrastructure')) {
    return [
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'Junior Network Engineer',
        company: 'InGage Enterprise Solutions',
        description: 'Configure and troubleshoot routing protocols, VLANs, and local network topologies in corporate datacenters.',
        requiredSkills: ['TCP/IP', 'VLANs', 'Network Hardware', 'Troubleshooting'],
        minSalary: '₹4,50,000',
        maxSalary: '₹6,50,000',
        location: 'Chennai / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: 'Entry Level (0-1 yrs)',
        minEligibilityPercentage: 5,
        applicationLink: 'https://careers.ingage.biz/jobs/jr-network-eng',
        active: true,
        published: true,
      },
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'Network Support Engineer',
        company: 'CloudSphere Technologies',
        description: 'Provide second-tier network support, monitor switch fabrics, and analyze real-time packet telemetry.',
        requiredSkills: ['Wireshark', 'Subnetting', 'Routing', 'DNS/DHCP'],
        minSalary: '₹5,50,000',
        maxSalary: '₹8,00,000',
        location: 'Bengaluru / Remote',
        employmentType: 'Full-time',
        experienceLevel: '1-2 yrs',
        minEligibilityPercentage: 10,
        applicationLink: 'https://careers.ingage.biz/jobs/network-support',
        active: true,
        published: true,
      },
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'IT Support Engineer',
        company: 'Cognizant Partner Hub',
        description: 'Diagnose network bottlenecks, maintain enterprise firewalls, and manage user access policies.',
        requiredSkills: ['Network Security', 'Active Directory', 'Hardware Testing', 'VPN'],
        minSalary: '₹6,00,000',
        maxSalary: '₹9,00,000',
        location: 'Hyderabad / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: '1-3 yrs',
        minEligibilityPercentage: 15,
        applicationLink: 'https://careers.ingage.biz/jobs/it-support',
        active: true,
        published: true,
      },
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'Cloud Systems Engineer',
        company: 'Nexus Hybrid Cloud',
        description: 'Deploy VPCs, cloud interconnects, and automate infrastructure deployments via Terraform and Ansible.',
        requiredSkills: ['AWS VPC', 'Azure Networking', 'Linux', 'Ansible'],
        minSalary: '₹9,00,000',
        maxSalary: '₹14,00,000',
        location: 'Pune / Remote',
        employmentType: 'Full-time',
        experienceLevel: '2-4 yrs',
        minEligibilityPercentage: 50,
        applicationLink: 'https://careers.ingage.biz/jobs/cloud-sys-eng',
        active: true,
        published: true,
      },
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'Network Administrator',
        company: 'Global FinTech Infrastructure',
        description: 'Lead enterprise data center operations, implement high-availability BGP failover, and manage zero-trust network access.',
        requiredSkills: ['BGP/OSPF', 'Zero-Trust', 'Firewall Architecture', 'Cisco Nexus'],
        minSalary: '₹12,00,000',
        maxSalary: '₹18,00,000',
        location: 'Chennai / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: '3-5 yrs',
        minEligibilityPercentage: 75,
        applicationLink: 'https://careers.ingage.biz/jobs/net-admin',
        active: true,
        published: true,
      },
      {
        courseId: cId,
        courseTitle: cTitle,
        courseSlug: cSlug,
        title: 'IT Security Specialist',
        company: 'CyberDefense Global Labs',
        description: 'Oversee network penetration defenses, implement IDS/IPS sensors, and formulate incident response strategies.',
        requiredSkills: ['Penetration Testing', 'SOC Operations', 'IDS/IPS', 'Network Forensics'],
        minSalary: '₹16,00,000',
        maxSalary: '₹24,00,000',
        location: 'Bengaluru / Hybrid',
        employmentType: 'Full-time',
        experienceLevel: '4+ yrs',
        minEligibilityPercentage: 100,
        applicationLink: 'https://careers.ingage.biz/jobs/security-spec',
        active: true,
        published: true,
      },
    ];
  }

  // Generic or XR/AI course fallback
  return [
    {
      courseId: cId,
      courseTitle: cTitle,
      courseSlug: cSlug,
      title: `Junior ${cTitle.split(' ')[0] || 'Tech'} Associate`,
      company: 'InGage Global Innovations',
      description: `Entry-level position applying core fundamentals learned in ${cTitle}.`,
      requiredSkills: ['Problem Solving', 'Technical Documentation', 'Core Fundamentals'],
      minSalary: '₹4,00,000',
      maxSalary: '₹6,00,000',
      location: 'Chennai / Hybrid',
      employmentType: 'Full-time',
      experienceLevel: 'Entry Level',
      minEligibilityPercentage: 5,
      applicationLink: 'https://careers.ingage.biz/jobs/junior-associate',
      active: true,
      published: true,
    },
    {
      courseId: cId,
      courseTitle: cTitle,
      courseSlug: cSlug,
      title: `Junior Developer – ${cTitle.slice(0, 20)}`,
      company: 'Aether Tech Labs',
      description: `Hands-on project development role working alongside senior technical mentors.`,
      requiredSkills: ['Modern Frameworks', 'Git', 'Agile Workflows'],
      minSalary: '₹5,50,000',
      maxSalary: '₹8,50,000',
      location: 'Bengaluru / Remote',
      employmentType: 'Full-time',
      experienceLevel: '1-2 yrs',
      minEligibilityPercentage: 20,
      applicationLink: 'https://careers.ingage.biz/jobs/developer-role',
      active: true,
      published: true,
    },
    {
      courseId: cId,
      courseTitle: cTitle,
      courseSlug: cSlug,
      title: `Systems & Operations Engineer`,
      company: 'Vertex Digital Systems',
      description: `Intermediate role responsible for production deployment, debugging, and continuous improvement.`,
      requiredSkills: ['CI/CD', 'System Architecture', 'Debugging', 'API Integration'],
      minSalary: '₹8,00,000',
      maxSalary: '₹13,000,000',
      location: 'Hyderabad / Hybrid',
      employmentType: 'Full-time',
      experienceLevel: '2-4 yrs',
      minEligibilityPercentage: 50,
      applicationLink: 'https://careers.ingage.biz/jobs/systems-engineer',
      active: true,
      published: true,
    },
    {
      courseId: cId,
      courseTitle: cTitle,
      courseSlug: cSlug,
      title: `Senior Technical Specialist`,
      company: 'Apex Solutions Corp',
      description: `Lead technical workflows, optimize application performance, and mentor junior associates.`,
      requiredSkills: ['System Design', 'Performance Optimization', 'Security', 'Mentorship'],
      minSalary: '₹14,00,000',
      maxSalary: '₹22,00,000',
      location: 'Bengaluru / Hybrid',
      employmentType: 'Full-time',
      experienceLevel: '3-5 yrs',
      minEligibilityPercentage: 100,
      applicationLink: 'https://careers.ingage.biz/jobs/senior-specialist',
      active: true,
      published: true,
    },
  ];
}

/**
 * Helper to fetch jobs for a course, seeding defaults into memory if none exist in DB.
 */
async function getCourseJobsList(course) {
  const cId = String(course._id || course.id);
  const cSlug = course.slug ? String(course.slug) : '';

  let jobs = await CourseJob.find({
    $or: [{ courseId: cId }, ...(cSlug ? [{ courseSlug: cSlug }] : [])],
  });

  if (!jobs || jobs.length === 0) {
    // Generate default starter jobs
    const defaults = getDefaultStarterJobs(course);
    // Try to persist default jobs to DB for consistency
    try {
      const created = [];
      for (const d of defaults) {
        const item = await CourseJob.create({
          ...d,
          courseId: cId,
          courseSlug: cSlug,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        created.push(item);
      }
      jobs = created;
    } catch {
      jobs = defaults.map((d, idx) => ({ ...d, _id: `seed_job_${idx}` }));
    }
  }

  // Sort ascending by minEligibilityPercentage
  jobs.sort((a, b) => Number(a.minEligibilityPercentage || 0) - Number(b.minEligibilityPercentage || 0));
  return jobs;
}

/**
 * Helper to compute user's course progress percentage.
 */
async function computeUserCourseProgress(userId, course) {
  if (!userId || !course) return 0;
  try {
    const cId = String(course._id || course.id);
    const cSlug = course.slug ? String(course.slug) : '';

    let linkedCourses = [];
    if (course.courses || course.assignedCourses) {
      try {
        linkedCourses = await ensurePathMigrated(course);
      } catch {}
    }

    let allActs = [];
    if (linkedCourses.length > 0) {
      for (const lc of linkedCourses) {
        const acts = (await Activity.find({ courseId: String(lc._id || lc.id) })).filter(
          (a) => a.published !== false
        );
        allActs.push(...acts);
      }
    } else {
      allActs = (await Activity.find({
        $or: [{ courseId: cId }, ...(cSlug ? [{ courseId: cSlug }] : [])],
      })).filter((a) => a.published !== false);
    }

    if (!allActs || allActs.length === 0) return 0;

    const allActIds = new Set(allActs.map((a) => String(a._id || a.id)));
    const progressRecords = await ActivityProgress.find({
      userId: String(userId),
      completed: true,
    });

    const completedCount = progressRecords.filter((p) => allActIds.has(String(p.activityId))).length;
    return Math.min(100, Math.round((completedCount / allActs.length) * 100));
  } catch (err) {
    console.error('[computeUserCourseProgress] Error:', err.message);
    return 0;
  }
}

// =========================================================================
// STUDENT & PUBLIC ENDPOINTS
// =========================================================================

// @desc    Get active jobs for a course with user eligibility status
// @route   GET /api/courses/:courseId/jobs
// @access  Public / OptionalAuth
exports.getCourseJobs = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await resolveCourseOrCareer(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const userId = req.user ? String(req.user._id || req.user.id) : null;
    const progressPct = await computeUserCourseProgress(userId, course);

    const allJobs = await getCourseJobsList(course);
    const activeJobs = allJobs.filter((j) => j.active !== false && j.published !== false);

    const mapped = activeJobs.map((j) => {
      const minPct = Number(j.minEligibilityPercentage || 0);
      return {
        id: String(j._id || j.id),
        _id: String(j._id || j.id),
        courseId: String(course._id),
        courseTitle: course.title,
        title: j.title,
        company: j.company,
        description: j.description || '',
        requiredSkills: Array.isArray(j.requiredSkills)
          ? j.requiredSkills
          : typeof j.requiredSkills === 'string'
          ? j.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        minSalary: j.minSalary || '',
        maxSalary: j.maxSalary || '',
        location: j.location || 'Remote / Hybrid',
        employmentType: j.employmentType || 'Full-time',
        experienceLevel: j.experienceLevel || 'Entry Level',
        minEligibilityPercentage: minPct,
        applicationLink: j.applicationLink || '#',
        active: Boolean(j.active !== false),
        published: Boolean(j.published !== false),
        isEligible: progressPct >= minPct,
      };
    });

    const eligibleJobs = mapped.filter((j) => j.isEligible);

    res.status(200).json({
      success: true,
      courseId: String(course._id),
      courseTitle: course.title,
      studentProgressPercentage: progressPct,
      isCourseCompleted: progressPct >= 100,
      totalJobsCount: mapped.length,
      eligibleJobsCount: eligibleJobs.length,
      jobs: mapped,
      eligibleJobs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get only eligible jobs for current student in course
// @route   GET /api/courses/:courseId/eligible-jobs
// @access  Public / OptionalAuth
exports.getEligibleCourseJobs = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await resolveCourseOrCareer(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const userId = req.user ? String(req.user._id || req.user.id) : null;
    const progressPct = await computeUserCourseProgress(userId, course);

    const allJobs = await getCourseJobsList(course);
    const activeJobs = allJobs.filter((j) => j.active !== false && j.published !== false);

    const eligibleJobs = activeJobs
      .filter((j) => progressPct >= Number(j.minEligibilityPercentage || 0))
      .map((j) => ({
        id: String(j._id || j.id),
        _id: String(j._id || j.id),
        courseId: String(course._id),
        courseTitle: course.title,
        title: j.title,
        company: j.company,
        description: j.description || '',
        requiredSkills: Array.isArray(j.requiredSkills)
          ? j.requiredSkills
          : typeof j.requiredSkills === 'string'
          ? j.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        minSalary: j.minSalary || '',
        maxSalary: j.maxSalary || '',
        location: j.location || 'Remote / Hybrid',
        employmentType: j.employmentType || 'Full-time',
        experienceLevel: j.experienceLevel || 'Entry Level',
        minEligibilityPercentage: Number(j.minEligibilityPercentage || 0),
        applicationLink: j.applicationLink || '#',
        active: true,
        isEligible: true,
      }));

    res.status(200).json({
      success: true,
      courseId: String(course._id),
      courseTitle: course.title,
      studentProgressPercentage: progressPct,
      isCourseCompleted: progressPct >= 100,
      eligibleJobs,
    });
  } catch (error) {
    next(error);
  }
};

// =========================================================================
// ADMIN ENDPOINTS
// =========================================================================

// @desc    Admin: Get all jobs for a specific course (including inactive)
// @route   GET /api/admin/courses/:courseId/jobs
// @access  Private (Admin / Instructor)
exports.getAdminCourseJobs = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await resolveCourseOrCareer(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const jobs = await getCourseJobsList(course);

    res.status(200).json({
      success: true,
      courseId: String(course._id),
      courseTitle: course.title,
      courseSlug: course.slug,
      jobs: jobs.map((j) => ({
        ...j,
        id: String(j._id || j.id),
        _id: String(j._id || j.id),
      })),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Get all course jobs across all courses
// @route   GET /api/admin/course-jobs
// @access  Private (Admin / Instructor)
exports.getAllAdminCourseJobs = async (req, res, next) => {
  try {
    const { courseId } = req.query;
    let query = {};
    if (courseId && courseId !== 'all') {
      const course = await resolveCourseOrCareer(courseId);
      if (course) {
        query = {
          $or: [
            { courseId: String(course._id) },
            ...(course.slug ? [{ courseSlug: course.slug }] : []),
          ],
        };
      } else {
        query = { courseId };
      }
    }

    const jobs = await CourseJob.find(query);
    jobs.sort((a, b) => {
      if (a.courseTitle !== b.courseTitle) return (a.courseTitle || '').localeCompare(b.courseTitle || '');
      return Number(a.minEligibilityPercentage || 0) - Number(b.minEligibilityPercentage || 0);
    });

    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs: jobs.map((j) => ({
        ...j,
        id: String(j._id || j.id),
        _id: String(j._id || j.id),
      })),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Add a new job opportunity for a course
// @route   POST /api/admin/courses/:courseId/jobs
// @access  Private (Admin / Instructor)
exports.createCourseJob = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await resolveCourseOrCareer(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const {
      title,
      company,
      description,
      requiredSkills,
      minSalary,
      maxSalary,
      location,
      employmentType,
      experienceLevel,
      minEligibilityPercentage,
      applicationLink,
      active,
      published,
      targetCourseId,
    } = req.body;

    if (targetCourseId) {
      const targetCourse = await resolveCourseOrCareer(targetCourseId);
      if (targetCourse) {
        job.courseId = String(targetCourse._id);
        job.courseTitle = targetCourse.title;
        job.courseSlug = targetCourse.slug || '';
      }
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Job title is required.' });
    }
    if (!company || !company.trim()) {
      return res.status(400).json({ success: false, message: 'Company name is required.' });
    }

    const skillsArray = Array.isArray(requiredSkills)
      ? requiredSkills
      : typeof requiredSkills === 'string'
      ? requiredSkills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const minPct = Math.max(0, Math.min(100, Number(minEligibilityPercentage) || 0));

    const newJob = await CourseJob.create({
      courseId: String(course._id),
      courseTitle: course.title,
      courseSlug: course.slug || '',
      title: title.trim(),
      company: company.trim(),
      description: (description || '').trim(),
      requiredSkills: skillsArray,
      minSalary: minSalary || '',
      maxSalary: maxSalary || '',
      location: (location || 'Remote / Hybrid').trim(),
      employmentType: employmentType || 'Full-time',
      experienceLevel: experienceLevel || 'Entry Level',
      minEligibilityPercentage: minPct,
      applicationLink: (applicationLink || '#').trim(),
      active: active !== undefined ? Boolean(active) : true,
      published: published !== undefined ? Boolean(published) : true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      message: 'Job opportunity created successfully.',
      job: {
        ...newJob,
        id: String(newJob._id || newJob.id),
        _id: String(newJob._id || newJob.id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Update an existing job opportunity
// @route   PUT /api/admin/courses/:courseId/jobs/:jobId
// @access  Private (Admin / Instructor)
exports.updateCourseJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await CourseJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job opportunity not found.' });
    }

    const {
      title,
      company,
      description,
      requiredSkills,
      minSalary,
      maxSalary,
      location,
      employmentType,
      experienceLevel,
      minEligibilityPercentage,
      applicationLink,
      active,
      published,
      targetCourseId,
    } = req.body;

    if (targetCourseId) {
      const targetCourse = await resolveCourseOrCareer(targetCourseId);
      if (targetCourse) {
        job.courseId = String(targetCourse._id);
        job.courseTitle = targetCourse.title;
        job.courseSlug = targetCourse.slug || '';
      }
    }

    if (title !== undefined) job.title = String(title).trim();
    if (company !== undefined) job.company = String(company).trim();
    if (description !== undefined) job.description = String(description).trim();
    if (requiredSkills !== undefined) {
      job.requiredSkills = Array.isArray(requiredSkills)
        ? requiredSkills
        : typeof requiredSkills === 'string'
        ? requiredSkills.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    }
    if (minSalary !== undefined) job.minSalary = minSalary;
    if (maxSalary !== undefined) job.maxSalary = maxSalary;
    if (location !== undefined) job.location = String(location).trim();
    if (employmentType !== undefined) job.employmentType = employmentType;
    if (experienceLevel !== undefined) job.experienceLevel = experienceLevel;
    if (minEligibilityPercentage !== undefined) {
      job.minEligibilityPercentage = Math.max(0, Math.min(100, Number(minEligibilityPercentage) || 0));
    }
    if (applicationLink !== undefined) job.applicationLink = String(applicationLink).trim();
    if (active !== undefined) job.active = Boolean(active);
    if (published !== undefined) job.published = Boolean(published);
    job.updatedAt = new Date().toISOString();

    await job.save();

    res.status(200).json({
      success: true,
      message: 'Job opportunity updated successfully.',
      job: {
        ...job,
        id: String(job._id || job.id),
        _id: String(job._id || job.id),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Delete a job opportunity
// @route   DELETE /api/admin/courses/:courseId/jobs/:jobId
// @access  Private (Admin / Instructor)
exports.deleteCourseJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await CourseJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job opportunity not found.' });
    }

    await CourseJob.findByIdAndDelete(jobId);

    res.status(200).json({
      success: true,
      message: 'Job opportunity deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin: Toggle active status of a job
// @route   PATCH /api/admin/courses/:courseId/jobs/:jobId/toggle
// @access  Private (Admin / Instructor)
exports.toggleCourseJobActive = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await CourseJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job opportunity not found.' });
    }

    job.active = !job.active;
    job.updatedAt = new Date().toISOString();
    await job.save();

    res.status(200).json({
      success: true,
      message: `Job ${job.active ? 'activated' : 'deactivated'} successfully.`,
      active: job.active,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// Export helper for learning workflow controller
exports.getCourseJobsList = getCourseJobsList;
