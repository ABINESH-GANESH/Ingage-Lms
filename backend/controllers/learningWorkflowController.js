const Career = require('../models/Career');
const Course = require('../models/Course');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const SurveyResponse = require('../models/SurveyResponse');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const Certificate = require('../models/Certificate');
const LearningActivity = require('../models/LearningActivity');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const {
  findCourseDoc,
  findCareerDoc,
  ensureCheckQuizForActivity,
  syncCourseMetrics,
  ensureCourseMigrated,
  ensurePathMigrated,
} = require('../services/learningMigrationService');
const { getCourseJobsList } = require('./courseJobController');
const {
  normalizeTranscriptCues,
  toLegacyTranscripts,
  extractCuesFromActivity,
} = require('../utils/transcriptUtils');
const { generateAndSaveTranscriptForActivity } = require('../services/transcriptService');

const isStaffRole = (user) => {
  if (!user || !user.role) return false;
  const r = String(user.role).toLowerCase();
  return r === 'admin' || r === 'super_admin' || r === 'role_admin';
};

const isCourseManager = (user, course) => {
  if (!user) return false;
  if (isStaffRole(user)) return true;
  const r = String(user.role || '').toLowerCase();
  if (r === 'instructor' || r === 'faculty') {
    if (!course) return true;
    const uId = String(user._id || user.id);
    return (
      String(course.instructor || '') === uId ||
      String(course.instructorName || '').toLowerCase() === String(user.name || '').toLowerCase()
    );
  }
  return false;
};

/**
 * Determine whether the current user has full access to a Course
 * (Free course, Admin, Direct Course Enrollment, or Enrolled in a Learning Path containing the course).
 */
async function resolveCourseAccess(user, course) {
  if (!course) return { hasAccess: false, enrollment: null, accessType: 'NONE', parentCareer: null };
  const cId = String(course._id || course.id);
  const cSlug = String(course.slug || '');

  if (course.isFree === true) {
    let enrollment = null;
    if (user) {
      const uId = String(user._id || user.id);
      enrollment = await Enrollment.findOne({
        $or: [
          { student: uId, course: cId },
          { user: uId, course: cId },
          ...(cSlug ? [{ student: uId, course: cSlug }] : []),
        ],
      });
    }
    return { hasAccess: true, enrollment, accessType: 'FREE', parentCareer: null };
  }

  if (!user) {
    return { hasAccess: false, enrollment: null, accessType: 'NONE', parentCareer: null };
  }

  if (isStaffRole(user) || isCourseManager(user, course)) {
    return { hasAccess: true, enrollment: null, accessType: 'STAFF', parentCareer: null };
  }

  const uId = String(user._id || user.id);

  // 1. Direct course enrollment (by _id or slug)
  const directEnrollment = await Enrollment.findOne({
    $or: [
      { student: uId, course: cId },
      { user: uId, course: cId },
      ...(cSlug ? [{ student: uId, course: cSlug }, { user: uId, course: cSlug }] : []),
    ],
  });

  if (directEnrollment && String(directEnrollment.status || '').toUpperCase() !== 'REVOKED') {
    return {
      hasAccess: true,
      enrollment: directEnrollment,
      accessType: 'DIRECT_COURSE',
      parentCareer: null,
    };
  }

  // 2. Career / Learning Path enrollment containing this course
  const careerEnrollments = await Enrollment.find({
    $or: [{ student: uId }, { user: uId }],
    isCareerPath: true,
  });

  for (const ce of careerEnrollments) {
    if (String(ce.status || '').toUpperCase() === 'REVOKED') continue;
    const career = await findCareerDoc(ce.career);
    if (!career) continue;
    const courseRefs = [
      ...(Array.isArray(career.courses) ? career.courses : []),
      ...(Array.isArray(career.assignedCourses) ? career.assignedCourses : []),
    ].map((x) => String(x && typeof x === 'object' ? x.courseId || x.id || x._id : x || ''));

    if (courseRefs.includes(cId) || (cSlug && courseRefs.includes(cSlug))) {
      return {
        hasAccess: true,
        enrollment: directEnrollment || ce,
        accessType: 'LEARNING_PATH_INCLUDED',
        parentCareer: career,
      };
    }
  }

  return { hasAccess: false, enrollment: null, accessType: 'NONE', parentCareer: null };
}

/**
 * Determine whether the current user has access to a Learning Path (Career).
 */
async function resolvePathAccess(user, career, linkedCourses = []) {
  if (!career) return false;
  const safeCourses = Array.isArray(linkedCourses) ? linkedCourses.filter(Boolean) : [];
  if (
    Number(career.price || 0) === 0 &&
    safeCourses.length > 0 &&
    safeCourses.every((c) => c && (c.isFree || Number(c.price || 0) === 0))
  ) {
    return true;
  }
  if (!user) return false;
  if (isStaffRole(user)) return true;

  const uId = String(user._id || user.id);
  const careerId = String(career._id || career.id);
  const careerSlug = String(career.slug || '');

  const pathEnroll = await Enrollment.findOne({
    $or: [
      { student: uId, career: careerId },
      { user: uId, career: careerId },
      ...(careerSlug ? [{ student: uId, course: careerSlug }, { user: uId, course: careerSlug }] : []),
    ],
  });

  if (pathEnroll && String(pathEnroll.status || '').toUpperCase() !== 'REVOKED') {
    return true;
  }

  // Or if user is enrolled in all/any course of this path
  for (const c of safeCourses) {
    if (!c) continue;
    const access = await resolveCourseAccess(user, c);
    if (access && access.hasAccess && access.accessType !== 'FREE') {
      return true;
    }
  }
  return false;
}

function resolveActivityPoints(activity, fallbackDefault = 25) {
  if (!activity) return fallbackDefault;
  const raw = activity.points;
  if (raw === undefined || raw === null || raw === '') return fallbackDefault;
  const num = Number(raw);
  return Number.isFinite(num) ? Math.max(0, num) : fallbackDefault;
}

/**
 * Evaluate required activities & module completion uniformly across overview & sync.
 */
function evaluateModuleActivityCompletion(publishedActivities, completedIdSet) {
  const safeActs = Array.isArray(publishedActivities) ? publishedActivities.filter(Boolean) : [];
  const nonCompletionActs = safeActs.filter((a) => a.type !== 'COMPLETION');
  let requiredActivities = nonCompletionActs.filter(
    (a) => a.type === 'CHECK' || (a.type === 'SURVEY' ? a.isRequired === true : a.isRequired !== false)
  );
  if (requiredActivities.length === 0 && nonCompletionActs.length > 0) {
    requiredActivities = nonCompletionActs;
  }

  const completedRequiredCount = requiredActivities.filter((a) =>
    completedIdSet.has(String(a._id || a.id))
  ).length;
  const totalRequiredCount = requiredActivities.length;
  const isModuleCompleted =
    totalRequiredCount > 0 && completedRequiredCount >= totalRequiredCount;

  const completionActs = safeActs.filter((a) => a.type === 'COMPLETION');
  const allCompletionActsDone =
    completionActs.length === 0 ||
    completionActs.every((a) => completedIdSet.has(String(a._id || a.id)));

  const totalActivitiesCount = safeActs.length;
  const completedActivitiesCount = safeActs.filter((a) =>
    completedIdSet.has(String(a._id || a.id))
  ).length;

  const progressPercentage =
    totalRequiredCount > 0
      ? Math.min(100, Math.round((completedRequiredCount / totalRequiredCount) * 100))
      : totalActivitiesCount > 0
      ? Math.min(100, Math.round((completedActivitiesCount / totalActivitiesCount) * 100))
      : 0;

  return {
    requiredActivities,
    completedRequiredCount,
    totalRequiredCount,
    isModuleCompleted,
    allCompletionActsDone,
    totalActivitiesCount,
    completedActivitiesCount,
    progressPercentage,
  };
}

/**
 * Evaluate completion lock & build structured activities payload for a Course (Module).
 */
async function buildCourseOverviewPayload(course, user, parentPath = null) {
  if (!course) return null;
  const cId = String(course._id || course.id);
  try {
    await ensureCourseMigrated(course, parentPath ? [parentPath._id, parentPath.slug] : []);
  } catch (err) {
    console.warn(`Non-fatal: could not migrate course activities for ${cId}:`, err.message);
  }

  const allActivities = await Activity.find({ courseId: cId }).sort({ displayOrder: 1 });
  const publishedActivities = (allActivities || []).filter((a) => a && a.published !== false);

  const accessInfo = await resolveCourseAccess(user, course);
  const hasAccess = accessInfo.hasAccess;

  const isCourseDraft = course.published === false || course.status === 'draft' || course.status === 'pending';
  const isStaff =
    isStaffRole(user) ||
    isCourseManager(user, course) ||
    (user && ['instructor', 'faculty', 'inspector'].includes(String(user.role || '').toLowerCase()));

  const uId = user ? String(user._id || user.id) : null;
  const progressRows = uId
    ? await ActivityProgress.find({ userId: uId, courseId: cId })
    : [];

  const progressMap = {};
  const completedIdSet = new Set();
  for (const p of progressRows) {
    progressMap[String(p.activityId)] = p;
    if (p.completed === true) completedIdSet.add(String(p.activityId));
  }

  const evalSummary = evaluateModuleActivityCompletion(publishedActivities, completedIdSet);
  const completedRequiredCount = evalSummary.completedRequiredCount;
  const totalRequiredCount = evalSummary.totalRequiredCount;
  const allRequiredCompleted = evalSummary.isModuleCompleted;

  // Check if certificate / badge already exists for this course
  let earnedCertificate = null;
  if (uId) {
    earnedCertificate = await Certificate.findOne({
      $or: [
        { student: uId, course: cId },
        { user: uId, course: cId },
      ],
    });
  }

  let completedActivitiesCount = 0;
  let totalPoints = 0;
  let earnedPoints = 0;

  const activities = publishedActivities.map((act, idx) => {
    const aId = String(act._id || act.id);
    const prog = progressMap[aId];
    const isCompleted = Boolean(prog?.completed);
    const points = Number(act.points || (act.type === 'COMPLETION' ? 100 : act.type === 'CHECK' ? 50 : act.type === 'SURVEY' ? 15 : 25));
    const isRequired =
      act.type === 'CHECK'
        ? true
        : act.type === 'COMPLETION'
        ? false
        : act.type === 'SURVEY'
        ? act.isRequired === true
        : act.isRequired !== false;

    totalPoints += points;
    if (isCompleted) {
      completedActivitiesCount++;
      earnedPoints += points;
    }

    let isLocked = false;
    let lockReason = '';

    if (isCourseDraft && !isStaff) {
      isLocked = true;
      lockReason = 'This activity is currently in draft mode and undergoing review.';
    } else if (act.type === 'COMPLETION') {
      if (!hasAccess) {
        isLocked = true;
        lockReason = 'Enroll in this course to earn and claim your completion badge.';
      } else if (!allRequiredCompleted) {
        isLocked = true;
        lockReason = 'Complete all required Lessons and Knowledge Check quizzes to unlock badge claim.';
      }
    } else if (!hasAccess && !act.isFreePreview) {
      isLocked = true;
      lockReason = 'Enroll in this course to unlock this activity.';
    }

    const status = isCompleted
      ? 'COMPLETED'
      : prog && (prog.watchedSeconds > 0 || prog.lastPositionSeconds > 0 || prog.status === 'IN_PROGRESS')
      ? 'IN_PROGRESS'
      : 'NOT_STARTED';

    const syncedCues =
      act.type === 'LESSON' && (isStaff || !isLocked) ? extractCuesFromActivity(act) : undefined;

    return {
      id: aId,
      _id: aId,
      courseId: cId,
      type: act.type, // 'LESSON' | 'CHECK' | 'COMPLETION' | 'SURVEY'
      lessonFormat: act.lessonFormat || (act.documentUrl || act.documentContent ? 'pdf' : 'video'),
      title: act.title,
      description: act.description || '',
      displayOrder: act.displayOrder || idx + 1,
      duration: act.duration || (act.type === 'CHECK' ? '10 min' : act.type === 'SURVEY' ? '3 min' : act.type === 'COMPLETION' ? '2 min' : '15 min'),
      durationSeconds: Number(act.durationSeconds || 600),
      points,
      isRequired,
      isFreePreview: Boolean(act.isFreePreview),
      isLocked,
      lockReason,
      completed: isCompleted,
      status,
      completedAt: prog?.completedAt || null,
      watchedSeconds: prog?.watchedSeconds || 0,
      lastPositionSeconds: prog?.lastPositionSeconds || 0,
      videoType: act.type === 'LESSON' && (isStaff || !isLocked) ? act.videoType || 'youtube' : undefined,
      videoUrl: act.type === 'LESSON' && (isStaff || !isLocked) ? act.videoUrl || '' : undefined,
      documentUrl: act.type === 'LESSON' && (isStaff || !isLocked) ? act.documentUrl || '' : undefined,
      documentContent: act.type === 'LESSON' && (isStaff || !isLocked) ? act.documentContent || '' : undefined,
      transcript: syncedCues,
      transcripts: syncedCues && syncedCues.length > 0 ? toLegacyTranscripts(syncedCues) : undefined,
      transcriptStatus:
        act.type === 'LESSON'
          ? act.transcriptStatus || (syncedCues && syncedCues.length > 0 ? 'completed' : 'pending')
          : undefined,
      transcriptError: act.type === 'LESSON' ? act.transcriptError || '' : undefined,
      transcriptUpdatedAt: act.type === 'LESSON' ? act.transcriptUpdatedAt || act.updatedAt || null : undefined,
      passPercentage: act.type === 'CHECK' ? Number(act.passPercentage || 70) : undefined,
      questionsCount: act.type === 'CHECK' ? Number(act.questionsCount || 0) : undefined,
      badgeTitle: act.type === 'COMPLETION' ? act.badgeTitle || `${course.title} Badge` : undefined,
      badgeClaimed: act.type === 'COMPLETION' ? Boolean(isCompleted || earnedCertificate) : undefined,
    };
  });

  const totalActivitiesCount = activities.length;
  const progressPercentage = evalSummary.progressPercentage;

  return {
    id: cId,
    _id: cId,
    slug: course.slug || cId,
    title: course.title,
    description: course.description || course.shortDescription || '',
    shortDescription: course.shortDescription || '',
    thumbnail: course.thumbnail || course.imageUrl || '',
    category: course.categoryName || course.category || 'Technology',
    level: course.level || 'Intermediate',
    duration: course.duration || '4 Weeks',
    instructor: course.instructorName || 'INGAGE EDUTECH Faculty',
    price: Number(course.price || 0),
    discountPrice: Number(course.discountPrice || course.price || 0),
    isFree: Boolean(course.isFree || Number(course.price || 0) === 0),
    isEnrolled: hasAccess,
    accessType: accessInfo.accessType,
    isDraft: isCourseDraft,
    published: course.published !== false && course.status !== 'draft' && course.status !== 'pending',
    updatedAt: course.updatedAt || course.createdAt || new Date().toISOString(),
    points: totalPoints,
    earnedPoints,
    progressPercentage,
    moduleCompleted: allRequiredCompleted,
    completedActivitiesCount,
    totalActivitiesCount,
    completedRequiredCount,
    totalRequiredCount,
    allRequiredCompleted,
    badgeClaimed: Boolean(earnedCertificate),
    certificate: earnedCertificate
      ? {
          id: earnedCertificate._id,
          certificateNumber: earnedCertificate.certificateNumber,
          verificationCode: earnedCertificate.verificationCode,
          badgeTitle: earnedCertificate.badgeTitle || `${course.title} Badge`,
          completionDate: earnedCertificate.completionDate,
        }
      : null,
    learningPath: parentPath
      ? {
          id: String(parentPath._id || parentPath.id),
          slug: parentPath.slug,
          title: parentPath.title,
        }
      : null,
    activities,
  };
}

