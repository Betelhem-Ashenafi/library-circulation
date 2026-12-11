package com.library.loan;

import java.time.LocalDate;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class DueReminderJob implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(DueReminderJob.class);

	private final DueReminderService dueReminderService;
	private final String demoDate;

	public DueReminderJob(
			DueReminderService dueReminderService,
			@Value("${app.reminder.demo-date:}") String demoDate) {
		this.dueReminderService = dueReminderService;
		this.demoDate = demoDate;
	}

	@Scheduled(cron = "${app.reminder.cron}")
	public void sendTodaysReminders() {
		dueReminderService.sendDueReminders(LocalDate.now());
	}

	@Override
	public void run(ApplicationArguments args) {
		if (demoDate == null || demoDate.isBlank()) {
			return;
		}
		LocalDate date = LocalDate.parse(demoDate.trim());
		int sent = dueReminderService.sendDueReminders(date);
		log.info("Ran the demonstration due reminder for {} and sent {}", date, sent);
	}

}
