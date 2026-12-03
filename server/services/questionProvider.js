const questionDataset = [
  // React.js
  { id: "q1", topic: "React.js", category: "Technical", difficulty: "Easy", question: "What is the Virtual DOM in React and how does it improve rendering performance?" },
  { id: "q2", topic: "React.js", category: "Technical", difficulty: "Medium", question: "Explain the difference between useMemo and useCallback with a practical example." },
  { id: "q3", topic: "React.js", category: "Projects", difficulty: "Hard", question: "How do you prevent unnecessary re-renders and optimize state management in a large-scale React application?" },

  // JavaScript
  { id: "q4", topic: "JavaScript", category: "Technical", difficulty: "Easy", question: "Explain closures in JavaScript and give one real-world use case." },
  { id: "q5", topic: "JavaScript", category: "Technical", difficulty: "Medium", question: "How does the JavaScript Event Loop handle microtasks versus macrotasks?" },
  { id: "q6", topic: "JavaScript", category: "Technical", difficulty: "Hard", question: "Explain prototypal inheritance and how 'this' binding works across regular and arrow functions." },

  // Node.js & Express
  { id: "q7", topic: "Node.js", category: "Technical", difficulty: "Easy", question: "What is non-blocking I/O in Node.js and why is it suitable for scalable APIs?" },
  { id: "q8", topic: "Express.js", category: "Technical", difficulty: "Medium", question: "How does middleware execution order work in Express.js, and how do you structure centralized error handling?" },
  { id: "q9", topic: "Node.js", category: "Projects", difficulty: "Hard", question: "How would you secure a Node.js REST API against rate-limiting abuse, injection, and token hijacking?" },

  // MongoDB & SQL
  { id: "q10", topic: "MongoDB", category: "Technical", difficulty: "Easy", question: "When would you choose embedded documents over referencing in MongoDB schema design?" },
  { id: "q11", topic: "MongoDB", category: "Technical", difficulty: "Medium", question: "How do compound indexes work in MongoDB, and how do you diagnose a slow query?" },
  { id: "q12", topic: "SQL", category: "Technical", difficulty: "Medium", question: "Explain ACID properties and the difference between INNER JOIN and LEFT JOIN." },

  // System Design & DSA
  { id: "q13", topic: "DSA", category: "Technical", difficulty: "Medium", question: "Compare hash maps and binary search trees in terms of time complexity and memory trade-offs." },
  { id: "q14", topic: "System Design", category: "Job Description", difficulty: "Hard", question: "Design a URL shortener or notification service. How do you handle high read throughput and database scaling?" },

  // Behavioral, HR, Resume & Company (MargdarshakAI Readiness Categories)
  { id: "q15", topic: "Behavioral", category: "Behavioral", difficulty: "Easy", question: "Tell me about a challenging bug or deadline you faced in a project and how you resolved it." },
  { id: "q16", topic: "Resume & Projects", category: "Resume", difficulty: "Medium", question: "Walk me through the architecture of your most complex full-stack project and the key trade-offs you made." },
  { id: "q17", topic: "HR & Company", category: "Company", difficulty: "Easy", question: "Why are you interested in building AI-driven developer or career readiness products?" }
];

/**
 * Isolated Question Provider Adapter
 * Simulates MargdarshakAI Readiness Question Bank with filtering by topics, difficulty, and count.
 */
export const fetchQuestionsFromAdapter = ({ topics = [], difficulty = "All", count = 5 }) => {
  let pool = [...questionDataset];

  if (topics.length > 0) {
    const filteredByTopic = pool.filter((q) =>
      topics.some((t) => q.topic.toLowerCase().includes(t.toLowerCase()) || q.category.toLowerCase() === t.toLowerCase())
    );
    if (filteredByTopic.length > 0) pool = filteredByTopic;
  }

  if (difficulty && difficulty !== "All") {
    const filteredByDiff = pool.filter((q) => q.difficulty.toLowerCase() === difficulty.toLowerCase());
    if (filteredByDiff.length > 0) pool = filteredByDiff;
  }

  // Shuffle deterministically or randomly for variety
  const shuffled = pool.sort(() => 0.5 - Math.random());

  // If fewer questions match strict filter, backfill from general dataset without duplicates
  if (shuffled.length < count) {
    const existingIds = new Set(shuffled.map((q) => q.id));
    const backfill = questionDataset.filter((q) => !existingIds.has(q.id));
    shuffled.push(...backfill);
  }

  return shuffled.slice(0, Math.max(1, Math.min(10, Number(count) || 5)));
};