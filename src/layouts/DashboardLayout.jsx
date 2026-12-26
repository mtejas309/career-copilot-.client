import { useMediaQuery } from '../hooks/useMediaQuery'
import { StudyReminder } from '../features/learning/StudyReminder'
import Sidebar from './Sidebar'
import AiPanel from '../features/chat/AiPanel'
import Header from './Header'
import { Outlet, useLocation } from 'react-router-dom'
import { SidebarProvider } from '../context/SidebarContext'
import { useSidebar } from '../context/sidebarContextValue'

const HIDE_AI_PANEL = ['/dashboard/chat', '/dashboard/workflows']

function Layout() {
  const { collapsed } = useSidebar()
  const location = useLocation()
  const mobile = useMediaQuery('(max-width: 1023px)')
  const wide = useMediaQuery('(min-width: 1280px)')
  const showPanel = wide && !HIDE_AI_PANEL.includes(location.pathname)

  return (
    <div className="flex h-dvh overflow-hidden bg-gray-50 dark:bg-gray-950 transition-colors duration-300">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3 focus:text-black">Skip to content</a>
      {!mobile && <Sidebar />}
      <div
        className={`min-w-0 flex-1 flex flex-col h-full overflow-hidden transition-all duration-300 ${
          mobile ? '' : collapsed ? 'ml-16' : 'ml-64'
        } ${showPanel ? 'mr-80' : ''}`}
      >
        <Header mobile={mobile} />
        <main key={location.pathname} id="content" tabIndex={-1} className="flex-1 overflow-auto">
          <StudyReminder />
          <Outlet />
        </main>
      </div>
      {showPanel && <AiPanel />}
    </div>
  )
}

export default function DashboardLayout() {
  return (
    <SidebarProvider>
      <Layout />
    </SidebarProvider>
  )
}
