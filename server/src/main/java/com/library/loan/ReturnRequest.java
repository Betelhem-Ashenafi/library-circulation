package com.library.loan;

import java.time.LocalDate;

public class ReturnRequest {

	private LocalDate returnedDate;

	public LocalDate getReturnedDate() {
		return returnedDate;
	}

	public void setReturnedDate(LocalDate returnedDate) {
		this.returnedDate = returnedDate;
	}

}
