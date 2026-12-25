import FormField from '../../shared/ui/FormField'
import TagInput from '../../shared/ui/TagInput'
import { useProfileForm } from './useProfileForm'
import Button from '../../shared/ui/Button'
import { ErrorState } from '../../shared/ui/Feedback'
import { SkeletonProfileSection } from '../../shared/ui/Skeleton'

const SKILL_SUGGESTIONS = [
  'JavaScript', 'Python', 'React', 'Node.js', 'SQL', 'TypeScript',
  'AWS', 'Docker', 'Machine Learning', 'Data Analysis', 'Java', 'Go',
]

export default function Profile() {
  const {
    form, loading, saving, error, handleChange, setTags, handleSubmit,
  } = useProfileForm()
  const cardClass = 'surface p-6'
  const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
  const headingClass = "text-gray-900 dark:text-white font-medium"

  if (loading) {
    return (
      <div className="p-4 sm:p-8 max-w-2xl space-y-6">
        <SkeletonProfileSection />
        <SkeletonProfileSection />
        <SkeletonProfileSection />
        <SkeletonProfileSection />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <div className="mb-8">
        <p className="text-gray-500 dark:text-gray-400">Your AI mentor uses this to personalize everything. Keep it updated.</p>
      </div>

      {error && <ErrorState>{error}</ErrorState>}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className={`${cardClass} space-y-5`}>
          <h2 className={headingClass}>Basic Info</h2>
          <FormField label="Education" type="text" name="education" value={form.education}
            onChange={handleChange} placeholder="e.g. B.Tech Computer Science, MIT" />
        </div>

        {/* Skills */}
        <div className={cardClass}>
          <h2 className={`${headingClass} mb-4`}>Current Skills</h2>
          <TagInput label="Add skill" tags={form.skills} onChange={tags => setTags('skills', tags)}
            placeholder="Type a skill and press Enter" suggestions={SKILL_SUGGESTIONS} />
        </div>

        <div className={cardClass}>
          <h2 className="mb-4 font-medium">Interests</h2>
          <TagInput label="Add interest" tags={form.interests} onChange={tags => setTags('interests', tags)}
            placeholder="e.g. AI, Web Dev, Open Source" tone="blue" />
        </div>

        {/* Career Goals */}
        <div className={`${cardClass} space-y-5`}>
          <h2 className={headingClass}>Career Goals</h2>
          <FormField label="Career Goal" type="text" name="careerGoal" value={form.careerGoal}
            onChange={handleChange} placeholder="e.g. Senior Full-Stack Engineer at a product company" />
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Salary Goal (₹ / $)" type="number" name="salaryGoal" value={form.salaryGoal}
              onChange={handleChange} placeholder="e.g. 1200000" />
            <div>
              <label htmlFor="dailyStudyHours" className={labelClass}>Daily Study Hours</label>
              <select
                id="dailyStudyHours" name="dailyStudyHours"
                value={form.dailyStudyHours}
                onChange={handleChange}
                className="field-input"
              >
                <option value="">Select</option>
                {[0.5, 1, 1.5, 2, 2.5, 3, 4, 5].map((h) => (
                  <option key={h} value={h}>{h} hr{h === 1 ? '' : 's'}/day</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <Button type="submit" busy={saving} className="w-full">
          {saving ? 'Saving…' : 'Save Profile'}
        </Button>
      </form>
    </div>
  )
}
