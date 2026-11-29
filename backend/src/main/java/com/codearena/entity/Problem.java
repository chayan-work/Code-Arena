package com.codearena.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "problems")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Problem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String difficulty; // Easy / Medium / Hard

    private String topic; // Arrays, Strings, etc.

    @Column(columnDefinition = "TEXT")
    private String constraints;

    @Column(name = "sample_input", columnDefinition = "TEXT")
    private String sampleInput;

    @Column(name = "sample_output", columnDefinition = "TEXT")
    private String sampleOutput;

    @Column(name = "starter_code", columnDefinition = "TEXT")
    private String starterCode;

    @Column(name = "status", nullable = false)
    @Builder.Default
    private String status = "APPROVED"; // PENDING, APPROVED, REJECTED

    @Column(name = "leetcode_url", length = 500)
    private String leetcodeUrl;

    @Column(name = "external_only", nullable = false)
    @Builder.Default
    private boolean externalOnly = false;

    @Column(name = "created_by")
    private Long createdBy; // user id of submitter; null for seeded problems
}
