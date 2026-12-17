package com.library.loan;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long> {

	boolean existsByBook_IdAndReturnedDateIsNull(Long bookId);

	boolean existsByMember_IdAndReturnedDateIsNull(Long memberId);

	long countByMember_IdAndReturnedDateIsNull(Long memberId);

	List<Loan> findByMember_IdAndReturnedDateIsNull(Long memberId);

	void deleteByBook_Id(Long bookId);

	void deleteByMember_Id(Long memberId);

	@Query("select loan from Loan loan join fetch loan.book join fetch loan.member "
			+ "where loan.member.id = :memberId and loan.returnedDate is null "
			+ "order by loan.id desc")
	List<Loan> findOpenByMemberId(@Param("memberId") Long memberId);

	@Query("select loan from Loan loan join fetch loan.book join fetch loan.member "
			+ "where loan.member.id = :memberId "
			+ "order by loan.id desc")
	List<Loan> findAllByMemberId(@Param("memberId") Long memberId);

	@Query("select loan from Loan loan join fetch loan.book join fetch loan.member "
			+ "where loan.id = :id")
	Optional<Loan> findByIdWithDetails(@Param("id") Long id);

	@Query("select loan from Loan loan join fetch loan.book join fetch loan.member "
			+ "where loan.dueDate = :dueDate and loan.returnedDate is null and loan.reminderSentOn is null")
	List<Loan> findDueForReminder(@Param("dueDate") LocalDate dueDate);

	@Query("select loan from Loan loan join fetch loan.book join fetch loan.member "
			+ "where loan.dueDate = :dueDate and loan.returnedDate is null "
			+ "order by loan.id")
	List<Loan> findOpenDueOn(@Param("dueDate") LocalDate dueDate);

}
