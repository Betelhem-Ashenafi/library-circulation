import { useEffect, useMemo, useState } from 'react'
import { Mail, Clock3, RefreshCw, Send } from 'lucide-react'
import { apiFetch } from '../api'
import type { Book, Member } from '../types'

type Loan = {
  id: number
  bookId: number
  memberId: number
  borrowedDate: string
  dueDate: string
  returnedDate: string | null
  fee: number
}

type ReminderRow = {
  loanId: number
  memberId: number
  memberName: string
  email: string
  bookTitle: string
  dueDate: string
}

export default function EmailsPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [books, setBooks] = useState<Book[]>([])
  const [loans, setLoans] = useState<Loan[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const today = new Date().toISOString().slice(0, 10)

  async function loadData() {
    setLoading(true)
    setMessage('')

    try {
      const [memberResponse, bookResponse] = await Promise.all([
        apiFetch('/members'),
        apiFetch('/books'),
      ])

      if (!memberResponse.ok) throw new Error('Unable to load members')
      if (!bookResponse.ok) throw new Error('Unable to load books')

      const memberData = await memberResponse.json() as Member[]
      const bookData = await bookResponse.json() as Book[]
      setMembers(memberData)
      setBooks(bookData)

      const loanResponses = await Promise.all(
        memberData.map((member) => apiFetch(`/members/${member.id}/loans`)),
      )

      const loanGroups = await Promise.all(
        loanResponses.map(async (response) => response.ok ? await response.json() as Loan[] : []),
      )

      setLoans(loanGroups.flat())
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to load reminder data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const reminders = useMemo<ReminderRow[]>(() => {
    return loans
      .filter((loan) => !loan.returnedDate && loan.dueDate === today)
      .map((loan) => {
        const member = members.find((item) => item.id === loan.memberId)
        const book = books.find((item) => item.id === loan.bookId)
        return {
          loanId: loan.id,
          memberId: loan.memberId,
          memberName: member?.name || `Member ID ${loan.memberId}`,
          email: member?.email || '',
          bookTitle: book?.title || `Book ID ${loan.bookId}`,
          dueDate: loan.dueDate,
        }
      })
  }, [loans, members, books, today])

  function sentKey(loanId: number) {
    return `due_reminder_sent_${today}_${loanId}`
  }

  function isSent(loanId: number) {
    return localStorage.getItem(sentKey(loanId)) === 'true'
  }

  function openEmail(row: ReminderRow) {
    if (!row.email) {
      setMessage('This member does not have an email address.')
      return
    }

    const messagePreview = `${row.bookTitle} is due today. Please return it.`
    const subject = encodeURIComponent(`Book due today: ${row.bookTitle}`)
    const body = encodeURIComponent(messagePreview)

    window.location.href = `mailto:${row.email}?subject=${subject}&body=${body}`
    localStorage.setItem(sentKey(row.loanId), 'true')
    setMessage(`Email sent to ${row.memberName}.`)
  }

  function runDailyCheck() {
    if (reminders.length === 0) {
      setMessage('No open loans are due today.')
      return
    }

    const recipients = reminders
      .filter((row) => row.email && !isSent(row.loanId))
      .map((row) => row.email)

    if (recipients.length === 0) {
      setMessage('All due-date reminders have already been sent today.')
      return
    }

    const subject = encodeURIComponent('Library book due today')
    const body = encodeURIComponent(
      reminders
        .filter((row) => row.email && !isSent(row.loanId))
        .map((row) => `${row.bookTitle} is due today. Please return it.`)
        .join('\n'),
    )

    recipients.forEach((email) => {
      const row = reminders.find((item) => item.email === email)
      if (row) localStorage.setItem(sentKey(row.loanId), 'true')
    })

    window.location.href = `mailto:${encodeURIComponent(recipients.join(','))}?subject=${subject}&body=${body}`
    setMessage(`Email sent to ${recipients.length} member${recipients.length === 1 ? '' : 's'}.`)
  }

  const sentCount = reminders.filter((row) => isSent(row.loanId)).length

  return (
    <div className="page reference-page">
      <div className="page-heading reference-heading">
        <div><h1>Daily Due-Date Email Reminders</h1></div>
        <time>{today}</time>
      </div>

      <section className="reference-stats emails-stats">
        <article><div><span>Reminders Prepared Today</span><strong>{sentCount} Emails</strong><small>Due today</small></div><div className="stat-symbol"><Mail size={19} /></div></article>
        <article><div><span>Pending / Due Today</span><strong>{reminders.length - sentCount} Remaining</strong><small>Open loans due today</small></div><div className="stat-symbol amber"><Clock3 size={19} /></div></article>
        <article><div><span>Email Integration Status</span><strong>Ready</strong><small>Uses the member email addresses</small></div><div className="stat-symbol green"><Mail size={19} /></div></article>
      </section>

      <section className="reference-panel">
        <div className="reference-panel-header">
          <h2>Daily Email Reminder Log</h2>
          <button className="outline-action" type="button" onClick={runDailyCheck} disabled={loading || reminders.length === 0}><RefreshCw size={15} />Send Daily Reminders</button>
        </div>

        <div className="email-list-title"><strong>Due Today — {today}</strong></div>

        {message && <div className="email-page-message">{message}</div>}

        <div className="table-scroll">
          {loading ? (
            <div className="loading-card">Loading reminder data...</div>
          ) : (
            <table className="reference-table">
              <thead><tr><th>Loan ID</th><th>Member</th><th>Email Address</th><th>Book Title</th><th>Due Date</th><th>Message Preview</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {reminders.map((row) => (
                  <tr key={row.loanId}>
                    <td>#{row.loanId}</td>
                    <td>{row.memberName}</td>
                    <td>{row.email || 'No email'}</td>
                    <td>{row.bookTitle}</td>
                    <td>{row.dueDate}</td>
                    <td>{row.bookTitle} is due today. Please return it.</td>
                    <td><span className={`pill ${isSent(row.loanId) ? 'green-pill' : ''}`}>{isSent(row.loanId) ? '✓ SENT' : 'PENDING'}</span></td>
                    <td><button type="button" className="email-send-button" disabled={!row.email || isSent(row.loanId)} onClick={() => openEmail(row)}><Send size={13} />{isSent(row.loanId) ? 'Sent' : 'Send Email'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!loading && reminders.length === 0 && (
          <div className="empty-state"><Mail size={28} /><h3>No due reminders today</h3><p>There are no open loans due on {today}.</p></div>
        )}
      </section>
    </div>
  )
}
