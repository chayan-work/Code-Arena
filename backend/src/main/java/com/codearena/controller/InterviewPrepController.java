package com.codearena.controller;

import com.codearena.service.InterviewPrepService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/interview-prep")
public class InterviewPrepController {

    private final InterviewPrepService interviewPrepService;

    public InterviewPrepController(InterviewPrepService interviewPrepService) {
        this.interviewPrepService = interviewPrepService;
    }

    @GetMapping
    public ResponseEntity<?> overview() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Long uid = (auth != null && auth.getPrincipal() instanceof Long l) ? l : null;
        return ResponseEntity.ok(interviewPrepService.overview(uid));
    }
}
