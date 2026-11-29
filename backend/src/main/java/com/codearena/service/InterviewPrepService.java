package com.codearena.service;

import com.codearena.entity.Problem;
import com.codearena.entity.Submission;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.roadmap.InterviewRoadmap;
import com.codearena.roadmap.NinetyDayRoadmap;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class InterviewPrepService {

    private final ProblemRepository problemRepository;
    private final SubmissionRepository submissionRepository;

    public InterviewPrepService(ProblemRepository problemRepository, SubmissionRepository submissionRepository) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
    }

    public Map<String, Object> overview(Long userId) {
        List<Problem> approved = problemRepository.findAll().stream()
                .filter(p -> "APPROVED".equalsIgnoreCase(p.getStatus()))
                .toList();

        Map<String, Problem> byTitle = new HashMap<>();
        for (Problem p : approved) {
            byTitle.putIfAbsent(normalizeTitle(p.getTitle()), p);
        }

        Set<Long> solvedIds = new HashSet<>();
        if (userId != null) {
            for (Submission s : submissionRepository.findByUserIdAndStatus(userId, "Accepted")) {
                solvedIds.add(s.getProblemId());
            }
        }

        int arenaSolved = 0;
        int arenaAvailable = (int) approved.stream().filter(p -> !p.isExternalOnly()).count();
        for (Problem p : approved) {
            if (!p.isExternalOnly() && solvedIds.contains(p.getId())) {
                arenaSolved++;
            }
        }

        List<Map<String, Object>> patterns = new ArrayList<>();
        int roadmapAvailable = 0;
        int roadmapSolved = 0;
        int roadmapTotal = 0;

        for (InterviewRoadmap.PatternTrack track : InterviewRoadmap.PATTERNS) {
            List<Map<String, Object>> problems = new ArrayList<>();
            int available = 0;
            int solved = 0;
            for (InterviewRoadmap.PatternProblem item : track.problems()) {
                roadmapTotal++;
                Problem match = findProblem(byTitle, item.title());
                boolean isAvailable = match != null && !match.isExternalOnly();
                boolean isSolved = isAvailable && solvedIds.contains(match.getId());
                if (isAvailable) {
                    available++;
                    roadmapAvailable++;
                }
                if (isSolved) {
                    solved++;
                    roadmapSolved++;
                }
                problems.add(problemView(item.title(), item.difficulty(), item.highFreq(), match, isSolved));
            }

            Map<String, Object> pattern = new LinkedHashMap<>();
            pattern.put("id", track.id());
            pattern.put("name", track.name());
            pattern.put("hint", track.hint());
            pattern.put("tricks", track.tricks());
            pattern.put("available", available);
            pattern.put("solved", solved);
            pattern.put("total", track.problems().size());
            pattern.put("problems", problems);
            patterns.add(pattern);
        }

        List<Map<String, Object>> top50 = new ArrayList<>();
        int top50Available = 0;
        int top50Solved = 0;
        for (InterviewRoadmap.Top50Entry entry : InterviewRoadmap.TOP_50) {
            Problem match = findProblem(byTitle, entry.title());
            boolean isAvailable = match != null && !match.isExternalOnly();
            boolean isSolved = isAvailable && solvedIds.contains(match.getId());
            if (isAvailable) {
                top50Available++;
            }
            if (isSolved) {
                top50Solved++;
            }
            Map<String, Object> row = problemView(entry.title(), entry.difficulty(), false, match, isSolved);
            row.put("rank", entry.rank());
            row.put("pattern", entry.pattern());
            top50.add(row);
        }

        List<Map<String, Object>> weeks = new ArrayList<>();
        for (InterviewRoadmap.WeekPlan week : InterviewRoadmap.WEEKS) {
            List<Map<String, Object>> practice = week.practiceTitles().stream()
                    .map(title -> {
                        Problem match = findProblem(byTitle, title);
                        boolean isSolved = match != null && !match.isExternalOnly() && solvedIds.contains(match.getId());
                        return problemView(title, match != null ? match.getDifficulty() : null, false, match, isSolved);
                    })
                    .collect(Collectors.toList());

            long weekAvailable = practice.stream().filter(p -> Boolean.TRUE.equals(p.get("available"))).count();
            long weekSolved = practice.stream().filter(p -> Boolean.TRUE.equals(p.get("solved"))).count();

            Map<String, Object> weekView = new LinkedHashMap<>();
            weekView.put("week", week.week());
            weekView.put("title", week.title());
            weekView.put("level", week.level());
            weekView.put("dsaFocus", week.dsaFocus());
            weekView.put("problemTarget", week.problemTarget());
            weekView.put("available", weekAvailable);
            weekView.put("solved", weekSolved);
            weekView.put("practice", practice);
            weeks.add(weekView);
        }

        List<Map<String, Object>> planWeeks = new ArrayList<>();
        for (NinetyDayRoadmap.PlanWeek week : NinetyDayRoadmap.WEEKS) {
            List<Map<String, Object>> practice = week.practiceTitles().stream()
                    .map(title -> {
                        Problem match = findProblem(byTitle, title);
                        boolean isSolved = match != null && !match.isExternalOnly() && solvedIds.contains(match.getId());
                        return problemView(title, match != null ? match.getDifficulty() : null, false, match, isSolved);
                    })
                    .collect(Collectors.toList());
            Map<String, Object> view = new LinkedHashMap<>();
            view.put("week", week.week());
            view.put("startDate", week.startDate().toString());
            view.put("endDate", week.endDate().toString());
            view.put("phase", week.phase());
            view.put("dsaFocus", week.dsaFocus());
            view.put("backendFocus", week.backendFocus());
            view.put("weekend", week.weekend());
            view.put("mock", week.mock());
            view.put("checkpoint", week.checkpoint());
            view.put("practice", practice);
            view.put("solved", practice.stream().filter(p -> Boolean.TRUE.equals(p.get("solved"))).count());
            planWeeks.add(view);
        }
        Map<String, Object> plan90 = new LinkedHashMap<>();
        plan90.put("start", NinetyDayRoadmap.START.toString());
        plan90.put("target", NinetyDayRoadmap.TARGET.toString());
        plan90.put("weeks", planWeeks);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("arenaAvailable", arenaAvailable);
        summary.put("arenaSolved", arenaSolved);
        summary.put("roadmapTotal", roadmapTotal);
        summary.put("roadmapAvailable", roadmapAvailable);
        summary.put("roadmapSolved", roadmapSolved);
        summary.put("top50Total", InterviewRoadmap.TOP_50.size());
        summary.put("top50Available", top50Available);
        summary.put("top50Solved", top50Solved);
        summary.put("authenticated", userId != null);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("title", "Backend Engineer Interview Roadmap");
        result.put("subtitle", "2-month high-ROI blueprint — DSA patterns, Top 50, and weekly plan");
        result.put("summary", summary);
        result.put("patterns", patterns);
        result.put("top50", top50);
        result.put("weeks", weeks);
        result.put("plan90", plan90);
        return result;
    }

    private Map<String, Object> problemView(String title, String difficulty, boolean highFreq, Problem match,
            boolean solved) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("title", title);
        row.put("difficulty", difficulty);
        row.put("highFreq", highFreq);
        row.put("available", match != null && !match.isExternalOnly());
        row.put("external", match != null && match.isExternalOnly());
        row.put("leetcodeUrl", match != null ? match.getLeetcodeUrl() : null);
        row.put("solved", solved);
        row.put("problemId", match != null ? match.getId() : null);
        row.put("topic", match != null ? match.getTopic() : null);
        return row;
    }
    private Problem findProblem(Map<String, Problem> byTitle, String roadmapTitle) {
        Problem direct = byTitle.get(normalizeTitle(roadmapTitle));
        if (direct != null) return direct;
        return switch (normalizeTitle(roadmapTitle)) {
            case "next greater element i ii" -> byTitle.get("next greater element");
            case "same tree subtree of another tree" -> byTitle.get("same tree");
            default -> null;
        };
    }

    private String normalizeTitle(String title) {
        return title.toLowerCase(Locale.ROOT).replace("&", "and").replaceAll("[^a-z0-9]+", " ").trim().replaceAll("\\s+", " ");
    }
}
