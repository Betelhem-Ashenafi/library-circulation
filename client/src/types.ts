export type Page = 'dashboard' | 'books' | 'members' | 'circulation' | 'emails'

export type Book = {
  id: number
  title: string
  author: string
  isbn: string
  totalCopies: number
  availableCopies: number
}

export type Member = {
  id: number
  name: string
  email: string
  status: 'ACTIVE' | 'SUSPENDED'
}

export type Loan = {
  id: number
  bookId: number
  memberId: number
  borrowedDate: string
  dueDate: string
  returnedDate: string | null
  fee: number
  reminderSentOn?: string | null
}

export type Reminder = {
  loanId: number
  memberId: number
  memberName: string
  email: string
  bookTitle: string
  dueDate: string
  reminderSentOn: string | null
}
