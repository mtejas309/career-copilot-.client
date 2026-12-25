import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue'
import { useCareer, useCareerWrite } from '../../api/career'
import { readList } from '../../shared/records'
import Button from '../../shared/ui/Button'
import { ErrorState } from '../../shared/ui/Feedback'

const stages = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']
const panel = 'surface space-y-4 p-5'
const link = 'font-semibold text-violet-700 underline dark:text-violet-300'

function Analytics() {
  const { data, isError } = useCareer('analytics')
  if (isError) return <ErrorState>Career analytics unavailable.</ErrorState>
  if (!data) return <p>Loading progress...</p>
  return (
    <section className={panel}>
      <h2 className="text-lg font-bold">Career progress</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [data.completed + ' / ' + data.goals, 'Roadmap goals'],
          [data.days, 'Study plans'],
          [data.interviews, 'Saved interviews'],
          [
            data.averageScore == null ? '-' : Math.round(data.averageScore) + '/100',
            'Average score',
          ],
        ].map(([value, label]) => (
          <div key={label} className="rounded-xl bg-violet-50 p-3 dark:bg-violet-950">
            <strong className="block text-xl">{value}</strong>
            {label}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {stages.map((s) => (
          <span key={s}>
            {s} <strong>{data.stages[s] || 0}</strong>
          </span>
        ))}
      </div>
    </section>
  )
}

function Match() {
  const history = useCareer('matches')
  const save = useCareerWrite('matches')
  return (
    <section className={panel}>
      <h2 className="text-lg font-bold">Resume and job description</h2>
      <p>
        Heuristic ATS estimate only. Keyword coverage contributes 60 points. Email, experience,
        education and skills each contribute 10. Employers use their own criteria.
      </p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const { title, description, resume, skills } = Object.fromEntries(
            new FormData(e.currentTarget),
          )
          save.mutate({
            data: {
              title,
              description,
              resume: resume.trim() || undefined,
              skills: skills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            },
          })
        }}
      >
        <label className="block">
          Target role
          <input className="field-input" name="title" required maxLength={150} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Resume text
            <textarea
              className="field-input"
              name="resume"
              rows={5}
              placeholder="Leave blank to use your latest upload"
              maxLength={50000}
            />
          </label>
          <label>
            Job description
            <textarea
              className="field-input"
              name="description"
              rows={5}
              required
              maxLength={30000}
            />
          </label>
        </div>
        <label className="block">
          Additional required skills, separated by commas
          <input className="field-input" name="skills" />
        </label>
        <p>
          We save the role, skill matches and section checks. The pasted text is used for this
          comparison only.
        </p>
        <Button type="submit" busy={save.isPending}>
          Compare and save
        </Button>
      </form>
      {save.isError && (
        <ErrorState>
          {save.error.response?.status === 409
            ? 'Upload or paste a resume first.'
            : save.error.response?.status === 400
              ? 'Check the fields and add required skills if none were recognized.'
              : 'Could not update reports.'}
        </ErrorState>
      )}
      {history.isError && <ErrorState>Reports unavailable.</ErrorState>}
      {history.data?.map(({ id, title, report: r, createdAt }, i) => (
        <details key={id} open={i === 0} className="border-t pt-3">
          <summary className="cursor-pointer font-semibold">
            {title} &middot; Estimated {r.score}/100 &middot;{' '}
            {new Date(createdAt).toLocaleDateString()}
          </summary>
          <div className="mt-3 space-y-2">
            <progress
              aria-label="Skill coverage"
              className="w-full accent-violet-600"
              max="100"
              value={r.coverage}
            />
            <p>
              Matched {r.coverage}% &middot; {r.present.join(', ') || 'None'}
            </p>
            <p>Skill gaps &middot; {r.missing.join(', ') || 'None detected'}</p>
            <p>
              Review sections &middot;{' '}
              {Object.keys(r.checks)
                .filter((k) => !r.checks[k])
                .join(', ') || 'All four signals detected'}
            </p>
            <div className="flex gap-4">
              <Link className={link} to="/dashboard/roadmap">
                Open roadmap
              </Link>
              <button
                className="underline"
                disabled={save.isPending}
                onClick={() => save.mutate({ method: 'delete', id })}
              >
                Delete report
              </button>
            </div>
          </div>
        </details>
      ))}
    </section>
  )
}

