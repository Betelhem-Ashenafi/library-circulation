import { useEffect, useState } from 'react'
import { ArrowUpRight, Library } from 'lucide-react'
import { apiFetch } from '../api'
import type { Book, Member, Page, Loan } from '../types'

type DashboardPageProps = {
  setPage: (page: Page) => void
}

export default function DashboardPage({ setPage }: DashboardPageProps) {
  const [books, setBooks] = useState<Book[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loans, setLoans] = useState<Loan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([apiFetch('/books'), apiFetch('/members')])
      .then(async ([booksResponse, membersResponse]) => {
        if (booksResponse.ok) setBooks(await booksResponse.json())

        if (membersResponse.ok) {
          const memberData = await membersResponse.json() as Member[]
          setMembers(memberData)

          const loanResponses = await Promise.all(
            memberData.map((member) => apiFetch(`/members/${member.id}/loans`)),
          )
          const loanGroups = await Promise.all(
            loanResponses.map(async (response) => response.ok ? await response.json() as Loan[] : []),
          )
          setLoans(loanGroups.flat())
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const activeMembers = members.filter((member) => member.status === 'ACTIVE').length
  const availableCopies = books.reduce((sum, book) => sum + book.availableCopies, 0)
  const loanedCopies = books.reduce((sum, book) => sum + (book.totalCopies - book.availableCopies), 0)

  const recentLoans = loans
    .filter((loan) => {
      if (loan.returnedDate) return false
      const borrowed = new Date(`${loan.borrowedDate}T00:00:00`)
      const cutoff = new Date()
      cutoff.setHours(0, 0, 0, 0)
      cutoff.setDate(cutoff.getDate() - 2)
      return borrowed >= cutoff
    })
    .sort((a, b) => b.borrowedDate.localeCompare(a.borrowedDate))

  const today = new Date().toISOString().slice(0, 10)

  const dueTodayLoans = loans
    .filter((loan) => !loan.returnedDate && loan.dueDate === today)
    .sort((a, b) => a.memberId - b.memberId)

  return (
    <div className="page">
      <div className="page-heading reference-heading">
        <div><h1>Dashboard Overview & Circulation Desk</h1></div>
        <time>{new Date().toISOString().slice(0, 10)}</time>
      </div>

      {loading ? <div className="loading-card">Loading overview...</div> : (
        <>
          <section className="stats-grid">
            <StatCard label="Total books" value={books.length} detail={`${books.reduce((sum, book) => sum + book.totalCopies, 0)} copies`} tone="blue" />
            <StatCard label="Available copies" value={availableCopies} detail="Ready to borrow" tone="green" />
            <StatCard label="Active loans" value={loanedCopies} detail="Across all members" tone="amber" />
            <StatCard label="Library members" value={activeMembers} detail={`${members.length - activeMembers} suspended`} tone="purple" />
          </section>

          <section className="dashboard-grid">
            <div className="panel activity-panel">
              <div className="panel-heading">
                <div><span className="eyebrow">CIRCULATION</span><h2>Recent activity</h2></div>
                <button onClick={() => setPage('circulation')}>View all <ArrowUpRight size={14} /></button>
              </div>

              <div className="activity-list">
                {recentLoans.length === 0 ? (
                  <div className="empty-inline">No loans added within the last two days.</div>
                ) : recentLoans.slice(0, 5).map((loan) => {
                  const book = books.find((item) => item.id === loan.bookId)
                  const member = members.find((item) => item.id === loan.memberId)
                  return (
                    <div className="activity-row" key={loan.id}>
                      <div className="activity-icon"><Library size={16} /></div>
                      <div className="activity-copy">
                        <strong>{book?.title || `Book #${loan.bookId}`}</strong>
                        <span>Borrowed by {member?.name || `Member #${loan.memberId}`}</span>
                      </div>
                      <div className="activity-due">
                        <span>Borrowed</span>
                        <strong>{new Date(`${loan.borrowedDate}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</strong>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="panel due-panel">
              <div className="panel-heading">
                <div><span className="eyebrow">REMINDERS</span><h2>Due today</h2></div>
                <span className="count-badge">{dueTodayLoans.length}</span>
              </div>

              <div className="due-list">
                {dueTodayLoans.length === 0 ? (
                  <div className="empty-inline">No loans due today.</div>
                ) : dueTodayLoans.map((loan) => {
                  const book = books.find((item) => item.id === loan.bookId)
                  const member = members.find((item) => item.id === loan.memberId)
                  const dueDate = new Date(`${loan.dueDate}T00:00:00`)
                  return (
                    <div className="due-row" key={loan.id}>
                      <div className="due-date">
                        <strong>{dueDate.getDate()}</strong>
                        <span>{dueDate.toLocaleString('en', { month: 'short' })}</span>
                      </div>
                      <div>
                        <strong>{book?.title || `Book #${loan.bookId}`}</strong>
                        <span>{member?.name || `Member #${loan.memberId}`}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, detail, tone }: { label: string; value: number; detail: string; tone: string }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Library size={19} /></div>
      <div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
    </div>
  )
}
