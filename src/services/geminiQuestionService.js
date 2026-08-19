/**
 * Gemini AI Question Generation Service
 * Generates dynamic, domain-specific multiple choice screening exam questions using Google Gemini API.
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

// Prioritized list of working Gemini models supporting generateContent
const GEMINI_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
];

// Fallback question sets for all major course tracks
const DOMAIN_PRESETS = {
  "ui/ux": [
    {
      id: "preset_ui_1",
      domain: "UI/UX Design",
      subject: "User Research",
      question: "What is the primary goal of creating a user persona in UX design?",
      options: [
        "To accurately represent the needs, goals, and behaviors of a target audience",
        "To determine the final visual color palette of the application",
        "To write the functional code for the frontend components",
        "To calculate the total budget and timeline for the project",
      ],
      correct_answer: "To accurately represent the needs, goals, and behaviors of a target audience",
      marks: 1.0,
    },
    {
      id: "preset_ui_2",
      domain: "UI/UX Design",
      subject: "Interaction Design",
      question: "Which of the following best describes 'Affordance' in UI/UX design?",
      options: [
        "A property of an object that permits a user to perform an action",
        "The cost of developing a specific user interface feature",
        "The speed at which a web page loads on mobile devices",
        "The legal compliance of a design regarding accessibility",
      ],
      correct_answer: "A property of an object that permits a user to perform an action",
      marks: 1.0,
    },
    {
      id: "preset_ui_3",
      domain: "UI/UX Design",
      subject: "Wireframing",
      question: "What is a wireframe primarily used for in the design workflow?",
      options: [
        "To establish structural layout, information hierarchy, and content placement",
        "To test final typography rendering in production web browsers",
        "To deploy compiled CSS and JavaScript packages",
        "To configure database relational schemas",
      ],
      correct_answer: "To establish structural layout, information hierarchy, and content placement",
      marks: 1.0,
    },
    {
      id: "preset_ui_4",
      domain: "UI/UX Design",
      subject: "Design Tools",
      question: "Which software is considered an industry-standard collaborative vector design and prototyping tool?",
      options: ["Figma", "Docker", "Postman", "Jenkins"],
      correct_answer: "Figma",
      marks: 1.0,
    },
    {
      id: "preset_ui_5",
      domain: "UI/UX Design",
      subject: "Design Principles",
      question: "What does the 60-30-10 color rule state in visual UI design?",
      options: [
        "60% dominant color, 30% secondary/supporting color, and 10% accent color",
        "60% images, 30% text content, and 10% whitespace",
        "60% opacity for backgrounds, 30% for modals, and 10% for borders",
        "60ms transition speed, 30ms delay, and 10 iterations",
      ],
      correct_answer: "60% dominant color, 30% secondary/supporting color, and 10% accent color",
      marks: 1.0,
    },
    {
      id: "preset_ui_6",
      domain: "UI/UX Design",
      subject: "Information Architecture",
      question: "What is the focus of Information Architecture (IA) in digital products?",
      options: [
        "Structuring, labeling, and organizing content logically for seamless navigation",
        "Managing server memory heaps and garbage collection",
        "Setting up OAuth 2.0 authentication providers",
        "Writing SQL queries for database tables",
      ],
      correct_answer: "Structuring, labeling, and organizing content logically for seamless navigation",
      marks: 1.0,
    },
    {
      id: "preset_ui_7",
      domain: "UI/UX Design",
      subject: "Accessibility",
      question: "What do the WCAG guidelines ensure in UI/UX web design?",
      options: [
        "Web content accessibility for people with disabilities",
        "Web server security against distributed denial-of-service attacks",
        "Minification of frontend assets for maximum caching",
        "Automatic SEO indexing in major search engines",
      ],
      correct_answer: "Web content accessibility for people with disabilities",
      marks: 1.0,
    },
    {
      id: "preset_ui_8",
      domain: "UI/UX Design",
      subject: "Usability Testing",
      question: "Which testing method evaluates usability by having participants complete specific tasks while verbalizing their thoughts?",
      options: [
        "Think-Aloud Protocol",
        "Stress Load Testing",
        "Unit Testing",
        "Regression Testing",
      ],
      correct_answer: "Think-Aloud Protocol",
      marks: 1.0,
    },
    {
      id: "preset_ui_9",
      domain: "UI/UX Design",
      subject: "Micro-interactions",
      question: "What is the primary function of a micro-interaction in a user interface?",
      options: [
        "Provide subtle visual or haptic feedback for a single user action",
        "Perform complex mathematical database operations",
        "Encrypt network payloads before transmission",
        "Generate automated PDF reports",
      ],
      correct_answer: "Provide subtle visual or haptic feedback for a single user action",
      marks: 1.0,
    },
    {
      id: "preset_ui_10",
      domain: "UI/UX Design",
      subject: "Responsive Design",
      question: "What does 'Mobile-First' design strategy prioritize?",
      options: [
        "Designing for smaller screen sizes and core features before expanding to desktop layouts",
        "Developing native iOS apps only",
        "Disabling desktop browser access entirely",
        "Using only mobile phone numbers for user login",
      ],
      correct_answer: "Designing for smaller screen sizes and core features before expanding to desktop layouts",
      marks: 1.0,
    },
  ],

  "full stack": [
    {
      id: "preset_fs_1",
      domain: "Full Stack Development",
      subject: "JavaScript",
      question: "Which of the following methods is used to remove the last element from an array in JavaScript?",
      options: ["pop()", "push()", "shift()", "unshift()"],
      correct_answer: "pop()",
      marks: 1.0,
    },
    {
      id: "preset_fs_2",
      domain: "Full Stack Development",
      subject: "React",
      question: "What is the primary purpose of the React useState hook?",
      options: [
        "To manage state within functional components",
        "To perform side effects in functional components",
        "To pass data globally without prop drilling",
        "To optimize rendering performance of child components",
      ],
      correct_answer: "To manage state within functional components",
      marks: 1.0,
    },
    {
      id: "preset_fs_3",
      domain: "Full Stack Development",
      subject: "Node.js",
      question: "Which built-in module is used in Node.js to handle and parse file paths?",
      options: ["path", "fs", "url", "http"],
      correct_answer: "path",
      marks: 1.0,
    },
    {
      id: "preset_fs_4",
      domain: "Full Stack Development",
      subject: "CSS",
      question: "In CSS Flexbox, which property defines the default size of an element before remaining space is distributed?",
      options: ["flex-basis", "flex-grow", "flex-shrink", "flex-wrap"],
      correct_answer: "flex-basis",
      marks: 1.0,
    },
    {
      id: "preset_fs_5",
      domain: "Full Stack Development",
      subject: "Databases",
      question: "Which of the following is a document-oriented NoSQL database?",
      options: ["MongoDB", "PostgreSQL", "MySQL", "SQLite"],
      correct_answer: "MongoDB",
      marks: 1.0,
    },
    {
      id: "preset_fs_6",
      domain: "Full Stack Development",
      subject: "JavaScript",
      question: "What will be the output of typeof null in JavaScript?",
      options: ["object", "null", "undefined", "number"],
      correct_answer: "object",
      marks: 1.0,
    },
    {
      id: "preset_fs_7",
      domain: "Full Stack Development",
      subject: "React",
      question: "What is the virtual DOM in React?",
      options: [
        "A lightweight copy of the actual DOM kept in memory",
        "A direct copy of the browser's actual DOM stored in local storage",
        "A browser extension used for debugging React apps",
        "An HTML template engine used by React",
      ],
      correct_answer: "A lightweight copy of the actual DOM kept in memory",
      marks: 1.0,
    },
    {
      id: "preset_fs_8",
      domain: "Full Stack Development",
      subject: "Backend APIs",
      question: "What is the purpose of middleware in Express.js?",
      options: [
        "To handle requests, execute code, and modify request/response objects before reaching route handlers",
        "To connect to the database securely",
        "To compile modern ES6+ code into older JavaScript",
        "To manage front-end routing",
      ],
      correct_answer: "To handle requests, execute code, and modify request/response objects before reaching route handlers",
      marks: 1.0,
    },
    {
      id: "preset_fs_9",
      domain: "Full Stack Development",
      subject: "SQL",
      question: "Which SQL clause is used to filter aggregated group records?",
      options: ["HAVING", "WHERE", "ORDER BY", "GROUP BY"],
      correct_answer: "HAVING",
      marks: 1.0,
    },
    {
      id: "preset_fs_10",
      domain: "Full Stack Development",
      subject: "CSS",
      question: "Which CSS unit is relative to the font-size of the root element (<html>)?",
      options: ["rem", "em", "vw", "px"],
      correct_answer: "rem",
      marks: 1.0,
    },
  ],

  "java": [
    {
      id: "preset_java_1",
      domain: "Java Development",
      subject: "OOP",
      question: "Which principle of OOP allows a class to inherit properties and methods from another class?",
      options: ["Inheritance", "Polymorphism", "Encapsulation", "Abstraction"],
      correct_answer: "Inheritance",
      marks: 1.0,
    },
    {
      id: "preset_java_2",
      domain: "Java Development",
      subject: "JVM",
      question: "What executes Java bytecode on the host operating system?",
      options: ["Java Virtual Machine (JVM)", "JDK Compiler", "Eclipse IDE", "Maven"],
      correct_answer: "Java Virtual Machine (JVM)",
      marks: 1.0,
    },
    {
      id: "preset_java_3",
      domain: "Java Development",
      subject: "Keywords",
      question: "Which keyword is used to prevent method overriding in Java?",
      options: ["final", "static", "abstract", "private"],
      correct_answer: "final",
      marks: 1.0,
    },
    {
      id: "preset_java_4",
      domain: "Java Development",
      subject: "Multithreading",
      question: "Which interface must be implemented to define a task for execution by a thread in Java?",
      options: ["Runnable", "Callable", "Serializable", "Cloneable"],
      correct_answer: "Runnable",
      marks: 1.0,
    },
    {
      id: "preset_java_5",
      domain: "Java Development",
      subject: "Collections",
      question: "Which collection interface does not allow duplicate elements in Java?",
      options: ["Set", "List", "Queue", "Vector"],
      correct_answer: "Set",
      marks: 1.0,
    },
  ],

  "data analytics": [
    {
      id: "preset_da_1",
      domain: "Data Analytics",
      subject: "Pandas",
      question: "Which Python library is primarily used for data manipulation and tabular analysis?",
      options: ["Pandas", "Matplotlib", "Scikit-Learn", "Flask"],
      correct_answer: "Pandas",
      marks: 1.0,
    },
    {
      id: "preset_da_2",
      domain: "Data Analytics",
      subject: "SQL",
      question: "Which SQL clause is used to aggregate rows into summary groups?",
      options: ["GROUP BY", "ORDER BY", "HAVING", "WHERE"],
      correct_answer: "GROUP BY",
      marks: 1.0,
    },
    {
      id: "preset_da_3",
      domain: "Data Analytics",
      subject: "Visualization",
      question: "Which chart type is best suited for displaying numeric continuous frequency distributions?",
      options: ["Histogram", "Pie Chart", "Line Plot", "Scatter Plot"],
      correct_answer: "Histogram",
      marks: 1.0,
    },
    {
      id: "preset_da_4",
      domain: "Data Analytics",
      subject: "Data Cleaning",
      question: "Which function in Pandas fills missing null values in a DataFrame?",
      options: ["fillna()", "dropna()", "isna()", "isnull()"],
      correct_answer: "fillna()",
      marks: 1.0,
    },
    {
      id: "preset_da_5",
      domain: "Data Analytics",
      subject: "Statistics",
      question: "Which metric calculates the linear correlation coefficient ranging from -1 to +1?",
      options: ["Pearson Correlation", "Spearman RMSE", "R-Squared", "Cosine Distance"],
      correct_answer: "Pearson Correlation",
      marks: 1.0,
    },
  ],

  "ai/ml": [
    {
      id: "preset_ai_1",
      domain: "Artificial Intelligence & ML",
      subject: "Algorithms",
      question: "Which algorithm is an ensemble learning method based on multiple decision trees?",
      options: ["Random Forest", "K-Means", "DBSCAN", "PCA"],
      correct_answer: "Random Forest",
      marks: 1.0,
    },
    {
      id: "preset_ai_2",
      domain: "Artificial Intelligence & ML",
      subject: "Neural Networks",
      question: "Which activation function is commonly used in output layers for binary classification?",
      options: ["Sigmoid", "ReLU", "Tanh", "Linear"],
      correct_answer: "Sigmoid",
      marks: 1.0,
    },
    {
      id: "preset_ai_3",
      domain: "Artificial Intelligence & ML",
      subject: "Evaluation",
      question: "What metric calculates the harmonic mean of Precision and Recall?",
      options: ["F1-Score", "ROC-AUC", "Mean Squared Error", "Accuracy"],
      correct_answer: "F1-Score",
      marks: 1.0,
    },
    {
      id: "preset_ai_4",
      domain: "Artificial Intelligence & ML",
      subject: "Optimization",
      question: "Which optimization technique updates neural network weights in the direction of steepest loss decrease?",
      options: ["Gradient Descent", "K-Nearest Neighbors", "Principal Component Analysis", "Naive Bayes"],
      correct_answer: "Gradient Descent",
      marks: 1.0,
    },
    {
      id: "preset_ai_5",
      domain: "Artificial Intelligence & ML",
      subject: "Model Fitting",
      question: "What occurs when a machine learning model fits training noise and generalizes poorly to unseen test data?",
      options: ["Overfitting", "Underfitting", "Optimal convergence", "High bias"],
      correct_answer: "Overfitting",
      marks: 1.0,
    },
  ],

  "medical coding": [
    {
      id: "preset_med_1",
      domain: "Medical Coding",
      subject: "ICD-10",
      question: "What does ICD stand for in healthcare medical coding?",
      options: [
        "International Classification of Diseases",
        "Internal Clinical Diagnosis",
        "Integrated Coding System",
        "International Charting Document",
      ],
      correct_answer: "International Classification of Diseases",
      marks: 1.0,
    },
    {
      id: "preset_med_2",
      domain: "Medical Coding",
      subject: "CPT",
      question: "CPT codes are published and maintained by which organization?",
      options: [
        "American Medical Association (AMA)",
        "World Health Organization (WHO)",
        "Centers for Medicare & Medicaid Services (CMS)",
        "FDA",
      ],
      correct_answer: "American Medical Association (AMA)",
      marks: 1.0,
    },
    {
      id: "preset_med_3",
      domain: "Medical Coding",
      subject: "Compliance",
      question: "Which regulation governs the privacy and security of Protected Health Information (PHI)?",
      options: ["HIPAA Privacy Rule", "GDPR", "FERPA", "SOX"],
      correct_answer: "HIPAA Privacy Rule",
      marks: 1.0,
    },
    {
      id: "preset_med_4",
      domain: "Medical Coding",
      subject: "Anatomy",
      question: "What is the primary physiological function of erythrocytes (red blood cells)?",
      options: ["Oxygen transport to tissues", "Phagocytosis of pathogens", "Fibrin blood clotting", "Antibody synthesis"],
      correct_answer: "Oxygen transport to tissues",
      marks: 1.0,
    },
    {
      id: "preset_med_5",
      domain: "Medical Coding",
      subject: "HCPCS",
      question: "Level II HCPCS codes primarily identify which healthcare items?",
      options: [
        "Durable medical equipment, prosthetics, orthotics, and supplies",
        "Physician surgical procedures",
        "Hospital inpatient room charges",
        "Diagnostic blood tests",
      ],
      correct_answer: "Durable medical equipment, prosthetics, orthotics, and supplies",
      marks: 1.0,
    },
  ],
};

/**
 * Normalizes question objects to guarantee consistent properties.
 */
