package com.example.grievance.repository;

import com.example.grievance.entity.Complaint;
import com.example.grievance.entity.enums.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    interface DailyReportCount {
        LocalDate getReportDate();
        Long getDistrictId();
        String getDistrictName();
        Long getCategoryId();
        String getCategoryName();
        long getReportCount();
    }

    @Query("SELECT MIN(c.createdAt) FROM Complaint c")
    LocalDateTime findFirstReportTime();

    @Query("""
            SELECT CAST(c.createdAt AS LocalDate) AS reportDate,
                   d.id AS districtId, d.name AS districtName,
                   COALESCE(initial.id, currentCategory.id) AS categoryId,
                   COALESCE(initial.name, currentCategory.name) AS categoryName,
                   COUNT(c) AS reportCount
            FROM Complaint c
            JOIN c.district d
            JOIN c.category currentCategory
            LEFT JOIN c.submissionCategory initial
            WHERE c.createdAt >= :start AND c.createdAt < :end
            GROUP BY CAST(c.createdAt AS LocalDate), d.id, d.name,
                     COALESCE(initial.id, currentCategory.id),
                     COALESCE(initial.name, currentCategory.name)
            """)
    List<DailyReportCount> countReportsByDay(LocalDateTime start, LocalDateTime end);

    Page<Complaint> findByCitizenId(Long citizenId, Pageable pageable);

    Page<Complaint> findByAssignedOfficerId(Long officerId, Pageable pageable);

    Page<Complaint> findByAssignedOfficerIdAndStatus(Long officerId, ComplaintStatus status, Pageable pageable);

    Optional<Complaint> findByComplaintNumber(String complaintNumber);

    @Query("SELECT COALESCE(MAX(c.id), 0) FROM Complaint c")
    Long findMaxId();

    Page<Complaint> findByAiDecisionIn(java.util.List<String> decisions, Pageable pageable);

    Page<Complaint> findByAiDecisionInAndStatus(java.util.List<String> decisions, ComplaintStatus status, Pageable pageable);

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.aiDecision IS NOT NULL")
    long countTotalAiRoutedComplaints();

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.aiDecision = :decision OR c.aiDecision = :decisionReviewed")
    long countByAiDecision(String decision, String decisionReviewed);

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.aiReviewAccepted = :accepted")
    long countByAiReviewAccepted(Boolean accepted);

    @Query("SELECT AVG(c.aiConfidence) FROM Complaint c WHERE c.aiConfidence IS NOT NULL")
    Double getAverageAiConfidence();

    @Query("SELECT c.department.name as name, COUNT(c) as total FROM Complaint c WHERE c.aiDecision IS NOT NULL GROUP BY c.department.name")
    java.util.List<Object[]> getDepartmentWiseAiDistribution();

    @Query("SELECT c.category.name as name, COUNT(c) as total FROM Complaint c WHERE c.aiDecision IS NOT NULL GROUP BY c.category.name")
    java.util.List<Object[]> getCategoryWiseAiDistribution();

    java.util.List<Complaint> findByAiDecisionIsNotNull();

    @Query("SELECT c FROM Complaint c WHERE c.district.id = :districtId AND c.status IN :statuses")
    java.util.List<Complaint> findCandidatesByDistrictAndStatuses(Long districtId, java.util.List<ComplaintStatus> statuses);

    @Query("SELECT c FROM Complaint c WHERE c.status IN :statuses")
    java.util.List<Complaint> findCandidatesByStatuses(java.util.List<ComplaintStatus> statuses);
}
