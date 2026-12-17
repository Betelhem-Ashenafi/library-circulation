package com.library.loan;

import java.time.LocalDate;

public class ReminderResponse {

	private final Long loanId;
	private final Long memberId;
	private final String memberName;
	private final String email;
	private final String bookTitle;
	private final LocalDate dueDate;
	private final LocalDate reminderSentOn;

	public ReminderResponse(
			Long loanId,
			Long memberId,
			String memberName,
			String email,
			String bookTitle,
			LocalDate dueDate,
			LocalDate reminderSentOn) {
		this.loanId = loanId;
		this.memberId = memberId;
		this.memberName = memberName;
		this.email = email;
		this.bookTitle = bookTitle;
		this.dueDate = dueDate;
		this.reminderSentOn = reminderSentOn;
	}

	public static ReminderResponse from(Loan loan) {
		return new ReminderResponse(
				loan.getId(),
				loan.getMember().getId(),
				loan.getMember().getName(),
				loan.getMember().getEmail(),
				loan.getBook().getTitle(),
				loan.getDueDate(),
				loan.getReminderSentOn());
	}

	public Long getLoanId() {
		return loanId;
	}

	public Long getMemberId() {
		return memberId;
	}

	public String getMemberName() {
		return memberName;
	}

	public String getEmail() {
		return email;
	}

	public String getBookTitle() {
		return bookTitle;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public LocalDate getReminderSentOn() {
		return reminderSentOn;
	}

}