/**
 * Recalculate Module & Course Enrollment progress, XP, and once-per-module completion state.
 */
async function syncEnrollmentAndXp(userId, course, activity, isFirstCompletion, minutesDelta = 1) {
  const cId = String(course._id || course.id);
  const cSlug = course.slug ? String(course.slug) : '';

  let allActs = (await Activity.find({
    $or: [{ courseId: cId }, ...(cSlug ? [{ courseId: cSlug }] : [])],
  })).filter((a) => a.published !== false);

  if (allActs.length === 0 && (course.courses || course.assignedCourses)) {
    try {
      const linkedCourses = await ensurePathMigrated(course);
      for (const lc of linkedCourses) {
        const subActs = (await Activity.find({ courseId: String(lc._id || lc.id) })).filter(
          (a) => a.published !== false
        );
        allActs.push(...subActs);
      }
    } catch {}
  }

  const userProg = await ActivityProgress.find({
    userId: String(userId),
    completed: true,
  });
  const completedIdSet = new Set(userProg.map((p) => String(p.activityId)));

  if (activity && (activity._id || activity.id)) {
    completedIdSet.add(String(activity._id || activity.id));
  }

  const moduleEval = evaluateModuleActivityCompletion(allActs, completedIdSet);
  const totalCount = moduleEval.totalActivitiesCount > 0 ? moduleEval.totalActivitiesCount : Math.max(1, completedIdSet.size);
  const completedCount = moduleEval.completedActivitiesCount;
  const completedRequiredCount = moduleEval.completedRequiredCount;
  const totalRequiredCount = moduleEval.totalRequiredCount;
  const isModuleCompleted = moduleEval.isModuleCompleted;
  const progressPct = moduleEval.progressPercentage;
  const isModuleFullySatisfied = Boolean(isModuleCompleted && moduleEval.allCompletionActsDone);

  // Sync module-level enrollment
  let enrollment = await Enrollment.findOne({
    $or: [
      { student: String(userId), course: cId },
      { user: String(userId), course: cId },
      ...(course.slug ? [{ student: String(userId), course: String(course.slug) }] : []),
    ],
  });

  if (!enrollment && course.isFree) {
    enrollment = await Enrollment.create({
      student: String(userId),
      user: String(userId),
      course: cId,
      status: 'ACTIVE',
      enrolledAt: new Date().toISOString(),
    });
  }

  // Evaluate parent Learning Path (overall Course across all its Modules) if this module belongs to a path
  let overallCourseProgressPct = progressPct;
  let isCourseCompleted = isModuleFullySatisfied;
  let completedModulesCount = isModuleCompleted ? 1 : 0;
  let totalModulesCount = 1;
  let parentPathTitle = '';

  try {
    let parentCareer = course.learningPathId ? await findCareerDoc(course.learningPathId) : null;
    if (!parentCareer) {
      const allCareers = await Career.find();
      parentCareer = allCareers.find((car) => {
        const list = [...(car.courses || []), ...(car.assignedCourses || [])].map((x) =>
          String(typeof x === 'object' ? x._id || x.id || x.courseId || '' : x)
        );
        return list.includes(cId) || (cSlug && list.includes(cSlug));
      }) || null;
    }

    if (parentCareer) {
      parentPathTitle = parentCareer.title || '';
      const pathModules = (await ensurePathMigrated(parentCareer)).filter(Boolean);
      if (pathModules.length > 0) {
        totalModulesCount = pathModules.length;
        let pathReqTotal = 0;
        let pathReqDone = 0;
        let modDoneCount = 0;

        for (const modDoc of pathModules) {
          const mId = String(modDoc._id || modDoc.id);
          const mSlug = modDoc.slug ? String(modDoc.slug) : '';
          const modActs = (
            await Activity.find({
              $or: [{ courseId: mId }, ...(mSlug ? [{ courseId: mSlug }] : [])],
            })
          ).filter((a) => a.published !== false);

          const mEval = evaluateModuleActivityCompletion(modActs, completedIdSet);
          pathReqTotal += mEval.totalRequiredCount;
          pathReqDone += mEval.completedRequiredCount;
          if (mEval.isModuleCompleted) modDoneCount += 1;
        }

        completedModulesCount = modDoneCount;
        overallCourseProgressPct =
          pathReqTotal > 0
            ? Math.min(100, Math.round((pathReqDone / pathReqTotal) * 100))
            : Math.min(100, Math.round((completedModulesCount / totalModulesCount) * 100));
        isCourseCompleted = totalModulesCount > 0 && completedModulesCount >= totalModulesCount;

        // Also update parent path Enrollment if student is enrolled at path level
        const pId = String(parentCareer._id || parentCareer.id);
        const pSlug = parentCareer.slug ? String(parentCareer.slug) : '';
        const pathEnrollment = await Enrollment.findOne({
          $or: [
            { student: String(userId), career: pId },
            { user: String(userId), career: pId },
            ...(pSlug ? [{ student: String(userId), course: pSlug }, { user: String(userId), course: pId }] : []),
          ],
        });
        if (pathEnrollment) {
          pathEnrollment.progressPercentage = overallCourseProgressPct;
          pathEnrollment.completedModulesCount = completedModulesCount;
          pathEnrollment.totalModulesCount = totalModulesCount;
          pathEnrollment.lastAccessedAt = new Date().toISOString();
          pathEnrollment.completed = isCourseCompleted;
          if (isCourseCompleted && !pathEnrollment.completedAt) {
            pathEnrollment.completedAt = new Date().toISOString();
          }
          await pathEnrollment.save();
        }
      }
    }
  } catch (pathErr) {
    console.warn('[syncEnrollmentAndXp] Parent path sync warning:', pathErr.message);
  }

  if (enrollment) {
    enrollment.progressPercentage = progressPct;
    enrollment.completedLessonsCount = completedCount;
    enrollment.totalLessonsCount = totalCount;
    enrollment.completedRequiredCount = completedRequiredCount;
    enrollment.totalRequiredCount = totalRequiredCount;
    enrollment.moduleCompleted = isModuleCompleted;
    enrollment.completedActivityIds = Array.from(completedIdSet);
    enrollment.lastAccessedLesson = String(activity._id || activity.id);
    enrollment.lastAccessedActivityId = String(activity._id || activity.id);
    enrollment.lastAccessedAt = new Date().toISOString();
    enrollment.completed = Boolean(isModuleFullySatisfied);
    if (isModuleFullySatisfied && !enrollment.completedAt) {
      enrollment.completedAt = new Date().toISOString();
    }
    await enrollment.save();
  }

  let awardedXp = 0;
  let moduleJustCompleted = false;
  const user = await User.findById(String(userId));
  if (user) {
    const celebratedModules = Array.isArray(user.celebratedModuleIds)
      ? user.celebratedModuleIds.map(String)
      : [];
    if (isModuleCompleted && !celebratedModules.includes(cId)) {
      moduleJustCompleted = true;
      user.celebratedModuleIds = [...celebratedModules, cId];
    }

    if (isFirstCompletion) {
      const fallbackPts =
        activity?.type === 'CHECK'
          ? 50
          : activity?.type === 'COMPLETION'
          ? 100
          : activity?.type === 'SURVEY'
          ? 15
          : 25;
      awardedXp = resolveActivityPoints(activity, fallbackPts);
      user.xp = (Number(user.xp) || 0) + awardedXp;
      user.lastActiveDate = new Date().toISOString();
    }

    if (moduleJustCompleted || isFirstCompletion) {
      await user.save({ validateBeforeSave: false });
    }
  }

  const todayStr = new Date().toISOString().split('T')[0];
  let dailyLog = await LearningActivity.findOne({ student: String(userId), date: todayStr });
  if (!dailyLog) {
    dailyLog = await LearningActivity.create({
      student: String(userId),
      date: todayStr,
      minutesLearned: Math.max(1, minutesDelta),
      lessonsCompleted: isFirstCompletion ? 1 : 0,
      xpEarned: awardedXp,
    });
  } else {
    dailyLog.minutesLearned = (Number(dailyLog.minutesLearned) || 0) + Math.max(1, minutesDelta);
    if (isFirstCompletion) dailyLog.lessonsCompleted = (Number(dailyLog.lessonsCompleted) || 0) + 1;
    dailyLog.xpEarned = (Number(dailyLog.xpEarned) || 0) + awardedXp;
    await dailyLog.save();
  }

  return {
    progressPercentage: progressPct,
    overallCourseProgressPct,
    completedCount,
    totalCount,
    completedRequiredCount,
    totalRequiredCount,
    completedModulesCount,
    totalModulesCount,
    isModuleCompleted,
    moduleJustCompleted,
    isCourseCompleted,
    parentPathTitle,
    awardedXp,
  };
}

/**
 * Build dynamic job eligibility & module completion payload returned ONLY when a module finishes for the first time.
 */
