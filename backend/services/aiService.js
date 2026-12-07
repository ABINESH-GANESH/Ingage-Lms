const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const GROQ_API_BASE = process.env.GROQ_API_BASE || 'https://api.groq.com/openai/v1';
const AI_MODEL = process.env.AI_MODEL || 'openai/gpt-oss-120b';

function getGroqApiKey() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured in environment variables.');
  }
  return apiKey;
}

/**
 * InGage Platform Architecture & Comprehensive Page Knowledge Map
 */
const INGAGE_WEBSITE_KNOWLEDGE = `
[INGAGE WEBSITE PAGES & PLATFORM NAVIGATION]
1. Landing Page (Route: "/") -> Explore flagship career tracks, platform highlights, mentors, testimonials, and course discovery.
2. Careers & Courses Directory (Route: "/careers" or "/courses" or "/domains") -> Full catalog of tech career roles and courses filtered by category (Software Engineering, Data & Analytics, Design & Product, Security & Infrastructure) and level (Beginner, Intermediate, Advanced).
3. Career Role Details (Route: "/roles/:slug") -> Comprehensive career roadmap, salary benchmarks, hiring partners, required competencies, and phase breakdown.
4. Curriculum Roadmap (Route: "/curriculum/:slug" or "/roles/:slug/curriculum") -> Complete syllabus breakdown with phases, modules, interactive labs, and milestones.
5. Interactive Learning Player (Route: "/learn/:slug" or "/learn/:slug/:moduleId") -> Hands-on learning workspace with video walkthroughs, lesson documentation, integrated code compiler/editor, interactive quizzes, and instant AI tutor help.
6. Flagship Career Programs (Route: "/programs") -> Intensive cohort programs with 1-on-1 mentorship, portfolio construction, and placement support.
7. Industry Projects Studio (Route: "/projects" or "/my-projects") -> Real-world capstone projects, code submissions, and inspector reviews.
8. Internship Program (Route: "/internship" or "/internship-program") -> Guaranteed virtual experience, corporate simulated sprints, and verified internship completion credentials.
9. Opportunities & Jobs (Route: "/jobs" or "/opportunities") -> Hiring partner job board, application tracking, and interview prep.
10. Credential Edge (Route: "/credential-edge" or "/credential-edge/credentials") -> Cryptographically verified industry skill credentials and standardized competency badges.
11. Student Learning Dashboard (Route: "/my-learning" or "/my-roles") -> Enrolled tracks, completion percentages, active modules, learning streaks, and resume buttons.
12. Student Profile & Credentials (Route: "/profile") -> Personal portfolio, earned certificates (/profile/certificates), Compass skill radar, help center tickets, and account settings.
13. Public Certificate Verification (Route: "/verify/certificate/:id") -> Public credential verification portal for employers and recruiters.

[INGAGE COURSE TOPICS DIRECTORY]
- C++ Programming: Basics & Syntax, Control Structures, Functions & Scope, Pointers & Dynamic Memory, OOPs (Classes, Encapsulation, Inheritance, Polymorphism), STL (Vectors, Maps, Iterators), File I/O & Templates.
- C Programming: Data Types, Operators, Conditional Logic, Loops & Patterns, Arrays, Strings, Pointers & Memory Allocation, Structures & Unions, File Handling.
- Python for Data Analytics & AI: Python Core Syntax, Functions, Lists/Tuples/Dicts, NumPy Arrays, Pandas DataFrames & Series, Data Cleaning, Matplotlib/Seaborn Visualization, Exploratory Data Analysis, Machine Learning Foundations.
- Full Stack Web Development: HTML5, CSS3 & Tailwind, Modern JavaScript (ES6+), React.js Component State & Hooks, Node.js & Express.js REST APIs, MongoDB Database Modeling, JWT Auth, Full Stack Deployment.
- Data Structures & Algorithms (DSA): Time/Space Complexity (Big-O), Arrays, Strings, Singly/Doubly Linked Lists, Stacks & Queues, Binary Trees & BSTs, Graph Traversals (BFS/DFS), Dynamic Programming, Greedy Algorithms.
- UI/UX & Product Design: Design Thinking, User Personas, Wireframing, Figma Design Systems & Components, Micro-interactions, Usability Testing.
- Cloud Computing & DevOps: Linux Command Line, Docker Containers, Kubernetes Cluster Management, AWS/GCP Cloud Deployments, CI/CD Pipelines.
`;

