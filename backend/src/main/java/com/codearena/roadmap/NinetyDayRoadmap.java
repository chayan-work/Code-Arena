package com.codearena.roadmap;

import java.time.LocalDate;
import java.util.List;

/**
 * 90-day interview-readiness plan (13 weeks). Mirrors personal-progress/career/roadmap-90-day.md. Revised 2026-11-29: ~90 min weekday load, AWS/Redis as overviews,
 * hard DSA limited to easy/medium plus 1D DP, Checkpoint 2 is the apply gate (see march-plan.md).
 * The DSA track runs every week; backend/design topics move through phases in order.
 * Practice titles that match seeded Code Arena problems are solvable in-app; others link to LeetCode.
 */
public final class NinetyDayRoadmap {

    private NinetyDayRoadmap() {
    }

    public static final LocalDate START = LocalDate.of(2026, 11, 23);
    public static final LocalDate TARGET = LocalDate.of(2027, 3, 31);

    public record PlanWeek(int week, String phase, String dsaFocus, String backendFocus, String weekend,
            String mock, boolean checkpoint, List<String> practiceTitles) {
        public LocalDate startDate() {
            return START.plusWeeks(week - 1L);
        }

        public LocalDate endDate() {
            return startDate().plusDays(6);
        }
    }

    public static final List<PlanWeek> WEEKS = List.of(
            w(1, "Restart", "Big-O, arrays basics",
                    "Core Java diagnostic, OOP, exceptions",
                    "SQL joins refresher; one-page project explanation",
                    "10-question closed-book Core Java quiz", false,
                    "Two Sum", "Contains Duplicate", "Valid Anagram", "Maximum Subarray", "Majority Element",
                    "Longest Common Prefix"),
            w(2, "P1 Foundations", "Arrays, strings, hashing",
                    "Equals/hashCode, immutability, generics, exceptions",
                    "SQL fundamentals (joins, group by, subqueries)",
                    "Core Java + SQL Q&A (12 questions)", false,
                    "Group Anagrams", "Top K Frequent Elements", "Product of Array Except Self",
                    "Longest Consecutive Sequence", "First Unique Character in a String", "Rotate Array"),
            w(3, "P1 Foundations", "Two pointers, sliding window",
                    "Collections internals, Streams and lambdas",
                    "SQL window functions; mock Q&A",
                    "Collections/Streams Q&A + 1 timed coding problem (30 min)", false,
                    "Valid Palindrome", "Two Sum II — Sorted", "3Sum", "Container With Most Water", "Move Zeroes",
                    "Best Time to Buy and Sell Stock", "Longest Substring Without Repeating Characters",
                    "Longest Repeating Character Replacement"),
            w(4, "P1 Foundations", "Binary search",
                    "Multithreading, synchronization, executors, JMM; JVM memory and GC",
                    "Foundation mock",
                    "CHECKPOINT 1: foundation mock (Java, concurrency, SQL)", true,
                    "Binary Search", "Search Insert Position", "Search a 2D Matrix", "Koko Eating Bananas",
                    "Search in Rotated Sorted Array", "Find Minimum in Rotated Sorted Array"),
            w(5, "P2 Backend depth", "Linked lists, stack and queue",
                    "Spring core: IoC, DI, bean lifecycle, proxies/AOP; SQL indexing (weekend)",
                    "Build a small Spring Boot service with no AI code",
                    "Spring core Q&A + 1 timed coding problem", false,
                    "Reverse Linked List", "Linked List Cycle", "Merge Two Sorted Lists", "Remove Nth Node from End",
                    "Valid Parentheses", "Min Stack", "Daily Temperatures"),
            w(6, "P2 Backend depth", "Trees and BST",
                    "Boot internals, REST, Spring Security, testing; SQL transactions and locking (weekend)",
                    "Extend the service; Spring area mock",
                    "Spring area mock (study site) + live REST/Security round", false,
                    "Invert Binary Tree", "Maximum Depth of Binary Tree", "Same Tree", "Level Order Traversal",
                    "Right Side View", "Validate BST", "Lowest Common Ancestor (BST & BT)",
                    "Diameter of Binary Tree"),
            w(7, "P2 Backend depth", "Heaps, intervals",
                    "JDBC and pooling, JPA persistence context, schema design (SQL area mock on the weekend)",
                    "Backend technical mock",
                    "CHECKPOINT 2 = APPLY GATE: backend technical mock (Spring, SQL, JDBC, JPA basics). Apply to real targets only when interview-level on core topics", true,
                    "Last Stone Weight", "Kth Largest Element in an Array", "K Closest Points to Origin",
                    "Top K Frequent Words", "Merge Intervals", "Meeting Rooms I/II"),
            w(8, "P4 Design", "Graphs: BFS/DFS",
                    "JPA mapping, N+1, transactions/locking (Hibernate mock); LLD starts: SOLID on the weekend",
                    "LLD problem 1. Jan 17 = apply backstop: start warm-up applications even if the gate is not met",
                    "Hibernate & JPA area mock (study site) + live N+1/transactions round", false,
                    "Number of Islands", "Clone Graph", "Rotting Oranges", "Pacific Atlantic Water Flow",
                    "Course Schedule", "Number of Provinces"),
            w(9, "P4 Design", "Graphs (topo sort, union-find), backtracking",
                    "LLD interview problems: parking lot, rate limiter and similar",
                    "LLD problem 2",
                    "CHECKPOINT 3: coding mock (2 mediums in 70 min)", true,
                    "Course Schedule II", "Redundant Connection", "Subsets", "Permutations", "Combination Sum",
                    "Word Search"),
            w(10, "P4 Design", "Dynamic programming: 1D",
                    "HLD: scalability, load balancing, caching, DB design, API gateway, rate limiting",
                    "HLD problem 1",
                    "HLD mock 1 + 1 coding problem", false,
                    "Climbing Stairs", "House Robber", "Min Cost Climbing Stairs", "Coin Change",
                    "Longest Increasing Subsequence", "Word Break", "Decode Ways"),
            w(11, "P5 Ecosystem", "Dynamic programming: 2D",
                    "Kafka (partitions, consumer groups, offsets, delivery semantics), event-driven, microservice communication",
                    "HLD problem 2",
                    "HLD mock 2 (messaging-heavy) + 1 coding problem", false,
                    "Unique Paths", "Longest Common Subsequence", "Longest Palindromic Substring", "Coin Change II",
                    "Partition Equal Subset Sum"),
            w(12, "P5 Ecosystem", "Mixed pattern revision",
                    "Redis and AWS as one-page overviews (caching patterns; EC2, S3, RDS, IAM, SQS); Docker and deployment as used at work",
                    "Design mock",
                    "CHECKPOINT 4: design mock (LLD + HLD)", true,
                    "Permutation in String", "Find All Anagrams in a String", "Add Two Numbers",
                    "Subarray Sum Equals K", "Next Greater Element II", "Insert Interval"),
            w(13, "Integration", "Timed mixed sets",
                    "Weak-area repair, project explanation, behavioural",
                    "Full mock loop",
                    "CHECKPOINT 5: full mock loop (coding + backend + design + behavioural)", true,
                    "LRU Cache", "Binary Tree Zigzag Level Order Traversal", "Kth Smallest Element in a BST",
                    "Task Scheduler", "Number of Islands", "Longest Substring Without Repeating Characters"));

    private static PlanWeek w(int week, String phase, String dsaFocus, String backendFocus, String weekend,
            String mock, boolean checkpoint, String... titles) {
        return new PlanWeek(week, phase, dsaFocus, backendFocus, weekend, mock, checkpoint, List.of(titles));
    }
}