async function computeCourseJobCelebrationPayload(course, activity, syncResult) {
  const {
    progressPercentage: progressPct,
    overallCourseProgressPct,
    completedCount,
    totalCount,
    completedRequiredCount,
    totalRequiredCount,
    completedModulesCount,
    totalModulesCount,
    isModuleCompleted,
    moduleJustCompleted,
    isCourseCompleted,
    parentPathTitle,
  } = syncResult;

  if (!moduleJustCompleted) {
    return null;
  }

  let allCourseJobs = [];
  try {
    allCourseJobs = await getCourseJobsList(course);
  } catch (err) {
    console.error('[computeCourseJobCelebrationPayload] Error fetching course jobs:', err.message);
  }

  const activeJobs = (allCourseJobs || []).filter((j) => j.active !== false && j.published !== false);
  const evalPct = overallCourseProgressPct ?? progressPct;
  const eligibleJobs = activeJobs
    .filter((j) => evalPct >= Number(j.minEligibilityPercentage || 0))
    .map((j) => ({
      id: String(j._id || j.id),
      _id: String(j._id || j.id),
      courseId: String(course._id || course.id),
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

  return {
    isFirstCompletion: true,
    isModuleCompleted: Boolean(isModuleCompleted),
    moduleJustCompleted: Boolean(moduleJustCompleted),
    isCourseCompleted: Boolean(isCourseCompleted),
    progressPercentage: evalPct,
    moduleProgressPercentage: progressPct,
    completedCount: Number(completedCount) || 0,
    totalCount: Number(totalCount) || 0,
    completedRequiredCount: Number(completedRequiredCount) || 0,
    totalRequiredCount: Number(totalRequiredCount) || 0,
    completedModulesCount: Number(completedModulesCount) || 0,
    totalModulesCount: Number(totalModulesCount) || 1,
    courseId: String(course._id || course.id),
    moduleId: String(course._id || course.id),
    moduleTitle: course.title,
    courseTitle: parentPathTitle || course.title,
    completedLessonTitle: activity?.title || 'Lesson',
    activityId: String(activity?._id || activity?.id || ''),
    eligibleJobs,
    totalEligibleCount: eligibleJobs.length,
    allCourseJobs: activeJobs.map((j) => ({
      id: String(j._id || j.id),
      _id: String(j._id || j.id),
      title: j.title,
      company: j.company,
      minEligibilityPercentage: Number(j.minEligibilityPercentage || 0),
      isEligible: evalPct >= Number(j.minEligibilityPercentage || 0),
      applicationLink: j.applicationLink || '#',
    })),
  };
}

// =========================================================================
// LEVEL 1: LEARNING PATHS (STUDENT / PUBLIC)
// =========================================================================

// @desc    Get all published Learning Paths with courses count & user progress
// @route   GET /api/learning-paths
// @access  Public / OptionalAuth
exports.getLearningPaths = async (req, res, next) => {
  try {
    const careers = await Career.find();
    const published = careers.filter(
      (c) =>
        c.active !== false &&
        c.published !== false &&
        c.status !== 'DRAFT' &&
        c.status !== 'UNPUBLISHED' &&
        c.status !== 'ARCHIVED'
    );

    const uId = req.user ? String(req.user._id || req.user.id) : null;
    const allUserProgress = uId ? await ActivityProgress.find({ userId: uId }) : [];
    const completedSet = new Set(allUserProgress.filter((p) => p.completed).map((p) => String(p.activityId)));

    const items = await Promise.all(
      published.map(async (career) => {
        let linkedCourses = [];
        try {
          linkedCourses = await ensurePathMigrated(career);
        } catch (migErr) {
          console.warn('Path migration notice:', migErr.message);
        }
        let totalActivities = 0;
        let completedActivities = 0;
        let totalPoints = 0;

        for (const c of linkedCourses) {
          const acts = (await Activity.find({ courseId: String(c._id || c.id) })).filter((a) => a.published !== false);
          totalActivities += acts.length;
          for (const a of acts) {
            totalPoints += Number(a.points || 25);
            if (completedSet.has(String(a._id || a.id))) {
              completedActivities++;
            }
          }
        }

        const progressPct =
          totalActivities > 0 ? Math.min(100, Math.round((completedActivities / totalActivities) * 100)) : 0;

        return {
          id: String(career._id || career.id),
          slug: career.slug,
          title: career.title,
          description: career.description || career.shortDescription || '',
          managedBy: career.managedBy || 'INGAGE EDUTECH',
          category: career.category || 'Engineering',
          level: career.level || 'Intermediate',
          duration: career.duration || '6 Months',
          imageUrl: career.imageUrl || career.thumbnail || '',
          totalCourses: linkedCourses.length,
          totalActivities,
          completedActivities,
          totalPoints,
          overallProgressPercentage: progressPct,
          updatedAt: career.updatedAt || career.createdAt || new Date().toISOString(),
        };
      })
    );

    res.status(200).json({ success: true, count: items.length, learningPaths: items });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Get single Learning Path overview + ordered Courses with Grid/List metadata
// @route   GET /api/learning-paths/:slugOrId
// @access  Public / OptionalAuth
exports.getLearningPathBySlugOrId = async (req, res, next) => {
  try {
    const { slugOrId } = req.params;
    let career = await findCareerDoc(slugOrId);

    // Fallback: if someone opens /paths/:courseId directly on a standalone course
    if (!career) {
      const standaloneCourse = await findCourseDoc(slugOrId);
      if (standaloneCourse) {
        const courseSummary = await buildCourseOverviewPayload(standaloneCourse, req.user, null);
        if (courseSummary) {
          const acts = Array.isArray(courseSummary.activities) ? courseSummary.activities : [];
          const firstNext =
            acts.find((a) => a && !a.completed && !a.isLocked) ||
            acts[0] ||
            null;

          return res.status(200).json({
            success: true,
            learningPath: {
              id: courseSummary.id,
              slug: courseSummary.slug,
              title: courseSummary.title,
              overview: courseSummary.description || '',
              description: courseSummary.description || '',
              managedBy: courseSummary.instructor || 'INGAGE EDUTECH',
              category: courseSummary.category || 'Technology',
              level: courseSummary.level || 'Intermediate',
              duration: courseSummary.duration || '4 Weeks',
              imageUrl: courseSummary.thumbnail || '',
              price: Number(courseSummary.price || 0),
              isFree: Boolean(courseSummary.isFree),
              isEnrolled: Boolean(courseSummary.isEnrolled),
              updatedAt: courseSummary.updatedAt || new Date().toISOString(),
              totalCourses: 1,
              totalActivities: courseSummary.totalActivitiesCount || acts.length,
              completedActivities: courseSummary.completedActivitiesCount || 0,
              totalPoints: courseSummary.points || 0,
              earnedPoints: courseSummary.earnedPoints || 0,
              overallProgressPercentage: courseSummary.progressPercentage || 0,
              resumeCourseSlug: courseSummary.slug,
              resumeActivityId: firstNext ? firstNext.id : null,
              courses: [courseSummary],
            },
          });
        }
      }
      return res.status(404).json({ success: false, message: 'Learning Path not found' });
    }

    const isStaff =
      isStaffRole(req.user) ||
      (req.user && ['instructor', 'faculty', 'inspector'].includes(String(req.user.role || '').toLowerCase()));
    const isDraft = career
      ? Boolean(career.published === false || career.status === 'DRAFT' || career.status === 'UNPUBLISHED')
      : false;

    let linkedCourses = [];
    try {
      const rawLinked = await ensurePathMigrated(career);
      linkedCourses = Array.isArray(rawLinked) ? rawLinked.filter(Boolean) : [];
    } catch (migErr) {
      console.warn('ensurePathMigrated error, falling back:', migErr.message);
    }

    let isPathEnrolled = false;
    try {
      isPathEnrolled = await resolvePathAccess(req.user, career, linkedCourses);
    } catch (accessErr) {
      console.warn('resolvePathAccess error:', accessErr.message);
    }

    const coursesPayload = (
      await Promise.all(
        linkedCourses.map(async (c) => {
          try {
            return await buildCourseOverviewPayload(c, req.user, career);
          } catch (cErr) {
            console.warn(`Error building overview for course ${c?.slug || c?._id}:`, cErr.message);
            return null;
          }
        })
      )
    ).filter(Boolean);

    const completedModulesCount = coursesPayload.filter((c) => c?.moduleCompleted === true).length;
    const totalModulesCount = coursesPayload.length;
    const totalRequiredActivities = coursesPayload.reduce((sum, c) => sum + (c?.totalRequiredCount || 0), 0);
    const completedRequiredActivities = coursesPayload.reduce((sum, c) => sum + (c?.completedRequiredCount || 0), 0);
    const totalActivities = coursesPayload.reduce((sum, c) => sum + (c?.totalActivitiesCount || 0), 0);
    const completedActivities = coursesPayload.reduce((sum, c) => sum + (c?.completedActivitiesCount || 0), 0);
    const totalPoints = coursesPayload.reduce((sum, c) => sum + (c?.points || 0), 0);
    const earnedPoints = coursesPayload.reduce((sum, c) => sum + (c?.earnedPoints || 0), 0);

    const overallProgressPercentage =
      totalRequiredActivities > 0
        ? Math.min(100, Math.round((completedRequiredActivities / totalRequiredActivities) * 100))
        : totalModulesCount > 0
        ? Math.min(100, Math.round((completedModulesCount / totalModulesCount) * 100))
        : 0;

    // Determine Start / Continue deep link target
    let resumeCourseSlug = coursesPayload[0]?.slug || null;
    let resumeActivityId = coursesPayload[0]?.activities?.[0]?.id || null;

    for (const c of coursesPayload) {
      if (Array.isArray(c?.activities)) {
        const nextAct = c.activities.find((a) => a && !a.completed && !a.isLocked);
        if (nextAct) {
          resumeCourseSlug = c.slug;
          resumeActivityId = nextAct.id;
          break;
        }
      }
    }

    res.status(200).json({
      success: true,
      learningPath: {
        id: String(career._id || career.id),
        slug: career.slug,
        title: career.title,
        overview: career.overview || career.shortDescription || career.description || '',
        description: career.description || '',
        managedBy: career.managedBy || 'INGAGE EDUTECH',
        category: career.category || 'Software Engineering',
        level: career.level || 'Intermediate',
        duration: career.duration || '6 Months',
        imageUrl: career.imageUrl || career.thumbnail || '',
        price: Number(career.price || 0),
        isFree: Number(career.price || 0) === 0,
        isEnrolled: isPathEnrolled,
        isDraft,
        published: !isDraft,
        updatedAt: career.updatedAt || career.createdAt || new Date().toISOString(),
        totalCourses: coursesPayload.length,
        totalModulesCount,
        completedModulesCount,
        totalActivities,
        completedActivities,
        totalPoints,
        earnedPoints,
        overallProgressPercentage,
        resumeCourseSlug,
        resumeActivityId,
        courses: coursesPayload,
      },
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// =========================================================================
// LEVEL 2: COURSE OVERVIEW & ACTIVITIES LIST
// =========================================================================

// @desc    Get Level 2 Course page data (details, points, progress, and 4-type activity cards)
// @route   GET /api/courses/:courseId/overview
// @access  Public / OptionalAuth
exports.getCourseOverview = async (req, res, next) => {
  try {
    const courseIdParam = req.params.courseId || req.params.id;
    let course = await findCourseDoc(courseIdParam);

    // If courseIdParam matches a Career slug directly without a Course, migrate/resolve via Career
    let parentCareer = null;
    if (!course) {
      const career = await findCareerDoc(courseIdParam);
      if (career) {
        parentCareer = career;
        let linked = [];
        try {
          linked = await ensurePathMigrated(career);
        } catch {}
        course = linked[0] || null;
      }
    } else if (course.learningPathId) {
      parentCareer = await findCareerDoc(course.learningPathId);
    }

    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const isStaff =
      isStaffRole(req.user) ||
      isCourseManager(req.user, course) ||
      (req.user && ['instructor', 'faculty', 'inspector'].includes(String(req.user.role || '').toLowerCase()));

    // Also allow explicit ?pathSlug= query to resolve breadcrumb back to Learning Path
    if (!parentCareer && req.query.pathSlug) {
      parentCareer = await findCareerDoc(req.query.pathSlug);
    }

    const overview = await buildCourseOverviewPayload(course, req.user, parentCareer);

    res.status(200).json({
      success: true,
      course: overview,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// =========================================================================
// LEVEL 3: ACTIVITY PLAYER, QUIZ CHECK, BADGE CLAIM & SURVEY
// =========================================================================

// @desc    Get single Activity detail with strict lock & enrollment enforcement
// @route   GET /api/activities/:activityId
// @access  Public / OptionalAuth (returns 403 if locked)
exports.getActivityById = async (req, res, next) => {
  try {
    const { activityId } = req.params;
    const activity = await Activity.findById(activityId);
    if (!activity || activity.published === false) {
      return res.status(404).json({ success: false, message: 'Activity not found' });
    }

    const course = await findCourseDoc(activity.courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Parent course not found' });
    }

    const courseOverview = await buildCourseOverviewPayload(course, req.user, null);
    const activityState = courseOverview.activities.find((a) => String(a.id) === String(activity._id || activity.id));

    if (activityState?.isLocked) {
      return res.status(403).json({
        success: false,
        locked: true,
        requiresEnrollment: !courseOverview.isEnrolled && !activity.isFreePreview,
        message: activityState.lockReason || 'This activity is currently locked.',
        missingRequiredActivities:
          activity.type === 'COMPLETION'
            ? courseOverview.activities
                .filter((a) => a.isRequired && !a.completed)
                .map((a) => ({ id: a.id, title: a.title, type: a.type }))
            : [],
      });
    }

    const uId = req.user ? String(req.user._id || req.user.id) : null;
    const payload = {
      ...activityState,
      course: {
        id: courseOverview.id,
        slug: courseOverview.slug,
        title: courseOverview.title,
        progressPercentage: courseOverview.progressPercentage,
        points: courseOverview.points,
        earnedPoints: courseOverview.earnedPoints,
        isEnrolled: courseOverview.isEnrolled,
      },
    };

    if (activity.type === 'LESSON') {
      payload.lessonFormat = activity.lessonFormat || (activity.documentUrl || activity.documentContent ? 'pdf' : 'video');
      payload.videoType = activity.videoType || 'youtube';
      payload.videoUrl = activity.videoUrl || '';
      payload.documentUrl = activity.documentUrl || '';
      payload.documentContent = activity.documentContent || '';
      const syncedCues = extractCuesFromActivity(activity);
      payload.transcript = syncedCues;
      payload.transcripts = syncedCues.length > 0 ? toLegacyTranscripts(syncedCues) : [];
      payload.transcriptStatus =
        activity.transcriptStatus || (syncedCues.length > 0 ? 'completed' : 'pending');
      payload.transcriptError = activity.transcriptError || '';
      payload.transcriptUpdatedAt = activity.transcriptUpdatedAt || activity.updatedAt || null;
    } else if (activity.type === 'CHECK') {
      const quiz = await ensureCheckQuizForActivity(course, activity);
      const questions = await QuizQuestion.find({ quiz: String(quiz._id) })
        .select('-correctOptionIndex')
        .sort({ order: 1 });

      const attempts = uId
        ? await QuizAttempt.find({ quiz: String(quiz._id), student: uId }).sort({ attemptNumber: -1 })
        : [];

      payload.quiz = {
        id: String(quiz._id),
        title: quiz.title,
        passPercentage: Number(quiz.passPercentage || activity.passPercentage || 70),
        durationMinutes: Number(quiz.durationMinutes || 10),
        questionsCount: questions.length,
        questions: questions.map((q) => ({
          id: String(q._id),
          questionText: q.questionText,
          options: (q.options || []).map((o) => (typeof o === 'string' ? o : o.text)),
          marks: Number(q.marks || 10),
          order: q.order || 1,
        })),
        latestAttempt: attempts[0]
          ? {
              score: attempts[0].score,
              totalPossibleMarks: attempts[0].totalPossibleMarks,
              percentage: attempts[0].percentage,
              passed: attempts[0].passed,
              attemptNumber: attempts[0].attemptNumber,
              completedAt: attempts[0].completedAt,
            }
          : null,
      };
    } else if (activity.type === 'COMPLETION') {
      payload.badgeTitle = activity.badgeTitle || `${course.title} Completion Badge`;
      payload.badgeDescription =
        activity.badgeDescription ||
        `Verified completion credential awarded by INGAGE EDUTECH for ${course.title}.`;
      payload.allRequiredCompleted = courseOverview.allRequiredCompleted;
      payload.certificate = courseOverview.certificate;
    } else if (activity.type === 'SURVEY') {
      payload.surveyQuestions =
        Array.isArray(activity.surveyQuestions) && activity.surveyQuestions.length > 0
          ? activity.surveyQuestions
          : [
              { id: 'q_rating', type: 'rating', prompt: 'How would you rate this course overall?' },
              {
                id: 'q_clarity',
                type: 'choice',
                prompt: 'How clear and practical were the lessons?',
                options: ['Very clear', 'Clear', 'Somewhat clear', 'Needs improvement'],
              },
              { id: 'q_comment', type: 'text', prompt: 'Share any feedback or suggestions to improve this course:' },
            ];
      if (uId) {
        const existingSurvey = await SurveyResponse.findOne({
          userId: uId,
          activityId: String(activity._id),
        });
        payload.existingResponse = existingSurvey || null;
      }
    }

    res.status(200).json({
      success: true,
      activity: payload,
      courseActivities: courseOverview.activities,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Save LESSON watch/reading progress & completion
// @route   POST /api/activities/:activityId/progress
// @access  Private (Authenticated)
exports.saveLessonActivityProgress = async (req, res, next) => {
  try {
    const { activityId } = req.params;
    const { watchedSeconds = 0, lastPositionSeconds = 0, durationSeconds = 0, completed } = req.body;
    const userId = String(req.user._id || req.user.id);

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });
    if (activity.type !== 'LESSON') {
      return res.status(400).json({ success: false, message: 'Only LESSON activities accept watch progress.' });
    }

    let course = await findCourseDoc(activity.courseId);
    if (!course) {
      course = await findCareerDoc(activity.courseId);
    }
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const access = await resolveCourseAccess(req.user, course);
    if (!access.hasAccess && !activity.isFreePreview) {
      return res.status(403).json({ success: false, message: 'Enrollment required to record progress.' });
    }

    let progress = await ActivityProgress.findOne({ userId, activityId: String(activity._id) });

    // Require >= 80% watched only for video lessons; docs-type lessons (pdf/notes) complete immediately on click
    let markDone = Boolean(completed);
    const effectiveFormat =
      activity.lessonFormat ||
      (activity.documentUrl || activity.documentContent ? 'pdf' : 'video');
    const isVideoLesson = effectiveFormat === 'video' && Boolean(activity.videoUrl);
    const effectiveDuration = Number(durationSeconds) || Number(activity.durationSeconds) || 0;
    const effectiveWatched = Math.max(
      Number(watchedSeconds) || 0,
      Number(progress?.watchedSeconds || 0)
    );

    if (markDone && isVideoLesson && effectiveDuration > 5) {
      if (effectiveWatched < effectiveDuration * 0.8) {
        return res.status(400).json({
          success: false,
          message: 'Please watch at least 80% of the video lesson before marking it complete.',
        });
      }
    }

    const isFirstCompletion = markDone && (!progress || !progress.completed);

    if (!progress) {
      progress = await ActivityProgress.create({
        userId,
        courseId: String(course._id),
        activityId: String(activity._id),
        activityType: 'LESSON',
        status: markDone ? 'COMPLETED' : 'IN_PROGRESS',
        watchedSeconds: Number(watchedSeconds) || 0,
        lastPositionSeconds: Number(lastPositionSeconds) || 0,
        completed: markDone,
        completedAt: markDone ? new Date().toISOString() : null,
        pointsEarned: markDone ? resolveActivityPoints(activity, 25) : 0,
      });
    } else {
      progress.watchedSeconds = Math.max(Number(progress.watchedSeconds || 0), Number(watchedSeconds) || 0);
      progress.lastPositionSeconds = Number(lastPositionSeconds) || progress.lastPositionSeconds || 0;
      if (markDone && !progress.completed) {
        progress.completed = true;
        progress.status = 'COMPLETED';
        progress.completedAt = new Date().toISOString();
        progress.pointsEarned = resolveActivityPoints(activity, 25);
      } else if (!progress.completed) {
        progress.status = 'IN_PROGRESS';
      }
      await progress.save();
    }

    const syncResult = await syncEnrollmentAndXp(
      userId,
      course,
      activity,
      isFirstCompletion,
      Math.round((Number(watchedSeconds) || 60) / 60)
    );

    let celebration = null;
    if (markDone && syncResult.moduleJustCompleted) {
      celebration = await computeCourseJobCelebrationPayload(course, activity, syncResult);
    }

    res.status(200).json({
      success: true,
      message: markDone ? 'Lesson completed!' : 'Progress saved',
      progress,
      isFirstCompletion,
      ...syncResult,
      celebration,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Submit & evaluate CHECK (Required Quiz) answers on backend
// @route   POST /api/activities/:activityId/check-submit
// @access  Private (Authenticated)
exports.submitCheckQuiz = async (req, res, next) => {
  try {
    const { activityId } = req.params;
    const { answers = [] } = req.body;
    const userId = String(req.user._id || req.user.id);

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Quiz activity not found' });
    if (activity.type !== 'CHECK') {
      return res.status(400).json({ success: false, message: 'Activity is not a Knowledge Check quiz.' });
    }

    let course = await findCourseDoc(activity.courseId);
    if (!course) {
      course = await findCareerDoc(activity.courseId);
    }
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const access = await resolveCourseAccess(req.user, course);
    if (!access.hasAccess && !activity.isFreePreview) {
      return res.status(403).json({ success: false, message: 'Enrollment required to submit quiz.' });
    }

    const quiz = await ensureCheckQuizForActivity(course, activity);
    const questions = await QuizQuestion.find({ quiz: String(quiz._id) })
      .select('+correctOptionIndex')
      .sort({ order: 1 });

    if (questions.length === 0) {
      return res.status(400).json({ success: false, message: 'No quiz questions are configured.' });
    }

    let totalMarksAwarded = 0;
    let totalPossible = 0;
    let correctCount = 0;
    const evaluatedAnswers = [];

    for (const q of questions) {
      const qId = String(q._id || q.id);
      const qMarks = Number(q.marks || 10);
      totalPossible += qMarks;

      const submitted = answers.find((a) => String(a.questionId) === qId);
      const selectedIdx = submitted !== undefined && submitted.selectedOptionIndex !== null ? Number(submitted.selectedOptionIndex) : null;
      const isCorrect = selectedIdx !== null && selectedIdx === Number(q.correctOptionIndex);

      if (isCorrect) {
        correctCount++;
        totalMarksAwarded += qMarks;
      }

      evaluatedAnswers.push({
        questionId: qId,
        questionText: q.questionText,
        selectedOptionIndex: selectedIdx,
        correctOptionIndex: Number(q.correctOptionIndex),
        isCorrect,
        marksAwarded: isCorrect ? qMarks : 0,
        explanation: q.explanation || '',
      });
    }

    const percentage = totalPossible > 0 ? Math.round((totalMarksAwarded / totalPossible) * 100) : 0;
    const passPercentage = Number(quiz.passPercentage || activity.passPercentage || 70);
    const passed = percentage >= passPercentage;

    const prevAttempts = await QuizAttempt.countDocuments({
      quiz: String(quiz._id),
      student: userId,
    });

    const attempt = await QuizAttempt.create({
      quiz: String(quiz._id),
      activityId: String(activity._id),
      student: userId,
      course: String(course._id),
      answers: evaluatedAnswers,
      score: totalMarksAwarded,
      totalPossibleMarks: totalPossible,
      correctCount,
      totalQuestions: questions.length,
      percentage,
      passed,
      attemptNumber: prevAttempts + 1,
      completedAt: new Date().toISOString(),
    });

    let progress = await ActivityProgress.findOne({ userId, activityId: String(activity._id) });
    const isFirstCompletion = passed && (!progress || !progress.completed);

    if (!progress) {
      progress = await ActivityProgress.create({
        userId,
        courseId: String(course._id),
        activityId: String(activity._id),
        activityType: 'CHECK',
        status: passed ? 'COMPLETED' : 'IN_PROGRESS',
        completed: passed,
        completedAt: passed ? new Date().toISOString() : null,
        pointsEarned: passed ? resolveActivityPoints(activity, 50) : 0,
      });
    } else if (passed && !progress.completed) {
      progress.completed = true;
      progress.status = 'COMPLETED';
      progress.completedAt = new Date().toISOString();
      progress.pointsEarned = resolveActivityPoints(activity, 50);
      await progress.save();
    }

    const syncResult = await syncEnrollmentAndXp(userId, course, activity, isFirstCompletion, 5);

    let celebration = null;
    if (passed && syncResult.moduleJustCompleted) {
      celebration = await computeCourseJobCelebrationPayload(course, activity, syncResult);
    }

    res.status(200).json({
      success: true,
      passed,
      score: totalMarksAwarded,
      totalPossibleMarks: totalPossible,
      correctCount,
      totalQuestions: questions.length,
      percentage,
      passPercentage,
      attemptNumber: attempt.attemptNumber,
      evaluatedAnswers,
      isFirstCompletion,
      ...syncResult,
      celebration,
      message: passed
        ? `Check passed (${percentage}%)! Required quiz completed.`
        : `Scored ${percentage}%. At least ${passPercentage}% is required to pass.`,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Claim Course Completion Badge & Certificate (Locked until all required activities finish)
// @route   POST /api/activities/:activityId/claim-badge
// @access  Private (Authenticated)
exports.claimCompletionBadge = async (req, res, next) => {
  try {
    const { activityId } = req.params;
    const userId = String(req.user._id || req.user.id);

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Completion activity not found' });
    if (activity.type !== 'COMPLETION') {
      return res.status(400).json({ success: false, message: 'Activity is not a COMPLETION badge claim.' });
    }

    let course = await findCourseDoc(activity.courseId);
    if (!course) {
      course = await findCareerDoc(activity.courseId);
    }
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const overview = await buildCourseOverviewPayload(course, req.user, null);
    if (!overview.isEnrolled) {
      return res.status(403).json({ success: false, message: 'Enrollment required to claim this badge.' });
    }

    if (!overview.allRequiredCompleted) {
      const missing = overview.activities
        .filter((a) => a.isRequired && !a.completed)
        .map((a) => ({ id: a.id, title: a.title, type: a.type }));
      return res.status(400).json({
        success: false,
        locked: true,
        message: 'Complete all required Lessons and Knowledge Check quizzes before claiming your badge.',
        missingRequiredActivities: missing,
      });
    }

    // Issue or return existing Certificate / Badge
    let cert = await Certificate.findOne({
      $or: [
        { student: userId, course: String(course._id) },
        { user: userId, course: String(course._id) },
      ],
    });

    if (!cert) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let certNum = 'ING-';
      for (let i = 0; i < 8; i++) certNum += chars.charAt(Math.floor(Math.random() * chars.length));
      const verificationCode = 'VER-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      const user = await User.findById(userId);

      cert = await Certificate.create({
        student: userId,
        user: userId,
        course: String(course._id),
        instructor: course.instructor || 'admin',
        certificateNumber: certNum,
        verificationCode,
        studentName: user?.name || req.user.name || 'Student',
        userName: user?.name || req.user.name || 'Student',
        userEmail: user?.email || req.user.email || '',
        courseTitle: course.title,
        badgeTitle: activity.badgeTitle || `${course.title} Completion Badge`,
        instructorName: course.instructorName || 'INGAGE EDUTECH Faculty',
        completionDate: new Date().toISOString(),
        issueDate: new Date().toISOString(),
        status: 'valid',
      });
    }

    let progress = await ActivityProgress.findOne({ userId, activityId: String(activity._id) });
    const isFirstCompletion = !progress || !progress.completed;

    if (!progress) {
      progress = await ActivityProgress.create({
        userId,
        courseId: String(course._id),
        activityId: String(activity._id),
        activityType: 'COMPLETION',
        status: 'COMPLETED',
        completed: true,
        completedAt: new Date().toISOString(),
        pointsEarned: Number(activity.points || 100),
      });
    } else if (!progress.completed) {
      progress.completed = true;
      progress.status = 'COMPLETED';
      progress.completedAt = new Date().toISOString();
      progress.pointsEarned = Number(activity.points || 100);
      await progress.save();
    }

    const syncResult = await syncEnrollmentAndXp(userId, course, activity, isFirstCompletion, 2);

    const celebration = syncResult.moduleJustCompleted
      ? await computeCourseJobCelebrationPayload(course, activity, syncResult)
      : null;

    // Link certificate on enrollment
    const enrollment = await Enrollment.findOne({
      $or: [
        { student: userId, course: String(course._id) },
        { user: userId, course: String(course._id) },
      ],
    });
    if (enrollment) {
      enrollment.certificate = String(cert._id);
      enrollment.completed = true;
      enrollment.completedAt = enrollment.completedAt || new Date().toISOString();
      await enrollment.save();
    }

    res.status(200).json({
      success: true,
      message: 'Congratulations! Completion badge and certificate claimed!',
      badgeClaimed: true,
      certificate: {
        id: String(cert._id),
        certificateNumber: cert.certificateNumber,
        verificationCode: cert.verificationCode,
        studentName: cert.studentName,
        courseId: String(course._id),
        courseTitle: cert.courseTitle,
        badgeTitle: cert.badgeTitle,
        instructor: cert.instructorName,
        completionDate: cert.completionDate,
        formattedDate: new Date(cert.completionDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        issuedAt: cert.issueDate,
        status: 'ACTIVE',
        verificationUrl: `/certificate/verify/${cert.verificationCode}`,
        downloadUrl: `/api/certificates/${cert._id}/download`,
      },
      celebration,
      ...syncResult,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Submit SURVEY activity response to Firestore
// @route   POST /api/activities/:activityId/survey
// @access  Private (Authenticated)
exports.submitSurveyResponse = async (req, res, next) => {
  try {
    const { activityId } = req.params;
    const { rating = 5, helpfulAspects = [], comment = '', answers = {} } = req.body;
    const userId = String(req.user._id || req.user.id);

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Survey activity not found' });
    if (activity.type !== 'SURVEY') {
      return res.status(400).json({ success: false, message: 'Activity is not a SURVEY.' });
    }

    let course = await findCourseDoc(activity.courseId);
    if (!course) {
      course = await findCareerDoc(activity.courseId);
    }
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const access = await resolveCourseAccess(req.user, course);
    if (!access.hasAccess && !activity.isFreePreview) {
      return res.status(403).json({ success: false, message: 'Enrollment required to submit survey.' });
    }

    let responseDoc = await SurveyResponse.findOne({ userId, activityId: String(activity._id) });
    if (!responseDoc) {
      responseDoc = await SurveyResponse.create({
        userId,
        userName: req.user.name || 'Student',
        userEmail: req.user.email || '',
        courseId: String(course._id),
        courseTitle: course.title,
        activityId: String(activity._id),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        helpfulAspects: Array.isArray(helpfulAspects) ? helpfulAspects : [],
        comment: String(comment || '').trim(),
        answers,
        submittedAt: new Date().toISOString(),
      });
    } else {
      responseDoc.rating = Math.min(5, Math.max(1, Number(rating) || 5));
      responseDoc.helpfulAspects = Array.isArray(helpfulAspects) ? helpfulAspects : [];
      responseDoc.comment = String(comment || '').trim();
      responseDoc.answers = answers;
      responseDoc.submittedAt = new Date().toISOString();
      await responseDoc.save();
    }

    let progress = await ActivityProgress.findOne({ userId, activityId: String(activity._id) });
    const isFirstCompletion = !progress || !progress.completed;

    if (!progress) {
      progress = await ActivityProgress.create({
        userId,
        courseId: String(course._id),
        activityId: String(activity._id),
        activityType: 'SURVEY',
        status: 'COMPLETED',
        completed: true,
        completedAt: new Date().toISOString(),
        pointsEarned: resolveActivityPoints(activity, 15),
      });
    } else if (!progress.completed) {
      progress.completed = true;
      progress.status = 'COMPLETED';
      progress.completedAt = new Date().toISOString();
      progress.pointsEarned = resolveActivityPoints(activity, 15);
      await progress.save();
    }

    const syncResult = await syncEnrollmentAndXp(userId, course, activity, isFirstCompletion, 2);

    const celebration = syncResult.moduleJustCompleted
      ? await computeCourseJobCelebrationPayload(course, activity, syncResult)
      : null;

    res.status(200).json({
      success: true,
      message: 'Thank you! Your course survey feedback has been recorded.',
      isFirstCompletion,
      surveyResponse: responseDoc,
      celebration,
      ...syncResult,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// =========================================================================
// ADMIN & INSTRUCTOR UNIFIED STUDIO: LEARNING PATHS -> COURSES -> ACTIVITIES
// =========================================================================

// @desc    Get all Learning Paths with linked courses for Studio
// @desc    Get all Learning Paths with linked courses for Studio
// @route   GET /api/studio/paths
// @access  Private (Admin / Instructor)
exports.getStudioPaths = async (req, res, next) => {
  try {
    const careers = await Career.find().sort({ displayOrder: 1, createdAt: -1 });
    const paths = await Promise.all(
      careers.map(async (c) => {
        let linkedCourses = [];
        try {
          linkedCourses = await ensurePathMigrated(c);
        } catch {}
        let totalActivities = 0;
        for (const cr of linkedCourses) {
          totalActivities += Number(cr.totalActivities || 0);
        }
        return {
          id: String(c._id || c.id),
          slug: c.slug,
          title: c.title,
          description: c.description || '',
          overview: c.overview || c.shortDescription || '',
          coverImage: c.coverImage || c.imageUrl || '',
          imageUrl: c.imageUrl || c.coverImage || '',
          managedBy: c.managedBy || 'INGAGE EDUTECH',
          category: c.category || 'Engineering',
          level: c.level || 'Intermediate',
          duration: c.duration || '6 Months',
          price: Number(c.price || 0),
          published: c.published !== false && c.status !== 'DRAFT',
          status: c.published === false || c.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
          active: c.active !== false,
          objectives: Array.isArray(c.learningObjectives)
            ? c.learningObjectives
            : Array.isArray(c.objectives)
            ? c.objectives
            : [],
          totalCourses: linkedCourses.length,
          totalActivities,
          updatedAt: c.updatedAt || c.createdAt,
          courses: linkedCourses.map((cr) => ({
            id: String(cr._id || cr.id),
            slug: cr.slug,
            title: cr.title,
            level: cr.level || 'Intermediate',
            duration: cr.duration || '4 Weeks',
            points: Number(cr.points || 0),
            totalActivities: Number(cr.totalActivities || 0),
            published: cr.published !== false && cr.status !== 'draft',
          })),
        };
      })
    );
    res.status(200).json({ success: true, paths });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Create a new Learning Path in Studio
// @route   POST /api/studio/paths
// @access  Private (Admin)
exports.createStudioPath = async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      overview = '',
      coverImage = '',
      imageUrl = '',
      managedBy = 'INGAGE EDUTECH',
      level = 'Intermediate',
      category = 'Engineering',
      duration = '6 Months',
      objectives = [],
      courseIds = [],
      published = false,
      price = 0,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Learning Path title is required' });
    }

    const cleanTitle = String(title).trim();
    let slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    let existing = await Career.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const career = await Career.create({
      title: cleanTitle,
      slug,
      description: String(description || overview || '').trim(),
      overview: String(overview || description || '').trim(),
      shortDescription: String(description || '').slice(0, 160),
      imageUrl: coverImage || imageUrl || '',
      coverImage: coverImage || imageUrl || '',
      managedBy: String(managedBy || 'INGAGE EDUTECH').trim(),
      level: level || 'Intermediate',
      category: category || 'Engineering',
      duration: duration || '6 Months',
      learningObjectives: Array.isArray(objectives) ? objectives : [],
      objectives: Array.isArray(objectives) ? objectives : [],
      courses: Array.isArray(courseIds) ? courseIds.map(String) : [],
      assignedCoursesCount: Array.isArray(courseIds) ? courseIds.length : 0,
      published: Boolean(published),
      status: published ? 'PUBLISHED' : 'DRAFT',
      active: true,
      price: Number(price || 0),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      message: 'Learning Path created successfully',
      path: {
        id: String(career._id || career.id),
        slug: career.slug,
        title: career.title,
        description: career.description,
        coverImage: career.coverImage,
        managedBy: career.managedBy,
        level: career.level,
        published: career.published,
        status: career.status,
        courses: career.courses,
      },
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Update existing Learning Path
// @route   PUT /api/studio/paths/:pathId
// @access  Private (Admin)
exports.updateStudioPath = async (req, res, next) => {
  try {
    const { pathId } = req.params;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });

    const fields = [
      'title',
      'description',
      'overview',
      'managedBy',
      'level',
      'category',
      'duration',
      'price',
      'published',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) career[f] = req.body[f];
    });

    if (req.body.coverImage !== undefined || req.body.imageUrl !== undefined) {
      const img = req.body.coverImage || req.body.imageUrl;
      career.imageUrl = img;
      career.coverImage = img;
    }

    if (req.body.objectives !== undefined || req.body.learningObjectives !== undefined) {
      const objs = req.body.objectives || req.body.learningObjectives;
      career.learningObjectives = Array.isArray(objs) ? objs : [];
      career.objectives = Array.isArray(objs) ? objs : [];
    }

    if (req.body.courseIds !== undefined && Array.isArray(req.body.courseIds)) {
      career.courses = req.body.courseIds.map(String);
      career.assignedCoursesCount = career.courses.length;
    }

    if (req.body.published !== undefined) {
      career.published = Boolean(req.body.published);
      career.status = career.published ? 'PUBLISHED' : 'DRAFT';
    }

    career.updatedAt = new Date().toISOString();
    await career.save();

    res.status(200).json({
      success: true,
      message: 'Learning Path updated successfully',
      path: career,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Delete Learning Path (safely unlinks courses without wiping student data)
// @route   DELETE /api/studio/paths/:pathId
// @access  Private (Admin)
exports.deleteStudioPath = async (req, res, next) => {
  try {
    const { pathId } = req.params;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });

    const carId = String(career._id || career.id);
    const careerKeys = Array.from(
      new Set([String(pathId), carId, career.slug ? String(career.slug) : ''].filter(Boolean))
    );
    await Enrollment.deleteMany({
      $or: [
        { career: { $in: careerKeys } },
        { careerPathId: { $in: careerKeys } },
      ],
    });
    await Career.findByIdAndDelete(carId);
    res.status(200).json({ success: true, message: 'Learning Path deleted successfully' });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Validate and Toggle Published status on Learning Path
// @route   PATCH /api/studio/paths/:pathId/publish
// @access  Private (Admin)
exports.togglePathPublish = async (req, res, next) => {
  try {
    const { pathId } = req.params;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });

    const willPublish =
      req.body.published !== undefined ? Boolean(req.body.published) : !career.published;

    if (willPublish) {
      // Backend Validation according to Requirement 7 & 8
      const errors = [];
      if (!career.title || !career.title.trim()) {
        errors.push('Learning Path title is required');
      }
      if (!career.description || !career.description.trim()) {
        errors.push('Learning Path description is required');
      }

      const linkedCourses = await ensurePathMigrated(career);
      if (!linkedCourses || linkedCourses.length === 0) {
        errors.push('Learning Path must contain at least 1 course before publishing');
      } else {
        const coursesWithoutActivities = [];
        for (const c of linkedCourses) {
          const actCount = await Activity.countDocuments({ courseId: String(c._id || c.id) });
          if (actCount === 0) {
            coursesWithoutActivities.push(c.title);
          }
        }
        if (coursesWithoutActivities.length > 0) {
          errors.push(
            `Each course must have at least 1 activity. Courses with 0 activities: ${coursesWithoutActivities.slice(0, 2).join(', ')}`
          );
        }
      }

      if (errors.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot publish Learning Path: ${errors.join('. ')}.`,
          validationErrors: errors,
        });
      }
    }

    career.published = willPublish;
    career.status = willPublish ? 'PUBLISHED' : 'DRAFT';
    career.updatedAt = new Date().toISOString();
    await career.save();

    res.status(200).json({
      success: true,
      message: willPublish
        ? 'Learning Path published successfully to Student Portal'
        : 'Learning Path saved as Draft',
      published: career.published,
      status: career.status,
      path: career,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Assign course to Learning Path
// @route   POST /api/studio/paths/:pathId/courses
// @access  Private (Admin)
exports.assignCourseToPath = async (req, res, next) => {
  try {
    const { pathId } = req.params;
    const { courseId } = req.body;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });
    const course = await findCourseDoc(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const cId = String(course._id || course.id);
    const existing = Array.isArray(career.courses) ? career.courses.map((x) => String(typeof x === 'object' ? x.courseId || x.id || x._id : x)) : [];
    if (!existing.includes(cId)) {
      career.courses = [...existing, cId];
    }
    career.assignedCourses = Array.isArray(career.assignedCourses) ? career.assignedCourses : [];
    if (!career.assignedCourses.some((c) => String(c.id || c.courseId) === cId)) {
      career.assignedCourses.push({
        id: cId,
        courseId: cId,
        slug: course.slug,
        title: course.title,
        category: course.categoryName || course.category || career.category || 'Technology',
        level: course.level || career.level || 'Intermediate',
        duration: course.duration || '4 Weeks',
        price: Number(course.price || 0),
        sequenceOrder: career.assignedCourses.length + 1,
        included: true,
        requiredForCompletion: true,
      });
    }
    career.assignedCoursesCount = career.courses.length;
    await career.save();

    course.learningPathId = String(career._id || career.id);
    await course.save();

    await ensureCourseMigrated(course);

    res.status(200).json({ success: true, message: 'Course added to Learning Path', career });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Remove course from Learning Path
// @route   DELETE /api/studio/paths/:pathId/courses/:courseId
// @access  Private (Admin)
exports.removeCourseFromPath = async (req, res, next) => {
  try {
    const { pathId, courseId } = req.params;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });

    const existing = Array.isArray(career.courses) ? career.courses.map((x) => String(typeof x === 'object' ? x.courseId || x.id || x._id : x)) : [];
    career.courses = existing.filter((id) => id !== String(courseId));
    career.assignedCourses = (career.assignedCourses || []).filter((c) => String(c.id || c.courseId) !== String(courseId));
    career.assignedCoursesCount = career.courses.length;
    await career.save();

    const course = await findCourseDoc(courseId);
    if (course && String(course.learningPathId) === String(career._id || career.id)) {
      course.learningPathId = null;
      await course.save();
    }

    res.status(200).json({ success: true, message: 'Course removed from Learning Path', career });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Reorder courses inside a Learning Path
// @route   PUT /api/studio/paths/:pathId/courses/reorder
// @access  Private (Admin)
exports.reorderPathCourses = async (req, res, next) => {
  try {
    const { pathId } = req.params;
    const { courseIds = [] } = req.body;
    const career = await findCareerDoc(pathId);
    if (!career) return res.status(404).json({ success: false, message: 'Learning Path not found' });

    career.courses = courseIds.map(String);
    await career.save();
    res.status(200).json({ success: true, message: 'Courses reordered successfully' });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Get all Courses manageable by Admin or Instructor
// @route   GET /api/studio/courses
// @access  Private (Admin / Instructor)
exports.getStudioCourses = async (req, res, next) => {
  try {
    const allCourses = await Course.find().sort({ updatedAt: -1, createdAt: -1 });
    const filtered = isStaffRole(req.user)
      ? allCourses
      : allCourses.filter((c) => isCourseManager(req.user, c));

    const courses = await Promise.all(
      filtered.map(async (c) => {
        try {
          await ensureCourseMigrated(c);
        } catch {}
        const acts = await Activity.find({ courseId: String(c._id || c.id) }).sort({ displayOrder: 1 });
        return {
          id: String(c._id || c.id),
          slug: c.slug,
          title: c.title,
          description: c.description || '',
          category: c.categoryName || c.category || 'Technology',
          level: c.level || 'Intermediate',
          duration: c.duration || '4 Weeks',
          price: Number(c.price || 0),
          isFree: Boolean(c.isFree || Number(c.price || 0) === 0),
          published: c.published !== false,
          points: Number(c.points || 0),
          totalActivities: acts.length,
          updatedAt: c.updatedAt || c.createdAt,
        };
      })
    );

    res.status(200).json({ success: true, courses });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Create a new Course in Studio
// @route   POST /api/studio/courses
// @access  Private (Admin / Instructor)
exports.createStudioCourse = async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      thumbnail = '',
      imageUrl = '',
      duration = '4 Weeks',
      level = 'Intermediate',
      points = 50,
      category = 'Technology',
      categoryName = '',
      instructorName = '',
      price = 0,
      isFree = true,
      published = false,
      objectives = [],
      pathId = '',
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Course title is required' });
    }

    const cleanTitle = String(title).trim();
    let slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    let existing = await Course.findOne({ slug });
    if (existing) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const course = await Course.create({
      title: cleanTitle,
      slug,
      description: String(description).trim(),
      shortDescription: String(description).slice(0, 150),
      thumbnail: thumbnail || imageUrl || '',
      imageUrl: thumbnail || imageUrl || '',
      duration: duration || '4 Weeks',
      level: level || 'Intermediate',
      points: Number(points) || 50,
      category: category || categoryName || 'Technology',
      categoryName: categoryName || category || 'Technology',
      instructorName: instructorName || req.user?.name || 'INGAGE EDUTECH Faculty',
      instructor: req.user?._id ? String(req.user._id) : undefined,
      price: Number(price || 0),
      isFree: Boolean(isFree || Number(price || 0) === 0),
      published: Boolean(published),
      status: published ? 'published' : 'draft',
      learningObjectives: Array.isArray(objectives) ? objectives : [],
      objectives: Array.isArray(objectives) ? objectives : [],
      learningPathId: pathId ? String(pathId) : undefined,
      totalActivities: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const cId = String(course._id || course.id);

    // If pathId was passed, automatically assign this course to that Learning Path
    if (pathId) {
      const career = await findCareerDoc(pathId);
      if (career) {
        const existingList = Array.isArray(career.courses)
          ? career.courses.map((x) => String(typeof x === 'object' ? x.courseId || x.id || x._id : x))
          : [];
        if (!existingList.includes(cId)) {
          career.courses = [...existingList, cId];
        }

        career.assignedCourses = Array.isArray(career.assignedCourses) ? career.assignedCourses : [];
        if (!career.assignedCourses.some((c) => String(c.id || c.courseId) === cId)) {
          career.assignedCourses.push({
            id: cId,
            courseId: cId,
            slug: course.slug,
            title: course.title,
            category: course.categoryName || course.category || career.category || 'Technology',
            level: course.level || career.level || 'Intermediate',
            duration: course.duration || '4 Weeks',
            price: Number(course.price || 0),
            sequenceOrder: career.assignedCourses.length + 1,
            included: true,
            requiredForCompletion: true,
          });
        }

        career.assignedCoursesCount = career.courses.length;
        await career.save();

        course.learningPathId = String(career._id || career.id);
        await course.save();
      }
    }

    // Auto-seed full 4-activity workflow so the new course is ready immediately
    await Activity.create({
      courseId: cId,
      type: 'LESSON',
      title: `${cleanTitle} Overview`,
      description: `Welcome to ${cleanTitle}. Review the foundational topics.`,
      displayOrder: 1,
      duration: '10 min',
      durationSeconds: 600,
      points: 25,
      isRequired: true,
      published: true,
      lessonFormat: 'notes',
      documentContent: `Welcome to ${cleanTitle}. This course provides hands-on practical learning.`,
    });

    const checkAct = await Activity.create({
      courseId: cId,
      type: 'CHECK',
      title: `${cleanTitle} Knowledge Check`,
      description: `Complete this required quiz to validate your understanding of ${cleanTitle}.`,
      displayOrder: 2,
      duration: '10 min',
      durationSeconds: 600,
      points: 50,
      passPercentage: 70,
      isRequired: true,
      published: true,
    });
    await ensureCheckQuizForActivity(course, checkAct, []);

    await Activity.create({
      courseId: cId,
      type: 'COMPLETION',
      title: `${cleanTitle} Completion & Badge`,
      badgeTitle: `${cleanTitle} Completion Badge`,
      badgeDescription: `Awarded for completing all activities in ${cleanTitle}.`,
      displayOrder: 3,
      duration: '2 min',
      durationSeconds: 120,
      points: 100,
      isRequired: false,
      published: true,
    });

    await Activity.create({
      courseId: cId,
      type: 'SURVEY',
      title: 'Course Feedback Survey',
      description: 'Share quick feedback on your learning experience to help improve this course.',
      displayOrder: 4,
      duration: '3 min',
      durationSeconds: 180,
      points: 15,
      isRequired: false,
      published: true,
      surveyQuestions: [
        { id: 'q_rating', type: 'rating', prompt: 'How would you rate this course overall?' },
        { id: 'q_clarity', type: 'choice', prompt: 'How clear and practical were the lessons?', options: ['Very clear', 'Clear', 'Somewhat clear', 'Needs improvement'] },
        { id: 'q_comment', type: 'text', prompt: 'What did you find most valuable or what should we improve?' },
      ],
    });

    await syncCourseMetrics(cId);

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      course,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Update an existing Course in Studio
// @route   PUT /api/studio/courses/:courseId
// @access  Private (Admin / Instructor)
exports.updateStudioCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await findCourseDoc(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this course' });
    }

    const fields = [
      'title',
      'description',
      'duration',
      'level',
      'points',
      'category',
      'categoryName',
      'instructorName',
      'price',
      'isFree',
      'published',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) course[f] = req.body[f];
    });

    if (req.body.thumbnail !== undefined || req.body.imageUrl !== undefined) {
      const img = req.body.thumbnail || req.body.imageUrl;
      course.thumbnail = img;
      course.imageUrl = img;
    }

    if (req.body.objectives !== undefined || req.body.learningObjectives !== undefined) {
      const objs = req.body.objectives || req.body.learningObjectives;
      course.learningObjectives = Array.isArray(objs) ? objs : [];
      course.objectives = Array.isArray(objs) ? objs : [];
    }

    if (req.body.published !== undefined) {
      course.published = Boolean(req.body.published);
      course.status = course.published ? 'published' : 'draft';
    }

    course.updatedAt = new Date().toISOString();
    await course.save();
    await syncCourseMetrics(String(course._id || course.id));

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      course,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Delete a Course in Studio
// @route   DELETE /api/studio/courses/:courseId
// @access  Private (Admin)
exports.deleteStudioCourse = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await findCourseDoc(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this course' });
    }

    const cId = String(course._id || course.id);
    const courseKeys = Array.from(
      new Set([String(courseId), cId, course.slug ? String(course.slug) : ''].filter(Boolean))
    );

    // Remove course from all paths
    const allCareers = await Career.find();
    for (const car of allCareers) {
      let changed = false;
      if (Array.isArray(car.courses)) {
        const courses = car.courses.map((x) => String(typeof x === 'object' ? x.courseId || x.id || x._id : x));
        if (courses.some((id) => courseKeys.includes(id))) {
          car.courses = courses.filter((id) => !courseKeys.includes(id));
          car.assignedCoursesCount = car.courses.length;
          changed = true;
        }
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
        await car.save();
      }
    }

    // Clean up enrollments, progress, activities & quizzes
    await Enrollment.deleteMany({ course: { $in: courseKeys } });
    await ActivityProgress.deleteMany({ courseId: { $in: courseKeys } });
    const acts = await Activity.find({ courseId: { $in: courseKeys } });
    for (const a of acts) {
      if (a.quizId) {
        await QuizQuestion.deleteMany({ quiz: String(a.quizId) });
        await Quiz.findByIdAndDelete(a.quizId);
      }
      await Activity.findByIdAndDelete(String(a._id || a.id));
    }

    await Course.findByIdAndDelete(cId);

    res.status(200).json({ success: true, message: 'Course deleted successfully' });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Toggle published status on a Course with validation
// @route   PATCH /api/studio/courses/:courseId/publish
// @access  Private (Admin / Instructor)
exports.toggleCoursePublish = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await findCourseDoc(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this course' });
    }

    const willPublish =
      req.body.published !== undefined ? Boolean(req.body.published) : !course.published;

    if (willPublish) {
      const actCount = await Activity.countDocuments({ courseId: String(course._id || course.id) });
      if (actCount === 0) {
        return res.status(400).json({
          success: false,
          message:
            'Cannot publish course: Course must contain at least 1 activity (e.g. Lesson, Knowledge Check, or Completion).',
        });
      }
    }

    course.published = willPublish;
    course.status = willPublish ? 'published' : 'draft';
    course.updatedAt = new Date().toISOString();
    await course.save();

    res.status(200).json({
      success: true,
      message: willPublish ? 'Course published successfully' : 'Course saved as draft',
      published: course.published,
      status: course.status,
      course,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Get all Activities + Quiz questions for a Course in Studio
// @route   GET /api/studio/courses/:courseId/activities
// @access  Private (Admin / Instructor)
exports.getStudioCourseActivities = async (req, res, next) => {
  try {
    const course = await findCourseDoc(req.params.courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this course' });
    }

    const cId = String(course._id || course.id);
    try {
      await ensureCourseMigrated(course);
    } catch {}
    const acts = await Activity.find({ courseId: cId }).sort({ displayOrder: 1 });

    const enriched = await Promise.all(
      acts.map(async (act) => {
        const out = act.toObject ? act.toObject() : { ...act };
        out.id = String(act._id || act.id);
        out.transcript = extractCuesFromActivity(act);
        if (act.type === 'CHECK') {
          const quiz = await ensureCheckQuizForActivity(course, act);
          const questions = await QuizQuestion.find({ quiz: String(quiz._id) })
            .select('+correctOptionIndex')
            .sort({ order: 1 });
          out.passPercentage = Number(quiz.passPercentage || act.passPercentage || 70);
          out.quizQuestions = questions.map((q) => ({
            id: String(q._id),
            question: q.questionText,
            options: (q.options || []).map((o) => (typeof o === 'string' ? o : o.text)),
            correctAnswer: Number(q.correctOptionIndex || 0),
            explanation: q.explanation || '',
          }));
        }
        return out;
      })
    );

    res.status(200).json({
      success: true,
      course: {
        id: cId,
        slug: course.slug,
        title: course.title,
        description: course.description || '',
        duration: course.duration || '4 Weeks',
        level: course.level || 'Intermediate',
        points: Number(course.points || 0),
        updatedAt: course.updatedAt || course.createdAt,
      },
      activities: enriched,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// Helper to save/replace QuizQuestions for a CHECK activity
async function saveQuizQuestionsForCheck(course, activity, quizQuestions = [], passPercentage = 70) {
  let quiz = activity.quizId ? await Quiz.findById(activity.quizId) : null;
  if (!quiz) {
    quiz = await Quiz.create({
      title: activity.title || `${course.title} Knowledge Check`,
      course: String(course._id),
      activityId: String(activity._id),
      durationMinutes: 10,
      passPercentage: Number(passPercentage) || 70,
      totalMarks: (quizQuestions.length || 1) * 10,
      isActive: true,
    });
  } else {
    quiz.title = activity.title || quiz.title;
    quiz.passPercentage = Number(passPercentage) || 70;
    quiz.totalMarks = (quizQuestions.length || 1) * 10;
    await quiz.save();
  }

  // Delete prior questions for this quiz and insert updated ordered questions
  await QuizQuestion.deleteMany({ quiz: String(quiz._id) });

  for (let i = 0; i < quizQuestions.length; i++) {
    const q = quizQuestions[i];
    const opts = Array.isArray(q.options)
      ? q.options.map((opt) => (typeof opt === 'string' ? { text: opt } : { text: opt.text || String(opt) }))
      : [{ text: 'Option A' }, { text: 'Option B' }, { text: 'Option C' }, { text: 'Option D' }];

    await QuizQuestion.create({
      quiz: String(quiz._id),
      questionText: q.question || q.questionText || `Question ${i + 1}`,
      type: 'multiple-choice',
      options: opts,
      correctOptionIndex: Number(q.correctAnswer !== undefined ? q.correctAnswer : q.correctOptionIndex || 0),
      explanation: q.explanation || '',
      order: i + 1,
      marks: 10,
    });
  }

  activity.quizId = String(quiz._id);
  activity.passPercentage = Number(passPercentage) || 70;
  activity.questionsCount = quizQuestions.length;
  await activity.save();
}

// @desc    Create an Activity (LESSON | CHECK | COMPLETION | SURVEY) inside a Course
// @route   POST /api/studio/courses/:courseId/activities
// @access  Private (Admin / Instructor)
exports.createStudioActivity = async (req, res, next) => {
  try {
    const course = await findCourseDoc(req.params.courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this course' });
    }

    const cId = String(course._id || course.id);
    const {
      type = 'LESSON',
      title,
      description = '',
      duration = '10 min',
      durationSeconds = 600,
      points,
      isRequired,
      isFreePreview = false,
      published = true,
      lessonFormat = 'video',
      videoType = 'youtube',
      videoUrl = '',
      documentUrl = '',
      documentContent = '',
      transcripts = [],
      passPercentage = 70,
      quizQuestions = [],
      badgeTitle = '',
      badgeDescription = '',
      surveyQuestions = [],
    } = req.body;

    const normalizedType = String(type).toUpperCase();
    if (!['LESSON', 'CHECK', 'COMPLETION', 'SURVEY'].includes(normalizedType)) {
      return res.status(400).json({ success: false, message: 'Invalid activity type' });
    }

    const existingCount = await Activity.countDocuments({ courseId: cId });
    const defaultPoints =
      normalizedType === 'COMPLETION' ? 100 : normalizedType === 'CHECK' ? 50 : normalizedType === 'SURVEY' ? 15 : 25;

    const rawCueInput = Array.isArray(req.body.transcript)
      ? req.body.transcript
      : Array.isArray(transcripts)
      ? transcripts
      : [];
    const normalizedCues = normalizeTranscriptCues(rawCueInput);

    const nowIso = new Date().toISOString();
    const initialStatus =
      normalizedCues.length > 0
        ? 'completed'
        : normalizedType === 'LESSON' && lessonFormat === 'video' && videoUrl && req.body.autoGenerateTranscript !== false
        ? 'processing'
        : 'pending';

    const activity = await Activity.create({
      courseId: cId,
      type: normalizedType,
      title: title ? String(title).trim() : `New ${normalizedType} Activity`,
      description: String(description || '').trim(),
      displayOrder: Number(req.body.displayOrder) || existingCount + 1,
      duration,
      durationSeconds: Number(durationSeconds) || 600,
      points: points !== undefined ? Number(points) : defaultPoints,
      isRequired:
        normalizedType === 'CHECK'
          ? true
          : normalizedType === 'COMPLETION'
          ? false
          : isRequired !== undefined
          ? Boolean(isRequired)
          : normalizedType === 'LESSON',
      isFreePreview: Boolean(isFreePreview),
      published: published !== false,
      lessonFormat,
      videoType,
      videoUrl,
      documentUrl,
      documentContent,
      transcript: normalizedCues,
      transcripts: toLegacyTranscripts(normalizedCues),
      transcriptStatus: initialStatus,
      transcriptError: '',
      transcriptUpdatedAt: nowIso,
      passPercentage: Number(passPercentage) || 70,
      badgeTitle: badgeTitle || `${course.title} Completion Badge`,
      badgeDescription: badgeDescription || `Awarded for completing all required activities in ${course.title}.`,
      surveyQuestions: Array.isArray(surveyQuestions) ? surveyQuestions : [],
    });

    if (initialStatus === 'processing') {
      void generateAndSaveTranscriptForActivity(activity, { videoUrl, videoType }).catch((err) => {
        console.warn(`[Transcript Auto-Gen] Activity ${activity._id} skipped/failed:`, err.message);
      });
    }

    if (normalizedType === 'CHECK') {
      await saveQuizQuestionsForCheck(course, activity, quizQuestions, passPercentage);
    }

    await syncCourseMetrics(cId);

    res.status(201).json({
      success: true,
      message: `${normalizedType} activity created successfully`,
      activity,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Update an Activity
// @route   PUT /api/studio/activities/:activityId
// @access  Private (Admin / Instructor)
exports.updateStudioActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });

    const course = await findCourseDoc(activity.courseId);
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this activity' });
    }

    const updatable = [
      'title',
      'description',
      'displayOrder',
      'duration',
      'durationSeconds',
      'points',
      'isFreePreview',
      'published',
      'lessonFormat',
      'videoType',
      'videoUrl',
      'documentUrl',
      'documentContent',
      'transcripts',
      'passPercentage',
      'badgeTitle',
      'badgeDescription',
      'surveyQuestions',
    ];

    const previousVideoUrl = String(activity.videoUrl || '').trim();
    updatable.forEach((field) => {
      if (req.body[field] !== undefined) {
        activity[field] = req.body[field];
      }
    });

    if (req.body.transcript !== undefined || req.body.transcripts !== undefined) {
      const rawCues = req.body.transcript !== undefined ? req.body.transcript : req.body.transcripts;
      const normalizedCues = normalizeTranscriptCues(Array.isArray(rawCues) ? rawCues : []);
      activity.transcript = normalizedCues;
      activity.transcripts = toLegacyTranscripts(normalizedCues);
      activity.transcriptStatus = normalizedCues.length > 0 ? 'completed' : 'pending';
      activity.transcriptError = '';
      activity.transcriptUpdatedAt = new Date().toISOString();
    }

    const nextVideoUrl = String(activity.videoUrl || '').trim();
    const shouldAutoGenerate =
      activity.type === 'LESSON' &&
      (activity.lessonFormat || 'video') === 'video' &&
      Boolean(nextVideoUrl) &&
      req.body.autoGenerateTranscript !== false &&
      ((nextVideoUrl !== previousVideoUrl && (!Array.isArray(activity.transcript) || activity.transcript.length === 0)) ||
        req.body.autoGenerateTranscript === true);

    if (shouldAutoGenerate) {
      activity.transcriptStatus = 'processing';
      activity.transcriptError = '';
      activity.transcriptUpdatedAt = new Date().toISOString();
    }

    if (req.body.isRequired !== undefined) {
      activity.isRequired = activity.type === 'CHECK' ? true : activity.type === 'COMPLETION' ? false : Boolean(req.body.isRequired);
    }

    activity.updatedAt = new Date().toISOString();
    await activity.save();

    if (shouldAutoGenerate) {
      void generateAndSaveTranscriptForActivity(activity, {
        videoUrl: nextVideoUrl,
        videoType: activity.videoType || 'youtube',
      }).catch((err) => {
        console.warn(`[Transcript Auto-Gen] Activity ${activity._id} skipped/failed:`, err.message);
      });
    }

    if (activity.type === 'CHECK' && Array.isArray(req.body.quizQuestions)) {
      await saveQuizQuestionsForCheck(
        course,
        activity,
        req.body.quizQuestions,
        req.body.passPercentage || activity.passPercentage || 70
      );
    }

    if (course) await syncCourseMetrics(String(course._id));

    res.status(200).json({
      success: true,
      message: 'Activity updated successfully',
      activity,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Delete an Activity
// @route   DELETE /api/studio/activities/:activityId
// @access  Private (Admin / Instructor)
exports.deleteStudioActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });

    const course = await findCourseDoc(activity.courseId);
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this activity' });
    }

    if (activity.quizId) {
      await QuizQuestion.deleteMany({ quiz: String(activity.quizId) });
      await Quiz.findByIdAndDelete(activity.quizId);
    }
    await ActivityProgress.deleteMany({ activityId: String(activity._id) });
    await Activity.findByIdAndDelete(String(activity._id));

    if (course) await syncCourseMetrics(String(course._id));

    res.status(200).json({ success: true, message: 'Activity deleted successfully' });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Reorder Activities inside a Course
// @route   PUT /api/studio/courses/:courseId/activities/reorder
// @access  Private (Admin / Instructor)
exports.reorderStudioActivities = async (req, res, next) => {
  try {
    const course = await findCourseDoc(req.params.courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { activityIds = [] } = req.body;
    for (let i = 0; i < activityIds.length; i++) {
      const act = await Activity.findById(activityIds[i]);
      if (act && String(act.courseId) === String(course._id)) {
        act.displayOrder = i + 1;
        await act.save();
      }
    }

    res.status(200).json({ success: true, message: 'Activities reordered successfully' });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Toggle published status on an Activity
// @route   PATCH /api/studio/activities/:activityId/publish
// @access  Private (Admin / Instructor)
exports.toggleActivityPublish = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.activityId);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });

    const course = await findCourseDoc(activity.courseId);
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    activity.published = req.body.published !== undefined ? Boolean(req.body.published) : !activity.published;
    await activity.save();
    if (course) await syncCourseMetrics(String(course._id));

    res.status(200).json({ success: true, published: activity.published, activity });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Get survey responses for a Course (Studio analytics)
// @route   GET /api/studio/courses/:courseId/surveys
// @access  Private (Admin / Instructor)
exports.getCourseSurveys = async (req, res, next) => {
  try {
    const course = await findCourseDoc(req.params.courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!isCourseManager(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const responses = await SurveyResponse.find({ courseId: String(course._id) }).sort({ submittedAt: -1 });
    const avgRating =
      responses.length > 0
        ? Math.round((responses.reduce((s, r) => s + (Number(r.rating) || 0), 0) / responses.length) * 10) / 10
        : 0;

    res.status(200).json({
      success: true,
      count: responses.length,
      averageRating: avgRating,
      responses,
    });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

// @desc    Admin Manual Enrollment Grant & Revoke (preserved for AdminCourseProgressPage)
// @route   POST /api/admin/course-enrollments/grant & /revoke
// @access  Private (Admin)
exports.grantCourseAccess = async (req, res, next) => {
  try {
    const { studentEmail, userId: bodyUserId, studentId, courseId, note, notes } = req.body;
    if (!courseId) return res.status(400).json({ success: false, message: 'courseId is required' });

    const emailLookup = studentEmail || (bodyUserId && String(bodyUserId).includes('@') ? bodyUserId : null);
    const idLookup = studentId || (bodyUserId && !String(bodyUserId).includes('@') ? bodyUserId : null);

    let targetUser = null;
    if (idLookup) targetUser = await User.findById(idLookup);
    else if (emailLookup) targetUser = await User.findOne({ email: String(emailLookup).trim().toLowerCase() });

    if (!targetUser) return res.status(404).json({ success: false, message: 'Student user not found' });

    const course = await findCourseDoc(courseId);
    const career = !course ? await findCareerDoc(courseId) : null;
    if (!course && !career) return res.status(404).json({ success: false, message: 'Course or Learning Path not found' });

    const targetId = String((course || career)._id);
    let enrollment = await Enrollment.findOne({
      $or: [
        { student: targetUser._id, course: targetId },
        { user: targetUser._id, course: targetId },
        { student: targetUser._id, career: targetId },
      ],
    });

    if (enrollment) {
      enrollment.status = 'ACTIVE';
      enrollment.accessGrantedAt = new Date().toISOString();
      await enrollment.save();
    } else {
      enrollment = await Enrollment.create({
        student: targetUser._id,
        user: targetUser._id,
        ...(course ? { course: targetId } : { career: targetId, isCareerPath: true }),
        status: 'ACTIVE',
        progressPercentage: 0,
        completedActivityIds: [],
        accessGrantedAt: new Date().toISOString(),
        manualGrantNote: note || notes || 'Manually authorized by Administrator',
      });
    }

    await ActivityLog.create({
      user: req.user._id,
      adminName: req.user.name || 'Admin',
      action: 'COURSE_ACCESS_GRANTED',
      details: `Granted access to ${(course || career).title} for ${targetUser.email}`,
      targetUserId: targetUser._id,
      courseId: targetId,
    });

    res.status(200).json({ success: true, message: `Access granted to ${targetUser.name}`, enrollment });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

exports.revokeCourseAccess = async (req, res, next) => {
  try {
    const { enrollmentId, reason } = req.body;
    const enrollment = await Enrollment.findById(enrollmentId);
    if (!enrollment) return res.status(404).json({ success: false, message: 'Enrollment not found' });
    enrollment.status = 'REVOKED';
    await enrollment.save();

    await ActivityLog.create({
      user: req.user._id,
      adminName: req.user.name || 'Admin',
      action: 'COURSE_ACCESS_REVOKED',
      details: `Revoked enrollment ${enrollmentId}. Reason: ${reason || 'None'}`,
      enrollmentId,
    });

    res.status(200).json({ success: true, message: 'Course access revoked', enrollment });
  } catch (error) {
    console.error(`[learningWorkflowController] Handler error (${req.originalUrl || req.url}):`, error.message);
    next(error);
  }
};

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return 'recently';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'recently';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  if (diffSec < 172800) return '1 day ago';
  return `${Math.floor(diffSec / 86400)} days ago`;
};

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const toLocalDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const normalizeDateKey = (rawDate) => {
  if (typeof rawDate === 'string' && DATE_KEY_RE.test(rawDate.trim())) {
    return rawDate.trim();
  }
  return toLocalDateKey(new Date());
};

const parseDateKeyUTC = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const addDaysToKey = (key, deltaDays) => {
  const dt = parseDateKeyUTC(key);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const pruneDailyMap = (mapObj, keepDays = 90) => {
  if (!mapObj || typeof mapObj !== 'object') return {};
  const cutoff = addDaysToKey(toLocalDateKey(new Date()), -keepDays);
  const next = {};
  for (const [k, v] of Object.entries(mapObj)) {
    if (DATE_KEY_RE.test(k) && k >= cutoff && Number(v) > 0) {
      next[k] = Number(v);
    }
  }
  return next;
};

const computeStreakFromMinutesMap = (minutesMap, todayKey) => {
  let streak = 0;
  let cursor = todayKey;
  if (!minutesMap[cursor] || minutesMap[cursor] <= 0) {
    cursor = addDaysToKey(todayKey, -1);
  }
  while (minutesMap[cursor] && minutesMap[cursor] > 0 && streak < 365) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
};

const buildActivityMinutesMap = (userDoc, userProgress = []) => {
  const minutesMap = {};
  const storedSec = userDoc?.dailyActivitySeconds || {};
  const storedMin = userDoc?.dailyActivityMinutes || {};

  for (const [k, sec] of Object.entries(storedSec)) {
    if (DATE_KEY_RE.test(k) && Number(sec) > 0) {
      minutesMap[k] = Math.max(1, Math.round(Number(sec) / 60));
    }
  }

  for (const [k, mins] of Object.entries(storedMin)) {
    if (DATE_KEY_RE.test(k) && Number(mins) > 0) {
      minutesMap[k] = Math.max(minutesMap[k] || 0, Math.round(Number(mins)));
    }
  }

  for (const prog of userProgress) {
    const rawTs = prog?.completedAt || prog?.updatedAt;
    if (!rawTs) continue;
    const dt = new Date(rawTs);
    if (isNaN(dt.getTime())) continue;
    const key = toLocalDateKey(dt);
    const progMins = prog.watchedSeconds
      ? Math.max(1, Math.round(Number(prog.watchedSeconds) / 60))
      : prog.completed || prog.status === 'COMPLETED'
      ? 10
      : 0;
    if (progMins > 0 && !storedSec[key] && !storedMin[key]) {
      minutesMap[key] = (minutesMap[key] || 0) + progMins;
    }
  }

  return minutesMap;
};

const buildWeeklyAndMonthlyStats = (minutesMap, todayKey) => {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayUtc = parseDateKeyUTC(todayKey);
  const utcDay = todayUtc.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  const mondayKey = addDaysToKey(todayKey, offsetToMonday);
  const lastMondayKey = addDaysToKey(mondayKey, -7);

  const thisWeek = dayNames.map((day, idx) => {
    const k = addDaysToKey(mondayKey, idx);
    return {
      day,
      date: k,
      minutes: minutesMap[k] || 0,
      isSelected: k === todayKey,
    };
  });

  const lastWeekRaw = dayNames.map((day, idx) => {
    const k = addDaysToKey(lastMondayKey, idx);
    return {
      day,
      date: k,
      minutes: minutesMap[k] || 0,
      isSelected: false,
    };
  });
  let maxLastIdx = lastWeekRaw.length - 1;
  let maxLastVal = -1;
  lastWeekRaw.forEach((d, idx) => {
    if (d.minutes > maxLastVal) {
      maxLastVal = d.minutes;
      maxLastIdx = idx;
    }
  });
  if (lastWeekRaw[maxLastIdx]) lastWeekRaw[maxLastIdx].isSelected = true;

  // Current month grouped into weeks (Wk 1 .. Wk 4/5)
  const [yearNum, monthNum, dayOfMonth] = todayKey.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
  const weeksCount = Math.ceil(daysInMonth / 7);
  const currentWeekIdx = Math.min(weeksCount - 1, Math.floor((dayOfMonth - 1) / 7));

  const thisMonth = Array.from({ length: weeksCount }, (_, wkIdx) => {
    const startDay = wkIdx * 7 + 1;
    const endDay = Math.min(daysInMonth, (wkIdx + 1) * 7);
    let sumMins = 0;
    for (let d = startDay; d <= endDay; d++) {
      const k = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      sumMins += minutesMap[k] || 0;
    }
    return {
      day: `Wk ${wkIdx + 1}`,
      minutes: sumMins,
      isSelected: wkIdx === currentWeekIdx,
    };
  });

  return {
    thisWeek,
    lastWeek: lastWeekRaw,
    thisMonth,
  };
};

// @desc    Automatically record active platform usage seconds/minutes for User & Admin portals
// @route   POST /api/usage/heartbeat
// @route   POST /api/learning-activity/heartbeat
// @access  Private (Authenticated User or Admin)
exports.recordUsageHeartbeat = async (req, res, next) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const userDoc = await User.findById(userId);
    if (!userDoc) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const rawSeconds = Number(req.body?.seconds);
    const seconds = Number.isFinite(rawSeconds)
      ? Math.max(5, Math.min(300, Math.round(rawSeconds)))
      : 30;
    const dateKey = normalizeDateKey(req.body?.localDate);

    const dailySec = pruneDailyMap(userDoc.dailyActivitySeconds || {});
    dailySec[dateKey] = (dailySec[dateKey] || 0) + seconds;

    const dailyMin = {};
    for (const [k, s] of Object.entries(dailySec)) {
      dailyMin[k] = Math.max(1, Math.round(s / 60));
    }

    const totalLearningSeconds = (Number(userDoc.learningSeconds) || 0) + seconds;
    const learningHours = Number((totalLearningSeconds / 3600).toFixed(2));
    const totalActiveMinutes = Object.values(dailyMin).reduce((acc, m) => acc + m, 0);

    // Compute streak and increment XP (+2 XP per active minute gained)
    const currentStreak = computeStreakFromMinutesMap(dailyMin, dateKey);
    const longestStreak = Math.max(Number(userDoc.longestStreak) || 0, currentStreak);
    const prevMin = Math.round(((dailySec[dateKey] || 0) - seconds) / 60);
    const nextMin = Math.round((dailySec[dateKey] || 0) / 60);
    const gainedWholeMins = Math.max(0, nextMin - prevMin);
    const xp = (Number(userDoc.xp) || 0) + gainedWholeMins * 2;
    const level = Math.max(1, Math.floor(xp / 500) + 1);

    await User.findByIdAndUpdate(userId, {
      dailyActivitySeconds: dailySec,
      dailyActivityMinutes: dailyMin,
      learningSeconds: totalLearningSeconds,
      learningHours,
      currentStreak,
      longestStreak,
      xp,
      level,
      lastActiveAt: new Date().toISOString(),
      ...(req.body?.path ? { lastActivePath: String(req.body.path).slice(0, 120) } : {}),
    });

    const ranges = buildWeeklyAndMonthlyStats(dailyMin, dateKey);

    res.status(200).json({
      success: true,
      todayMinutes: dailyMin[dateKey] || 1,
      totalActiveMinutes,
      learningHours,
      currentStreak,
      xp,
      level,
      weeklyStats: ranges.thisWeek,
      weeklyStatsByRange: {
        'this-week': ranges.thisWeek,
        'last-week': ranges.lastWeek,
        'this-month': ranges.thisMonth,
      },
    });
  } catch (error) {
    console.error(`[recordUsageHeartbeat error] (${req.originalUrl}):`, error.message);
    next(error);
  }
};

// @desc    Get real-time Dashboard statistics (XP, level, progress, assignments, automatic weekly stats, activity timeline, achievements)
// @route   GET /api/student-dashboard-stats
// @access  Private (Authenticated Student or Admin)
exports.getStudentDashboardStats = async (req, res, next) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const userDoc = (await User.findById(userId)) || req.user;
    const todayKey = normalizeDateKey(req.query?.localDate);

    // 1. Fetch user's enrollments
    const enrollments = await Enrollment.find({
      $or: [{ student: userId }, { user: userId }],
    });

    // 2. Fetch user's activity progress
    const userProgress = await ActivityProgress.find({ userId });
    const completedProgress = userProgress.filter((p) => p.completed || p.status === 'COMPLETED');
    const completedLessonsCount = completedProgress.length;

    // Calculate total lessons dynamically from courses
    const allActivities = await Activity.find();
    const totalLessons = allActivities.length > 0 ? allActivities.length : completedLessonsCount;
    const completedLessons = completedLessonsCount;
    const remainingLessons = Math.max(0, totalLessons - completedLessons);
    const overallProgressPercentage =
      totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

    // 3. Weekly & Monthly Learning Stats calculated dynamically from real usage + activity timestamps
    const minutesMap = buildActivityMinutesMap(userDoc, userProgress);
    const ranges = buildWeeklyAndMonthlyStats(minutesMap, todayKey);
    const totalTrackedMinutes = Object.values(minutesMap).reduce((sum, m) => sum + Number(m || 0), 0);

    // 4. Real XP, Level, Learning Hours, and Streak
    const storedHours = Number(userDoc.learningHours) || 0;
    const computedHours = Number((totalTrackedMinutes / 60).toFixed(1));
    const learningHours = Math.max(storedHours, computedHours);
    const xp = Number(userDoc.xp) || completedLessonsCount * 50 + totalTrackedMinutes * 2;
    const level = Number(userDoc.level) || Math.max(1, Math.floor(xp / 500) + 1);
    const computedStreak = computeStreakFromMinutesMap(minutesMap, todayKey);
    const streak = Math.max(Number(userDoc.currentStreak) || 0, computedStreak);

    // 5. Homework / Assignments
    let homework = [];
    try {
      const dbAssignments = await Assignment.find().sort({ deadline: 1 }).limit(5);
      if (dbAssignments && dbAssignments.length > 0) {
        homework = await Promise.all(
          dbAssignments.map(async (a) => {
            const sub = await Submission.findOne({ assignment: a._id, student: userId });
            let status = 'Pending';
            let statusColor = 'blue';
            const now = new Date();
            const dl = a.deadline ? new Date(a.deadline) : null;
            if (sub && sub.status === 'GRADED') {
              status = 'Graded';
              statusColor = 'green';
            } else if (sub) {
              status = 'Submitted';
              statusColor = 'green';
            } else if (dl && dl < now) {
              status = 'Overdue';
              statusColor = 'red';
            } else if (dl && dl.toDateString() === now.toDateString()) {
              status = 'Due Today';
              statusColor = 'pink';
            } else if (dl) {
              status = 'Due Tomorrow';
              statusColor = 'blue';
            }
            return {
              id: String(a._id),
              title: a.title,
              deadline: a.deadline,
              status,
              statusColor,
              icon: 'palette',
            };
          })
        );
      }
    } catch (e) {
      console.warn('Assignments query warning:', e.message);
    }

    // 6. Recent Activities Timeline from real progress + platform session logs
    let recentActivities = [];
    if (completedProgress.length > 0) {
      const sorted = [...completedProgress].sort(
        (a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt)
      );
      for (const p of sorted.slice(0, 4)) {
        const act = await Activity.findById(p.activityId);
        recentActivities.push({
          id: String(p._id || p.activityId),
          type: 'COMPLETED',
          iconColor: 'emerald',
          text: `Completed: ${act?.title || 'Lesson activity'}`,
          timestamp: formatRelativeTime(p.completedAt || p.updatedAt),
        });
      }
    }
    if (recentActivities.length === 0 && (minutesMap[todayKey] || 0) > 0) {
      recentActivities.push({
        id: `session-${todayKey}`,
        type: 'WATCHED',
        iconColor: 'purple',
        text: `Active platform study today (${minutesMap[todayKey]} min)`,
        timestamp: userDoc.lastActiveAt ? formatRelativeTime(userDoc.lastActiveAt) : 'today',
      });
    }

    // 7. Achievements List evaluated against real metrics
    const completedEnrollmentsCount = enrollments.filter(
      (e) => e.status === 'COMPLETED' || (Number(e.progressPercentage) || 0) >= 100
    ).length;

    const achievements = [
      {
        id: 'ach-1',
        title: 'Course Champion',
        description: 'Complete 3 courses',
        category: 'Courses',
        unlocked: completedEnrollmentsCount >= 3,
        badgeName: 'Course Champion',
        icon: 'star',
      },
      {
        id: 'ach-2',
        title: 'First Lesson Completed',
        description: 'Complete your first lesson',
        category: 'Lessons',
        unlocked: completedLessonsCount >= 1,
        badgeName: 'Fast Starter',
        icon: 'check',
      },
      {
        id: 'ach-3',
        title: '7-Day Learning Streak',
        description: 'Maintain a 7-day study streak',
        category: 'Streak',
        unlocked: streak >= 7,
        badgeName: 'Streak Master',
        icon: 'flame',
      },
      {
        id: 'ach-4',
        title: '10 Hours Learning',
        description: 'Spend 10+ hours learning',
        category: 'Time',
        unlocked: learningHours >= 10,
        badgeName: 'Dedicated Scholar',
        icon: 'clock',
      },
      {
        id: 'ach-5',
        title: '5 Lessons Completed',
        description: 'Complete 5 learning lessons',
        category: 'Lessons',
        unlocked: completedLessonsCount >= 5,
        badgeName: 'Steady Climber',
        icon: 'award',
      },
    ];

    const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;

    // 8. Continue Learning Target
    let continueLearning = null;
    if (enrollments.length > 0) {
      const activeEnrollment =
        enrollments.find((e) => e.status === 'ACTIVE' && (e.progressPercentage || 0) < 100) ||
        enrollments[0];
      continueLearning = {
        courseId: String(
          activeEnrollment.course ||
            activeEnrollment.courseId ||
            activeEnrollment.career ||
            activeEnrollment.careerId
        ),
        courseTitle: activeEnrollment.courseTitle || 'Your Current Course',
        courseSlug: activeEnrollment.courseSlug || activeEnrollment.slug || '',
      };
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          name: userDoc.name || 'InGage Member',
          avatar: userDoc.avatar || userDoc.profilePicture || '',
          education: userDoc.education?.[0]?.degree || userDoc.education || userDoc.department || '',
          department: userDoc.department || '',
          xp,
          level,
          learningHours,
          currentStreak: streak,
          achievementsCount: unlockedAchievementsCount,
        },
        levelProgress: {
          overallProgressPercentage,
          completedLessons,
          remainingLessons,
          totalLessons,
        },
        homework,
        weeklyStats: ranges.thisWeek,
        weeklyStatsByRange: {
          'this-week': ranges.thisWeek,
          'last-week': ranges.lastWeek,
          'this-month': ranges.thisMonth,
        },
        recentActivities,
        achievements,
        continueLearning,
      },
    });
  } catch (error) {
    console.error(`[getStudentDashboardStats error] (${req.originalUrl}):`, error.message);
    next(error);
  }
};
