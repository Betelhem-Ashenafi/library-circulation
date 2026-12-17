package com.library.loan;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
public class LoanController {

	private final LoanService loanService;

	public LoanController(LoanService loanService) {
		this.loanService = loanService;
	}

	@PostMapping("/api/loans")
	@ResponseStatus(HttpStatus.CREATED)
	public LoanResponse borrow(@Valid @RequestBody LoanRequest request) {
		return loanService.borrow(request);
	}

	@GetMapping("/api/loans/{id}")
	public LoanResponse getById(@PathVariable Long id) {
		return loanService.getById(id);
	}

	@PatchMapping("/api/loans/{id}/return")
	public LoanResponse returnLoan(@PathVariable Long id, @RequestBody(required = false) ReturnRequest request) {
		return loanService.returnLoan(id, request);
	}

	@GetMapping("/api/members/{id}/loans")
	public List<LoanResponse> memberLoans(
			@PathVariable Long id,
			@RequestParam(name = "all", defaultValue = "false") boolean all) {
		return all ? loanService.memberLoans(id) : loanService.openLoans(id);
	}

}
