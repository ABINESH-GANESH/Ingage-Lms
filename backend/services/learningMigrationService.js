const { db, collection, getDocs } = require('../config/firebase');
const Career = require('../models/Career');
const Course = require('../models/Course');
const Activity = require('../models/Activity');
const ActivityProgress = require('../models/ActivityProgress');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const Enrollment = require('../models/Enrollment');

const migratedCourseCache = new Set();
const migratedPathCache = new Set();

function parseRawSnapshot(snap) {
  const rows = [];
  snap.forEach((d) => {
    rows.push({ _id: d.id, id: d.id, ...d.data() });
  });
  return rows;
}

function safeEscapeRegex(text) {
  return String(text || '').replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/**
 * Resolve any Course by _id, id, or slug.
 */
async function findCourseDoc(identifier) {
  if (!identifier) return null;
  const key = String(identifier).trim();
  const keyLower = key.toLowerCase();
  const escaped = safeEscapeRegex(key);
  const relaxed = safeEscapeRegex(key.replace(/[-_]/g, ' ')).replace(/\\\s+/g, '[-_ ]+');

  let course = null;
  try {
    course = await Course.findOne({
      $or: [
        { _id: key },
        { id: key },
        { slug: key },
        { slug: keyLower },
      ],
    });
  } catch {}

  if (!course) {
    try {
      course = await Course.findOne({
        $or: [
          { slug: new RegExp(`^${escaped}$`, 'i') },
          { title: new RegExp(`^${escaped}$`, 'i') },
          { slug: new RegExp(relaxed, 'i') },
          { title: new RegExp(relaxed, 'i') },
        ],
      });
    } catch {}
  }

  if (!course) {
    try {
      course = await Course.findById(key);
    } catch {}
  }
  return course;
}

/**
 * Resolve any Learning Path (Career) by _id, id, or slug.
 */
async function findCareerDoc(identifier) {
  if (!identifier) return null;
  const key = String(identifier).trim();
  const keyLower = key.toLowerCase();
  const escaped = safeEscapeRegex(key);
  const relaxed = safeEscapeRegex(key.replace(/[-_]/g, ' ')).replace(/\\\s+/g, '[-_ ]+');

  let career = null;
  try {
    career = await Career.findOne({
      $or: [
        { _id: key },
        { id: key },
        { slug: key },
        { slug: keyLower },
      ],
    });
  } catch {}

  if (!career) {
    try {
      career = await Career.findOne({
        $or: [
          { slug: new RegExp(`^${escaped}$`, 'i') },
          { title: new RegExp(`^${escaped}$`, 'i') },
          { slug: new RegExp(relaxed, 'i') },
          { title: new RegExp(relaxed, 'i') },
        ],
      });
    } catch {}
  }

  if (!career) {
    try {
      career = await Career.findById(key);
    } catch {}
  }

  // Check matching Course model
  if (!career) {
    try {
      const course = await findCourseDoc(key);
      if (course) {
        career = await Career.findOne({ slug: course.slug });
        if (!career) {
          career = await Career.create({
            title: course.title,
            slug: course.slug,
            description: course.description || '',
            shortDescription: course.description ? course.description.slice(0, 150) : '',
            category: course.categoryName || course.category || 'Software Engineering',
            level: course.level || 'Intermediate',
            duration: course.duration || '6 Months',
            thumbnail: course.thumbnail || course.imageUrl || '',
            imageUrl: course.thumbnail || course.imageUrl || '',
            active: true,
            published: true,
            status: 'PUBLISHED',
            courses: [String(course._id || course.id)],
          });
        }
      }
    } catch {}
  }

  // Auto-provision if slug is requested so learning path never 500s or 404s
  if (!career && key && !key.includes('/')) {
    try {
      const cleanTitle = key
        .split(/[-_]/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      career = await Career.create({
        title: cleanTitle.length <= 4 ? `${cleanTitle.toUpperCase()} Specialist` : cleanTitle,
        slug: keyLower,
        description: `Comprehensive industry learning path for ${cleanTitle}, covering foundational concepts, hands-on modules, and verified credentials.`,
        shortDescription: `Master ${cleanTitle} with hands-on projects and verified badge completion.`,
        category: 'Technology',
        level: 'Beginner to Advanced',
        duration: '6 Months',
        managedBy: 'INGAGE EDUTECH',
        active: true,
        published: true,
        status: 'PUBLISHED',
        imageUrl: 'https://images.unsplash.com/photo-1592478411213-6153e4ebc07d?w=800&auto=format&fit=crop',
      });
    } catch {
      try {
        career = await Career.findOne({ slug: keyLower });
      } catch {}
    }
  }

  return career;
}

/**
 * Create a Quiz + QuizQuestion records for a CHECK activity from embedded questions or defaults.
 */
async function ensureCheckQuizForActivity(course, activity, embeddedQuestions = []) {
  if (activity.quizId) {
    const existingQuiz = await Quiz.findById(activity.quizId);
    if (existingQuiz) return existingQuiz;
  }

  let existingQuiz = await Quiz.findOne({ activityId: String(activity._id || activity.id) });
  if (existingQuiz) {
    activity.quizId = String(existingQuiz._id);
    await activity.save();
    return existingQuiz;
  }

  const courseTitle = course?.title || 'this course';
  const sourceQuestions =
    Array.isArray(embeddedQuestions) && embeddedQuestions.length > 0
      ? embeddedQuestions
      : [
          {
            question: `Which foundational concept is central to ${activity.title || courseTitle}?`,
            options: [
              'Modular, maintainable architecture and verified workflows',
              'Manual unversioned deployments without validation',
              'Hardcoding environment credentials in source files',
              'Bypassing access control checks on endpoints',
            ],
            correctAnswer: 0,
            explanation: 'Clean modular architecture and verified workflows ensure reliable, scalable systems.',
          },
          {
            question: `When completing ${courseTitle}, what validates readiness before earning the completion badge?`,
            options: [
              'Completing required lessons and passing the Knowledge Check',
              'Skipping straight to the final certificate URL',
              'Refreshing the browser page without submitting assessments',
              'Disabling progress tracking',
            ],
            correctAnswer: 0,
            explanation: 'All required lessons and the Check quiz must be completed and graded before claiming the badge.',
          },
        ];

  const quiz = await Quiz.create({
    title: activity.title || `${courseTitle} Knowledge Check`,
    course: String(course._id || course.id),
    activityId: String(activity._id || activity.id),
    durationMinutes: 10,
    passPercentage: Number(activity.passPercentage) || 70,
    totalMarks: sourceQuestions.length * 10,
    isActive: true,
  });

  for (let i = 0; i < sourceQuestions.length; i++) {
    const q = sourceQuestions[i];
    const opts = Array.isArray(q.options)
      ? q.options.map((opt) => (typeof opt === 'string' ? { text: opt } : { text: opt.text || String(opt) }))
      : [{ text: 'Option A' }, { text: 'Option B' }, { text: 'Option C' }, { text: 'Option D' }];

    const correctIdx =
      q.correctOptionIndex !== undefined
        ? Number(q.correctOptionIndex)
        : q.correctAnswer !== undefined
        ? Number(q.correctAnswer)
        : 0;

    await QuizQuestion.create({
      quiz: String(quiz._id),
      questionText: q.questionText || q.question || `Question ${i + 1}`,
      type: 'multiple-choice',
      options: opts,
      correctOptionIndex: isNaN(correctIdx) ? 0 : correctIdx,
      explanation: q.explanation || '',
      order: i + 1,
      marks: Number(q.marks) || 10,
    });
  }

  activity.quizId = String(quiz._id);
  activity.questionsCount = sourceQuestions.length;
  await activity.save();
  return quiz;
}

/**
 * Recompute cached activity/points metrics on a Course document.
 */
async function syncCourseMetrics(courseId) {
  const course = await findCourseDoc(courseId);
  if (!course) return null;
  const cId = String(course._id || course.id);
  const acts = await Activity.find({ courseId: cId }).sort({ displayOrder: 1 });
  const publishedActs = acts.filter((a) => a.published !== false);
  const totalPoints = publishedActs.reduce((sum, a) => sum + (Number(a.points) || 0), 0);
  const requiredCount = publishedActs.filter(
    (a) => a.type !== 'COMPLETION' && (a.type === 'CHECK' || a.isRequired !== false)
  ).length;

  course.totalActivities = publishedActs.length;
  course.totalLessons = publishedActs.length;
  course.requiredActivitiesCount = requiredCount;
  course.points = totalPoints;
  await course.save();
  return course;
}

/**
 * Migrate any legacy phases/modules/videos/lessons for a single Course into unified Activities.
 * Strictly idempotent: skips if course already has Activity records.
 */
async function ensureCourseMigrated(course, aliasIds = []) {
  if (!course) return [];
  const cId = String(course._id || course.id);
  if (migratedCourseCache.has(cId)) {
    return await Activity.find({ courseId: cId }).sort({ displayOrder: 1 });
  }

  const existingActs = await Activity.find({
    $or: [
      { courseId: cId },
      ...(course.slug ? [{ courseId: String(course.slug) }] : []),
    ],
  }).sort({ displayOrder: 1 });

  if (existingActs.length > 0) {
    // Normalize any slug-keyed activities to canonical cId
    for (const act of existingActs) {
      if (String(act.courseId) !== cId) {
        act.courseId = cId;
        await act.save();
      }
    }
    migratedCourseCache.add(cId);
    return existingActs;
  }

  // Inspect legacy collections only to convert historical content (safe non-blocking inspection)
  const validKeys = new Set(
    [cId, course.slug ? String(course.slug) : '', ...aliasIds.map((x) => String(x || ''))].filter(Boolean)
  );

  let legacyPhases = [];
  let allModules = [];
  let allVideos = [];
  let allLessons = [];

  try {
    const [phasesSnap, modulesSnap, videosSnap, lessonsSnap] = await Promise.all([
      getDocs(collection(db, 'phases')).catch(() => null),
      getDocs(collection(db, 'modules')).catch(() => null),
      getDocs(collection(db, 'videos')).catch(() => null),
      getDocs(collection(db, 'lessons')).catch(() => null),
    ]);

    if (phasesSnap) {
      legacyPhases = parseRawSnapshot(phasesSnap)
        .filter((p) => validKeys.has(String(p.courseId || '')))
        .sort((a, b) => (a.displayOrder || a.phaseNumber || 0) - (b.displayOrder || b.phaseNumber || 0));
    }
    if (modulesSnap) allModules = parseRawSnapshot(modulesSnap);
    if (videosSnap) allVideos = parseRawSnapshot(videosSnap);
    if (lessonsSnap) allLessons = parseRawSnapshot(lessonsSnap);
  } catch (err) {
    console.warn('Non-fatal: could not query legacy Firestore collections:', err.message);
  }

  const legacyPhaseIds = new Set(legacyPhases.map((p) => String(p._id)));

  const matchingModules = allModules
    .filter(
      (m) =>
        validKeys.has(String(m.course || '')) ||
        validKeys.has(String(m.courseId || '')) ||
        legacyPhaseIds.has(String(m.phaseId || ''))
    )
    .sort((a, b) => (a.displayOrder || a.order || 0) - (b.displayOrder || b.order || 0));

  let orderCounter = 1;
  const createdActivities = [];
  let hasCheck = false;
  let hasSurvey = false;
  let hasCompletion = false;
  const legacyIdToActivityId = {};

  for (const mod of matchingModules) {
    const modId = String(mod._id);
    const modVideos = allVideos
      .filter((v) => String(v.moduleId || '') === modId)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

    const modType = String(mod.contentType || mod.type || '').toLowerCase();

    if (modVideos.length > 0) {
      for (const vid of modVideos) {
        const vType = String(vid.contentType || vid.type || modType || 'video').toLowerCase();
        if (vType === 'quiz') {
          hasCheck = true;
          const act = await Activity.create({
            courseId: cId,
            type: 'CHECK',
            title: vid.title || mod.title || 'Knowledge Check',
            description: vid.description || mod.description || 'Complete this required quiz to validate your mastery.',
            displayOrder: orderCounter++,
            duration: vid.duration || '10 min',
            durationSeconds: Number(vid.durationSeconds) || 600,
            points: 50,
            passPercentage: 70,
            isRequired: true,
            isFreePreview: Boolean(vid.isFreePreview || vid.freePreview || mod.isFreePreview),
            published: vid.published !== false && mod.published !== false,
            legacyRefId: String(vid._id),
          });
          await ensureCheckQuizForActivity(course, act, vid.quizQuestions || mod.quizQuestions || []);
          legacyIdToActivityId[String(vid._id)] = String(act._id);
          createdActivities.push(act);
        } else {
          const isDoc = vType === 'document' || Boolean(vid.documentUrl || vid.documentContent || mod.documentUrl || mod.documentContent);
          const act = await Activity.create({
            courseId: cId,
            type: 'LESSON',
            lessonFormat: isDoc ? (vid.documentUrl || mod.documentUrl ? 'pdf' : 'notes') : 'video',
            title: vid.title || mod.title || 'Course Lesson',
            description: vid.description || mod.description || '',
            displayOrder: orderCounter++,
            duration: vid.duration || mod.duration || '10 min',
            durationSeconds: Number(vid.durationSeconds) || 600,
            points: 25,
            videoType: vid.videoType || 'youtube',
            videoUrl: vid.videoUrl || vid.videoStoragePath || '',
            documentUrl: vid.documentUrl || mod.documentUrl || '',
            documentContent: vid.documentContent || mod.documentContent || '',
            isRequired: mod.isRequired !== false,
            isFreePreview: Boolean(vid.isFreePreview || vid.freePreview || mod.isFreePreview),
            published: vid.published !== false && mod.published !== false,
            legacyRefId: String(vid._id),
          });
          legacyIdToActivityId[String(vid._id)] = String(act._id);
          createdActivities.push(act);
        }
      }
    } else if (modType === 'quiz' || (Array.isArray(mod.quizQuestions) && mod.quizQuestions.length > 0)) {
      hasCheck = true;
      const act = await Activity.create({
        courseId: cId,
        type: 'CHECK',
        title: mod.title || 'Knowledge Check',
        description: mod.description || 'Complete this required quiz to verify understanding.',
        displayOrder: orderCounter++,
        duration: mod.duration || '10 min',
        durationSeconds: 600,
        points: 50,
        passPercentage: 70,
        isRequired: true,
        isFreePreview: Boolean(mod.isFreePreview),
        published: mod.published !== false,
        legacyRefId: modId,
      });
      await ensureCheckQuizForActivity(course, act, mod.quizQuestions || []);
      legacyIdToActivityId[modId] = String(act._id);
      createdActivities.push(act);
    } else {
      // Check legacy Lesson records under this module
      const modLessons = allLessons
        .filter((l) => String(l.module || '') === modId)
        .sort((a, b) => (a.order || 0) - (b.order || 0));

      if (modLessons.length > 0) {
        for (const les of modLessons) {
          const lType = String(les.type || 'video').toLowerCase();
          if (lType === 'quiz') {
            hasCheck = true;
            const act = await Activity.create({
              courseId: cId,
              type: 'CHECK',
              title: les.title || 'Knowledge Check',
              description: les.description || '',
              displayOrder: orderCounter++,
              duration: les.duration || '10 min',
              durationSeconds: Number(les.durationSeconds) || 600,
              points: 50,
              passPercentage: 70,
              isRequired: true,
              isFreePreview: Boolean(les.isPreview),
              published: true,
              legacyRefId: String(les._id),
            });
            await ensureCheckQuizForActivity(course, act, []);
            legacyIdToActivityId[String(les._id)] = String(act._id);
            createdActivities.push(act);
          } else {
            const isDoc = lType === 'text' || lType === 'document' || lType === 'pdf' || Boolean(les.attachmentUrl);
            const act = await Activity.create({
              courseId: cId,
              type: 'LESSON',
              lessonFormat: isDoc ? (les.attachmentUrl ? 'pdf' : 'notes') : 'video',
              title: les.title || 'Lesson',
              description: les.description || '',
              displayOrder: orderCounter++,
              duration: les.duration || '10 min',
              durationSeconds: Number(les.durationSeconds) || 600,
              points: 25,
              videoType: les.youtubeUrl || (les.videoUrl || '').includes('youtu') ? 'youtube' : 'upload',
              videoUrl: les.youtubeUrl || les.videoUrl || '',
              documentUrl: les.attachmentUrl || '',
              documentContent: les.content || '',
              isRequired: true,
              isFreePreview: Boolean(les.isPreview),
              published: true,
              legacyRefId: String(les._id),
            });
            legacyIdToActivityId[String(les._id)] = String(act._id);
            createdActivities.push(act);
          }
        }
      } else {
        const isDoc = modType === 'document' || Boolean(mod.documentUrl || mod.documentContent);
        const act = await Activity.create({
          courseId: cId,
          type: 'LESSON',
          lessonFormat: isDoc ? (mod.documentUrl ? 'pdf' : 'notes') : 'video',
          title: mod.title || 'Lesson',
          description: mod.description || '',
          displayOrder: orderCounter++,
          duration: mod.duration || '10 min',
          durationSeconds: 600,
          points: 25,
          videoType: mod.videoType || 'youtube',
          videoUrl: mod.videoUrl || '',
          documentUrl: mod.documentUrl || '',
          documentContent: mod.documentContent || '',
          isRequired: mod.isRequired !== false,
          isFreePreview: Boolean(mod.isFreePreview),
          published: mod.published !== false,
          legacyRefId: modId,
        });
        legacyIdToActivityId[modId] = String(act._id);
        createdActivities.push(act);
      }
    }
  }

  // If course had no activities at all, ensure at least 1 LESSON activity exists if course has previewVideo
  if (createdActivities.length === 0) {
    const firstLesson = await Activity.create({
      courseId: cId,
      type: 'LESSON',
      lessonFormat: course.previewVideo ? 'video' : 'notes',
      title: `${course.title} Overview & Foundations`,
      description: course.description || `Core foundations and practical walkthrough for ${course.title}.`,
      displayOrder: orderCounter++,
      duration: '15 min',
      durationSeconds: 900,
      points: 25,
      videoType: course.previewVideo && course.previewVideo.includes('youtu') ? 'youtube' : 'upload',
      videoUrl: course.previewVideo || '',
      documentContent: `# ${course.title}\n\n${course.description || 'Welcome to this course. Complete the lesson and knowledge check to earn your course badge.'}`,
      isRequired: true,
      isFreePreview: true,
      published: true,
    });
    createdActivities.push(firstLesson);
  }

  // Ensure standard 4-activity workflow includes CHECK, COMPLETION, and SURVEY
  if (!hasCheck) {
    const checkAct = await Activity.create({
      courseId: cId,
      type: 'CHECK',
      title: `${course.title} Knowledge Check`,
      description: 'Required assessment quiz. Pass with at least 70% to unlock your completion badge.',
      displayOrder: orderCounter++,
      duration: '10 min',
      durationSeconds: 600,
      points: 50,
      passPercentage: 70,
      isRequired: true,
      isFreePreview: false,
      published: true,
    });
    await ensureCheckQuizForActivity(course, checkAct, []);
    createdActivities.push(checkAct);
  }

  if (!hasCompletion) {
    const compAct = await Activity.create({
      courseId: cId,
      type: 'COMPLETION',
      title: `Claim Your ${course.title} Badge`,
      description: 'Complete all required lessons and pass the Check quiz to unlock and claim your verified badge & certificate.',
      displayOrder: orderCounter++,
      duration: '2 min',
      durationSeconds: 120,
      points: 100,
      badgeTitle: `${course.title} Completion Badge`,
      badgeDescription: `Awarded for completing all required activities and assessments in ${course.title}.`,
      isRequired: false,
      isFreePreview: false,
      published: true,
    });
    createdActivities.push(compAct);
  }

  if (!hasSurvey) {
    const surveyAct = await Activity.create({
      courseId: cId,
      type: 'SURVEY',
      title: 'Course Feedback Survey',
      description: 'Share quick feedback on your learning experience to help improve this course.',
      displayOrder: orderCounter++,
      duration: '3 min',
      durationSeconds: 180,
      points: 15,
      isRequired: false,
      isFreePreview: false,
      published: true,
      surveyQuestions: [
        { id: 'q_rating', type: 'rating', prompt: 'How would you rate this course overall?' },
        { id: 'q_clarity', type: 'choice', prompt: 'How clear and practical were the lessons?', options: ['Very clear', 'Clear', 'Somewhat clear', 'Needs improvement'] },
        { id: 'q_comment', type: 'text', prompt: 'What did you find most valuable or what should we improve?' },
      ],
    });
    createdActivities.push(surveyAct);
  }

  // Migrate any historical LessonProgress records to ActivityProgress
  try {
    const lpSnap = await getDocs(collection(db, 'lessonProgress'));
    const lpRows = parseRawSnapshot(lpSnap).filter((lp) => validKeys.has(String(lp.course || '')));
    for (const lp of lpRows) {
      const userId = String(lp.user || lp.student || '');
      const legacyTarget = String(lp.lesson || lp.video || '');
      const mappedActId = legacyIdToActivityId[legacyTarget];
      if (!userId || !mappedActId) continue;

      const exists = await ActivityProgress.findOne({ userId, activityId: mappedActId });
      if (!exists) {
        await ActivityProgress.create({
          userId,
          courseId: cId,
          activityId: mappedActId,
          activityType: 'LESSON',
          status: lp.completed ? 'COMPLETED' : 'IN_PROGRESS',
          watchedSeconds: Number(lp.watchedDuration || lp.lastWatchedPositionSeconds || 0),
          lastPositionSeconds: Number(lp.lastWatchedPositionSeconds || lp.watchedDuration || 0),
          completed: Boolean(lp.completed),
          completedAt: lp.completed ? lp.completedAt || new Date().toISOString() : null,
          pointsEarned: lp.completed ? 25 : 0,
        });
      }
    }
  } catch {
    // Non-fatal migration fallback
  }

  await syncCourseMetrics(cId);
  migratedCourseCache.add(cId);
  return createdActivities;
}

/**
 * Ensure a Learning Path (Career) has at least one linked Course in courses[] / assignedCourses[]
 * and that each linked Course has migrated Activities.
 */
async function ensurePathMigrated(career) {
  if (!career) return [];
  const careerId = String(career._id || career.id);
  const careerSlug = String(career.slug || '');

  // Normalize references from career.assignedCourses or career.courses
  const linkedRefs = [];
  const rawList = [
    ...(Array.isArray(career.courses) ? career.courses : []),
    ...(Array.isArray(career.assignedCourses) ? career.assignedCourses : []),
  ];

  const seenCourseIds = new Set();
  for (const item of rawList) {
    if (!item) continue;
    const refId = item && typeof item === 'object' ? String(item.courseId || item.id || item._id || '') : String(item || '');
    if (refId && !seenCourseIds.has(refId)) {
      const found = await findCourseDoc(refId);
      if (found) {
        const canonicalId = String(found._id || found.id);
        if (!seenCourseIds.has(canonicalId)) {
          seenCourseIds.add(canonicalId);
          linkedRefs.push(found);
        }
      }
    }
  }

  // Also check if a Course already exists with careerSlug or matching slug
  if (linkedRefs.length === 0 && careerSlug) {
    const matchingCourse = await findCourseDoc(careerSlug);
    if (matchingCourse) {
      const canonicalId = String(matchingCourse._id || matchingCourse.id);
      if (!seenCourseIds.has(canonicalId)) {
        seenCourseIds.add(canonicalId);
        linkedRefs.push(matchingCourse);
      }
    }
  }

  // Also discover courses created directly with this learning path
  try {
    const directCourses = await Course.find({
      $or: [
        { learningPathId: careerId },
        ...(careerSlug ? [{ learningPathId: careerSlug }] : []),
      ],
    });
    for (const dc of directCourses) {
      const canonicalId = String(dc._id || dc.id);
      if (!seenCourseIds.has(canonicalId)) {
        seenCourseIds.add(canonicalId);
        linkedRefs.push(dc);
      }
    }
  } catch {}

  // If still no linked courses, create a primary Course for this Learning Path and migrate legacy phases/modules/videos into it
  if (linkedRefs.length === 0) {
    try {
      const newCourse = await Course.create({
        title: career.title || 'Career Course',
        slug: careerSlug || `course-${careerId}`,
        description:
          career.description ||
          `Comprehensive hands-on course for ${career.title || 'this career path'}, covering core foundations, verified knowledge checks, and completion credentials.`,
        shortDescription: career.shortDescription || (career.description ? String(career.description).slice(0, 150) : ''),
        categoryName: career.category || 'Technology',
        category: career.category || 'Technology',
        level: career.level || 'Intermediate',
        duration: career.duration || '4 Weeks',
        thumbnail: career.imageUrl || career.thumbnail || '',
        instructorName: career.managedBy || 'INGAGE EDUTECH Faculty',
        price: Number(career.price || 0),
        discountPrice: Number(career.discountPrice || career.offerPrice || career.price || 0),
        isFree: Number(career.price || 0) === 0,
        published: career.published !== false,
        status: career.published === false ? 'DRAFT' : 'PUBLISHED',
        learningPathId: careerId,
      });
      linkedRefs.push(newCourse);
    } catch (createErr) {
      console.warn('Non-fatal: could not auto-create primary course for path:', createErr.message);
    }
  }

  // Persist normalized course IDs on career if not yet stored
  const normalizedIds = linkedRefs.filter(Boolean).map((c) => String(c._id || c.id));
  const currentCourseArr = Array.isArray(career.courses)
    ? career.courses.map((c) => String(c && typeof c === 'object' ? c.courseId || c.id || c._id : c || ''))
    : [];
  const needsUpdate = normalizedIds.some((id) => !currentCourseArr.includes(id));

  if (needsUpdate || !career.managedBy) {
    career.courses = normalizedIds;
    career.assignedCourses = linkedRefs.filter(Boolean).map((c, idx) => ({
      id: String(c._id || c.id),
      courseId: String(c._id || c.id),
      slug: c.slug,
      title: c.title,
      category: c.categoryName || c.category || career.category || 'Technology',
      level: c.level || career.level || 'Intermediate',
      duration: c.duration || '4 Weeks',
      price: Number(c.price || 0),
      sequenceOrder: idx + 1,
      included: true,
      requiredForCompletion: true,
    }));
    career.assignedCoursesCount = linkedRefs.length;
    if (!career.managedBy) {
      career.managedBy = 'INGAGE EDUTECH';
    }
    try {
      await career.save();
    } catch (saveErr) {
      console.warn('Non-fatal: could not persist career updates:', saveErr.message);
    }
  }

  for (const c of linkedRefs) {
    if (c) {
      try {
        await ensureCourseMigrated(c, [careerId, careerSlug]);
      } catch (migErr) {
        console.warn(`Non-fatal: could not migrate activities for course ${c.slug || c._id}:`, migErr.message);
      }
    }
  }

  return linkedRefs.filter(Boolean);
}

module.exports = {
  findCourseDoc,
  findCareerDoc,
  ensureCheckQuizForActivity,
  syncCourseMetrics,
  ensureCourseMigrated,
  ensurePathMigrated,
};
