package com.library.loan;

public class ReminderRunResponse {

	private final int sent;

	public ReminderRunResponse(int sent) {
		this.sent = sent;
	}

	public int getSent() {
		return sent;
	}

}
