package com.library.loan;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.library.book.Book;
import com.library.book.BookRepository;
import com.library.book.BookService;
import com.library.common.ApiException;
import com.library.member.Member;
import com.library.member.MemberService;
import com.library.member.MemberStatus;

@Service
public class LoanService {

	private static final int LOAN_LIMIT = 3;
	private static final int LOAN_DAYS = 2;

	private final LoanRepository loanRepository;
	private final BookRepository bookRepository;
	private final BookService bookService;
	private final MemberService memberService;

	public LoanService(
			LoanRepository loanRepository,
			BookRepository bookRepository,
			BookService bookService,
			MemberService memberService) {
		this.loanRepository = loanRepository;
		this.bookRepository = bookRepository;
		this.bookService = bookService;
		this.memberService = memberService;
	}

	@Transactional
	public LoanResponse borrow(LoanRequest request) {
		Book book = bookService.getById(request.getBookId());
		Member member = memberService.getById(request.getMemberId());
		if (member.getStatus() == MemberStatus.SUSPENDED) {
			throw new ApiException(HttpStatus.CONFLICT, "Member is suspended");
		}
		if (loanRepository.countByMember_IdAndReturnedDateIsNull(member.getId()) >= LOAN_LIMIT) {
			throw new ApiException(HttpStatus.CONFLICT, "Loan limit reached");
		}
		if (book.getAvailableCopies() <= 0) {
			throw new ApiException(HttpStatus.CONFLICT, "No copies left");
		}
		LocalDate borrowedDate = LocalDate.now();
		Loan loan = new Loan();
		loan.setBook(book);
		loan.setMember(member);
		loan.setBorrowedDate(borrowedDate);
		loan.setDueDate(borrowedDate.plusDays(LOAN_DAYS));
		loan.setFee(0);
		book.setAvailableCopies(book.getAvailableCopies() - 1);
		bookRepository.save(book);
		return LoanResponse.from(loanRepository.save(loan));
	}

	@Transactional
	public LoanResponse returnLoan(Long id, ReturnRequest request) {
		Loan loan = getLoan(id);
		if (loan.getReturnedDate() != null) {
			throw new ApiException(HttpStatus.CONFLICT, "Loan is already returned");
		}
		LocalDate returnedDate = request == null || request.getReturnedDate() == null
				? LocalDate.now()
				: request.getReturnedDate();
		if (returnedDate.isBefore(loan.getBorrowedDate())) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "Return date cannot be before the borrow date");
		}
		long lateDays = ChronoUnit.DAYS.between(loan.getDueDate(), returnedDate);
		loan.setReturnedDate(returnedDate);
		loan.setFee(lateDays > 0 ? (int) lateDays : 0);
		Book book = loan.getBook();
		book.setAvailableCopies(book.getAvailableCopies() + 1);
		bookRepository.save(book);
		return LoanResponse.from(loanRepository.save(loan));
	}

	@Transactional(readOnly = true)
	public LoanResponse getById(Long id) {
		return LoanResponse.from(getLoan(id));
	}

	@Transactional(readOnly = true)
	public List<LoanResponse> openLoans(Long memberId) {
		memberService.getById(memberId);
		return loanRepository.findOpenByMemberId(memberId).stream()
				.map(LoanResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public List<LoanResponse> memberLoans(Long memberId) {
		memberService.getById(memberId);
		return loanRepository.findAllByMemberId(memberId).stream()
				.map(LoanResponse::from)
				.toList();
	}

	private Loan getLoan(Long id) {
		return loanRepository.findById(id)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Loan not found"));
	}

}
