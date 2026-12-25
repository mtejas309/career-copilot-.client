export function goalProgress(roadmap) {
  const goals = roadmap?.weeks?.flatMap(week => week.goals || []) || []
  const done = goals.filter(goal => goal.completed).length
  const next = goals.find(goal => !goal.completed)
  return { total: goals.length, done, next, percent: goals.length ? Math.round(done * 100 / goals.length) : 0 }
}

export function nextStep(roadmap, resume) {
  const { total, next } = goalProgress(roadmap)
  if (next) return ['Continue your roadmap', next.title, 'roadmap', 'View goals']
  if (total) return ['Roadmap complete', 'Put your skills into practice with a mock interview.', 'interview', 'Practice now']
  if (!resume) return ['Start with your resume', 'Find strengths and skill gaps before building a learning plan.', 'resume', 'Upload resume']
  if (!resume.analysisJson) return ['Your resume is saved', 'Retry the analysis to review your skills and recommendations.', 'resume', 'Review resume']
  return ['Plan your next move', 'Use your resume and profile to build a weekly learning plan.', 'roadmap', 'Create roadmap']
}