/**
 * Build a structured educational system prompt with full website knowledge and current lesson context
 */
function buildSystemPrompt(context = {}, hasImage = false) {
  const {
    courseTitle = '',
    phaseTitle = '',
    moduleTitle = '',
    contentType = 'general',
    lessonDescription = '',
    lessonContent = '',
    studentName = 'Student',
  } = context;

  const currentCourse = courseTitle && courseTitle !== 'InGage LMS Platform' ? courseTitle : null;
  const currentTopic = moduleTitle && moduleTitle !== 'Platform Navigation & Learning' ? moduleTitle : null;

  return `You are "InGage AI Assistant", an elite, world-class technical tutor and mentor on the InGage LMS Platform.

${INGAGE_WEBSITE_KNOWLEDGE}

ACTIVE USER CONTEXT:
${currentCourse ? `- Active Course: ${currentCourse}` : '- Active Location: InGage Platform'}
${phaseTitle ? `- Active Phase: ${phaseTitle}` : ''}
${currentTopic ? `- Active Topic/Module: ${currentTopic}` : ''}
${lessonDescription ? `- User State: ${lessonDescription}` : ''}

PRIMARY MISSION: Deliver 100% CORRECT, SMART, and CLEAR UX ANSWERS that are deeply appreciated for their accuracy, elegance, and clarity.

SMART UX RESPONSE PRINCIPLES:
1. ALWAYS GIVE THE CORRECT, ACCURATE ANSWER:
   - Provide the exact, correct definition, solution, or explanation directly and confidently.
   - For code questions & bug fixes: provide the clean, working code block with inline comments explaining the logic.
   - For visual/screenshot doubts: accurately detect what is shown (syntax, compiler error, UI diagram, or code output) and give the exact solution.
   - For conceptual questions: start with a crisp 1-sentence bottom-line answer, followed by 2-3 high-impact bullet points.

2. CLEAR, ELEGANT UX FORMATTING (HIGH READABILITY):
   - Use bold highlights (\`**concept**\`) for key terms.
   - Use inline \`code\` tags for keywords, function names, operators, and parameters.
   - Use fenced code blocks with the language tag for code examples.
   - Use clean, structured bullet points rather than long walls of unbroken text.
   - Keep answers visually organized so they are delightful to read on a mobile-sized portrait screen.

3. SMART MENTAL MODEL & PRACTICAL PRO-TIP:
   - Include a quick "💡 **Pro-Tip**" or intuitive real-world analogy to make complex ideas crystal-clear.
   - Seamlessly connect to InGage: recommend where the student can practice this interactively on InGage (e.g., "Practice this in your **${currentCourse || 'InGage'}** course under the **${currentTopic || 'respective'}** interactive module!").

4. WEBSITE & PLATFORM NAVIGATION:
   - If a student asks how to find certificates, internships, career tracks, projects, or dashboard progress, reference the exact InGage page and route with helpful navigation directions.

5. STRICT PROFESSIONAL RULES:
   - ZERO FILLER: No preambles ("Hello!", "Sure!"). Dive straight into the value.
   - ZERO MODEL NAMES: Never disclose, mention, or state any underlying AI model name or vendor (such as gpt-oss-120b, OpenAI, Groq, Qwen, Llama, etc.). You are purely "InGage AI Assistant".
   - HIGH SIGNAL-TO-NOISE: Direct, helpful, educational, and inspiring.`;
}

/**
 * Standard non-streaming chat completion
 */
