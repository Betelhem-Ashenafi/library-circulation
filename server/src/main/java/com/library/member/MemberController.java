package com.library.member;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.library.common.ErrorResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/members")
public class MemberController {

	private final MemberService memberService;

	public MemberController(MemberService memberService) {
		this.memberService = memberService;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Member create(@Valid @RequestBody MemberRequest request) {
		return memberService.create(request);
	}

	@GetMapping
	public List<Member> list() {
		return memberService.list();
	}

	@GetMapping("/{id}")
	public Member getById(@PathVariable Long id) {
		return memberService.getById(id);
	}

	@PutMapping("/{id}")
	public Member update(@PathVariable Long id, @Valid @RequestBody MemberUpdateRequest request) {
		return memberService.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ErrorResponse delete(@PathVariable Long id) {
		memberService.delete(id);
		return new ErrorResponse("Member deleted");
	}

}
