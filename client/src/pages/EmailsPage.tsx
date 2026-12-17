import { useEffect, useMemo, useState } from 'react'
import { Mail, Clock3, RefreshCw, Send } from 'lucide-react'
import { apiFetch } from '../api'
import { localToday } from '../dates'
import type { Reminder } from '../types'

export default function EmailsPage() {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const today = localToday()

  async function loadData(showLoading = true) {
    if (showLoading) setLoading(true)
    if (showLoading) setMessage('')

    try {
      const response = await apiFetch('/reminders')
      if (!response.ok) throw new Error('Unable to load reminder data')
      setReminders(await response.json() as Reminder[])
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to load reminder data')
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  function isSent(reminder: Reminder) {
    return Boolean(reminder.reminderSentOn)
  }

  async function sendOne(reminder: Reminder) {
    if (!reminder.email) {
      setMessage('This member does not have an email address.')
      return
    }

    setSending(true)
    setMessage('')

    try {
      const response = await apiFetch(`/reminders/${reminder.loanId}`, { method: 'POST' })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.message || 'Unable to send reminder')
      }
      await loadData(false)
      setMessage(`Email sent to ${reminder.memberName}.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to send reminder')
    } finally {
      setSending(false)
    }
  }

  async function runDailyCheck() {
    if (reminders.length === 0) {
      setMessage('No open loans are due today.')
      return
    }

    const pending = reminders.filter((reminder) => reminder.email && !isSent(reminder))
    if (pending.length === 0) {
      setMessage('All due-date reminders have already been sent today.')
      return
    }

    setSending(true)
    setMessage('')

    try {
      const response = await apiFetch('/reminders', { method: 'POST' })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(result?.message || 'Unable to send reminders')
      }
      await loadData(false)
      const sent = typeof result?.sent === 'number' ? result.sent : pending.length
      setMessage(sent === 0 ? 'No reminders were sent.' : `Email sent to ${sent} member${sent === 1 ? '' : 's'}.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to send reminders')
    } finally {
      setSending(false)
    }
  }

  const sentCount = useMemo(() => reminders.filter((reminder) => isSent(reminder)).length, [reminders])
  const pendingCount = reminders.length - sentCount

  return (
    <div className="page reference-page">
      <div className="page-heading reference-heading">
        <div><h1>Daily Due-Date Email Reminders</h1></div>
        <time>{today}</time>
      </div>

      <section className="reference-stats emails-stats">
        <article><div><span>Reminders Prepared Today</span><strong>{sentCount} Emails</strong><small>Due today</small></div><div className="stat-symbol"><Mail size={19} /></div></article>
        <article><div><span>Pending / Due Today</span><strong>{pendingCount} Remaining</strong><small>Open loans due today</small></div><div className="stat-symbol amber"><Clock3 size={19} /></div></article>
        <article><div><span>Email Integration Status</span><strong>Ready</strong><small>Sends through the library mail service</small></div><div className="stat-symbol green"><Mail size={19} /></div></article>
      </section>

      <section className="reference-panel">
        <div className="reference-panel-header">
          <h2>Daily Email Reminder Log</h2>
          <button className="outline-action" type="button" onClick={runDailyCheck} disabled={loading || sending || pendingCount === 0}><RefreshCw size={15} />Send Daily Reminders</button>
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
                {reminders.map((reminder) => (
                  <tr key={reminder.loanId}>
                    <td>#{reminder.loanId}</td>
                    <td>{reminder.memberName}</td>
                    <td>{reminder.email || 'No email'}</td>
                    <td>{reminder.bookTitle}</td>
                    <td>{reminder.dueDate}</td>
                    <td>{reminder.bookTitle} is due today. Please return it.</td>
                    <td><span className={`pill ${isSent(reminder) ? 'green-pill' : ''}`}>{isSent(reminder) ? '✓ SENT' : 'PENDING'}</span></td>
                    <td><button type="button" className="email-send-button" disabled={!reminder.email || isSent(reminder) || sending} onClick={() => sendOne(reminder)}><Send size={13} />{isSent(reminder) ? 'Sent' : 'Send Email'}</button></td>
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
