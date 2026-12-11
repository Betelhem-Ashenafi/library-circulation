package com.library.loan;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.mail.mode", havingValue = "log")
public class LoggingReminderMailer implements ReminderMailer {

	private static final Logger log = LoggerFactory.getLogger(LoggingReminderMailer.class);

	@Override
	public void send(String to, String bookTitle) {
		log.info("Due reminder to {}: {} is due today. Please return it.", to, bookTitle);
	}

}
