import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Check, Library, Plus, Search, Trash2, X, Pencil } from 'lucide-react'
import { apiFetch } from '../api'
import { localToday } from '../dates'
import type { Book } from '../types'

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadBooks(query = search) {
    setLoading(true)
    setError('')

    try {
      const response = await apiFetch(`/books?q=${encodeURIComponent(query)}`)
      if (!response.ok) throw new Error('Unable to load books')
      setBooks(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load books')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadBooks(search), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  const visible = useMemo(() => {
    const term = search.toLowerCase()
    return books.filter((book) =>
      `${book.title} ${book.author} ${book.isbn}`.toLowerCase().includes(term),
    )
  }, [books, search])

  async function saveBook(book: Omit<Book, 'id' | 'availableCopies'>) {
    setError('')

    try {
      const isEdit = modal === 'edit' && selectedBook
      const response = await apiFetch(isEdit ? `/books/${selectedBook.id}` : '/books', {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(book),
      })

      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.message || (isEdit ? 'Unable to update book' : 'Unable to create book'))
      }

      await loadBooks(search)
      setModal(null)
      setSelectedBook(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save book')
    }
  }

  async function viewBook(book: Book) {
    try {
      const response = await apiFetch(`/books/${book.id}`)
      if (!response.ok) throw new Error('Unable to get book')
      setSelectedBook(await response.json())
      setModal('edit')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get book')
    }
  }

  async function deleteBook(book: Book) {
    if (!window.confirm(`Delete "${book.title}"?`)) return

    setError('')

    try {
      const response = await apiFetch(`/books/${book.id}`, { method: 'DELETE' })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.message || 'Unable to delete book')
      }
      await loadBooks(search)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete book')
    }
  }

  return (
    <div className="page">
      <div className="page-heading reference-heading">
        <div><h1>Books Catalog Management</h1></div>
        <time>{localToday()}</time>
      </div>

      <div className="table-toolbar">
        <div className="table-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or author" /></div>
        <button className="primary" onClick={() => { setSelectedBook(null); setModal('create') }}><Plus size={16} />Add book</button>
      </div>

      {error && <div className="form-error book-page-error">{error}</div>}

      <div className="table-card">
        {loading ? <div className="loading-card">Loading books...</div> : (
          <table>
            <thead><tr><th>Book</th><th>ISBN</th><th>Copies</th><th>Availability</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((book) => (
                <tr key={book.id}>
                  <td><div className="book-cell"><div className="book-cover"><BookOpen size={18} /></div><div><strong>{book.title}</strong><span>{book.author}</span></div></div></td>
                  <td>{book.isbn}</td>
                  <td>{book.totalCopies}</td>
                  <td><span className={`status ${book.availableCopies > 0 ? 'available' : 'unavailable'}`}>{book.availableCopies > 0 ? `${book.availableCopies} available` : 'Unavailable'}</span></td>
                  <td><div className="book-actions"><button type="button" onClick={() => viewBook(book)}><Pencil size={14} />Edit</button><button type="button" className="danger-action" onClick={() => deleteBook(book)}><Trash2 size={14} />Delete</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && visible.length === 0 && (
          <div className="empty-state"><Library size={28} /><h3>No books found</h3><p>Try another search or add a new title.</p></div>
        )}
      </div>

      {modal && <BookModal book={selectedBook} mode={modal} onClose={() => { setModal(null); setSelectedBook(null) }} onSave={saveBook} />}
    </div>
  )
}

function BookModal({ book, mode, onClose, onSave }: { book: Book | null; mode: 'create' | 'edit'; onClose: () => void; onSave: (book: Omit<Book, 'id' | 'availableCopies'>) => void }) {
  const [title, setTitle] = useState(book?.title || '')
  const [author, setAuthor] = useState(book?.author || '')
  const [isbn, setIsbn] = useState(book?.isbn || '')
  const [totalCopies, setTotalCopies] = useState(book?.totalCopies || 1)
  const [isbnError, setIsbnError] = useState('')

  useEffect(() => {
    if (mode !== 'create') return

    let cancelled = false
    async function fillIsbn() {
      try {
        const response = await apiFetch('/books/next-isbn')
        if (!response.ok) throw new Error('Unable to generate ISBN')
        const data = await response.json()
        if (!cancelled) setIsbn(data.isbn)
      } catch (err) {
        if (!cancelled) setIsbnError(err instanceof Error ? err.message : 'Unable to generate ISBN')
      }
    }

    fillIsbn()
    return () => {
      cancelled = true
    }
  }, [mode])

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-heading"><div><span className="eyebrow">CATALOG</span><h2>{mode === 'edit' ? 'Edit book' : 'Add a book'}</h2></div><button onClick={onClose}><X size={18} /></button></div>
        <form onSubmit={(event) => { event.preventDefault(); onSave({ title, author, isbn, totalCopies }) }}>
          <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>Author<input value={author} onChange={(event) => setAuthor(event.target.value)} required /></label>
          <div className="form-grid"><label>ISBN<input value={isbn} readOnly placeholder={mode === 'create' ? 'Generating ISBN...' : ''} required /></label><label>Total copies<input type="number" min="1" value={totalCopies} onChange={(event) => setTotalCopies(Number(event.target.value))} required /></label></div>
          {isbnError && <div className="form-error">{isbnError}</div>}
          <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={mode === 'create' && !isbn}><Check size={16} />{mode === 'edit' ? 'Update book' : 'Save book'}</button></div>
        </form>
      </div>
    </div>
  )
}
