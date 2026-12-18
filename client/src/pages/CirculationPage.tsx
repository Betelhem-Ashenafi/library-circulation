import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { BookOpen, Check, Eye, Search, X } from 'lucide-react'
import { apiFetch } from '../api'
import type { Book, Loan, Member } from '../types'

export default function CirculationPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [bookId, setBookId] = useState('')
  const [memberId, setMemberId] = useState('')
  const [loans, setLoans] = useState<Loan[]>([])
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)

  async function loadData() {
    const [bookResponse, memberResponse] = await Promise.all([apiFetch('/books'), apiFetch('/members')])

    let allMembers: Member[] = []
    if (bookResponse.ok) setBooks(await bookResponse.json())
    if (memberResponse.ok) {
      allMembers = await memberResponse.json()
      setMembers(allMembers)
    }

    await loadAllOpenLoans(allMembers)
  }

  async function loadAllOpenLoans(allMembers: Member[]) {
    if (allMembers.length === 0) {
      setLoans([])
      return
    }

    const responses = await Promise.all(
      allMembers.map((member) => apiFetch(`/members/${member.id}/loans`)),
    )

    const loanGroups = await Promise.all(
      responses.map(async (response) => response.ok ? await response.json() as Loan[] : []),
    )

    const allOpenLoans = loanGroups.flat()
    setLoans(allOpenLoans)
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (memberId) sessionStorage.setItem('circulation_member_id', memberId)
  }, [memberId])

  async function createLoan(event: FormEvent) {
    event.preventDefault()
    setMessage('')

    try {
      const response = await apiFetch('/loans', {
        method: 'POST',
        body: JSON.stringify({ bookId: Number(bookId), memberId: Number(memberId) }),
      })
      const data = await response.json().catch(() => null)

      if (!response.ok) throw new Error(data?.message || 'Unable to create loan')

      setLoans((items) => {
        const next = [...items, data]
        sessionStorage.setItem(`circulation_loans_${memberId}`, JSON.stringify(next))
        return next
      })
      setMessage('Loan created successfully.')
      setBookId('')
      setMemberId('')
      await loadAllOpenLoans(members)
      sessionStorage.removeItem('circulation_member_id')
      sessionStorage.removeItem('circulation_book_id')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to create loan')
    }
  }

  async function getLoan(id: number) {
    try {
      const response = await apiFetch(`/loans/${id}`)
      if (!response.ok) throw new Error('Unable to get loan')
      setSelectedLoan(await response.json())
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to get loan')
    }
  }

  async function returnLoan(id: number) {
    setMessage('')

    try {
      const response = await apiFetch(`/loans/${id}/return`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      })
      const data = await response.json().catch(() => null)

      if (!response.ok) throw new Error(data?.message || 'Unable to return loan')

      setLoans((items) => {
        const next = items.filter((loan) => loan.id !== id)
        sessionStorage.setItem(`circulation_loans_${memberId}`, JSON.stringify(next))
        return next
      })
      setMessage('Loan returned successfully.')
      await loadAllOpenLoans(members)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to return loan')
    }
  }

  const visibleLoans = useMemo(() => {
    const normalizedTerms = search.trim().toLowerCase().split(/\s+/).filter(Boolean)

    return loans.filter((loan) => {
      if (memberId && loan.memberId !== Number(memberId)) return false
      if (normalizedTerms.length === 0) return true

      const book = books.find((item) => item.id === loan.bookId)
      const member = members.find((item) => item.id === loan.memberId)
      const searchable = [
        `loan ${loan.id}`,
        loan.bookId,
        loan.memberId,
        loan.borrowedDate,
        loan.dueDate,
        loan.returnedDate || '',
        loan.fee,
        book?.title || '',
        book?.isbn || '',
        member?.name || '',
        member?.email || '',
        loan.returnedDate ? 'returned closed' : 'open active',
      ].join(' ').toLowerCase()

      return normalizedTerms.every((term) => searchable.includes(term))
    })
  }, [loans, memberId, search, books, members])

  useEffect(() => {
    const focusLoanId = sessionStorage.getItem('circulation_focus_loan_id')
    if (!focusLoanId || loans.length === 0) return

    const loan = loans.find((item) => String(item.id) === focusLoanId)
    if (loan) {
      setSelectedLoan(loan)
      sessionStorage.removeItem('circulation_focus_loan_id')
    }
  }, [loans])

  return (
    <div className="page">
      <div className="page-heading reference-heading">
        <div><h1>Circulation Desk & Loans</h1></div>
        <time>{new Date().toISOString().slice(0, 10)}</time>
      </div>

      <div className="circulation-grid">
        <div className="panel loan-form-panel">
          <div className="panel-heading"><div><span className="eyebrow">CHECKOUT</span><h2>Create a loan</h2></div></div>

          <form onSubmit={createLoan}>
            <label>Member<select value={memberId} onChange={(event) => setMemberId(event.target.value)} required><option value="">Select a member</option>{members.filter((member) => member.status === 'ACTIVE').map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label>
            <label>Book<select value={bookId} onChange={(event) => setBookId(event.target.value)} required><option value="">Select a book</option>{books.filter((book) => book.availableCopies > 0).map((book) => <option key={book.id} value={book.id}>{book.title} — {book.availableCopies} available</option>)}</select></label>
            {message && <div className={message.includes('successfully') ? 'form-success' : 'form-error'}>{message.includes('successfully') && <Check size={16} />}{message}</div>}
            <button className="primary full-button" type="submit"><BookOpen size={17} />Borrow book</button>
          </form>
        </div>

        <div className="panel loans-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">OPEN LOANS</span><h2>{memberId ? 'Member open loans' : 'All open loans'}</h2></div>
            <span className="count-badge">{visibleLoans.length}</span>
          </div>

          <div className="loan-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search loans by member or book"
            />
            {search && <button type="button" className="loan-search-clear" onClick={() => setSearch('')} aria-label="Clear search"><X size={14} /></button>}
          </div>

          <div className="loan-list">
            {visibleLoans.map((loan) => {
              const book = books.find((item) => item.id === loan.bookId)
              const member = members.find((item) => item.id === loan.memberId)

              return (
                <div className="loan-row" key={loan.id}>
                  <div className="activity-icon"><BookOpen size={17} /></div>
                  <div className="loan-copy"><strong>{book?.title || `Book #${loan.bookId}`}</strong><span>{member?.name || `Member #${loan.memberId}`}</span></div>
                  <div className="loan-due"><span>Due date</span><strong>{new Date(loan.dueDate).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</strong></div>
                  <div className="loan-actions"><button className="view-loan-button" onClick={() => getLoan(loan.id)}><Eye size={14} />View</button><button className="return-button" onClick={() => returnLoan(loan.id)}>Return</button></div>
                </div>
              )
            })}
            {visibleLoans.length === 0 && <div className="empty-inline">No open loans found.</div>}
          </div>
        </div>
      </div>

      {selectedLoan && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-heading">
              <div><span className="eyebrow">LOAN DETAILS</span><h2>Loan #{selectedLoan.id}</h2></div>
              <button onClick={() => setSelectedLoan(null)}><X size={18} /></button>
            </div>

            <div className="loan-details">
              <div><span>Book ID</span><strong>{selectedLoan.bookId}</strong></div>
              <div><span>Member ID</span><strong>{selectedLoan.memberId}</strong></div>
              <div><span>Borrowed</span><strong>{selectedLoan.borrowedDate}</strong></div>
              <div><span>Due</span><strong>{selectedLoan.dueDate}</strong></div>
              <div><span>Returned</span><strong>{selectedLoan.returnedDate || 'Not returned'}</strong></div>
              <div><span>Late fee</span><strong>{selectedLoan.fee} unit(s)</strong></div>
            </div>

            {!selectedLoan.returnedDate && (
              <div className="loan-detail-actions">
                <button type="button" className="secondary" onClick={() => setSelectedLoan(null)}>Close</button>
                <button type="button" className="primary" onClick={async () => {
                  await returnLoan(selectedLoan.id)
                  setSelectedLoan(null)
                }}>Return book</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
