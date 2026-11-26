import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { TopBar, NotificationDrawer } from './TopBar'
import { TaskDrawer } from './TaskDrawer'
import { useApp } from '../store/AppStore'

export function Shell({ children }: { children: ReactNode }) {
  const { mobileNavOpen, setMobileNavOpen } = useApp()
  return (
    <div className="app-shell">
      <TopBar />
      <Sidebar />
      <main className="main-content">
        <div className="page-container">{children}</div>
      </main>
      <NotificationDrawer />
      <TaskDrawer />
      {mobileNavOpen && <div className="focus-trap" />}
    </div>
  )
}
