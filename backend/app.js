const express = require('express');
const cors = require('cors');
const path = require('path');
const errorHandler = require('./middleware/errorHandler');

// Route files
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const quizRoutes = require('./routes/quizRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const instructorRoutes = require('./routes/instructorRoutes');
const programRoutes = require('./routes/programRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const discussionRoutes = require('./routes/discussionRoutes');
const careerRoutes = require('./routes/careerRoutes');
const credentialRoutes = require('./routes/credentialRoutes');
const exploreRoutes = require('./routes/exploreRoutes');
const projectRoutes = require('./routes/projectRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const profileRoutes = require('./routes/profileRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const inspectionRoutes = require('./routes/inspectionRoutes');
const learningWorkflowRoutes = require('./routes/learningWorkflowRoutes');
const courseJobRoutes = require('./routes/courseJobRoutes');
const aiRoutes = require('./routes/aiRoutes');
const videoRoutes = require('./routes/videoRoutes');
const contactRoutes = require('./routes/contactRoutes');

// Controllers needed for alias routes
const { getLessonQuiz, submitQuizAnswer } = require('./controllers/quizController');
const { getMe, updateProfile, uploadAvatar, removeProfileImage } = require('./controllers/authController');
const { getCourseEnrollmentStatus, getCareerHeroSection, updateCareerHeroSection } = require('./controllers/careerController');
const { getMyCredentials } = require('./controllers/credentialController');
const { getSocialProof, getMissionSection, getDomainFlowConfig } = require('./controllers/adminController');
const { protect, optionalAuth } = require('./middleware/auth');
const upload = require('./middleware/upload');

const app = express();

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS configuration
const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000'
)
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

if (process.env.CLIENT_URL) {
  const cleanClientUrl = process.env.CLIENT_URL.trim().replace(/\/+$/, '');
  if (cleanClientUrl && !allowedOrigins.includes(cleanClientUrl)) {
    allowedOrigins.push(cleanClientUrl);
  }
}

const isOriginAllowed = (origin) => {
  if (!origin) return true; // Mobile apps, curl, Postman, server-to-server
  if (process.env.NODE_ENV !== 'production') return true;
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(cleanOrigin) || allowedOrigins.includes('*')) return true;

  // Support wildcard entries in ALLOWED_ORIGINS (e.g. https://*.vercel.app)
  for (const allowed of allowedOrigins) {
    if (allowed.includes('*')) {
      const escaped = allowed.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      if (new RegExp(`^${escaped}$`, 'i').test(cleanOrigin)) return true;
    }
  }

  // Allow all Vercel preview & production deployments for this project
  if (
    /^https:\/\/ingage-lms[a-z0-9-]*\.vercel\.app$/i.test(cleanOrigin) ||
    /^https:\/\/[a-z0-9-]+-abineshganesh01-7665s-projects\.vercel\.app$/i.test(cleanOrigin)
  ) {
    return true;
  }

  return false;
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Blocked by CORS policy'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'request-id', 'x-rtb-fingerprint-id'],
  exposedHeaders: ['request-id', 'x-rtb-fingerprint-id'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Security & Cross-Origin-Opener-Policy for Firebase Auth popups
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Serve static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));

// Root health endpoint (prevents 404 when opening the backend base URL directly)
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'INGAGE EDUTECH Full-Stack LMS API',
    health: '/api/health',
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'INGAGE EDUTECH Full-Stack LMS API',
    database: 'Firebase Firestore (ingage-lms)',
    storage: 'Firebase Storage (ingage-lms.firebasestorage.app)',
  });
});

// Public social proof endpoint for landing page
app.get('/api/social-proof', getSocialProof);

// Public mission section endpoint for landing page
app.get('/api/mission', getMissionSection);
app.get('/api/mission-section', getMissionSection);

// Public guided Domain -> Stage -> Department -> Course -> Details/Payment flow config
app.get('/api/domain-flow', getDomainFlowConfig);

// Career paths hero section endpoints
app.get('/api/careers/hero', getCareerHeroSection);
app.put('/api/careers/hero', optionalAuth, updateCareerHeroSection);
app.get('/api/career/hero', getCareerHeroSection);
app.put('/api/career/hero', optionalAuth, updateCareerHeroSection);
app.get('/api/admin/careers/hero', optionalAuth, getCareerHeroSection);
app.put('/api/admin/careers/hero', optionalAuth, updateCareerHeroSection);

// User aliases for frontend compatibility
app.get('/api/users/me', protect, getMe);
app.put('/api/users/me', protect, updateProfile);
app.post('/api/users/profile/image', protect, upload.single('image'), uploadAvatar);
app.delete('/api/users/profile/image', protect, removeProfileImage);

// Direct aliases
app.get('/api/courses/:courseId/lessons/:lessonId/quiz', protect, getLessonQuiz);
app.post('/api/courses/:courseId/lessons/:lessonId/quiz/submit', protect, submitQuizAnswer);
app.get('/api/courses/:courseId/enrollment-status', getCourseEnrollmentStatus);
app.get('/api/my/credentials', protect, getMyCredentials);

// Mount API routers
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/my-learning', enrollmentRoutes); // alias
app.use('/api/learning', enrollmentRoutes); // alias for /api/learning/my-enrollments
app.use('/api/assignments', assignmentRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/payment', paymentRoutes); // alias
app.use('/api/orders', paymentRoutes); // alias for /orders/career/create
app.use('/api/discounts', paymentRoutes); // alias for /discounts/validate
app.use('/api/admin', adminRoutes);
app.use('/api/instructor', instructorRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/inspection', inspectionRoutes); // alias

// Career, Credentials, Explore, Projects, Opportunities, Profile routers
app.use('/api/career', careerRoutes);
app.use('/api/careers', careerRoutes);
app.use('/api/credential-courses', credentialRoutes);
app.use('/api/explore', exploreRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/profile', profileRoutes);

// Cloudinary media & document uploads (videos, pdfs, zips, images)
app.use('/api/upload', uploadRoutes);
app.use('/api/admin/media/upload', uploadRoutes);

// AI Assistant & Learning Copilot (openai/gpt-oss-120b)
app.use('/api/ai', aiRoutes);

// Video transcript & WebVTT caption endpoints
app.use('/api/videos', videoRoutes);

// Contact & Enquiry form submissions
app.use('/api/contact', contactRoutes);

// Unified Learning Workflow (Learning Path -> Course -> Activities)
app.use('/api', learningWorkflowRoutes);

// Course-Specific Job Eligibility System
app.use('/api', courseJobRoutes);

// Catch-all 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route ${req.originalUrl} not found`,
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
