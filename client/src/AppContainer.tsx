import { useEffect, useState } from 'react'
import AppShell from './components/AppShell'
import LoginPage from './components/LoginPage'
import DashboardPage from './pages/DashboardPage'
import BooksPage from './pages/BooksPage'
import MembersPage from './pages/MembersPage'
import CirculationPage from './pages/CirculationPage'
import EmailsPage from './pages/EmailsPage'
import type { Page } from './types'
import './App.css'
import './reference.css'

export default function AppContainer() {
  const [token, setToken] = useState(localStorage.getItem('library_token') || '')
  const [page, setPage] = useState<Page>('dashboard')

  const authenticated = Boolean(token)

  useEffect(() => {
    const handleUnauthorized = () => setToken('')
    window.addEventListener('library-unauthorized', handleUnauthorized)
    return () => window.removeEventListener('library-unauthorized', handleUnauthorized)
  }, [])

  if (!authenticated) {
    return (
      <LoginPage
        onLogin={(newToken) => setToken(newToken)}
      />
    )
  }

  return (
    <AppShell
      page={page}
      setPage={setPage}
      onLogout={() => {
        localStorage.removeItem('library_token')
        setToken('')
      }}
    >
      {page === 'dashboard' && <DashboardPage setPage={setPage} />}
      {page === 'books' && <BooksPage />}
      {page === 'members' && <MembersPage />}
      {page === 'circulation' && <CirculationPage />}
      {page === 'emails' && <EmailsPage />}
    </AppShell>
  )
}
