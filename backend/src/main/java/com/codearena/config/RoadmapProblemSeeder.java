package com.codearena.config;

import com.codearena.entity.Problem;
import com.codearena.repository.ProblemRepository;
import com.codearena.roadmap.InterviewRoadmap;
import com.codearena.roadmap.NinetyDayRoadmap;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Persists every roadmap item, including items practiced on LeetCode. */
@Component
@Order(2)
public class RoadmapProblemSeeder implements ApplicationRunner {

    private final ProblemRepository problemRepository;

    public RoadmapProblemSeeder(ProblemRepository problemRepository) {
        this.problemRepository = problemRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Map<String, Problem> byTitle = new HashMap<>();
        problemRepository.findAll().forEach(problem -> byTitle.put(normalize(problem.getTitle()), problem));

        for (InterviewRoadmap.PatternTrack track : InterviewRoadmap.PATTERNS) {
            for (InterviewRoadmap.PatternProblem item : track.problems()) {
                upsert(byTitle, item.title(), item.difficulty(), track.name());
            }
        }
        for (InterviewRoadmap.Top50Entry item : InterviewRoadmap.TOP_50) {
            upsert(byTitle, item.title(), item.difficulty(), item.pattern());
        }
        for (InterviewRoadmap.WeekPlan week : InterviewRoadmap.WEEKS) {
            for (String title : week.practiceTitles()) {
                upsert(byTitle, title, null, "Week " + week.week() + " practice");
            }
        }
        for (NinetyDayRoadmap.PlanWeek week : NinetyDayRoadmap.WEEKS) {
            for (String title : week.practiceTitles()) {
                upsert(byTitle, title, null, "90-day plan week " + week.week());
            }
        }
    }

    private void upsert(Map<String, Problem> byTitle, String title, String difficulty, String topic) {
        Problem existing = findExisting(byTitle, title);
        String url = "https://leetcode.com/problems/" + slug(title) + "/";
        if (existing != null) {
            if (!url.equals(existing.getLeetcodeUrl())) {
                existing.setLeetcodeUrl(url);
                problemRepository.save(existing);
            }
            return;
        }

        Problem saved = problemRepository.save(Problem.builder()
                .title(title)
                .description("Roadmap practice problem. Solve this question on LeetCode using the linked problem page.")
                .difficulty(difficulty)
                .topic(topic)
                .constraints("See the official LeetCode problem statement.")
                .status("APPROVED")
                .leetcodeUrl(url)
                .externalOnly(true)
                .build());
        byTitle.put(normalize(saved.getTitle()), saved);
    }

    private Problem findExisting(Map<String, Problem> byTitle, String title) {
        Problem direct = byTitle.get(normalize(title));
        if (direct != null) return direct;
        return switch (normalize(title)) {
            case "next greater element i ii" -> byTitle.get("next greater element");
            case "same tree subtree of another tree" -> byTitle.get("same tree");
            default -> null;
        };
    }

    private String normalize(String title) {
        return title.toLowerCase(Locale.ROOT)
                .replace("&", "and")
                .replaceAll("[^a-z0-9]+", " ")
                .trim()
                .replaceAll("\\s+", " ");
    }

    private String slug(String title) {
        return switch (title) {
            case "Two Sum II — Sorted" -> "two-sum-ii-input-array-is-sorted";
            case "Next Greater Element", "Next Greater Element I/II" -> "next-greater-element-i";
            case "Meeting Rooms I/II" -> "meeting-rooms-ii";
            case "Meeting Rooms II" -> "meeting-rooms-ii";
            case "Lowest Common Ancestor (BST & BT)" -> "lowest-common-ancestor-of-a-binary-search-tree";
            case "Range Sum Query — Immutable" -> "range-sum-query-immutable";
            case "Search a 2D Matrix" -> "search-a-2d-matrix";
            case "Find First and Last Position" -> "find-first-and-last-position-of-element-in-sorted-array";
            case "Level Order Traversal" -> "binary-tree-level-order-traversal";
            case "Right Side View" -> "binary-tree-right-side-view";
            case "Validate BST" -> "validate-binary-search-tree";
            case "Number of Subarrays with Sum K" -> "subarray-sum-equals-k";
            case "Sort Colors (Dutch National Flag)" -> "sort-colors";
            case "Same Tree / Subtree of Another Tree" -> "same-tree";
            default -> title.toLowerCase(Locale.ROOT)
                    .replace("&", "and")
                    .replaceAll("\\([^)]*\\)", "")
                    .replaceAll("[^a-z0-9]+", "-")
                    .replaceAll("^-|-$", "")
                    .replaceAll("-+", "-");
        };
    }
}
