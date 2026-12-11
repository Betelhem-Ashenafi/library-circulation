package com.library.loan;

import java.time.LocalDate;

public class LoanResponse {

	private final Long id;
	private final Long bookId;
	private final Long memberId;
	private final LocalDate borrowedDate;
	private final LocalDate dueDate;
	private final LocalDate returnedDate;
	private final int fee;

	public LoanResponse(
			Long id,
			Long bookId,
			Long memberId,
			LocalDate borrowedDate,
			LocalDate dueDate,
			LocalDate returnedDate,
			int fee) {
		this.id = id;
		this.bookId = bookId;
		this.memberId = memberId;
		this.borrowedDate = borrowedDate;
		this.dueDate = dueDate;
		this.returnedDate = returnedDate;
		this.fee = fee;
	}

	public static LoanResponse from(Loan loan) {
		return new LoanResponse(
				loan.getId(),
				loan.getBook().getId(),
				loan.getMember().getId(),
				loan.getBorrowedDate(),
				loan.getDueDate(),
				loan.getReturnedDate(),
				loan.getFee());
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
	}

	public Long getMemberId() {
		return memberId;
	}

	public LocalDate getBorrowedDate() {
		return borrowedDate;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public LocalDate getReturnedDate() {
		return returnedDate;
	}

	public int getFee() {
		return fee;
	}

}
