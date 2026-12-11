package com.library.loan;

import java.time.LocalDate;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class DueReminderService {

	private static final Logger log = LoggerFactory.getLogger(DueReminderService.class);

	private final LoanRepository loanRepository;
	private final ReminderMailer reminderMailer;
	private final TransactionTemplate transactions;

	public DueReminderService(
			LoanRepository loanRepository,
			ReminderMailer reminderMailer,
			PlatformTransactionManager transactionManager) {
		this.loanRepository = loanRepository;
		this.reminderMailer = reminderMailer;
		this.transactions = new TransactionTemplate(transactionManager);
	}

	public int sendDueReminders(LocalDate today) {
		int sent = 0;
		for (Loan loan : loanRepository.findDueForReminder(today)) {
			if (!isStillDue(loan.getId(), today)) {
				continue;
			}
			try {
				reminderMailer.send(loan.getMember().getEmail(), loan.getBook().getTitle());
			} catch (RuntimeException exception) {
				log.warn("Could not send the due reminder for loan {}: {}", loan.getId(), exception.getMessage());
				continue;
			}
			markSent(loan.getId(), today);
			sent++;
		}
		log.info("Sent {} due reminder(s) for {}", sent, today);
		return sent;
	}

	private boolean isStillDue(Long loanId, LocalDate today) {
		return Boolean.TRUE.equals(transactions.execute(status -> {
			Loan loan = loanRepository.findById(loanId).orElse(null);
			return loan != null && loan.getReturnedDate() == null && loan.getReminderSentOn() == null
					&& today.equals(loan.getDueDate());
		}));
	}

	private void markSent(Long loanId, LocalDate sentOn) {
		transactions.executeWithoutResult(status -> {
			Loan loan = loanRepository.findById(loanId).orElse(null);
			if (loan == null || loan.getReturnedDate() != null || loan.getReminderSentOn() != null) {
				return;
			}
			loan.setReminderSentOn(sentOn);
		});
	}

}
