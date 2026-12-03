export const evaluateAnswer = async (question, answer, skipped = false) => {
  if (skipped || !answer || !answer.trim()) {
    return {
      score: 0,
      technicalScore: 0,
      communicationScore: 0,
      reliable: false,
      feedback: skipped
        ? "Question was skipped by the candidate. No score awarded."
        : "Unable to evaluate reliably: No spoken or written response was captured."
    };
  }

  const cleanAnswer = answer.trim();
  const wordCount = cleanAnswer.split(/\s+/).length;

  // Guardrail: Very short or noise transcripts cannot be evaluated reliably
  if (wordCount < 4) {
    return {
      score: 10,
      technicalScore: 10,
      communicationScore: 15,
      reliable: false,
      feedback: "Unable to evaluate reliably: Transcript is too brief (< 4 words) to assess technical depth or clarity."
    };
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are a senior technical interviewer evaluating candidate transcripts.
              Evaluate against: Technical Accuracy, Depth, Clarity, and Relevance.
              If the transcript is incoherent or off-topic, mark reliable: false.
              Return ONLY valid JSON:
              {
                "score": 0-100,
                "technicalScore": 0-100,
                "communicationScore": 0-100,
                "reliable": boolean,
                "feedback": "2-3 concise sentences explaining strengths and gaps"
              }`
            },
            {
              role: "user",
              content: `Question: ${question}\nCandidate Transcript: ${cleanAnswer}`
            }
          ],
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) throw new Error("OpenAI API request failed");

      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);

      return {
        score: Math.max(0, Math.min(100, Number(result.score) || 0)),
        technicalScore: Math.max(0, Math.min(100, Number(result.technicalScore) || 0)),
        communicationScore: Math.max(0, Math.min(100, Number(result.communicationScore) || 0)),
        reliable: result.reliable !== false,
        feedback: String(result.feedback || "Answer evaluated against technical and clarity criteria.")
      };
    } catch (error) {
      console.error("AI evaluation fallback triggered:", error.message);
    }
  }

  // Deterministic Rule-Based Fallback Evaluator (Keyword & Structure Heuristic)
  const techKeywords = [
    "component", "state", "props", "hook", "async", "promise", "event", "loop",
    "middleware", "api", "database", "index", "schema", "scalability", "complexity",
    "performance", "memory", "security", "token", "architecture", "example", "because"
  ];
  const lower = cleanAnswer.toLowerCase();
  const matchedKeywords = techKeywords.filter((kw) => lower.includes(kw)).length;

  const lengthScore = Math.min(50, wordCount * 1.5);
  const keywordBonus = Math.min(40, matchedKeywords * 8);
  const score = Math.round(Math.min(92, Math.max(25, lengthScore + keywordBonus)));
  const communicationScore = Math.round(Math.min(95, Math.max(30, lengthScore + 25)));

  return {
    score,
    technicalScore: score,
    communicationScore,
    reliable: true,
    feedback: matchedKeywords >= 2
      ? `Good coverage of core concepts (${matchedKeywords} key technical indicators detected). Expanding with trade-offs or concrete examples would strengthen depth.`
      : "Response captured clearly, but lacks specific technical terminology or architectural examples. Try structuring answers with Definition → Example → Trade-off."
  };
};