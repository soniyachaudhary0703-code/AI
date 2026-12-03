
export const evaluateInterview = (answers) => {
  if (!answers || answers.length === 0) {
    return {
      overallScore: 0,
      technicalScore: 0,
      communicationScore: 0,
      strengths: [],
      improvements: []
    };
  }

  const validAnswers = answers.filter(item => item.answer?.trim());

  if (!validAnswers.length) {
    return {
      overallScore: 0,
      technicalScore: 0,
      communicationScore: 0,
      strengths: [],
      improvements: ["Attempt and complete interview answers."]
    };
  }

  const wordCounts = validAnswers.map(item =>
    item.answer.trim().split(/\s+/).length
  );

  const averageWords =
    wordCounts.reduce((sum, value) => sum + value, 0) /
    wordCounts.length;

  const score = Math.min(90, Math.round(averageWords * 2));

  return {
    overallScore: score,
    technicalScore: score,
    communicationScore: Math.min(100, score + 5),
    strengths: score >= 60
      ? ["Good answer length", "Consistent participation"]
      : ["Completed interview practice"],
    improvements: score < 60
      ? ["Add technical explanations", "Use real project examples"]
      : ["Practice advanced technical questions"]
  };
};