function sanitizeQuestions(rawList, domain, marksPerQuestion = 1.0) {
  if (!Array.isArray(rawList)) return [];

  return rawList
    .map((q, idx) => {
      if (!q || typeof q !== "object") return null;

      const questionText = q.question || q.text || q.title || "";
      if (!questionText.trim()) return null;

      let opts = Array.isArray(q.options) ? q.options : [];
      if (opts.length < 2 && typeof q.options === "object" && q.options !== null) {
        opts = Object.values(q.options);
      }
      opts = opts.map((opt) => String(opt).trim()).filter(Boolean);

      // Ensure 4 options
      if (opts.length < 4) {
        while (opts.length < 4) {
          opts.push(`Option ${opts.length + 1}`);
        }
      } else if (opts.length > 4) {
        opts = opts.slice(0, 4);
      }

      let correctAns = q.correct_answer || q.answer || q.correctAnswer || opts[0];
      // Normalize correct answer string if it starts with "A) " or "Option A: "
      const matchedOpt = opts.find(
        (opt) =>
          opt.toLowerCase() === String(correctAns).toLowerCase() ||
          opt.toLowerCase().includes(String(correctAns).toLowerCase())
      );
      if (matchedOpt) {
        correctAns = matchedOpt;
      } else {
        correctAns = opts[0];
      }

      return {
        id: q.id ? String(q.id) : `gen_q_${idx + 1}`,
        domain: q.domain || domain || "Screening Track",
        subject: q.subject || q.topic || "Core Concepts",
        question: questionText.trim(),
        options: opts,
        correct_answer: correctAns,
        marks: Number(q.marks) || marksPerQuestion,
      };
    })
    .filter(Boolean);
}

