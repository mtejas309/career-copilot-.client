import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/authContextValue'
import api from '../../api/axios'
import { endpoints } from '../../api/endpoints'
import Button from '../../shared/ui/Button'
import FormField from '../../shared/ui/FormField'
import { EmptyState, ErrorState } from '../../shared/ui/Feedback'
import { matchSkills } from './skills'
import { readList, saveList } from '../../shared/records'

const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']

function Match() {
  const [resume, setResume] = useState('')
  const [description, setDescription] = useState('')
  const [requirements, setRequirements] = useState('')
  const { present, missing } = matchSkills(resume, requirements)
  const total = present.length + missing.length
  return (
    <section className="surface space-y-3 p-5">
      <h2 className="font-semibold">Resume and job description</h2>
      <p className="text-sm">Local keyword check only. Select skills from the description to check exact phrases. No ATS score or hiring prediction.</p>
      {resume.trim() && <details>
        <summary className="cursor-pointer font-medium">ATS text checklist</summary>
        <p>Check the extracted text for recognizable contact details and common section headings.</p>
        {Object.entries({
          Email: /\S+@\S+\.\S+/,
          Experience: /\b(experience|employment|work history)\b/i,
          Education: /\beducation\b/i,
          Skills: /\b(skills|technologies)\b/i,
        }).map(([name, pattern]) => <p key={name}>{name} - {pattern.test(resume) ? 'Detected' : 'Review'}</p>)}
      </details>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Resume text<textarea className="field-input" rows={5} value={resume} onChange={e => setResume(e.target.value)} /></label>
        <label>Job description<textarea className="field-input" rows={5} value={description} onChange={e => setDescription(e.target.value)} /></label>
      </div>
      <FormField label="Required skills, separated by commas" value={requirements} onChange={e => setRequirements(e.target.value)} />
      {description && <Button variant="secondary" onClick={() => setRequirements(description.match(/\b(?:JavaScript|React|TypeScript|Java|Python|SQL|AWS|Azure|Docker|Kubernetes|Node\.js|HTML|CSS|Git|Go|Rust|GraphQL|Excel|Figma)\b/gi)?.join(', ') || '')}>Extract common skills</Button>}
      {total > 0 && resume && <div aria-live="polite">
        <progress className="w-full accent-violet-600" aria-label="Skill coverage" value={present.length} max={total} />
        <p>Found {present.length} of {total} - {present.join(', ') || 'None'}</p>
        <p>Review gaps - {missing.join(', ') || 'None'}</p>
      </div>}
    </section>
  )
}

export default function Jobs() {
  const { user } = useAuth()
  const key = 'applications:' + user.id
  const [rows, setRows] = useState(() => readList(key))
  const [query, setQuery] = useState('')
  const [company, setCompany] = useState('')
  const [error, setError] = useState('')
  const roadmap = useQuery({ queryKey: [endpoints.roadmap], queryFn: ({ signal }) => api.get(endpoints.roadmap, { signal }), select: response => response.data })
  const goals = roadmap.data?.weeks?.flatMap(w => w.goals || []) || []
  function save(next) {
    if (!saveList(key, next)) { setError('Browser storage unavailable. Changes were not saved.'); return false }
    setRows(next)
    setError('')
    return true
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
      <section className="surface space-y-3 p-5">
        <h2 className="font-semibold">Career progress</h2>
        <p>{roadmap.isPending ? 'Loading goals...' : roadmap.isError && roadmap.error.response?.status !== 404
          ? 'Unable to load roadmap progress.' : goals.length ? goals.filter(g => g.completed).length + ' of ' + goals.length + ' roadmap goals completed' : 'No roadmap goals yet.'}</p>
        <div className="flex flex-wrap gap-3 text-sm">{stages.map(stage => <span key={stage}>{stage} - {rows.filter(row => row.stage === stage).length}</span>)}</div>
      </section>
      <form className="surface space-y-4 p-5" onSubmit={e => {
        e.preventDefault()
        if (query.trim() && company.trim() && save([{ id: crypto.randomUUID(), role: query.trim(), company: company.trim(), stage: 'Saved', date: new Date().toLocaleDateString() }, ...rows])) setCompany('')
      }}>
        <h2 className="font-semibold">Find and track jobs</h2>
        <FormField label="Role or keywords" required maxLength={150} value={query} onChange={e => setQuery(e.target.value)} />
        {query.trim() && <a className="block text-sm underline" target="_blank" rel="noreferrer"
          href={'https://www.linkedin.com/jobs/search/?keywords=' + encodeURIComponent(query)}>Search LinkedIn Jobs in a new tab</a>}
        <FormField label="Company" required maxLength={150} value={company} onChange={e => setCompany(e.target.value)} />
        <p className="text-sm">Saved on this browser only, including after logout. Avoid shared devices.</p>
        <Button type="submit">Track job</Button>
        {error && <ErrorState>{error}</ErrorState>}
      </form>
      {!rows.length && <EmptyState>No tracked jobs yet.</EmptyState>}
      {rows.map(row => <article key={row.id} className="surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div><strong>{row.role}</strong><p>{row.company} - {row.date}</p></div>
        <select className="rounded-lg border bg-white p-2 dark:bg-gray-900" aria-label={'Stage for ' + row.role} value={row.stage}
          onChange={e => save(rows.map(item => item.id === row.id ? { ...item, stage: e.target.value } : item))}>
          {stages.map(stage => <option key={stage}>{stage}</option>)}
        </select>
        <Button variant="secondary" onClick={() => save(rows.filter(item => item.id !== row.id))}>Remove</Button>
      </article>)}
      <Match />
    </div>
  )
}
