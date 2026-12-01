package com.example.grievance.entity;

import com.example.grievance.entity.enums.ComplaintStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "complaints")
public class Complaint {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, updatable = false)
    private String complaintNumber;

    @NotBlank
    @Column(nullable = false)
    private String title;

    @NotBlank
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private ComplaintCategory category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "submission_category_id")
    private ComplaintCategory submissionCategory;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "citizen_id", nullable = false)
    private User citizen;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_officer_id")
    private User assignedOfficer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "district_id", nullable = false)
    private District district;

    private String revenueDivisionName;
    private String talukName;
    private String localBodyName;

    private String locationAddress;
    private Double latitude;
    private Double longitude;
    private String imageUrl;

    private Double aiConfidence;
    private String aiDecision;

    @Column(columnDefinition = "TEXT")
    private String aiAlternativesJson;

    // AI Review / Override Fields
    private Boolean aiReviewAccepted;
    private String aiOverrideReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ai_reviewer_id")
    private User aiReviewer;

    private LocalDateTime aiReviewedAt;

    // Semantic Duplicate Detection
    @Column(columnDefinition = "TEXT")
    private String embeddingJson;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "duplicate_of_id")
    private Complaint duplicateOf;

    @Enumerated(EnumType.STRING)
    @Column(name = "duplicate_status")
    private com.example.grievance.entity.enums.DuplicateStatus duplicateStatus = com.example.grievance.entity.enums.DuplicateStatus.ORIGINAL;

    private Double duplicateSimilarityScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ComplaintStatus status = ComplaintStatus.SUBMITTED;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    private LocalDateTime resolvedAt;
}
