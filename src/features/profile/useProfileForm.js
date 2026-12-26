import { apiMessage } from '../../api/errors'
import { useState, useEffect } from 'react'
import { getProfile, updateProfile } from '../../api/profile'
import { useAuth } from '../../context/authContextValue'
import { useToast } from '../../hooks/useToast'

export function useProfileForm() {
  const { user } = useAuth()
  const [form, setForm] = useState({
    name: '',
    education: '',
    skills: [],
    interests: [],
    careerGoal: '',
    salaryGoal: '',
    dailyStudyHours: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const notify = useToast()
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    getProfile(controller.signal)
      .then((res) => {
        if (!active) return
        const d = res.data || {}
        setForm({
          name: user?.name || '',
          education: d.education || '',
          skills: d.skills || [],
          interests: d.interests || [],
          careerGoal: d.careerGoal || '',
          salaryGoal: d.salaryGoal ?? '',
          dailyStudyHours: d.dailyStudyHours ?? '',
        })
      })
      .catch(() => { if (active) setError('Unable to load profile. Refresh to try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      controller.abort()
    }
  }, [user])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const setTags = (field, tags) => {
    setForm(prev => ({ ...prev, [field]: tags }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await updateProfile({
        education: form.education,
        skills: form.skills,
        interests: form.interests,
        careerGoal: form.careerGoal,
        salaryGoal: form.salaryGoal ? Number(form.salaryGoal) : null,
        dailyStudyHours: form.dailyStudyHours ? Number(form.dailyStudyHours) : null,
      })
      notify('Profile saved successfully ✓')
    } catch (err) {
      setError(apiMessage(err, 'Failed to save profile.'))
    } finally {
      setSaving(false)
    }
  }

  return {
    form, loading, saving, error, handleChange, setTags, handleSubmit,
  }
}
