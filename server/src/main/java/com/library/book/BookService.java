package com.library.book;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.library.common.ApiException;
import com.library.loan.LoanRepository;

@Service
public class BookService {

	private final BookRepository bookRepository;
	private final LoanRepository loanRepository;

	public BookService(BookRepository bookRepository, LoanRepository loanRepository) {
		this.bookRepository = bookRepository;
		this.loanRepository = loanRepository;
	}

	public Book create(BookRequest request) {
		String isbn = resolveIsbn(request.getIsbn(), null);
		Book book = new Book();
		book.setTitle(request.getTitle());
		book.setAuthor(request.getAuthor());
		book.setIsbn(isbn);
		book.setTotalCopies(request.getTotalCopies());
		book.setAvailableCopies(request.getTotalCopies());
		return bookRepository.save(book);
	}

	public String nextIsbn() {
		for (int attempt = 0; attempt < 50; attempt++) {
			String isbn = buildIsbn();
			if (bookRepository.findByIsbn(isbn).isEmpty()) {
				return isbn;
			}
		}
		throw new ApiException(HttpStatus.CONFLICT, "Unable to generate ISBN");
	}

	public List<Book> search(String query) {
		if (query == null || query.isBlank()) {
			return bookRepository.findAll();
		}
		return bookRepository.findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(query, query);
	}

	public Book getById(Long id) {
		return bookRepository.findById(id)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Book not found"));
	}

	public Book update(Long id, BookRequest request) {
		Book book = getById(id);
		String isbn = resolveIsbn(request.getIsbn(), book);
		int copiesOnLoan = book.getTotalCopies() - book.getAvailableCopies();
		if (request.getTotalCopies() < copiesOnLoan) {
			throw new ApiException(HttpStatus.CONFLICT, "Total copies cannot be less than copies on loan");
		}
		book.setTitle(request.getTitle());
		book.setAuthor(request.getAuthor());
		book.setIsbn(isbn);
		book.setTotalCopies(request.getTotalCopies());
		book.setAvailableCopies(request.getTotalCopies() - copiesOnLoan);
		return bookRepository.save(book);
	}

	@Transactional
	public void delete(Long id) {
		Book book = getById(id);
		if (loanRepository.existsByBook_IdAndReturnedDateIsNull(book.getId())) {
			throw new ApiException(HttpStatus.CONFLICT, "Book has an open loan");
		}
		loanRepository.deleteByBook_Id(book.getId());
		bookRepository.delete(book);
	}

	private String resolveIsbn(String requestedIsbn, Book existingBook) {
		if (requestedIsbn == null || requestedIsbn.isBlank()) {
			return existingBook == null ? nextIsbn() : existingBook.getIsbn();
		}
		String isbn = requestedIsbn.trim();
		bookRepository.findByIsbn(isbn)
				.filter(existing -> existingBook == null || !existing.getId().equals(existingBook.getId()))
				.ifPresent(existing -> {
					throw new ApiException(HttpStatus.CONFLICT, "ISBN already exists");
				});
		return isbn;
	}

	private String buildIsbn() {
		String body = "978" + String.format("%09d", ThreadLocalRandom.current().nextLong(1_000_000_000L));
		return body + isbnCheckDigit(body);
	}

	private char isbnCheckDigit(String twelveDigits) {
		int sum = 0;
		for (int i = 0; i < 12; i++) {
			int digit = twelveDigits.charAt(i) - '0';
			sum += (i % 2 == 0) ? digit : digit * 3;
		}
		return (char) ('0' + ((10 - (sum % 10)) % 10));
	}

}
