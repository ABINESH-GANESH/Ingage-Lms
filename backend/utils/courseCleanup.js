const Career = require('../models/Career');
const Course = require('../models/Course');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const Enrollment = require('../models/Enrollment');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const CourseJob = require('../models/CourseJob');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Review = require('../models/Review');
const Certificate = require('../models/Certificate');
const SurveyResponse = require('../models/SurveyResponse');
const QuizAttempt = require('../models/QuizAttempt');
const Discussion = require('../models/Discussion');
const Announcement = require('../models/Announcement');
const LearningActivity = require('../models/LearningActivity');
const { deleteFilesByUrls } = require('../services/cloudinaryService');

const ACTIVITY_MEDIA_FIELDS = [
  'videoUrl',
  'documentUrl',
  'pdfUrl',
  'pptUrl',
  'slideUrl',
  'attachmentUrl',
  'mediaUrl',
  'badgeImageUrl',
  'thumbnail',
  'image',
];

const COURSE_MEDIA_FIELDS = [
  'thumbnail',
  'image',
  'banner',
  'videoUrl',
  'previewVideoUrl',
  'syllabusUrl',
  'brochureUrl',
];

/**
 * Extract all media URLs from an Activity/Lesson document.
 */
function collectActivityAssetUrls(activity) {
  if (!activity || typeof activity !== 'object') return [];
  const urls = [];
  for (const field of ACTIVITY_MEDIA_FIELDS) {
    if (typeof activity[field] === 'string' && activity[field].trim()) {
      urls.push(activity[field].trim());
    }
  }
  return urls;
}

/**
 * Extract all media URLs from a Course document (including embedded modules/sections)
 * and its associated Activity documents.
 */
function collectCourseAssetUrls(course, activities = []) {
  const urls = [];
  if (course && typeof course === 'object') {
    for (const field of COURSE_MEDIA_FIELDS) {
      if (typeof course[field] === 'string' && course[field].trim()) {
        urls.push(course[field].trim());
      }
    }

    const nestedContainers = [
      ...(Array.isArray(course.modules) ? course.modules : []),
      ...(Array.isArray(course.sections) ? course.sections : []),
    ];
    for (const mod of nestedContainers) {
      const items = [
        ...(Array.isArray(mod?.lessons) ? mod.lessons : []),
        ...(Array.isArray(mod?.lectures) ? mod.lectures : []),
        ...(Array.isArray(mod?.activities) ? mod.activities : []),
      ];
      for (const item of items) {
        urls.push(...collectActivityAssetUrls(item));
      }
    }
  }

  for (const act of activities) {
    urls.push(...collectActivityAssetUrls(act));
  }
  return urls;
}

/**
 * Delete any old Cloudinary URLs that were removed or replaced during an update.
 */
async function deleteReplacedAssetUrls(previousObj, nextObj, fields = ACTIVITY_MEDIA_FIELDS) {
  if (!previousObj || !nextObj) return;
  const staleUrls = [];
  for (const field of fields) {
    const prevVal = typeof previousObj[field] === 'string' ? previousObj[field].trim() : '';
    if (!prevVal) continue;
    if (Object.prototype.hasOwnProperty.call(nextObj, field)) {
      const nextVal = typeof nextObj[field] === 'string' ? nextObj[field].trim() : '';
      if (nextVal !== prevVal) {
        staleUrls.push(prevVal);
      }
    }
  }
  if (staleUrls.length > 0) {
    await deleteFilesByUrls(staleUrls);
  }
}

async function safeDeleteMany(Model, filter) {
  try {
    if (Model && typeof Model.deleteMany === 'function') {
      await Model.deleteMany(filter);
    }
  } catch (err) {
    console.warn(`[courseCleanup] Non-fatal cleanup skip on ${Model?.modelName || 'model'}:`, err.message);
  }
}

/**
 * Completely delete a Course, its Cloudinary assets, Career links, Activities,
 * Quizzes, Enrollments, Progress, Jobs, and related student records.
 */
async function cleanupCourseAndAssets(course, extraKeys = []) {
  if (!course) return;
  const cId = String(course._id || course.id);
  const courseKeys = Array.from(
    new Set(
      [...extraKeys.map(String), cId, course.slug ? String(course.slug) : ''].filter(Boolean)
    )
  );

  // 1. Gather all activities & Cloudinary assets before deleting DB records
  const acts = await Activity.find({ courseId: { $in: courseKeys } });
  const assetUrls = collectCourseAssetUrls(course, acts);
  await deleteFilesByUrls(assetUrls);

  // 2. Unlink course from any Career / Domain paths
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

  // 3. Delete quizzes & activities
  const quizIds = [];
  for (const a of acts) {
    if (a.quizId) {
      quizIds.push(String(a.quizId));
      await safeDeleteMany(QuizQuestion, { quiz: String(a.quizId) });
      await Quiz.findByIdAndDelete(a.quizId).catch(() => {});
    }
    await Activity.findByIdAndDelete(String(a._id || a.id));
  }

  // 4. Delete all student/course relational records
  await safeDeleteMany(Enrollment, { course: { $in: courseKeys } });
  await safeDeleteMany(ActivityProgress, { courseId: { $in: courseKeys } });
  await safeDeleteMany(CourseJob, { $or: [{ courseId: { $in: courseKeys } }, { course: { $in: courseKeys } }] });
  await safeDeleteMany(Assignment, { $or: [{ courseId: { $in: courseKeys } }, { course: { $in: courseKeys } }] });
  await safeDeleteMany(Submission, { $or: [{ courseId: { $in: courseKeys } }, { course: { $in: courseKeys } }] });
  await safeDeleteMany(Review, { course: { $in: courseKeys } });
  await safeDeleteMany(Certificate, { course: { $in: courseKeys } });
  await safeDeleteMany(SurveyResponse, { courseId: { $in: courseKeys } });
  await safeDeleteMany(LearningActivity, { courseId: { $in: courseKeys } });
  await safeDeleteMany(Discussion, { course: { $in: courseKeys } });
  await safeDeleteMany(Announcement, { course: { $in: courseKeys } });
  if (quizIds.length > 0) {
    await safeDeleteMany(QuizAttempt, { quiz: { $in: quizIds } });
  }

  // 5. Delete the Course document itself
  await Course.findByIdAndDelete(cId);
}

module.exports = {
  ACTIVITY_MEDIA_FIELDS,
  COURSE_MEDIA_FIELDS,
  collectActivityAssetUrls,
  collectCourseAssetUrls,
  deleteReplacedAssetUrls,
  cleanupCourseAndAssets,
};
