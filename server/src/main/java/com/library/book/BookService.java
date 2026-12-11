package com.library.book;

import java.util.List;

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
		if (bookRepository.findByIsbn(request.getIsbn()).isPresent()) {
			throw new ApiException(HttpStatus.CONFLICT, "ISBN already exists");
		}
		Book book = new Book();
		book.setTitle(request.getTitle());
		book.setAuthor(request.getAuthor());
		book.setIsbn(request.getIsbn());
		book.setTotalCopies(request.getTotalCopies());
		book.setAvailableCopies(request.getTotalCopies());
		return bookRepository.save(book);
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
		bookRepository.findByIsbn(request.getIsbn())
				.filter(existing -> !existing.getId().equals(id))
				.ifPresent(existing -> {
					throw new ApiException(HttpStatus.CONFLICT, "ISBN already exists");
				});
		int copiesOnLoan = book.getTotalCopies() - book.getAvailableCopies();
		if (request.getTotalCopies() < copiesOnLoan) {
			throw new ApiException(HttpStatus.CONFLICT, "Total copies cannot be less than copies on loan");
		}
		book.setTitle(request.getTitle());
		book.setAuthor(request.getAuthor());
		book.setIsbn(request.getIsbn());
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

}
