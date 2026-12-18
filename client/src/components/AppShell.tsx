import { useState, type ComponentType, type ReactNode } from 'react'
import {
  BookOpen,
  LayoutDashboard,
  Library,
  LogOut,
  Users,
  Mail,
  ArrowLeftRight,
  ChevronDown,
} from 'lucide-react'
import type { Page } from '../types'

type AppShellProps = {
  page: Page
  setPage: (page: Page) => void
  onLogout: () => void
  children: ReactNode
}

export default function AppShell({ page, setPage, onLogout, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems: { id: Page; label: string; icon: ComponentType<{ size?: number }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'books', label: 'Books Catalog', icon: Library },
    { id: 'members', label: 'Members Register', icon: Users },
    { id: 'circulation', label: 'Circulation Desk (Loans)', icon: ArrowLeftRight },
    { id: 'emails', label: 'Daily Due-Date Emails', icon: Mail },
  ]

  return (
    <div className="app-shell reference-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo"><BookOpen size={30} strokeWidth={1.7} /></div>
          <div><strong>Library Circulation</strong><strong>System</strong></div>
        </div>

        <nav>
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                className={page === item.id ? 'active' : ''}
                onClick={() => { setPage(item.id); setMobileOpen(false) }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="profile-button reference-profile" onClick={onLogout}>
            <div className="avatar">SF</div>
            <div className="profile-copy">
              <strong>Staff: staff</strong>
              <span>Library Staff</span>
            </div>
            <ChevronDown size={15} />
          </button>
          <button className="logout-button" onClick={onLogout}><LogOut size={15} />Logout</button>
        </div>
      </aside>

      {mobileOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}

      <main className="main-area">
        {children}
      </main>
    </div>
  )
}