export default function Jobs() {
  const { user } = useAuth()
  const [legacy] = useState(() => readList('applications:' + user.id))
  const terms = new URLSearchParams(useLocation().state?.search)
  const [query, setQuery] = useState(() => (terms.get('keywords') || '').slice(0, 150))
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState(() => (terms.get('location') || '').slice(0, 150))
  const search = useCareerWrite('search')
  const apps = useCareer('applications')
  const edit = useCareerWrite('applications')
  const rows = apps.data || []
  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 text-sm text-gray-900 sm:p-8 dark:text-gray-100 [overflow-wrap:anywhere]">
      <Analytics />
      <section className={panel}>
        <h2 className="text-lg font-bold">Find and track jobs</h2>
        <p>
          Search up to 30 matches from Stripe, Cloudflare and GitLab via Greenhouse. Listings
          refresh every five minutes.
        </p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            search.mutate({ data: { query, location } })
          }}
        >
          <label className="min-w-0 flex-1">
            Role or keywords
            <input
              className="field-input"
              required
              maxLength={150}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            Location
            <input
              className="field-input"
              maxLength={150}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={!query.trim()} busy={search.isPending}>
            Search openings
          </Button>
        </form>
        {query.trim() && (
          <a
            className={link}
            target="_blank"
            rel="noreferrer"
            href={
              'https://www.linkedin.com/jobs/search/?' +
              new URLSearchParams({ keywords: query, location })
            }
          >
            Search LinkedIn
          </a>
        )}
        {search.isError && <ErrorState>Unable to search job boards. Try again later.</ErrorState>}
        {search.data?.unavailable.length > 0 && (
          <p>Unavailable boards &middot; {search.data.unavailable.join(', ')}</p>
        )}
        {search.data?.jobs.length === 0 && (
          <p>No matching openings. Try fewer keywords or another location.</p>
        )}
        <div className="max-h-96 overflow-auto">
          {search.data?.jobs.map(({ role, company, url, location }) => {
            const saved = rows.some((r) => r.url === url)
            return (
              <article
                key={url}
                className="flex flex-wrap items-center justify-between gap-3 border-t py-3"
              >
                <div>
                  <a className={link} href={url} target="_blank" rel="noreferrer">
                    {role}
                  </a>
                  <p>
                    {company} &middot; {location}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={saved || edit.isPending}
                  onClick={() => edit.mutate({ data: { role, company, url } })}
                >
                  {saved ? 'Tracked' : 'Track opening'}
                </Button>
              </article>
            )
          })}
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            edit.mutate({ data: { role: query, company } }, { onSuccess: () => setCompany('') })
          }}
        >
          <label className="block">
            Company for manual tracking
            <input
              className="field-input"
              required
              maxLength={150}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </label>
          <Button type="submit" disabled={!query.trim() || !company.trim() || edit.isPending}>
            Track job
          </Button>
        </form>
        <p>Tracking saves the role to your account. Apply directly on the employer site.</p>
        {edit.isError && <ErrorState>Could not save your changes.</ErrorState>}
      </section>
      <section className={panel}>
        <h2 className="text-lg font-bold">Applications</h2>
        {apps.isError ? (
          <ErrorState>Applications unavailable.</ErrorState>
        ) : apps.isPending ? (
          <p>Loading...</p>
        ) : (
          !rows.length && <p>No tracked jobs yet.</p>
        )}
        {rows.map((row) => (
          <article
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
          >
            <div>
              {row.url ? (
                <a className={link} target="_blank" rel="noreferrer" href={row.url}>
                  {row.role}
                </a>
              ) : (
                <strong>{row.role}</strong>
              )}
              <p>
                {row.company} &middot; {new Date(row.createdAt).toLocaleDateString()}
              </p>
            </div>
            <select
              className="rounded-lg border bg-white p-2 dark:bg-gray-900"
              aria-label={'Stage for ' + row.role}
              value={row.stage}
              disabled={edit.isPending}
              onChange={(e) =>
                edit.mutate({ method: 'patch', id: row.id, data: { stage: e.target.value } })
              }
            >
              {stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
            <button
              className="underline"
              disabled={edit.isPending}
              onClick={() => {
                if (window.confirm('Remove this application?'))
                  edit.mutate({ method: 'delete', id: row.id })
              }}
            >
              Remove
            </button>
          </article>
        ))}
        {legacy.length > 0 && (
          <details>
            <summary>Earlier jobs on this browser</summary>
            {legacy.map(({ id, role, company, stage, date }) => (
              <p key={id}>
                {role} &middot; {company} &middot; {stage} &middot; {date}{' '}
                <button
                  disabled={
                    edit.isPending || rows.some((r) => r.role === role && r.company === company)
                  }
                  className={link}
                  onClick={() => edit.mutate({ data: { role, company, stage } })}
                >
                  Copy to account
                </button>
              </p>
            ))}
          </details>
        )}
      </section>
      <Match />
    </div>
  )
}
