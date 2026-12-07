const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { db, setDoc, doc } = require('../config/firebase');
const User = require('../models/User');
const Course = require('../models/Course');
const InspectionTask = require('../models/InspectionTask');
const InspectionReport = require('../models/InspectionReport');
const ActivityLog = require('../models/ActivityLog');

async function seed() {
  console.log('=== SEEDING ADMIN & INSPECTOR ACCOUNTS & MAPPINGS ===');

  // 1. Provision Admin Account
  const adminEmail = 'admin@ingageedutech.com';
  let adminUser = await User.findOne({ email: adminEmail });
  const adminSalt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', adminSalt);

  if (!adminUser) {
    adminUser = await User.create({
      username: 'admin',
      usernameAliases: ['admin', 'sri harsha', 'sriharsha'],
      name: 'Sri Harsha',
      email: adminEmail,
      password: adminHash,
      role: 'admin',
      isActive: true,
      isSuspended: false,
      mustChangePassword: true,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SriHarsha',
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    });
    console.log(`[Created] Admin Account: Sri Harsha (${adminEmail}) [ID: ${adminUser._id}]`);
  } else {
    adminUser.username = 'admin';
    adminUser.usernameAliases = ['admin', 'sri harsha', 'sriharsha'];
    adminUser.name = 'Sri Harsha';
    adminUser.password = adminHash;
    adminUser.role = 'admin';
    adminUser.isActive = true;
    adminUser.isSuspended = false;
    adminUser.mustChangePassword = true;
    await adminUser.save();
    console.log(`[Updated] Admin Account: Sri Harsha (${adminEmail}) [ID: ${adminUser._id}]`);
  }

  // 2. Provision Inspector Account
  const inspectorEmail = 'inspector@ingageedutech.com';
  let inspectorUser = await User.findOne({ email: inspectorEmail });
  const inspectorSalt = await bcrypt.genSalt(10);
  const inspectorHash = await bcrypt.hash('lead123', inspectorSalt);

  if (!inspectorUser) {
    inspectorUser = await User.create({
      username: 'babu',
      usernameAliases: ['babu', 'manager'],
      name: 'Babu',
      email: inspectorEmail,
      password: inspectorHash,
      role: 'inspector',
      isActive: true,
      isSuspended: false,
      mustChangePassword: true,
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=BabuInspector',
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    });
    console.log(`[Created] Inspector Account: Babu (${inspectorEmail}) [ID: ${inspectorUser._id}]`);
  } else {
    inspectorUser.username = 'babu';
    inspectorUser.usernameAliases = ['babu', 'manager'];
    inspectorUser.name = 'Babu';
    inspectorUser.password = inspectorHash;
    inspectorUser.role = 'inspector';
    inspectorUser.isActive = true;
    inspectorUser.isSuspended = false;
    inspectorUser.mustChangePassword = true;
    await inspectorUser.save();
    console.log(`[Updated] Inspector Account: Babu (${inspectorEmail}) [ID: ${inspectorUser._id}]`);
  }

  // 3. Populate usernameMappings in Firestore
  const mappings = [
    { username: 'admin', uid: adminUser._id, email: adminEmail, role: 'admin' },
    { username: 'sri harsha', uid: adminUser._id, email: adminEmail, role: 'admin' },
    { username: 'sriharsha', uid: adminUser._id, email: adminEmail, role: 'admin' },
    { username: 'babu', uid: inspectorUser._id, email: inspectorEmail, role: 'inspector' },
    { username: 'manager', uid: inspectorUser._id, email: inspectorEmail, role: 'inspector' },
  ];

  for (const m of mappings) {
    const docRef = doc(db, 'usernameMappings', m.username);
    await setDoc(docRef, {
      normalizedUsername: m.username,
      uid: String(m.uid),
      email: m.email,
      role: m.role,
      updatedAt: new Date().toISOString(),
    });
    console.log(`[Mapped] Username "${m.username}" -> ${m.email} (${m.role})`);
  }

  // 4. Seed initial realistic Inspection Tasks & Reports
  const sampleCourse = await Course.findOne();
  const sampleCourseId = sampleCourse ? sampleCourse._id : 'course_sample_cloud';
  const sampleCourseTitle = sampleCourse ? sampleCourse.title : 'AWS Cloud Architecture';
  const sampleInstructorName = (sampleCourse && sampleCourse.instructorName) || 'Prof. Rajesh Kumar';

  // Seed Inspection Task
  const existingTask = await InspectionTask.findOne({ assignedInspectorId: inspectorUser._id });
  if (!existingTask) {
    await InspectionTask.create({
      title: 'Comprehensive Curriculum & Video Audit',
      description: `Review video playback, syllabus alignment, and pedagogical standard for "${sampleCourseTitle}".`,
      assignedInspectorId: inspectorUser._id,
      assignedInspectorName: inspectorUser.name,
      assignedCourseId: sampleCourseId,
      assignedCourseTitle: sampleCourseTitle,
      assignedInstructorName: sampleInstructorName,
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      priority: 'High',
      status: 'In Progress',
      createdBy: adminUser._id,
      createdAt: new Date().toISOString(),
    });
    console.log('[Seeded] Initial Inspection Task for Babu');
  }

  // Seed Inspection Reports
  const existingReport = await InspectionReport.findOne({ inspectorId: inspectorUser._id });
  if (!existingReport) {
    await InspectionReport.create({
      reportTitle: 'Audio/Video Clarity & Module Checklist: Module 2',
      reportCategory: 'Course Quality',
      courseId: sampleCourseId,
      courseTitle: sampleCourseTitle,
      instructorName: sampleInstructorName,
      inspectorId: inspectorUser._id,
      inspectorName: inspectorUser.name,
      description: 'Module 2 lesson 3 video presentation is comprehensive; audio normalization needed on mic track.',
      checklistResults: [
        { item: 'Course title is appropriate', status: 'Pass', comment: 'Matches syllabus outline' },
        { item: 'Course description is clear', status: 'Pass', comment: 'Prerequisites well articulated' },
        { item: 'Course thumbnail is available', status: 'Pass', comment: 'High resolution 16:9 format' },
        { item: 'Course modules are properly organized', status: 'Pass', comment: 'Logical progression' },
        { item: 'Lessons contain appropriate content', status: 'Pass', comment: 'Directly follows curriculum' },
        { item: 'Video lessons are accessible', status: 'Needs Improvement', comment: 'Audio volume low on lesson 3' },
        { item: 'PDF materials are accessible', status: 'Pass', comment: 'Download links functional' },
        { item: 'Learning objectives are clear', status: 'Pass', comment: 'Bullet points at start of video' },
        { item: 'Course content is relevant', status: 'Pass', comment: 'Industry standard 2026 tooling' },
        { item: 'Course structure is complete', status: 'Pass', comment: 'Quizzes included after section' },
      ],
      priority: 'Medium',
      status: 'Action Required',
      adminResponse: 'Instructor contacted to normalize audio master track.',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await InspectionReport.create({
      reportTitle: 'Pending Assignment Evaluations SLA Alert',
      reportCategory: 'Pending Assignment Evaluations',
      courseId: sampleCourseId,
      courseTitle: sampleCourseTitle,
      instructorName: sampleInstructorName,
      inspectorId: inspectorUser._id,
      inspectorName: inspectorUser.name,
      description: '18 student capstone submissions are pending instructor review for over 7 business days.',
      checklistResults: [],
      priority: 'High',
      status: 'Under Review',
      adminResponse: 'Teaching assistant assigned to expedite backlog.',
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await InspectionReport.create({
      reportTitle: 'Lab Exercise Repository & PDF Verification',
      reportCategory: 'Missing Learning Materials',
      courseId: sampleCourseId,
      courseTitle: sampleCourseTitle,
      instructorName: sampleInstructorName,
      inspectorId: inspectorUser._id,
      inspectorName: inspectorUser.name,
      description: 'GitHub starter repository link and accompanying PDF notes have been verified and confirmed functional.',
      checklistResults: [],
      priority: 'Low',
      status: 'Resolved',
      adminResponse: 'Issue resolved and closed.',
      createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    });
    console.log('[Seeded] Initial Inspection Reports for Dashboard Analytics');
  }

  // 5. Seed Initial Activity Log
  await ActivityLog.create({
    userId: adminUser._id,
    userName: adminUser.name,
    userRole: 'admin',
    action: 'INITIAL_PROVISIONING',
    targetType: 'SYSTEM',
    targetId: 'rbac_system',
    details: 'Provisioned initial Admin (Sri Harsha) and Inspector (Babu) accounts.',
    timestamp: new Date().toISOString(),
  });

  console.log('=== SEEDING COMPLETED SUCCESSFULLY ===');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});

