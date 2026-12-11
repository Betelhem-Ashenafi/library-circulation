package com.library.loan;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanRepository extends JpaRepository<Loan, Long> {

	boolean existsByBook_IdAndReturnedDateIsNull(Long bookId);

	boolean existsByMember_IdAndReturnedDateIsNull(Long memberId);

	long countByMember_IdAndReturnedDateIsNull(Long memberId);

	List<Loan> findByMember_IdAndReturnedDateIsNull(Long memberId);

	void deleteByBook_Id(Long bookId);

	void deleteByMember_Id(Long memberId);

}