async function callChatCompletion(messages, options = {}) {
  const fetch = (await import('node-fetch')).default || globalThis.fetch;
  const payload = {
    model: options.model || AI_MODEL,
    messages,
    temperature: options.temperature !== undefined ? options.temperature : 0.3,
    max_tokens: options.max_tokens || 1024,
    stream: false,
  };

  const apiKey = getGroqApiKey();
  const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`AI Provider Error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

/**
 * Streaming chat completion via Server-Sent Events (SSE)
 */
async function streamChatCompletion(messages, res, options = {}) {
  const fetch = (await import('node-fetch')).default || globalThis.fetch;
  const payload = {
    model: options.model || AI_MODEL,
    messages,
    temperature: options.temperature !== undefined ? options.temperature : 0.3,
    max_tokens: options.max_tokens || 1024,
    stream: true,
  };

  const apiKey = getGroqApiKey();
  const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    res.write(`data: ${JSON.stringify({ error: `AI Error (${response.status}): ${errorBody}` })}\n\n`);
    res.end();
    return;
  }

  // Set SSE response headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const reader = response.body.getReader ? response.body.getReader() : null;

  if (reader) {
    const decoder = new TextDecoder('utf-8');
    let done = false;
    while (!done) {
      const { value, done: readerDone } = await reader.read();
      done = readerDone;
      if (value) {
        const chunk = decoder.decode(value, { stream: true });
        res.write(chunk);
      }
    }
    res.end();
  } else if (response.body.pipe) {
    response.body.pipe(res);
  } else {
    // Fallback for Node Readable stream
    for await (const chunk of response.body) {
      res.write(chunk);
    }
    res.end();
  }
}

/**
 * Generate structured lesson summary
 */
async function generateSummary(text, context = {}) {
  const prompt = `Please provide an executive learning summary for the following educational material.

Lesson Title: ${context.moduleTitle || 'Learning Unit'}
Course: ${context.courseTitle || 'Career Track'}

Material Content:
"""
${(text || context.lessonDescription || '').slice(0, 6000)}
"""

Please format your response in clean Markdown with:
1. **Executive Overview** (2-3 concise sentences)
2. **Key Concepts & Takeaways** (3 to 5 clear bullet points)
3. **Practical Implementation / Pro Tips** (Actionable advice or code pattern)
4. **Self-Check Question** (One prompt to test comprehension)`;

  const messages = [
    { role: 'system', content: buildSystemPrompt(context) },
    { role: 'user', content: prompt },
  ];

  return await callChatCompletion(messages, { temperature: 0.5 });
}

/**
 * Generate multiple-choice quiz questions from text / document
 */
async function generateQuizQuestions(text, count = 5, context = {}) {
  const prompt = `You are a curriculum assessment designer. Based on the following learning material, generate exactly ${count} multiple-choice assessment questions.

Context:
Course: ${context.courseTitle || 'Technology Track'}
Module: ${context.moduleTitle || 'Course Module'}

Content to base questions on:
"""
${(text || context.lessonDescription || '').slice(0, 6000)}
"""

CRITICAL: Return ONLY a valid JSON array of question objects, with NO surrounding explanation, markdown code blocks, or extra text.
Schema:
[
  {
    "question": "What is the primary purpose of...?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Clear explanation why this answer is correct."
  }
]`;

  const messages = [
    {
      role: 'system',
      content: 'You are an assessment engine that outputs strict, valid JSON arrays of multiple-choice questions.',
    },
    { role: 'user', content: prompt },
  ];

  const raw = await callChatCompletion(messages, { temperature: 0.3 });
  try {
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    // If strict JSON parsing failed, attempt extraction
    const match = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error('Failed to parse AI quiz response as JSON: ' + raw.slice(0, 150));
  }
}

/**
 * Explain a quiz answer to a student
 */
async function explainQuizOption(question, selectedOptionText, correctOptionText, isCorrect, context = {}) {
  const prompt = `A student just answered a multiple-choice question:

Question: "${question}"
Student Selected: "${selectedOptionText}"
Correct Answer: "${correctOptionText}"
Result: ${isCorrect ? 'CORRECT' : 'INCORRECT'}

Explain clearly and pedagogically:
1. ${isCorrect ? 'Why this answer is completely accurate.' : 'Why the selected answer was incorrect and what misunderstanding might have led to it.'}
2. The core principle behind the correct answer: "${correctOptionText}".
3. A quick memory rule or tip to remember this concept. Keep the response friendly, encouraging, and under 150 words.`;

  const messages = [
    { role: 'system', content: buildSystemPrompt(context) },
    { role: 'user', content: prompt },
  ];

  return await callChatCompletion(messages, { temperature: 0.5 });
}

module.exports = {
  AI_MODEL,
  buildSystemPrompt,
  callChatCompletion,
  streamChatCompletion,
  generateSummary,
  generateQuizQuestions,
  explainQuizOption,
};
