const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { connectFirebase } = require('../config/firebase');
const {
  User,
  Category,
  Course,
  Module,
  Lesson,
  Quiz,
  QuizQuestion,
  Assignment,
  Coupon,
  Program,
} = require('../models');
const Career = require('../models/Career');
const CredentialCourse = require('../models/CredentialCourse');
const Project = require('../models/Project');
const Opportunity = require('../models/Opportunity');

const seedData = async () => {
  try {
    console.log('Connecting to Firebase Firestore for seeding...');
    await connectFirebase();
    console.log('Seeding database with realistic INGAGE EDUTECH records directly into Firebase Firestore...');

    // 1. Seed Categories
    const categoriesData = [
      { name: 'Full Stack Development', slug: 'full-stack-development', icon: 'Code', description: 'Modern web development with MERN, Next.js, and APIs' },
      { name: 'Java Programming', slug: 'java-programming', icon: 'Coffee', description: 'Core Java, Spring Boot, and Enterprise Microservices' },
      { name: 'Python Programming', slug: 'python-programming', icon: 'Terminal', description: 'Python for scripting, backend, automation, and data' },
      { name: 'Artificial Intelligence', slug: 'artificial-intelligence', icon: 'Brain', description: 'Generative AI, Large Language Models, and Deep Learning' },
      { name: 'Machine Learning', slug: 'machine-learning', icon: 'Cpu', description: 'Algorithms, predictive modeling, and data science pipelines' },
      { name: 'Data Science', slug: 'data-science', icon: 'BarChart', description: 'Data analysis, visualization, SQL, and PowerBI' },
      { name: 'Cloud Computing', slug: 'cloud-computing', icon: 'Cloud', description: 'AWS, Google Cloud, Azure, and DevOps orchestration' },
      { name: 'Cybersecurity', slug: 'cybersecurity', icon: 'Shield', description: 'Network defense, ethical hacking, SOC, and compliance' },
      { name: 'UI/UX Design', slug: 'ui-ux-design', icon: 'Layout', description: 'Design systems, Figma wireframing, and user research' },
      { name: 'Business and Soft Skills', slug: 'business-soft-skills', icon: 'Briefcase', description: 'Executive communication, leadership, and placement prep' },
    ];

    for (const cat of categoriesData) {
      let existing = await Category.findOne({ slug: cat.slug });
      if (!existing) {
        await Category.create(cat);
      }
    }
    console.log('Categories initialized.');

    // 2. Seed Users
    const users = [
      {
        name: 'Abinesh Admin',
        email: 'admin@ingageedutech.com',
        password: 'adminpassword123',
        role: 'admin',
        headline: 'Lead Platform Director at INGAGE EDUTECH',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        isActive: true,
        xp: 1500,
        currentStreak: 14,
        longestStreak: 21,
      },
      {
        name: 'Dr. Samuel Math',
        email: 'instructor@ingageedutech.com',
        password: 'instructorpassword123',
        role: 'instructor',
        instructorStatus: 'approved',
        headline: 'Senior Full Stack & AI Architect | 12+ Years Industry Experience',
        bio: 'Passionate computer scientist and technical educator specialized in cloud-native applications and scalable architectures.',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        isActive: true,
        xp: 850,
        currentStreak: 8,
        longestStreak: 15,
      },
      {
        name: 'Alex Student',
        email: 'student@ingageedutech.com',
        password: 'studentpassword123',
        role: 'student',
        headline: 'Aspiring Cloud & Full Stack Engineer',
        xp: 320,
        currentStreak: 5,
        longestStreak: 12,
        learningHours: 18,
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80',
        isActive: true,
      },
    ];

    const savedUsers = {};
    for (const u of users) {
      let existingUser = await User.findOne({ email: u.email });
      if (!existingUser) {
        existingUser = await User.create(u);
      }
      savedUsers[u.role] = existingUser;
    }
    console.log('Users initialized (Admin, Instructor, Student).');

    const instructor = savedUsers['instructor'];

    // 3. Seed Courses
    const coursesData = [
      {
        title: 'Full Stack JavaScript Mastery: React, Node.js & Cloud Architecture',
        slug: 'full-stack-javascript-mastery',
        description: 'Comprehensive, industry-ready full-stack software development curriculum covering React 18/19, TypeScript, Express, MongoDB Atlas, Docker containers, and CI/CD pipelines.',
        shortDescription: 'Master modern frontend and backend development with hands-on projects, real-world APIs, and deployment.',
        instructor: instructor._id,
        instructorName: instructor.name,
        categoryName: 'Full Stack Development',
        level: 'All Levels',
        price: 999,
        discountPrice: 799,
        isFree: false,
        thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&auto=format&fit=crop&q=60',
        duration: '40 Hours',
        totalDurationMinutes: 2400,
        totalLessons: 12,
        totalEnrolled: 1240,
        rating: 4.9,
        reviewCount: 154,
        isFeatured: true,
        published: true,
        learningOutcomes: [
          'Build scalable web applications with React and Node.js',
          'Deploy full-stack applications with MongoDB Atlas and Docker',
          'Implement secure JWT authentication and role-based access control',
          'Design RESTful APIs following industry best practices',
        ],
        prerequisites: ['Basic understanding of HTML, CSS, and JavaScript fundamentals'],
        tags: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'Express', 'Full Stack'],
      },
      {
        title: 'Generative AI & LLM Application Development with LangChain & Gemini',
        slug: 'generative-ai-llm-application-development',
        description: 'Learn how to build next-generation enterprise AI agents, RAG (Retrieval Augmented Generation) pipelines, vector database search, and multimodal applications using Google Gemini API and LangChain.',
        shortDescription: 'Build production-ready LLM agents, RAG search systems, and multimodal applications with Gemini API.',
        instructor: instructor._id,
        instructorName: instructor.name,
        categoryName: 'Artificial Intelligence',
        level: 'Intermediate',
        price: 1499,
        discountPrice: 1199,
        isFree: false,
        thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=60',
        duration: '25 Hours',
        totalDurationMinutes: 1500,
        totalLessons: 8,
        totalEnrolled: 850,
        rating: 4.9,
        reviewCount: 98,
        isFeatured: true,
        published: true,
        learningOutcomes: [
          'Design and deploy RAG systems with vector embeddings',
          'Build autonomous AI agents with tools and function calling',
          'Integrate Google Gemini API for multimodal reasoning',
        ],
        prerequisites: ['Python basics and basic understanding of APIs'],
        tags: ['AI', 'LLM', 'Gemini API', 'LangChain', 'Python'],
      },
      {
        title: 'AWS Certified Solutions Architect & Cloud Engineering Bootcamp',
        slug: 'aws-certified-solutions-architect',
        description: 'Complete hands-on preparation for AWS Solutions Architect certification. Covers VPC, EC2, ECS, Lambda serverless, IAM, S3, RDS, CloudFront, and high-availability architecture design.',
        shortDescription: 'Comprehensive hands-on training for AWS architecture, cloud infrastructure, and certification.',
        instructor: instructor._id,
        instructorName: instructor.name,
        categoryName: 'Cloud Computing',
        level: 'Intermediate',
        price: 1299,
        discountPrice: 999,
        isFree: false,
        thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60',
        duration: '35 Hours',
        totalDurationMinutes: 2100,
        totalLessons: 10,
        totalEnrolled: 760,
        rating: 4.8,
        reviewCount: 112,
        isFeatured: true,
        published: true,
        learningOutcomes: [
          'Architect resilient and cost-effective cloud systems on AWS',
          'Configure secure VPC networks, subnets, and routing tables',
          'Deploy serverless microservices with AWS Lambda and API Gateway',
        ],
        prerequisites: ['Basic understanding of operating systems and networking'],
        tags: ['AWS', 'Cloud', 'DevOps', 'Solutions Architect', 'Serverless'],
      },
      {
        title: 'Python for Data Science, Analytics & Machine Learning Fundamentals',
        slug: 'python-data-science-machine-learning',
        description: 'Step-by-step practical masterclass in Pandas, NumPy, Matplotlib, Seaborn, Scikit-learn, exploratory data analysis, and predictive statistical modeling.',
        shortDescription: 'Master data analysis, statistical modeling, and machine learning with hands-on real-world datasets.',
        instructor: instructor._id,
        instructorName: instructor.name,
        categoryName: 'Data Science',
        level: 'Beginner',
        price: 0,
        discountPrice: 0,
        isFree: true,
        thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
        duration: '15 Hours',
        totalDurationMinutes: 900,
        totalLessons: 6,
        totalEnrolled: 1520,
        rating: 4.7,
        reviewCount: 210,
        isFeatured: false,
        published: true,
        learningOutcomes: [
          'Clean, process, and analyze complex datasets with Pandas and NumPy',
          'Create interactive visual charts and statistical dashboards',
          'Train regression and classification models with Scikit-learn',
        ],
        prerequisites: ['No prior programming experience required'],
        tags: ['Python', 'Data Science', 'Pandas', 'Machine Learning', 'Free'],
      },
    ];

    for (const c of coursesData) {
      let course = await Course.findOne({ slug: c.slug });
      if (!course) {
        course = await Course.create(c);
      }

      let mod1 = await Module.findOne({ course: course._id, order: 1 });
      if (!mod1) {
        mod1 = await Module.create({
          course: course._id,
          title: 'Module 1: Orientation & Architecture Fundamentals',
          description: 'Introduction to foundational core concepts and workflow setup.',
          order: 1,
          lessonCount: 2,
        });
      }

      let mod2 = await Module.findOne({ course: course._id, order: 2 });
      if (!mod2) {
        mod2 = await Module.create({
          course: course._id,
          title: 'Module 2: Core Engineering & Practical Implementation',
          description: 'Deep dive into engineering principles, coding practices, and hands-on exercises.',
          order: 2,
          lessonCount: 2,
        });
      }

      let l1 = await Lesson.findOne({ course: course._id, module: mod1._id, order: 1 });
      if (!l1) {
        l1 = await Lesson.create({
          course: course._id,
          module: mod1._id,
          title: 'Course Introduction & Industry Roadmap',
          description: 'Welcome to INGAGE EDUTECH. Learn how to structure your learning journey and maximize your hands-on mastery.',
          type: 'youtube',
          youtubeUrl: 'https://www.youtube.com/watch?v=Ke90Tje7VS0',
          duration: '12:30',
          durationSeconds: 750,
          order: 1,
          isPreview: true,
        });
      }

      let l2 = await Lesson.findOne({ course: course._id, module: mod1._id, order: 2 });
      if (!l2) {
        l2 = await Lesson.create({
          course: course._id,
          module: mod1._id,
          title: 'Development Environment & Core Principles',
          description: 'Step-by-step setup guide for your workspace, CLI utilities, and key architectural patterns.',
          type: 'youtube',
          youtubeUrl: 'https://www.youtube.com/watch?v=SqcY0GlETPk',
          duration: '18:45',
          durationSeconds: 1125,
          order: 2,
          isPreview: false,
        });
      }

      let quiz = await Quiz.findOne({ course: course._id, lesson: l1._id });
      if (!quiz) {
        quiz = await Quiz.create({
          course: course._id,
          lesson: l1._id,
          module: mod1._id,
          instructor: instructor._id,
          title: `${course.title} - Fundamentals Knowledge Check`,
          description: 'Test your understanding of the core concepts covered in this module.',
          durationMinutes: 10,
          passPercentage: 70,
          totalMarks: 20,
        });
      }

      let q1 = await QuizQuestion.findOne({ quiz: quiz._id, order: 1 });
      if (!q1) {
        await QuizQuestion.create({
          quiz: quiz._id,
          questionText: 'What is the primary architectural principle of INGAGE EDUTECH learning platform?',
          type: 'mcq',
          options: [
            { text: 'Monolithic client-side storage', optionIndex: 0 },
            { text: 'Industry-oriented, cloud-backed scalable architecture', optionIndex: 1 },
            { text: 'Static HTML pages without authentication', optionIndex: 2 },
            { text: 'Temporary in-memory caching only', optionIndex: 3 },
          ],
          correctOptionIndex: 1,
          explanation: 'INGAGE EDUTECH is engineered with production-ready cloud services and modular components.',
          marks: 10,
          order: 1,
        });
      }

      let q2 = await QuizQuestion.findOne({ quiz: quiz._id, order: 2 });
      if (!q2) {
        await QuizQuestion.create({
          quiz: quiz._id,
          questionText: 'Which HTTP status code signifies a successful resource creation in REST API?',
          type: 'mcq',
          options: [
            { text: '200 OK', optionIndex: 0 },
            { text: '201 Created', optionIndex: 1 },
            { text: '204 No Content', optionIndex: 2 },
            { text: '400 Bad Request', optionIndex: 3 },
          ],
          correctOptionIndex: 1,
          explanation: 'HTTP 201 Created is the standard status code returned when a new record has been created.',
          marks: 10,
          order: 2,
        });
      }

      let assignment = await Assignment.findOne({ course: course._id, title: 'Capstone Milestone 1: Architectural Specification' });
      if (!assignment) {
        await Assignment.create({
          course: course._id,
          instructor: instructor._id,
          title: 'Capstone Milestone 1: Architectural Specification',
          description: 'Submit your architectural diagram, entity design document, and API endpoint specification for this project track.',
          instructions: 'Upload a single PDF or ZIP document containing your system architecture diagram, schema definitions, and testing plan.',
          totalMarks: 100,
          passingMarks: 50,
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          allowedFileTypes: ['pdf', 'zip', 'docx'],
        });
      }
    }
    console.log('Courses, Modules, Lessons, Quizzes & Assignments initialized.');

    // 4. Seed Career Job Roles (for LandingPage & Career Compass)
    const careersData = [
      {
        title: 'Full Stack Developer',
        slug: 'full-stack-developer',
        category: 'Software Engineering',
        description: 'Build robust end-to-end web applications with modern frontend frameworks, cloud APIs, and microservices.',
        shortDescription: 'Master frontend, backend, databases, and containerized cloud deployment.',
        level: 'Intermediate',
        duration: '6 Months',
        salaryMin: 600000,
        salaryMax: 1800000,
        jobOpenings: 320,
        modulesCount: 14,
        icon: 'Laptop',
        iconName: 'Laptop',
        popular: true,
        trending: true,
        featured: true,
        active: true,
        displayOrder: 1,
        imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&auto=format&fit=crop&q=60',
        skills: ['React', 'Node.js', 'Express', 'Firebase', 'TypeScript', 'Docker'],
      },
      {
        title: 'Data Analyst & BI Specialist',
        slug: 'data-analyst',
        category: 'Data Science',
        description: 'Extract actionable business intelligence from complex datasets using SQL, Python, PowerBI, and statistical modeling.',
        shortDescription: 'Transform raw data into executive dashboards and predictive analytical insights.',
        level: 'Beginner',
        duration: '4 Months',
        salaryMin: 500000,
        salaryMax: 1400000,
        jobOpenings: 240,
        modulesCount: 10,
        icon: 'BarChart3',
        iconName: 'BarChart3',
        popular: true,
        trending: true,
        featured: true,
        active: true,
        displayOrder: 2,
        imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=60',
        skills: ['SQL', 'Python', 'PowerBI', 'Tableau', 'Excel', 'Pandas'],
      },
      {
        title: 'AI & Generative LLM Engineer',
        slug: 'ai-prompt-engineer',
        category: 'Artificial Intelligence',
        description: 'Design next-generation AI agents, RAG retrieval pipelines, fine-tuned models, and multimodal solutions using Gemini API.',
        shortDescription: 'Build production-ready LLM agents and multimodal applications with Google Gemini.',
        level: 'Advanced',
        duration: '6 Months',
        salaryMin: 900000,
        salaryMax: 2600000,
        jobOpenings: 180,
        modulesCount: 12,
        icon: 'TrendingUp',
        iconName: 'TrendingUp',
        popular: true,
        trending: true,
        featured: true,
        active: true,
        displayOrder: 3,
        imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&auto=format&fit=crop&q=60',
        skills: ['Gemini API', 'LangChain', 'Python', 'Vector DBs', 'RAG', 'Prompt Engineering'],
      },
      {
        title: 'Cloud Solutions Architect',
        slug: 'cloud-solutions-architect',
        category: 'Cloud Computing',
        description: 'Design resilient, cost-effective, multi-region cloud architectures on Google Cloud, AWS, and Kubernetes.',
        shortDescription: 'Architect resilient enterprise cloud infrastructure with zero-trust security.',
        level: 'Advanced',
        duration: '6 Months',
        salaryMin: 1200000,
        salaryMax: 3000000,
        jobOpenings: 150,
        modulesCount: 15,
        icon: 'Database',
        iconName: 'Database',
        popular: false,
        trending: true,
        featured: true,
        active: true,
        displayOrder: 4,
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=60',
        skills: ['Google Cloud', 'AWS', 'Kubernetes', 'Terraform', 'CI/CD', 'Security'],
      },
      {
        title: 'UI/UX Product Designer',
        slug: 'ui-ux-designer',
        category: 'Design & Creative',
        description: 'Craft world-class intuitive user experiences, design systems, interactive prototypes, and usability testing workflows in Figma.',
        shortDescription: 'Create engaging, intuitive web and mobile digital interfaces that convert.',
        level: 'Beginner',
        duration: '4 Months',
        salaryMin: 500000,
        salaryMax: 1500000,
        jobOpenings: 190,
        modulesCount: 8,
        icon: 'Palette',
        iconName: 'Palette',
        popular: false,
        trending: false,
        featured: false,
        active: true,
        displayOrder: 5,
        imageUrl: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=600&auto=format&fit=crop&q=60',
        skills: ['Figma', 'Design Systems', 'User Research', 'Wireframing', 'Prototyping'],
      },
      {
        title: 'Cybersecurity Defense Specialist',
        slug: 'cybersecurity-analyst',
        category: 'Cybersecurity',
        description: 'Defend enterprise infrastructure with threat hunting, network traffic inspection, SIEM monitoring, and vulnerability assessments.',
        shortDescription: 'Protect enterprise systems against modern cyber threats and intrusions.',
        level: 'Intermediate',
        duration: '5 Months',
        salaryMin: 700000,
        salaryMax: 2000000,
        jobOpenings: 210,
        modulesCount: 11,
        icon: 'Shield',
        iconName: 'Shield',
        popular: true,
        trending: true,
        featured: true,
        active: true,
        displayOrder: 6,
        imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=60',
        skills: ['Network Security', 'Wireshark', 'SOC', 'Linux', 'Ethical Hacking', 'SIEM'],
      },
    ];

    for (const car of careersData) {
      let existing = await Career.findOne({ slug: car.slug });
      if (!existing) {
        await Career.create(car);
      }
    }
    console.log('Career Job Roles initialized.');

    // 5. Seed Credential Courses (Credential Edge)
    const credentialCoursesData = [
      {
        title: 'Google Cloud Associate Cloud Engineer Certificate Track',
        slug: 'google-cloud-associate-cloud-engineer',
        provider: 'Google Cloud',
        category: 'Cloud Computing',
        level: 'Intermediate',
        duration: '24 Hours',
        description: 'Official credential curriculum preparing learners for Google Cloud ACE certification with live sandbox console labs.',
        shortDescription: 'Master GCP compute, VPC networks, storage buckets, IAM security, and CLI tooling.',
        thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=60',
        credentialName: 'Google Cloud ACE Ready Certification',
        credentialType: 'Industry Credential',
        price: 0,
        discount: 0,
        free: true,
        published: true,
        featured: true,
        rating: 4.9,
        learnersCount: 2450,
        careerSlug: 'cloud-solutions-architect',
      },
      {
        title: 'Google Data Analytics Professional Pathway',
        slug: 'google-data-analytics-pathway',
        provider: 'Google',
        category: 'Data Science',
        level: 'Beginner',
        duration: '30 Hours',
        description: 'Industry-standard credential pathway covering data cleansing, SQL querying, R programming, and interactive data visualization.',
        shortDescription: 'Gain in-demand skills in SQL, spreadsheets, Tableau, and R programming.',
        thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
        credentialName: 'Google Data Analytics Certificate',
        credentialType: 'Professional Certificate',
        price: 0,
        discount: 0,
        free: true,
        published: true,
        featured: true,
        rating: 4.8,
        learnersCount: 3100,
        careerSlug: 'data-analyst',
      },
      {
        title: 'Google Cybersecurity Certificate Program',
        slug: 'google-cybersecurity-pathway',
        provider: 'Google',
        category: 'Cybersecurity',
        level: 'Intermediate',
        duration: '28 Hours',
        description: 'Practical training on security frameworks, Linux bash scripting, Python automation, and intrusion detection systems.',
        shortDescription: 'Prepare for high-demand cybersecurity analyst roles with hands-on labs.',
        thumbnail: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=60',
        credentialName: 'Google Cybersecurity Certificate',
        credentialType: 'Professional Certificate',
        price: 0,
        discount: 0,
        free: true,
        published: true,
        featured: true,
        rating: 4.9,
        learnersCount: 1890,
        careerSlug: 'cybersecurity-analyst',
      },
      {
        title: 'Google AI Essentials & Multimodal Gemini Masterclass',
        slug: 'google-ai-essentials-gemini',
        provider: 'Google',
        category: 'Artificial Intelligence',
        level: 'Beginner',
        duration: '18 Hours',
        description: 'Foundational generative AI masterclass teaching effective prompt design, agent workflows, and practical multimodal reasoning.',
        shortDescription: 'Learn essential generative AI skills to boost productivity and build apps with Google Gemini.',
        thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=60',
        credentialName: 'Google AI Essentials Certificate',
        credentialType: 'Executive Certificate',
        price: 0,
        discount: 0,
        free: true,
        published: true,
        featured: true,
        rating: 4.9,
        learnersCount: 4200,
        careerSlug: 'ai-prompt-engineer',
      },
    ];

    for (const cred of credentialCoursesData) {
      let existing = await CredentialCourse.findOne({ slug: cred.slug });
      if (!existing) {
        await CredentialCourse.create(cred);
      }
    }
    console.log('Credential Courses initialized.');

    // 6. Seed Projects
    const projectsData = [
      {
        title: 'Enterprise Cloud Microservices LMS',
        slug: 'enterprise-cloud-lms',
        industry: 'EdTech',
        category: 'Full Stack',
        description: 'Build and deploy a scalable microservices learning platform with role-based JWT auth, video streaming, and real-time analytics.',
        difficulty: 'Advanced',
        duration: '4 Weeks',
        skillsCount: 8,
        learnersCount: 850,
        imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=60',
        techStack: ['React', 'Node.js', 'Express', 'Firebase', 'Tailwind CSS'],
        whatYouWillBuild: ['Video lesson player', 'Quiz engine', 'Dynamic certificate generator'],
        learningOutcomes: ['Architect production microservices', 'Implement secure role authorization'],
        skillsLearned: ['Full Stack Architecture', 'RESTful Design', 'Cloud Integration'],
        active: true,
        published: true,
        displayOrder: 1,
      },
      {
        title: 'Predictive Financial Analytics & Risk Engine',
        slug: 'predictive-financial-engine',
        industry: 'FinTech',
        category: 'Data Science',
        description: 'Analyze real-time transaction streams to detect anomalies and forecast market trends using Python, Pandas, and Scikit-learn.',
        difficulty: 'Intermediate',
        duration: '3 Weeks',
        skillsCount: 6,
        learnersCount: 620,
        imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=60',
        techStack: ['Python', 'Pandas', 'Scikit-learn', 'Streamlit', 'SQL'],
        whatYouWillBuild: ['Risk scoring pipeline', 'Interactive financial dashboard'],
        learningOutcomes: ['Train classification models', 'Clean financial time series'],
        skillsLearned: ['Machine Learning', 'Data Visualization', 'Statistical Analysis'],
        active: true,
        published: true,
        displayOrder: 2,
      },
    ];

    for (const proj of projectsData) {
      let existing = await Project.findOne({ slug: proj.slug });
      if (!existing) {
        await Project.create(proj);
      }
    }
    console.log('Projects initialized.');

    // 7. Seed Opportunities
    const opportunitiesData = [
      {
        title: 'Junior Cloud & DevOps Engineer',
        company: 'CloudNova Systems',
        companyLogo: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=100&auto=format&fit=crop&q=60',
        location: 'Bangalore / Remote',
        type: 'Job',
        workMode: 'Remote',
        salary: '₹8 - 12 LPA',
        experienceLevel: 'Entry Level',
        category: 'Cloud Computing',
        matchScore: 92,
        requiredSkills: [{ name: 'GCP / AWS', matched: true }, { name: 'Docker', matched: true }, { name: 'Linux', matched: true }],
        description: 'Join our cloud infrastructure operations team managing distributed microservices clusters.',
        aboutCompany: 'CloudNova is an enterprise cloud consultancy serving Fortune 500 tech clients globally.',
        responsibilities: ['Configure CI/CD pipelines', 'Monitor cluster telemetry and alerts', 'Automate provisioning scripts'],
        qualifications: ['Bachelor in Computer Science or equivalent', 'Hands-on project experience with Docker and Cloud'],
        benefits: ['Full remote work', 'Annual certification bonus', 'Comprehensive health coverage'],
        active: true,
        published: true,
      },
      {
        title: 'AI & Full-Stack Developer Intern',
        company: 'INGAGE Labs',
        companyLogo: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100&auto=format&fit=crop&q=60',
        location: 'Chennai / Hybrid',
        type: 'Internship',
        workMode: 'Hybrid',
        salary: '₹25,000 / Month',
        experienceLevel: 'Fresher',
        category: 'Full Stack Development',
        matchScore: 88,
        requiredSkills: [{ name: 'React', matched: true }, { name: 'Node.js', matched: true }, { name: 'Gemini API', matched: true }],
        description: 'Work alongside senior AI engineers building interactive learning platforms and AI agents.',
        aboutCompany: 'INGAGE Labs is the R&D innovation wing of INGAGE EDUTECH.',
        responsibilities: ['Develop clean React components', 'Integrate backend REST endpoints', 'Prototype AI features'],
        qualifications: ['Enthusiasm for modern web development and Generative AI'],
        benefits: ['Pre-placement offer (PPO) opportunities', 'Direct mentorship from senior architects'],
        active: true,
        published: true,
      },
    ];

    for (const opp of opportunitiesData) {
      let existing = await Opportunity.findOne({ title: opp.title });
      if (!existing) {
        await Opportunity.create(opp);
      }
    }
    console.log('Opportunities initialized.');

    console.log('\nFirebase Firestore Seeding with Careers, Credentials, Explore, and Opportunities completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding Error:', error.message);
    process.exit(1);
  }
};

seedData();
