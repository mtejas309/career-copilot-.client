import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, FileSearch, Route, Mic, Sparkles, ChevronDown, Target, TrendingUp } from 'lucide-react'
import BrandMark from '../../shared/ui/BrandMark'
import './landing.css'

const paths = {
  'Frontend developer': ['Build a responsive layout', 'Connect a React app to an API', 'Test and deploy your app'],
  'Data analyst': ['Clean a sales dataset', 'Find trends with SQL', 'Present a dashboard'],
  'Backend developer': ['Design a database schema', 'Build a REST API', 'Test access controls'],
}

const agents = [
  [Target, 'Job Readiness', 'See your estimated readiness score and which skills to strengthen for your target role.'],
  [CalendarDays, 'Daily Study Plan', 'Turn pending goals into study sessions that fit the time you have today.'],
  [TrendingUp, 'Career Path', 'Explore possible next roles and compare the skills you’d need for each.'],
  [Mic, 'Mock Interview', 'Practice questions tailored to your role and get feedback on your answers.'],
]

const steps = [
  [FileSearch, 'Find your skill gaps', 'Add your target role and resume. Review the skills Roleward picks up and see where to focus.'],
  [Route, 'Plan your week', 'Set your study hours and generate a roadmap. Turn weekly goals into a daily study plan.'],
  [Mic, 'Practice for interviews', 'Rehearse role-specific questions, get feedback and review your readiness with your AI mentor.'],
]

function SectionLinks() {
  return (
    <>
      <a href="#preview">Roadmap</a>
      <a href="#agents">AI mentor &amp; agents</a>
      <a href="#how-it-works">How it works</a>
    </>
  )
}

export default function Landing() {
  const [role, setRole] = useState(Object.keys(paths)[0])
  return (
    <div id="top" className="roleward-home min-h-screen overflow-x-clip">
      <header className="glass-header fixed inset-x-0 top-0 z-50">
        <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-4 md:px-8 lg:px-10">
          <a href="#top" className="flex items-center gap-2 text-lg font-bold tracking-tight md:text-xl"><BrandMark size={32} />Roleward</a>
          <div className="order-last flex h-10 w-full items-center justify-between text-xs text-slate-300 sm:justify-center sm:gap-8 sm:text-sm md:order-none md:w-auto md:gap-5 lg:gap-9">
            <SectionLinks />
          </div>
          <div className="flex h-16 items-center gap-3 text-sm font-medium md:h-20 md:gap-6">
            <Link to="/login">Log in</Link>
            <Link to="/signup" className="glass-action rounded-full px-3 py-2.5 md:px-5">Get started</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-5 md:px-10">
        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="relative z-10">
            <a href="#agents" className="flex w-fit items-center gap-2 text-sm font-medium text-violet-300"><Sparkles size={17} /> AI career mentor &amp; 4 agents</a>
            <h1 className="my-6 text-[clamp(2.55rem,5.6vw,4.9rem)] leading-[1.04] font-semibold tracking-[-.065em]">
              A clear path to<br /><span className="ink">your next role.</span>
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-slate-300">Roleward uses your resume to spot skill gaps, build a weekly plan and help you practice for interviews.</p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link className="primary" to="/signup">Build my roadmap <ArrowRight size={18} /></Link>
            </div>
          </div>
          <div id="preview" className="plan-card relative w-full rounded-3xl p-6 sm:p-9">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Route className="text-violet-300" size={21} /> Sample roadmap</h2>
              <span className="text-sm text-slate-400">3 weeks</span>
            </div>
            <label className="relative block">
              <span className="sr-only">Target role</span>
              <select value={role} onChange={event => setRole(event.target.value)}
                className="w-full cursor-pointer appearance-none rounded-xl border border-white/15 bg-[#222238] px-4 py-3 font-medium">
                {Object.keys(paths).map(name => <option key={name}>{name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute top-4 right-4 text-violet-300" size={18} />
            </label>
            <ol aria-live="polite" className="mt-7">
              {paths[role].map((task, i) => (
                <li key={task} className="relative flex items-start gap-4 pb-7 last:pb-0">
                  {i < 2 && <span className="absolute top-9 bottom-0 left-[17px] border-l border-violet-300/25" />}
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-violet-300/25 bg-violet-400/10 text-sm text-violet-200">{i+1}</span>
                  <div><p className="mb-1 text-xs font-medium tracking-widest text-teal-200">WEEK {i+1}</p>{task}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section id="agents" className="grid gap-10 border-t border-white/10 py-14 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Meet your AI Career Mentor</h2>
            <p className="mt-4 max-w-md leading-relaxed text-slate-300">Ask about your next step. Your mentor draws on your profile, roadmap and recent conversations to suggest what to work on.</p>
            <div className="mt-7 rounded-2xl border border-white/10 bg-white/[.03] p-5 text-sm leading-relaxed">
              <p className="mb-4 text-xs uppercase tracking-widest text-slate-400">Example conversation</p>
              <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-violet-600/30 px-4 py-3">I know React basics. What can I build in an hour?</p>
              <p className="mt-5 flex gap-3 text-slate-200"><Sparkles className="shrink-0 text-teal-200" size={18} />Try a job search filter. Spend 20 minutes rendering a list, 25 adding a search box and 15 testing empty results. That covers state and list rendering in one project.</p>
            </div>
          </div>
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Four AI agents</h2>
            <div className="divide-y divide-white/10">
              {agents.map(([Icon, name, description]) => (
                <article key={name} className="flex gap-4 py-5">
                  <Icon className="mt-1 shrink-0 text-violet-300" size={21} />
                  <div>
                    <h3 className="font-medium">{name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="how-it-works" className="border-t border-white/10 py-14">
          <h2 className="text-4xl font-semibold tracking-tight">How it works</h2>
          <div className="my-10 grid gap-10 md:grid-cols-3">
            {steps.map(([Icon, title, copy]) => (
              <article key={title}>
                <Icon className="text-violet-300" size={28} />
                <h3 className="mt-5 mb-2 text-xl font-medium">{title}</h3>
                <p className="leading-relaxed text-slate-400">{copy}</p>
              </article>
            ))}
          </div>
          <Link className="primary" to="/signup">Get started free <ArrowRight size={18} /></Link>
        </section>
      </main>
      <footer className="border-t border-white/10 bg-white/[.02]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-9 text-sm text-slate-300 md:px-10">
          <span className="flex items-center gap-2"><BrandMark size={24} />© {new Date().getFullYear()} Roleward</span>
          <nav aria-label="Footer" className="order-last flex w-full flex-wrap gap-x-5 gap-y-3 md:order-none md:w-auto">
            <SectionLinks />
          </nav>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}
