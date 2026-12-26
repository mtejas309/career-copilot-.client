export function matchSkills(resume, requirements) {
  const skills = [...new Set(requirements.split(/[,;\n]/).map(s => s.trim().toLowerCase()).filter(Boolean))]
  const text = ' ' + resume.toLowerCase().replace(/[^\p{L}\p{N}+#.]+/gu, ' ').replace(/\. /g, ' ') + ' '
  const present = skills.filter(skill => text.includes(' ' + skill + ' '))
  return { present, missing: skills.filter(skill => !present.includes(skill)) }
}
