package com.library.loan;

import java.time.LocalDate;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reminders")
public class ReminderController {

	private final DueReminderService dueReminderService;

	public ReminderController(DueReminderService dueReminderService) {
		this.dueReminderService = dueReminderService;
	}

	@GetMapping
	public List<ReminderResponse> dueToday() {
		return dueReminderService.dueToday(LocalDate.now());
	}

	@PostMapping
	public ReminderRunResponse sendDueToday() {
		return new ReminderRunResponse(dueReminderService.sendDueReminders(LocalDate.now()));
	}

	@PostMapping("/{loanId}")
	public ReminderResponse sendOne(@PathVariable Long loanId) {
		return dueReminderService.sendReminder(loanId, LocalDate.now());
	}

}