/**
 * Get fallback preset questions matching the closest domain keyword.
 */
export function getPresetQuestionsForDomain(domainStr) {
  const domain = (domainStr || "").toLowerCase();

  if (domain.includes("ui") || domain.includes("ux") || domain.includes("design") || domain.includes("frontend")) {
    return DOMAIN_PRESETS["ui/ux"];
  }
  if (domain.includes("java") || domain.includes("oops") || domain.includes("spring")) {
    return DOMAIN_PRESETS["java"];
  }
  if (domain.includes("data") || domain.includes("analytic") || domain.includes("sql") || domain.includes("bi")) {
    return DOMAIN_PRESETS["data analytics"];
  }
  if (domain.includes("ai") || domain.includes("machine") || domain.includes("learning") || domain.includes("ml") || domain.includes("deep")) {
    return DOMAIN_PRESETS["ai/ml"];
  }
  if (domain.includes("med") || domain.includes("code") || domain.includes("health") || domain.includes("billing")) {
    return DOMAIN_PRESETS["medical coding"];
  }

  // Default to Full Stack Development
  return DOMAIN_PRESETS["full stack"];
}

/**
 * Calls Google Gemini API to generate real-time screening MCQs for a domain.
 */
export async function generateExamQuestionsWithGemini(domain, count = 10) {
  const targetDomain = domain || "Software & Technology";
  const numQuestions = Math.min(Math.max(count || 10, 5), 30);

  const prompt = `You are an expert technical interviewer and academic examination board for "${targetDomain}".
Generate exactly ${numQuestions} high-quality, professional, realistic multiple-choice screening questions.

Instructions:
1. Cover key theoretical, architectural, syntax, and practical problem-solving concepts of "${targetDomain}".
2. Each question must have exactly 4 unambiguous, well-differentiated answer options.
3. "correct_answer" must exactly match one of the 4 strings in "options".
4. Return strictly a JSON array without markdown backticks or commentary.

JSON Array Structure:
[
  {
    "id": "q1",
    "domain": "${targetDomain}",
    "subject": "Topic or Sub-category",
    "question": "Question text here?",
    "options": [
      "Option A text",
      "Option B text",
      "Option C text",
      "Option D text"
    ],
    "correct_answer": "Option A text",
    "marks": 1.0
  }
]`;

  let lastError = null;

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
      });

      if (!response.ok) {
        console.warn(`Gemini API model ${model} failed with HTTP ${response.status}`);
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const cleanJson = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsed = JSON.parse(cleanJson);
      const sanitized = sanitizeQuestions(parsed, targetDomain);

      if (sanitized.length >= 3) {
        console.log(`[Gemini AI] Successfully generated ${sanitized.length} questions for ${targetDomain} via ${model}`);
        return sanitized;
      }
    } catch (err) {
      console.warn(`Error generating questions with model ${model}:`, err.message);
      lastError = err;
    }
  }

  console.warn("[Gemini AI] Live generation fallback to presets due to:", lastError?.message || "Unavailable");
  return getPresetQuestionsForDomain(targetDomain);
}

/**
 * Gets cached exam questions or generates new ones via Gemini AI.
 */
export async function getOrGenerateExamQuestions(sessionKey, domain, count = 10) {
  const cacheKey = `sure_exam_questions_${(sessionKey || domain || "default").toLowerCase().replace(/[^a-z0-9_]/g, "_")}`;

  const stored = localStorage.getItem(cacheKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (e) {
      console.warn("Error reading cached exam questions:", e);
    }
  }

  const generated = await generateExamQuestionsWithGemini(domain, count);
  if (generated && generated.length > 0) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify(generated));
    } catch (e) {
      console.warn("Failed to cache questions:", e);
    }
  }

  return generated;
}

export const geminiQuestionService = {
  generateExamQuestionsWithGemini,
  getOrGenerateExamQuestions,
  getPresetQuestionsForDomain,
};

export default geminiQuestionService;
