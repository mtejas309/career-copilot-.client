import { useState } from 'react'

import { SidebarContext } from './sidebarContextValue'

export function SidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const toggle = () => setCollapsed((p) => !p)
  return (
    <SidebarContext.Provider value={{ collapsed, toggle }}>
      {children}
    </SidebarContext.Provider>
  )
}

