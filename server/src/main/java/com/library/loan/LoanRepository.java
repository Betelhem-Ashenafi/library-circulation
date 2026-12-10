package com.library.loan;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LoanRepository extends JpaRepository<Loan, Long> {

	boolean existsByBook_IdAndReturnedDateIsNull(Long bookId);

	boolean existsByMember_IdAndReturnedDateIsNull(Long memberId);

}
