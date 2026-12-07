const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Certificate = require('../models/Certificate');
const { uploadAny } = require('../services/cloudinaryService');

function cleanStr(val) {
  return typeof val === 'string' ? val.trim() : val == null ? '' : String(val).trim();
}

function generateNumericId(offset = 0) {
  return Date.now() + offset;
}

function formatBytesLabel(bytes = 0) {
  const num = Number(bytes) || 0;
  if (num >= 1024 * 1024) {
    return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(num / 1024))} KB`;
}

function normalizeEducationList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: item.id ?? generateNumericId(idx),
      degree: cleanStr(item.degree),
      institution: cleanStr(item.institution),
      department: cleanStr(item.department),
      graduationYear: cleanStr(item.graduationYear),
      cgpa: cleanStr(item.cgpa),
    }));
}

function normalizeSkillsList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item, idx) => {
      if (typeof item === 'string') {
        const name = cleanStr(item);
        return name ? { id: generateNumericId(idx), name, category: 'TECHNOLOGIES', level: 'Intermediate' } : null;
      }
      if (!item || typeof item !== 'object') return null;
      const name = cleanStr(item.name);
      if (!name) return null;
      return {
        id: item.id ?? generateNumericId(idx),
        name,
        category: cleanStr(item.category) || 'TECHNOLOGIES',
        level: cleanStr(item.level) || 'Intermediate',
      };
    })
    .filter(Boolean);
}

function normalizeProjectsList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: item.id ?? generateNumericId(idx),
      title: cleanStr(item.title),
      description: cleanStr(item.description),
      category: cleanStr(item.category),
      technologies: cleanStr(item.technologies),
      githubUrl: cleanStr(item.githubUrl),
      liveUrl: cleanStr(item.liveUrl),
      imageUrl: cleanStr(item.imageUrl),
      status: cleanStr(item.status) || 'Completed',
    }));
}

/**
 * Computes field-by-field and section-by-section completion score (0..100).
 * Total max = 100:
 *  - Personal Information: 25 pts (5 pts each: fullName, email, phone, location, bio; profileImage can boost partial personal score up to 25)
 *  - Education Details:    15 pts (degree 5, institution 5, department 2, graduationYear 2, cgpa 1)
 *  - Career Goal:          15 pts (targetJobRole 4, preferredIndustry 3, experienceLevel 3, preferredLocation 2, careerGoal 3)
 *  - Skills:               15 pts (5 pts per skill up to 3 skills)
 *  - Projects:             10 pts (title 6, description 2, tech/links 2)
 *  - Professional Links:   10 pts (5 pts per filled link up to 2 links)
 *  - Resume / CV:          10 pts (uploaded resume with url)
 */
function calculateProfileCompletion({
  personalInfo,
  careerGoal,
  links,
  education,
  skills,
  projects,
  resume,
}) {
  const completedSections = [];
  const missingSections = [];

  // 1. Personal Information (max 25)
  const hasName = Boolean(cleanStr(personalInfo?.fullName));
  const hasEmail = Boolean(cleanStr(personalInfo?.email));
  const hasPhone = Boolean(cleanStr(personalInfo?.phone));
  const hasLocation = Boolean(cleanStr(personalInfo?.location));
  const hasBio = Boolean(cleanStr(personalInfo?.bio));
  const hasAvatar = Boolean(cleanStr(personalInfo?.profileImage));

  const personalScore = Math.min(
    25,
    (hasName ? 5 : 0) +
      (hasEmail ? 5 : 0) +
      (hasPhone ? 5 : 0) +
      (hasLocation ? 5 : 0) +
      (hasBio ? 5 : 0) +
      (hasAvatar ? 5 : 0)
  );
  if (hasName && hasEmail && hasPhone && hasLocation && hasBio) {
    completedSections.push('Personal Information');
  } else {
    missingSections.push('Personal Information');
  }

  // 2. Education Details (max 15)
  const bestEdu = Array.isArray(education) && education.length > 0 ? education[0] : null;
  let educationScore = 0;
  if (bestEdu) {
    if (cleanStr(bestEdu.degree)) educationScore += 5;
    if (cleanStr(bestEdu.institution)) educationScore += 5;
    if (cleanStr(bestEdu.department)) educationScore += 2;
    if (cleanStr(bestEdu.graduationYear)) educationScore += 2;
    if (cleanStr(bestEdu.cgpa)) educationScore += 1;
  }
  const hasCoreEducation =
    Array.isArray(education) &&
    education.some((e) => Boolean(cleanStr(e.degree)) && Boolean(cleanStr(e.institution)));
  if (hasCoreEducation) {
    completedSections.push('Education Details');
  } else {
    missingSections.push('Education Details');
  }

  // 3. Career Goal (max 15)
  const hasTargetRole = Boolean(cleanStr(careerGoal?.targetJobRole));
  const hasIndustry = Boolean(cleanStr(careerGoal?.preferredIndustry));
  const hasExperience = Boolean(cleanStr(careerGoal?.experienceLevel));
  const hasPrefLocation = Boolean(cleanStr(careerGoal?.preferredLocation));
  const hasGoalStatement = Boolean(cleanStr(careerGoal?.careerGoal));

  const careerScore =
    (hasTargetRole ? 4 : 0) +
    (hasIndustry ? 3 : 0) +
    (hasExperience ? 3 : 0) +
    (hasPrefLocation ? 2 : 0) +
    (hasGoalStatement ? 3 : 0);
  if (hasTargetRole && (hasIndustry || hasGoalStatement)) {
    completedSections.push('Career Goal');
  } else {
    missingSections.push('Career Goal');
  }

  // 4. Skills (max 15)
  const validSkillsCount = Array.isArray(skills) ? skills.length : 0;
  const skillsScore = Math.min(15, validSkillsCount * 5);
  if (validSkillsCount >= 1) {
    completedSections.push('Skills');
  } else {
    missingSections.push('Skills');
  }

  // 5. Projects (max 10)
  const validProjects = Array.isArray(projects) ? projects.filter((p) => cleanStr(p?.title)) : [];
  let projectsScore = 0;
  if (validProjects.length > 0) {
    projectsScore += 6;
    if (validProjects.some((p) => cleanStr(p.description))) projectsScore += 2;
    if (
      validProjects.some(
        (p) => cleanStr(p.technologies) || cleanStr(p.githubUrl) || cleanStr(p.liveUrl)
      )
    ) {
      projectsScore += 2;
    }
  }
  if (validProjects.length > 0) {
    completedSections.push('Projects');
  } else {
    missingSections.push('Projects');
  }

  // 6. Professional Links (max 10)
  const linkValues = [
    cleanStr(links?.linkedinUrl),
    cleanStr(links?.githubUrl),
    cleanStr(links?.portfolioUrl),
    cleanStr(links?.otherWebsiteUrl),
  ].filter(Boolean);
  const linksScore = Math.min(10, linkValues.length * 5);
  if (linkValues.length > 0) {
    completedSections.push('Professional Links');
  } else {
    missingSections.push('Professional Links');
  }

  // 7. Resume / CV (max 10)
  const hasResume = Boolean(cleanStr(resume?.url));
  const resumeScore = hasResume ? 10 : 0;
  if (hasResume) {
    completedSections.push('Resume / CV');
  } else {
    missingSections.push('Resume / CV');
  }

  const profileCompletionPercentage = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        personalScore +
          educationScore +
          careerScore +
          skillsScore +
          projectsScore +
          linksScore +
          resumeScore
      )
    )
  );

  return {
    profileCompletionPercentage,
    completedSections,
    missingSections,
  };
}

async function buildProfileResponse(user) {
  const userId = String(user._id || user.id || '');
  const storedPersonal = user.personalInfo || {};
  const storedCareer = user.careerGoal || {};
  const storedLinks = user.links || {};
  const legacySocial = user.socialLinks || {};

  const personalInfo = {
    fullName: cleanStr(storedPersonal.fullName || user.name),
    email: cleanStr(storedPersonal.email || user.email),
    phone: cleanStr(storedPersonal.phone || user.phone),
    location: cleanStr(storedPersonal.location || user.location),
    bio: cleanStr(storedPersonal.bio || user.bio),
    profileImage: cleanStr(
      storedPersonal.profileImage || user.profileImage || user.avatar || user.avatarUrl
    ),
  };

  const careerGoal = {
    targetJobRole: cleanStr(storedCareer.targetJobRole || user.headline),
    preferredIndustry: cleanStr(storedCareer.preferredIndustry),
    experienceLevel: cleanStr(storedCareer.experienceLevel),
    preferredLocation: cleanStr(storedCareer.preferredLocation),
    careerGoal: cleanStr(storedCareer.careerGoal),
    openToWork: Boolean(storedCareer.openToWork),
  };

  const links = {
    linkedinUrl: cleanStr(storedLinks.linkedinUrl || legacySocial.linkedin),
    githubUrl: cleanStr(storedLinks.githubUrl || legacySocial.github),
    portfolioUrl: cleanStr(storedLinks.portfolioUrl || legacySocial.website),
    otherWebsiteUrl: cleanStr(storedLinks.otherWebsiteUrl),
  };

  const education = normalizeEducationList(user.education);
  const skills = normalizeSkillsList(user.skills);
  const projects = normalizeProjectsList(user.projects);
  const resume = user.resume && user.resume.url ? user.resume : null;

  let enrollments = [];
  let certificates = [];
  try {
    [enrollments, certificates] = await Promise.all([
      Enrollment.find({ user: userId }),
      Certificate.find({ user: userId }),
    ]);
  } catch (err) {
    console.warn('[buildProfileResponse] Enrollment/Certificate lookup warning:', err.message);
  }

  const totalCoursesEnrolled = Array.isArray(enrollments) ? enrollments.length : 0;
  const completedCoursesCount = Array.isArray(enrollments)
    ? enrollments.filter((e) => (Number(e.progress) || 0) >= 100 || e.status === 'completed').length
    : 0;
  const inProgressCoursesCount = Math.max(0, totalCoursesEnrolled - completedCoursesCount);
  const certificatesCount = Array.isArray(certificates) ? certificates.length : 0;
  const projectsCount = projects.length;
  const learningHours = Number(user.learningHours) || 0;

  const { profileCompletionPercentage, completedSections, missingSections } =
    calculateProfileCompletion({
      personalInfo,
      careerGoal,
      links,
      education,
      skills,
      projects,
      resume,
    });

  const readinessScore = Math.min(
    100,
    Math.round(
      profileCompletionPercentage * 0.4 +
        Math.min(30, completedCoursesCount * 10 + inProgressCoursesCount * 4) +
        Math.min(15, skills.length * 3) +
        Math.min(15, projectsCount * 5 + certificatesCount * 5)
    )
  );

  return {
    userId,
    id: userId,
    name: personalInfo.fullName,
    email: personalInfo.email,
    role: cleanStr(user.role) || 'student',
    avatar: personalInfo.profileImage,
    bio: personalInfo.bio,
    headline: careerGoal.targetJobRole,
    xp: Number(user.xp) || 0,
    currentStreak: Number(user.currentStreak) || 0,
    longestStreak: Number(user.longestStreak) || 0,
    learningHours,
    personalInfo,
    careerGoal,
    links,
    socialLinks: {
      linkedin: links.linkedinUrl,
      github: links.githubUrl,
      website: links.portfolioUrl,
    },
    education,
    skills,
    projects,
    resume,
    profileCompletionPercentage,
    completedSections,
    missingSections,
    summary: {
      totalCoursesEnrolled,
      inProgressCoursesCount,
      completedCoursesCount,
      certificatesCount,
      projectsCount,
      learningHours,
    },
    careerCompass: {
      overallReadinessPercentage: readinessScore,
      completedCoursesCount,
      completedProjectsCount: projectsCount,
      acquiredSkillsCount: skills.length,
      earnedCredentialsCount: certificatesCount,
      targetRole: careerGoal.targetJobRole || 'Aspiring Professional',
    },
  };
}

// @desc    Get current user profile
// @route   GET /api/profile/me
// @access  Private
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const dto = await buildProfileResponse(user);
    res.status(200).json(dto);
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user personal info or full profile
// @route   PUT /api/profile/me
// @route   PUT /api/profile/me/full
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const body = req.body || {};
    const updateData = {};

    // Case 1: FullProfileUpdateRequest ({ personalInfo?, careerGoal?, links?, education?, skills?, projects? })
    // or partial sections updated individually via updateFullProfile({ education }) / updateFullProfile({ skills })
    if (body.personalInfo !== undefined) {
      const incomingPersonal = body.personalInfo || {};
      const mergedPersonal = {
        ...(existing.personalInfo || {}),
        fullName:
          incomingPersonal.fullName !== undefined
            ? cleanStr(incomingPersonal.fullName)
            : cleanStr(existing.personalInfo?.fullName || existing.name),
        email:
          incomingPersonal.email !== undefined
            ? cleanStr(incomingPersonal.email)
            : cleanStr(existing.personalInfo?.email || existing.email),
        phone:
          incomingPersonal.phone !== undefined
            ? cleanStr(incomingPersonal.phone)
            : cleanStr(existing.personalInfo?.phone || existing.phone),
        location:
          incomingPersonal.location !== undefined
            ? cleanStr(incomingPersonal.location)
            : cleanStr(existing.personalInfo?.location || existing.location),
        bio:
          incomingPersonal.bio !== undefined
            ? cleanStr(incomingPersonal.bio)
            : cleanStr(existing.personalInfo?.bio || existing.bio),
        profileImage:
          incomingPersonal.profileImage !== undefined
            ? cleanStr(incomingPersonal.profileImage)
            : cleanStr(existing.personalInfo?.profileImage || existing.profileImage || existing.avatar),
      };
      updateData.personalInfo = mergedPersonal;
      if (mergedPersonal.fullName) updateData.name = mergedPersonal.fullName;
      if (mergedPersonal.phone !== undefined) updateData.phone = mergedPersonal.phone;
      if (mergedPersonal.location !== undefined) updateData.location = mergedPersonal.location;
      if (mergedPersonal.bio !== undefined) updateData.bio = mergedPersonal.bio;
      if (mergedPersonal.profileImage) {
        updateData.profileImage = mergedPersonal.profileImage;
        updateData.avatar = mergedPersonal.profileImage;
      }
    }

    // Case 2: Direct PersonalInfoDto fields sent to PUT /api/profile/me ({ fullName, phone, location, bio, profileImage })
    if (
      body.fullName !== undefined ||
      body.name !== undefined ||
      body.phone !== undefined ||
      body.location !== undefined ||
      body.bio !== undefined ||
      body.profileImage !== undefined ||
      body.avatar !== undefined
    ) {
      const basePersonal = updateData.personalInfo || existing.personalInfo || {};
      const mergedPersonal = {
        fullName:
          body.fullName !== undefined
            ? cleanStr(body.fullName)
            : body.name !== undefined
            ? cleanStr(body.name)
            : cleanStr(basePersonal.fullName || existing.name),
        email: cleanStr(basePersonal.email || existing.email),
        phone:
          body.phone !== undefined
            ? cleanStr(body.phone)
            : cleanStr(basePersonal.phone || existing.phone),
        location:
          body.location !== undefined
            ? cleanStr(body.location)
            : cleanStr(basePersonal.location || existing.location),
        bio:
          body.bio !== undefined
            ? cleanStr(body.bio)
            : cleanStr(basePersonal.bio || existing.bio),
        profileImage:
          body.profileImage !== undefined
            ? cleanStr(body.profileImage)
            : body.avatar !== undefined
            ? cleanStr(body.avatar)
            : cleanStr(basePersonal.profileImage || existing.profileImage || existing.avatar),
      };
      updateData.personalInfo = mergedPersonal;
      if (mergedPersonal.fullName) updateData.name = mergedPersonal.fullName;
      updateData.phone = mergedPersonal.phone;
      updateData.location = mergedPersonal.location;
      updateData.bio = mergedPersonal.bio;
      if (mergedPersonal.profileImage) {
        updateData.profileImage = mergedPersonal.profileImage;
        updateData.avatar = mergedPersonal.profileImage;
      }
    }

    if (body.careerGoal !== undefined) {
      const incomingCareer = body.careerGoal || {};
      const mergedCareer = {
        ...(existing.careerGoal || {}),
        ...(incomingCareer.targetJobRole !== undefined && {
          targetJobRole: cleanStr(incomingCareer.targetJobRole),
        }),
        ...(incomingCareer.preferredIndustry !== undefined && {
          preferredIndustry: cleanStr(incomingCareer.preferredIndustry),
        }),
        ...(incomingCareer.experienceLevel !== undefined && {
          experienceLevel: cleanStr(incomingCareer.experienceLevel),
        }),
        ...(incomingCareer.preferredLocation !== undefined && {
          preferredLocation: cleanStr(incomingCareer.preferredLocation),
        }),
        ...(incomingCareer.careerGoal !== undefined && {
          careerGoal: cleanStr(incomingCareer.careerGoal),
        }),
        ...(incomingCareer.openToWork !== undefined && {
          openToWork: Boolean(incomingCareer.openToWork),
        }),
      };
      updateData.careerGoal = mergedCareer;
      if (mergedCareer.targetJobRole) updateData.headline = mergedCareer.targetJobRole;
    }

    if (body.links !== undefined) {
      const incomingLinks = body.links || {};
      const mergedLinks = {
        linkedinUrl: cleanStr(
          incomingLinks.linkedinUrl !== undefined
            ? incomingLinks.linkedinUrl
            : existing.links?.linkedinUrl || existing.socialLinks?.linkedin
        ),
        githubUrl: cleanStr(
          incomingLinks.githubUrl !== undefined
            ? incomingLinks.githubUrl
            : existing.links?.githubUrl || existing.socialLinks?.github
        ),
        portfolioUrl: cleanStr(
          incomingLinks.portfolioUrl !== undefined
            ? incomingLinks.portfolioUrl
            : existing.links?.portfolioUrl || existing.socialLinks?.website
        ),
        otherWebsiteUrl: cleanStr(
          incomingLinks.otherWebsiteUrl !== undefined
            ? incomingLinks.otherWebsiteUrl
            : existing.links?.otherWebsiteUrl
        ),
      };
      updateData.links = mergedLinks;
      updateData.socialLinks = {
        linkedin: mergedLinks.linkedinUrl,
        github: mergedLinks.githubUrl,
        website: mergedLinks.portfolioUrl,
      };
    }

    if (body.education !== undefined) {
      updateData.education = normalizeEducationList(body.education);
    }

    if (body.skills !== undefined) {
      updateData.skills = normalizeSkillsList(body.skills);
    }

    if (body.projects !== undefined) {
      updateData.projects = normalizeProjectsList(body.projects);
    }

    const updated =
      Object.keys(updateData).length > 0
        ? await User.findByIdAndUpdate(userId, updateData)
        : existing;

    const dto = await buildProfileResponse(updated || existing);
    res.status(200).json(dto);
  } catch (error) {
    next(error);
  }
};

// @desc    Update career goal section
// @route   PUT /api/profile/me/career
// @access  Private
exports.updateCareerGoal = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const incoming = req.body || {};
    const mergedCareer = {
      ...(existing.careerGoal || {}),
      targetJobRole:
        incoming.targetJobRole !== undefined
          ? cleanStr(incoming.targetJobRole)
          : cleanStr(existing.careerGoal?.targetJobRole),
      preferredIndustry:
        incoming.preferredIndustry !== undefined
          ? cleanStr(incoming.preferredIndustry)
          : cleanStr(existing.careerGoal?.preferredIndustry),
      experienceLevel:
        incoming.experienceLevel !== undefined
          ? cleanStr(incoming.experienceLevel)
          : cleanStr(existing.careerGoal?.experienceLevel),
      preferredLocation:
        incoming.preferredLocation !== undefined
          ? cleanStr(incoming.preferredLocation)
          : cleanStr(existing.careerGoal?.preferredLocation),
      careerGoal:
        incoming.careerGoal !== undefined
          ? cleanStr(incoming.careerGoal)
          : cleanStr(existing.careerGoal?.careerGoal),
      openToWork:
        incoming.openToWork !== undefined
          ? Boolean(incoming.openToWork)
          : Boolean(existing.careerGoal?.openToWork),
    };

    const updated = await User.findByIdAndUpdate(userId, {
      careerGoal: mergedCareer,
      headline: mergedCareer.targetJobRole || existing.headline || '',
    });

    const dto = await buildProfileResponse(updated || existing);
    res.status(200).json(dto);
  } catch (error) {
    next(error);
  }
};

// @desc    Update professional links section
// @route   PUT /api/profile/me/links
// @access  Private
exports.updateProfessionalLinks = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const incoming = req.body || {};
    const mergedLinks = {
      linkedinUrl:
        incoming.linkedinUrl !== undefined
          ? cleanStr(incoming.linkedinUrl)
          : cleanStr(existing.links?.linkedinUrl || existing.socialLinks?.linkedin),
      githubUrl:
        incoming.githubUrl !== undefined
          ? cleanStr(incoming.githubUrl)
          : cleanStr(existing.links?.githubUrl || existing.socialLinks?.github),
      portfolioUrl:
        incoming.portfolioUrl !== undefined
          ? cleanStr(incoming.portfolioUrl)
          : cleanStr(existing.links?.portfolioUrl || existing.socialLinks?.website),
      otherWebsiteUrl:
        incoming.otherWebsiteUrl !== undefined
          ? cleanStr(incoming.otherWebsiteUrl)
          : cleanStr(existing.links?.otherWebsiteUrl),
    };

    const updated = await User.findByIdAndUpdate(userId, {
      links: mergedLinks,
      socialLinks: {
        linkedin: mergedLinks.linkedinUrl,
        github: mergedLinks.githubUrl,
        website: mergedLinks.portfolioUrl,
      },
    });

    const dto = await buildProfileResponse(updated || existing);
    res.status(200).json(dto);
  } catch (error) {
    next(error);
  }
};

// @desc    Add education record
// @route   POST /api/profile/me/education
// @access  Private
exports.addEducation = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const newItem = {
      id: generateNumericId(),
      degree: cleanStr(req.body?.degree),
      institution: cleanStr(req.body?.institution),
      department: cleanStr(req.body?.department),
      graduationYear: cleanStr(req.body?.graduationYear),
      cgpa: cleanStr(req.body?.cgpa),
    };

    const education = [...normalizeEducationList(existing.education), newItem];
    await User.findByIdAndUpdate(userId, { education });
    res.status(201).json(newItem);
  } catch (error) {
    next(error);
  }
};

// @desc    Update education record
// @route   PUT /api/profile/me/education/:id
// @access  Private
exports.updateEducation = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const targetId = String(req.params.id);
    const list = normalizeEducationList(existing.education);
    let updatedItem = null;
    const nextList = list.map((item) => {
      if (String(item.id) !== targetId) return item;
      updatedItem = {
        ...item,
        degree: req.body?.degree !== undefined ? cleanStr(req.body.degree) : item.degree,
        institution:
          req.body?.institution !== undefined ? cleanStr(req.body.institution) : item.institution,
        department:
          req.body?.department !== undefined ? cleanStr(req.body.department) : item.department,
        graduationYear:
          req.body?.graduationYear !== undefined
            ? cleanStr(req.body.graduationYear)
            : item.graduationYear,
        cgpa: req.body?.cgpa !== undefined ? cleanStr(req.body.cgpa) : item.cgpa,
      };
      return updatedItem;
    });

    if (!updatedItem) {
      return res.status(404).json({ success: false, message: 'Education record not found' });
    }

    await User.findByIdAndUpdate(userId, { education: nextList });
    res.status(200).json(updatedItem);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete education record
// @route   DELETE /api/profile/me/education/:id
// @access  Private
exports.deleteEducation = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const targetId = String(req.params.id);
    const nextList = normalizeEducationList(existing.education).filter(
      (item) => String(item.id) !== targetId
    );
    await User.findByIdAndUpdate(userId, { education: nextList });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Add skill
// @route   POST /api/profile/me/skills
// @access  Private
exports.addSkill = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const name = cleanStr(req.body?.name);
    if (!name) {
      return res.status(400).json({ success: false, message: 'Skill name is required' });
    }

    const list = normalizeSkillsList(existing.skills);
    const existingSkill = list.find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (existingSkill) {
      return res.status(200).json(existingSkill);
    }

    const newSkill = {
      id: generateNumericId(),
      name,
      category: cleanStr(req.body?.category) || 'TECHNOLOGIES',
      level: cleanStr(req.body?.level) || 'Intermediate',
    };

    await User.findByIdAndUpdate(userId, { skills: [...list, newSkill] });
    res.status(201).json(newSkill);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete skill
// @route   DELETE /api/profile/me/skills/:id
// @access  Private
exports.deleteSkill = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const targetId = String(req.params.id);
    const nextList = normalizeSkillsList(existing.skills).filter(
      (item) => String(item.id) !== targetId
    );
    await User.findByIdAndUpdate(userId, { skills: nextList });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Add project
// @route   POST /api/profile/me/projects
// @access  Private
exports.addProject = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const title = cleanStr(req.body?.title);
    if (!title) {
      return res.status(400).json({ success: false, message: 'Project title is required' });
    }

    const newProject = {
      id: generateNumericId(),
      title,
      description: cleanStr(req.body?.description),
      category: cleanStr(req.body?.category),
      technologies: cleanStr(req.body?.technologies),
      githubUrl: cleanStr(req.body?.githubUrl),
      liveUrl: cleanStr(req.body?.liveUrl),
      imageUrl: cleanStr(req.body?.imageUrl),
      status: cleanStr(req.body?.status) || 'Completed',
    };

    const nextList = [...normalizeProjectsList(existing.projects), newProject];
    await User.findByIdAndUpdate(userId, { projects: nextList });
    res.status(201).json(newProject);
  } catch (error) {
    next(error);
  }
};

// @desc    Update project
// @route   PUT /api/profile/me/projects/:id
// @access  Private
exports.updateProject = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const targetId = String(req.params.id);
    const list = normalizeProjectsList(existing.projects);
    let updatedItem = null;

    const nextList = list.map((item) => {
      if (String(item.id) !== targetId) return item;
      updatedItem = {
        ...item,
        title: req.body?.title !== undefined ? cleanStr(req.body.title) : item.title,
        description:
          req.body?.description !== undefined ? cleanStr(req.body.description) : item.description,
        category: req.body?.category !== undefined ? cleanStr(req.body.category) : item.category,
        technologies:
          req.body?.technologies !== undefined ? cleanStr(req.body.technologies) : item.technologies,
        githubUrl: req.body?.githubUrl !== undefined ? cleanStr(req.body.githubUrl) : item.githubUrl,
        liveUrl: req.body?.liveUrl !== undefined ? cleanStr(req.body.liveUrl) : item.liveUrl,
        imageUrl: req.body?.imageUrl !== undefined ? cleanStr(req.body.imageUrl) : item.imageUrl,
        status: req.body?.status !== undefined ? cleanStr(req.body.status) : item.status,
      };
      return updatedItem;
    });

    if (!updatedItem) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    await User.findByIdAndUpdate(userId, { projects: nextList });
    res.status(200).json(updatedItem);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/profile/me/projects/:id
// @access  Private
exports.deleteProject = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const existing = await User.findById(userId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const targetId = String(req.params.id);
    const nextList = normalizeProjectsList(existing.projects).filter(
      (item) => String(item.id) !== targetId
    );
    await User.findByIdAndUpdate(userId, { projects: nextList });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user resume
// @route   GET /api/profile/me/resume
// @access  Private
exports.getResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      resume: user.resume || null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload or replace current user resume (PDF)
// @route   POST /api/profile/me/resume
// @access  Private
exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please select a resume file to upload.' });
    }

    const userId = req.user._id || req.user.id;
    const filePath = req.file.path;
    const fileName = filePath ? path.basename(filePath) : '';
    const localUrl = fileName ? `/api/uploads/resources/${fileName}` : '';
    let cloudUrl = '';

    try {
      const result = await uploadAny(filePath, req.file.originalname, req.file.mimetype, {
        folder: 'ingage_lms/resumes',
      });
      cloudUrl = result?.secure_url || '';
    } catch (cloudErr) {
      console.warn('[uploadResume] Cloudinary fallback to local storage:', cloudErr.message);
    }

    const finalUrl = localUrl && fs.existsSync(filePath) ? localUrl : cloudUrl;
    if (!finalUrl) {
      return res.status(500).json({ success: false, error: 'Failed to store uploaded resume.' });
    }

    const resumeData = {
      filename: req.file.originalname || fileName || 'resume.pdf',
      url: finalUrl,
      ...(cloudUrl ? { cloudUrl } : {}),
      fileSize: req.file.size || 0,
      formattedFileSize: formatBytesLabel(req.file.size),
      uploadedAt: new Date().toISOString(),
      status: 'UPLOADED',
    };

    const updated = await User.findByIdAndUpdate(userId, { resume: resumeData });
    const dto = await buildProfileResponse(updated);

    res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully!',
      resume: resumeData,
      profileCompletionPercentage: dto.profileCompletionPercentage,
      completedSections: dto.completedSections,
      missingSections: dto.missingSections,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete current user resume
// @route   DELETE /api/profile/me/resume
// @access  Private
exports.deleteResume = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const updated = await User.findByIdAndUpdate(userId, { resume: null });
    const dto = await buildProfileResponse(updated);
    res.status(200).json({
      success: true,
      message: 'Resume removed successfully.',
      profileCompletionPercentage: dto.profileCompletionPercentage,
      completedSections: dto.completedSections,
      missingSections: dto.missingSections,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get career compass readiness
// @route   GET /api/profile/me/career-compass
// @access  Private
exports.getCareerCompass = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const dto = await buildProfileResponse(user);
    res.status(200).json(dto.careerCompass);
  } catch (error) {
    next(error);
  }
};

exports._calculateProfileCompletion = calculateProfileCompletion;
exports._buildProfileResponse = buildProfileResponse;
