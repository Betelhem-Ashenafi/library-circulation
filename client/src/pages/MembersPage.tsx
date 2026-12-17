import { useEffect, useMemo, useState } from 'react'
import { Check, Eye, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { apiFetch } from '../api'
import { localToday } from '../dates'
import type { Member } from '../types'

type MemberLoan = {
  id: number
  bookId: number
  memberId: number
  borrowedDate: string
  dueDate: string
  returnedDate: string | null
  fee: number
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [loansMember, setLoansMember] = useState<Member | null>(null)
  const [memberLoans, setMemberLoans] = useState<MemberLoan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [memberLoansLoading, setMemberLoansLoading] = useState(false)

  async function loadMembers() {
    setLoading(true)
    setError('')

    try {
      const response = await apiFetch('/members')
      if (!response.ok) throw new Error('Unable to load members')
      setMembers(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load members')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMembers()
  }, [])

  const visible = useMemo(() => {
    const term = search.toLowerCase()
    return members.filter((member) =>
      `${member.name} ${member.email}`.toLowerCase().includes(term),
    )
  }, [members, search])

  async function saveMember(data: { name: string; email: string; status?: 'ACTIVE' | 'SUSPENDED' }) {
    setError('')

    try {
      const isEdit = modal === 'edit' && selectedMember
      const body = isEdit
        ? { name: data.name, email: data.email, status: data.status || 'ACTIVE' }
        : { name: data.name, email: data.email }

      const response = await apiFetch(isEdit ? `/members/${selectedMember.id}` : '/members', {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.message || (isEdit ? 'Unable to update member' : 'Unable to create member'))
      }

      await loadMembers()
      setModal(null)
      setSelectedMember(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save member')
    }
  }

  async function viewMember(member: Member) {
    try {
      const response = await apiFetch(`/members/${member.id}`)
      if (!response.ok) throw new Error('Unable to get member')
      setSelectedMember(await response.json())
      setModal('edit')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get member')
    }
  }

  async function deleteMember(member: Member) {
    if (!window.confirm(`Delete "${member.name}"?`)) return

    setError('')

    try {
      const response = await apiFetch(`/members/${member.id}`, { method: 'DELETE' })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.message || 'Unable to delete member')
      }
      await loadMembers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete member')
    }
  }

  async function viewLoans(member: Member) {
    setLoansMember(member)
    setMemberLoans([])
    setMemberLoansLoading(true)

    try {
      const response = await apiFetch(`/members/${member.id}/loans?all=true`)
      if (!response.ok) throw new Error('Unable to load member loans')
      setMemberLoans(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load member loans')
      setLoansMember(null)
    } finally {
      setMemberLoansLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-heading reference-heading">
        <div><h1>Members Register & Management</h1></div>
        <time>{localToday()}</time>
      </div>

      <div className="table-toolbar">
        <div className="table-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search member name or email" /></div>
        <button className="primary" onClick={() => { setSelectedMember(null); setModal('create') }}><Plus size={16} />Register member</button>
      </div>

      {error && <div className="form-error member-page-error">{error}</div>}

      <div className="table-card">
        {loading ? <div className="loading-card">Loading members...</div> : (
          <table>
            <thead><tr><th>Member</th><th>Email</th><th>Status</th><th>Loans</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((member) => (
                <tr key={member.id}>
                  <td><div className="member-cell"><div className="member-avatar">{member.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><strong>{member.name}</strong></div></td>
                  <td>{member.email}</td>
                  <td><span className={`status ${member.status === 'ACTIVE' ? 'available' : 'unavailable'}`}>{member.status === 'ACTIVE' ? 'Active' : 'Suspended'}</span></td>
                  <td><button className="view-loans-button" onClick={() => viewLoans(member)}><Eye size={14} />View loans</button></td>
                  <td><div className="member-actions"><button type="button" onClick={() => viewMember(member)}><Pencil size={14} />Edit</button><button type="button" className="danger-action" onClick={() => deleteMember(member)}><Trash2 size={14} />Delete</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && visible.length === 0 && (
          <div className="empty-state"><Users size={28} /><h3>No members found</h3><p>Try another search or register a member.</p></div>
        )}
      </div>

      {modal && <MemberModal member={selectedMember} mode={modal} onClose={() => { setModal(null); setSelectedMember(null) }} onSave={saveMember} />}
      {loansMember && <MemberLoansModal member={loansMember} loans={memberLoans} loading={memberLoansLoading} onClose={() => setLoansMember(null)} />}
    </div>
  )
}

function MemberModal({ member, mode, onClose, onSave }: { member: Member | null; mode: 'create' | 'edit'; onClose: () => void; onSave: (data: { name: string; email: string; status?: 'ACTIVE' | 'SUSPENDED' }) => void }) {
  const [name, setName] = useState(member?.name || '')
  const [email, setEmail] = useState(member?.email || '')
  const [status, setStatus] = useState<'ACTIVE' | 'SUSPENDED'>(member?.status || 'ACTIVE')

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-heading"><div><span className="eyebrow">COMMUNITY</span><h2>{mode === 'edit' ? 'Edit member' : 'Register member'}</h2></div><button onClick={onClose}><X size={18} /></button></div>
        <form onSubmit={(event) => { event.preventDefault(); onSave({ name, email, ...(mode === 'edit' ? { status } : {}) }) }}>
          <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          {mode === 'edit' && <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as 'ACTIVE' | 'SUSPENDED')}><option value="ACTIVE">ACTIVE</option><option value="SUSPENDED">SUSPENDED</option></select></label>}
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary"><Check size={16} />{mode === 'edit' ? 'Update member' : 'Save member'}</button></div>
        </form>
      </div>
    </div>
  )
}

function MemberLoansModal({ member, loans, loading, onClose }: { member: Member; loans: MemberLoan[]; loading: boolean; onClose: () => void }) {
  const [loanItems, setLoanItems] = useState<MemberLoan[]>(loans)
  const [selectedLoan, setSelectedLoan] = useState<MemberLoan | null>(null)
  const [returnError, setReturnError] = useState('')

  useEffect(() => {
    setLoanItems(loans)
  }, [loans])

  async function returnLoan(loan: MemberLoan) {
    setReturnError('')

    try {
      const response = await apiFetch(`/loans/${loan.id}/return`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      })
      const returned = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(returned?.message || 'Unable to return loan')
      }

      setLoanItems((items) => items.map((item) => item.id === loan.id ? returned : item))
      setSelectedLoan(returned)

      const historyResponse = await apiFetch(`/members/${member.id}/loans?all=true`)
      if (historyResponse.ok) {
        setLoanItems(await historyResponse.json())
      }
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : 'Unable to return loan')
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal member-loans-modal">
        <div className="modal-heading"><div><span className="eyebrow">MEMBER LOANS</span><h2>{member.name}</h2></div><button onClick={onClose}><X size={18} /></button></div>

        {loading ? (
          <div className="loading-card">Loading member loans...</div>
        ) : selectedLoan ? (
          <div className="member-loan-detail-card">
            <div className="member-loan-detail-heading"><div><span className="eyebrow">LOAN DETAILS</span><strong>Loan #{selectedLoan.id}</strong></div><button type="button" onClick={() => setSelectedLoan(null)}>Back</button></div>
            <div className="member-loan-detail-grid">
              <div><span>Book ID</span><strong>{selectedLoan.bookId}</strong></div>
              <div><span>Member ID</span><strong>{selectedLoan.memberId}</strong></div>
              <div><span>Borrowed</span><strong>{selectedLoan.borrowedDate}</strong></div>
              <div><span>Due</span><strong>{selectedLoan.dueDate}</strong></div>
              <div><span>Returned</span><strong>{selectedLoan.returnedDate || 'Not returned'}</strong></div>
              <div><span>Late fee</span><strong>{selectedLoan.fee} unit(s)</strong></div>
            </div>
            <div className="member-loan-detail-status">
              {returnError && <span className="member-return-error">{returnError}</span>}
              {selectedLoan.returnedDate ? (
                <span className="status available">Returned</span>
              ) : (
                <button type="button" className="primary" onClick={() => returnLoan(selectedLoan)}>Return</button>
              )}
            </div>
          </div>
        ) : (
          <div className="member-loans-list">
            {loanItems.length === 0 ? <div className="empty-inline">No loans found for this member.</div> : loanItems.map((loan) => (
              <div className="member-loan-row" key={loan.id}>
                <div><strong>Loan #{loan.id}</strong><span>Book ID: {loan.bookId}</span></div>
                <div><span>Borrowed {loan.borrowedDate}</span><span>Due {loan.dueDate}</span></div>
                {loan.returnedDate ? (
                  <button type="button" className="open-loan-button" onClick={() => setSelectedLoan(loan)}>Returned</button>
                ) : (
                  <button type="button" className="open-loan-button" onClick={() => setSelectedLoan(loan)}>Open loan</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
