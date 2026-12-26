import ConnectionStatus from './shared/ui/ConnectionStatus'
import { QueryClientProvider } from '@tanstack/react-query'
import { queries } from './api/query'
import ErrorBoundary from './shared/ui/ErrorBoundary'
import ToastProvider from './shared/ui/ToastProvider'
import { LoadingState } from './shared/ui/Feedback'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { LazyMotion, domAnimation, AnimatePresence, m as motion, useReducedMotion } from 'framer-motion'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { springs } from './hooks/useMotion'
import ProtectedRoute from './features/auth/ProtectedRoute'
import AdminRoute from './features/admin/AdminRoute'
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout'))

const Landing        = lazy(() => import('./features/dashboard/Landing'))
const Signup         = lazy(() => import('./features/auth/Signup'))
const Login          = lazy(() => import('./features/auth/Login'))
const DashboardHome  = lazy(() => import('./features/dashboard/DashboardHome'))
const ResumeAnalysis = lazy(() => import('./features/resume/ResumeAnalysis'))
const Roadmap        = lazy(() => import('./features/learning/Roadmap'))
const Chat           = lazy(() => import('./features/chat/Chat'))
const Profile        = lazy(() => import('./features/profile/Profile'))
const AdminDashboard = lazy(() => import('./features/admin/AdminDashboard'))
const JobReadiness   = lazy(() => import('./features/career/JobReadiness'))
const DailyStudyPlan = lazy(() => import('./features/learning/DailyStudyPlan'))
const CareerPath     = lazy(() => import('./features/career/CareerPath'))
const Workflows = lazy(() => import('./features/agents/Workflows'))
const Jobs           = lazy(() => import('./features/jobs/Jobs'))
const MockInterview  = lazy(() => import('./features/interview/MockInterview'))

function PageWrapper({ children }) {
  const reduced = useReducedMotion()
  const pageVariants = {
    initial: { opacity: reduced ? 1 : 0, y: reduced ? 0 : 10 },
    animate: { opacity: 1, y: 0, transition: reduced ? { duration: 0 } : springs.page },
    exit:    { opacity: reduced ? 1 : 0, y: reduced ? 0 : -6, transition: reduced ? { duration: 0 } : { duration: 0.14, ease: 'easeIn' } },
  }
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className="h-full">
      <ErrorBoundary>
        <Suspense fallback={<LoadingState />}>{children}</Suspense>
      </ErrorBoundary>
    </motion.div>
  )
}

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname.startsWith('/dashboard') ? '/dashboard' : location.pathname}>
        <Route path="/" element={<PageWrapper><Landing /></PageWrapper>} />
        <Route path="/signup" element={<PageWrapper><Signup /></PageWrapper>} />
        <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <ErrorBoundary>
                <Suspense fallback={<LoadingState />}><DashboardLayout /></Suspense>
              </ErrorBoundary>
            </ProtectedRoute>
          }
        >
          <Route index element={<PageWrapper><DashboardHome /></PageWrapper>} />
          <Route path="resume" element={<PageWrapper><ResumeAnalysis /></PageWrapper>} />
          <Route path="roadmap" element={<PageWrapper><Roadmap /></PageWrapper>} />
          <Route path="chat" element={<PageWrapper><Chat /></PageWrapper>} />
          <Route path="workflows" element={<PageWrapper><Workflows /></PageWrapper>} />
          <Route path="jobs" element={<PageWrapper><Jobs /></PageWrapper>} />
          <Route path="profile" element={<PageWrapper><Profile /></PageWrapper>} />
          <Route path="job-readiness" element={<PageWrapper><JobReadiness /></PageWrapper>} />
          <Route path="daily-plan"    element={<PageWrapper><DailyStudyPlan /></PageWrapper>} />
          <Route path="career-path"   element={<PageWrapper><CareerPath /></PageWrapper>} />
          <Route path="interview"     element={<PageWrapper><MockInterview /></PageWrapper>} />
          <Route
            path="admin"
            element={
              <AdminRoute>
                <PageWrapper><AdminDashboard /></PageWrapper>
              </AdminRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <ThemeProvider>
        <QueryClientProvider client={queries}>
          <AuthProvider>
            <BrowserRouter>
              <ToastProvider>
                <ConnectionStatus />
                <AnimatedRoutes />
              </ToastProvider>
            </BrowserRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </LazyMotion>
  )
}
