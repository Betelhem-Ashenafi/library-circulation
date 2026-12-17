package com.library.book;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.library.common.ErrorResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/books")
public class BookController {

	private final BookService bookService;

	public BookController(BookService bookService) {
		this.bookService = bookService;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Book create(@Valid @RequestBody BookRequest request) {
		return bookService.create(request);
	}

	@GetMapping
	public List<Book> list(@RequestParam(name = "q", required = false) String query) {
		return bookService.search(query);
	}

	@GetMapping("/next-isbn")
	public Map<String, String> nextIsbn() {
		return Map.of("isbn", bookService.nextIsbn());
	}

	@GetMapping("/{id}")
	public Book getById(@PathVariable Long id) {
		return bookService.getById(id);
	}

	@PutMapping("/{id}")
	public Book update(@PathVariable Long id, @Valid @RequestBody BookRequest request) {
		return bookService.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ErrorResponse delete(@PathVariable Long id) {
		bookService.delete(id);
		return new ErrorResponse("Book deleted");
	}

}
