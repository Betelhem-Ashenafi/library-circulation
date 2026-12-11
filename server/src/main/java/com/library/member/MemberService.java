package com.library.member;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.library.common.ApiException;
import com.library.loan.LoanRepository;

@Service
public class MemberService {

	private final MemberRepository memberRepository;
	private final LoanRepository loanRepository;

	public MemberService(MemberRepository memberRepository, LoanRepository loanRepository) {
		this.memberRepository = memberRepository;
		this.loanRepository = loanRepository;
	}

	public Member create(MemberRequest request) {
		if (memberRepository.findByEmail(request.getEmail()).isPresent()) {
			throw new ApiException(HttpStatus.CONFLICT, "Email already exists");
		}
		Member member = new Member();
		member.setName(request.getName());
		member.setEmail(request.getEmail());
		member.setStatus(MemberStatus.ACTIVE);
		return memberRepository.save(member);
	}

	public List<Member> list() {
		return memberRepository.findAll();
	}

	public Member getById(Long id) {
		return memberRepository.findById(id)
				.orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
	}

	public Member update(Long id, MemberUpdateRequest request) {
		Member member = getById(id);
		memberRepository.findByEmail(request.getEmail())
				.filter(existing -> !existing.getId().equals(id))
				.ifPresent(existing -> {
					throw new ApiException(HttpStatus.CONFLICT, "Email already exists");
				});
		member.setName(request.getName());
		member.setEmail(request.getEmail());
		member.setStatus(parseStatus(request.getStatus()));
		return memberRepository.save(member);
	}

	@Transactional
	public void delete(Long id) {
		Member member = getById(id);
		if (loanRepository.existsByMember_IdAndReturnedDateIsNull(member.getId())) {
			throw new ApiException(HttpStatus.CONFLICT, "Member has an open loan");
		}
		loanRepository.deleteByMember_Id(member.getId());
		memberRepository.delete(member);
	}

	private MemberStatus parseStatus(String status) {
		try {
			return MemberStatus.valueOf(status);
		} catch (IllegalArgumentException exception) {
			throw new ApiException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or SUSPENDED");
		}
	}

}
