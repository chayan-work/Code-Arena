package com.codearena.roadmap;

import java.util.List;

/**
 * Backend Engineer Interview Roadmap catalog (from docs/interview-roadmap.pdf).
 * Titles that match seeded Code Arena problems become solvable in-app.
 */
public final class InterviewRoadmap {

    private InterviewRoadmap() {
    }

    public record PatternProblem(String title, String difficulty, boolean highFreq) {
    }

    public record PatternTrack(String id, String name, String hint, String tricks, List<PatternProblem> problems) {
    }

    public record WeekPlan(int week, String title, String level, String dsaFocus, int problemTarget,
            List<String> practiceTitles) {
    }

    public record Top50Entry(int rank, String title, String pattern, String difficulty) {
    }

    public static final List<PatternTrack> PATTERNS = List.of(
            new PatternTrack("arrays-hashing", "Arrays + Hashing",
                    "Find duplicate / frequency / pair sum", "HashMap, frequency array",
                    List.of(
                            p("Two Sum", "Easy", true),
                            p("Valid Anagram", "Easy", false),
                            p("Contains Duplicate", "Easy", false),
                            p("Group Anagrams", "Medium", true),
                            p("Top K Frequent Elements", "Medium", true),
                            p("Product of Array Except Self", "Medium", true),
                            p("Longest Consecutive Sequence", "Medium", true),
                            p("Subarray Sum Equals K", "Medium", false),
                            p("Encode and Decode Strings", "Medium", false),
                            p("Valid Sudoku", "Medium", false),
                            p("Majority Element", "Easy", false),
                            p("First Missing Positive", "Hard", false),
                            p("Maximum Subarray", "Medium", false),
                            p("Rotate Array", "Medium", false),
                            p("Longest Common Prefix", "Easy", false),
                            p("First Unique Character in a String", "Easy", false),
                            p("Matrix Diagonal Sum", "Easy", false),
                            p("Spiral Matrix", "Medium", false))),
            new PatternTrack("two-pointers", "Two Pointer",
                    "Sorted array, palindromes, pair/triplet", "Move pointers based on comparison",
                    List.of(
                            p("Valid Palindrome", "Easy", false),
                            p("Two Sum II — Sorted", "Medium", false),
                            p("3Sum", "Medium", true),
                            p("Container With Most Water", "Medium", true),
                            p("Trapping Rain Water", "Hard", true),
                            p("Remove Duplicates from Sorted Array", "Easy", false),
                            p("Move Zeroes", "Easy", false),
                            p("Sort Colors (Dutch National Flag)", "Medium", false),
                            p("4Sum", "Medium", false),
                            p("Reverse String", "Easy", false))),
            new PatternTrack("sliding-window", "Sliding Window",
                    "Longest / smallest subarray with…", "Expand-shrink window",
                    List.of(
                            p("Best Time to Buy and Sell Stock", "Easy", true),
                            p("Longest Substring Without Repeating Characters", "Medium", true),
                            p("Longest Repeating Character Replacement", "Medium", false),
                            p("Permutation in String", "Medium", false),
                            p("Minimum Window Substring", "Hard", true),
                            p("Sliding Window Maximum", "Hard", false),
                            p("Find All Anagrams in a String", "Medium", false),
                            p("Max Consecutive Ones III", "Medium", false),
                            p("Subarrays with K Different Integers", "Hard", false),
                            p("Fruit Into Baskets", "Medium", false),
                            p("Minimum Size Subarray Sum", "Medium", false))),
            new PatternTrack("prefix-sum", "Prefix Sum",
                    "Range sum queries, subarray sum = K", "Prefix + HashMap of prefix",
                    List.of(
                            p("Range Sum Query — Immutable", "Easy", false),
                            p("Subarray Sum Equals K", "Medium", true),
                            p("Contiguous Array", "Medium", false),
                            p("Continuous Subarray Sum", "Medium", false),
                            p("Find Pivot Index", "Easy", false),
                            p("Subarray Sum Equals K", "Medium", false))),
            new PatternTrack("binary-search", "Binary Search",
                    "Sorted OR monotonic answer space", "Binary search on answer",
                    List.of(
                            p("Binary Search", "Easy", false),
                            p("Search Insert Position", "Easy", false),
                            p("Search a 2D Matrix", "Medium", false),
                            p("Koko Eating Bananas", "Medium", true),
                            p("Search in Rotated Sorted Array", "Medium", true),
                            p("Find Minimum in Rotated Sorted Array", "Medium", false),
                            p("Find First and Last Position", "Medium", false),
                            p("Capacity to Ship Packages in D Days", "Medium", false),
                            p("Median of Two Sorted Arrays", "Hard", false),
                            p("Split Array Largest Sum", "Hard", false))),
            new PatternTrack("stack", "Stack / Monotonic Stack",
                    "Next greater/smaller, valid parentheses", "Keep increasing/decreasing stack",
                    List.of(
                            p("Valid Parentheses", "Easy", true),
                            p("Min Stack", "Medium", false),
                            p("Evaluate Reverse Polish Notation", "Medium", false),
                            p("Daily Temperatures", "Medium", true),
                            p("Next Greater Element I/II", "Medium", false),
                            p("Largest Rectangle in Histogram", "Hard", true),
                            p("Car Fleet", "Medium", false),
                            p("Asteroid Collision", "Medium", false),
                            p("Remove K Digits", "Medium", false),
                            p("Trapping Rain Water", "Hard", false))),
            new PatternTrack("heap", "Heap",
                    "Top K / Kth largest / merge K lists", "Min-heap of size K",
                    List.of(
                            p("Kth Largest Element in an Array", "Medium", true),
                            p("Last Stone Weight", "Easy", false),
                            p("K Closest Points to Origin", "Medium", true),
                            p("Task Scheduler", "Medium", false),
                            p("Top K Frequent Words", "Medium", false),
                            p("Merge K Sorted Lists", "Hard", true),
                            p("Find Median from Data Stream", "Hard", false),
                            p("Reorganize String", "Medium", false))),
            new PatternTrack("intervals", "Intervals",
                    "Meeting rooms, merge, overlap", "Sort by start, sweep",
                    List.of(
                            p("Insert Interval", "Medium", false),
                            p("Merge Intervals", "Medium", true),
                            p("Non-overlapping Intervals", "Medium", false),
                            p("Meeting Rooms I/II", "Medium", true),
                            p("Minimum Interval to Include Each Query", "Hard", false))),
            new PatternTrack("trees", "Trees (BFS / DFS)",
                    "Level order, depth, path sum", "Recursion + Queue",
                    List.of(
                            p("Invert Binary Tree", "Easy", false),
                            p("Maximum Depth of Binary Tree", "Easy", false),
                            p("Same Tree", "Easy", false),
                            p("Subtree of Another Tree", "Easy", false),
                            p("Level Order Traversal", "Medium", true),
                            p("Right Side View", "Medium", false),
                            p("Lowest Common Ancestor (BST & BT)", "Medium", true),
                            p("Validate BST", "Medium", false),
                            p("Diameter of Binary Tree", "Easy", false),
                            p("Path Sum II", "Medium", false),
                            p("Serialize and Deserialize Binary Tree", "Hard", true),
                            p("Binary Tree Inorder Traversal", "Easy", false),
                            p("Number of Islands", "Medium", false))),
            new PatternTrack("recursion", "Recursion / Backtracking (light)",
                    "Subsets, permutations, combinations", "Choose / not choose",
                    List.of(
                            p("Subsets", "Medium", false),
                            p("Permutations", "Medium", false),
                            p("Word Search", "Medium", false),
                            p("Fibonacci Number", "Easy", false),
                            p("Climbing Stairs", "Easy", false),
                            p("Min Cost Climbing Stairs", "Easy", false),
                            p("House Robber", "Medium", false))),
            new PatternTrack("linked-list", "Linked List",
                    "Reverse, merge, fast/slow pointers", "Dummy head + two pointers",
                    List.of(
                            p("Reverse Linked List", "Easy", false),
                            p("Linked List Cycle", "Easy", false),
                            p("Merge Two Sorted Lists", "Easy", false),
                            p("Reorder List", "Medium", false),
                            p("Remove Nth Node from End", "Medium", false),
                            p("Middle of the Linked List", "Easy", false))));

    public static final List<Top50Entry> TOP_50 = List.of(
            t(1, "Two Sum", "Hashing", "Easy"),
            t(2, "Group Anagrams", "Hashing", "Medium"),
            t(3, "Top K Frequent Elements", "Heap/Bucket", "Medium"),
            t(4, "Product of Array Except Self", "Prefix", "Medium"),
            t(5, "Longest Consecutive Sequence", "Hashing", "Medium"),
            t(6, "Valid Anagram", "Hashing", "Easy"),
            t(7, "Encode and Decode Strings", "String", "Medium"),
            t(8, "3Sum", "Two Pointer", "Medium"),
            t(9, "Container With Most Water", "Two Pointer", "Medium"),
            t(10, "Trapping Rain Water", "Two Pointer / Stack", "Hard"),
            t(11, "Best Time to Buy and Sell Stock", "Sliding Window", "Easy"),
            t(12, "Longest Substring Without Repeating Characters", "Sliding Window", "Medium"),
            t(13, "Longest Repeating Character Replacement", "Sliding Window", "Medium"),
            t(14, "Minimum Window Substring", "Sliding Window", "Hard"),
            t(15, "Sliding Window Maximum", "Deque", "Hard"),
            t(16, "Valid Parentheses", "Stack", "Easy"),
            t(17, "Min Stack", "Stack", "Medium"),
            t(18, "Daily Temperatures", "Monotonic Stack", "Medium"),
            t(19, "Largest Rectangle in Histogram", "Monotonic Stack", "Hard"),
            t(20, "Car Fleet", "Stack", "Medium"),
            t(21, "Binary Search", "Binary Search", "Easy"),
            t(22, "Search in Rotated Sorted Array", "Binary Search", "Medium"),
            t(23, "Find Minimum in Rotated Sorted Array", "Binary Search", "Medium"),
            t(24, "Koko Eating Bananas", "BS on Answer", "Medium"),
            t(25, "Median of Two Sorted Arrays", "Binary Search", "Hard"),
            t(26, "Kth Largest Element in an Array", "Heap", "Medium"),
            t(27, "K Closest Points to Origin", "Heap", "Medium"),
            t(28, "Task Scheduler", "Heap/Greedy", "Medium"),
            t(29, "Merge K Sorted Lists", "Heap", "Hard"),
            t(30, "Find Median from Data Stream", "Two Heaps", "Hard"),
            t(31, "Merge Intervals", "Intervals", "Medium"),
            t(32, "Insert Interval", "Intervals", "Medium"),
            t(33, "Meeting Rooms II", "Intervals/Heap", "Medium"),
            t(34, "Non-overlapping Intervals", "Greedy", "Medium"),
            t(35, "Subarray Sum Equals K", "Prefix Sum", "Medium"),
            t(36, "Contiguous Array", "Prefix Sum", "Medium"),
            t(37, "Reverse Linked List", "Linked List", "Easy"),
            t(38, "Linked List Cycle", "Fast/Slow", "Easy"),
            t(39, "Merge Two Sorted Lists", "Linked List", "Easy"),
            t(40, "Reorder List", "Linked List", "Medium"),
            t(41, "Remove Nth Node from End", "Linked List", "Medium"),
            t(42, "Level Order Traversal", "BFS", "Medium"),
            t(43, "Right Side View", "BFS", "Medium"),
            t(44, "Lowest Common Ancestor (BST & BT)", "DFS", "Medium"),
            t(45, "Validate BST", "DFS", "Medium"),
            t(46, "Serialize and Deserialize Binary Tree", "BFS/DFS", "Hard"),
            t(47, "Diameter of Binary Tree", "DFS", "Easy"),
            t(48, "Subsets", "Backtracking", "Medium"),
            t(49, "Permutations", "Backtracking", "Medium"),
            t(50, "Word Search", "Backtracking/DFS", "Medium"));

    public static final List<WeekPlan> WEEKS = List.of(
            new WeekPlan(1, "Foundations & Momentum", "Foundation",
                    "Arrays + Hashing", 12,
                    List.of("Two Sum", "Valid Anagram", "Contains Duplicate", "Product of Array Except Self",
                            "Maximum Subarray", "Rotate Array", "Longest Common Prefix",
                            "First Unique Character in a String")),
            new WeekPlan(2, "Two Pointer, Sliding Window & Spring Core", "Foundation",
                    "Two Pointer + Sliding Window", 14,
                    List.of("Move Zeroes", "Reverse String", "Best Time to Buy and Sell Stock",
                            "Longest Substring Without Repeating Characters", "Minimum Size Subarray Sum")),
            new WeekPlan(3, "Binary Search, Stack & Java Concurrency", "Intermediate",
                    "Binary Search + Stack / Monotonic Stack", 14,
                    List.of("Binary Search", "Search a 2D Matrix", "Valid Parentheses",
                            "Next Greater Element I/II", "Daily Temperatures")),
            new WeekPlan(4, "Heap, Intervals & JPA / Hibernate", "Intermediate",
                    "Heap + Intervals", 12,
                    List.of("Last Stone Weight")),
            new WeekPlan(5, "Trees, BFS/DFS & Microservices", "Intermediate",
                    "Binary Trees BFS/DFS", 14,
                    List.of("Maximum Depth of Binary Tree", "Same Tree", "Binary Tree Inorder Traversal",
                            "Number of Islands")),
            new WeekPlan(6, "Prefix Sum, Recursion & SQL Mastery", "Intermediate",
                    "Prefix Sum + Recursion", 12,
                    List.of("Range Sum Query — Immutable", "Fibonacci Number", "Climbing Stairs",
                            "Min Cost Climbing Stairs", "House Robber",
                            "Reverse Linked List", "Middle of the Linked List", "Merge Two Sorted Lists")),
            new WeekPlan(7, "Mixed DSA Practice & AI Integration", "Advanced",
                    "Mixed pattern recognition", 15,
                    List.of("Two Sum", "Valid Parentheses", "Daily Temperatures", "Product of Array Except Self",
                            "Longest Substring Without Repeating Characters", "Number of Islands",
                            "Search a 2D Matrix", "Last Stone Weight")),
            new WeekPlan(8, "Revision, Mocks & Interview Mode", "Final Sprint",
                    "Top 50 + weak patterns", 10,
                    List.of("Two Sum", "Best Time to Buy and Sell Stock", "Valid Parentheses",
                            "Binary Search", "Reverse Linked List", "Maximum Depth of Binary Tree",
                            "Contains Duplicate", "Valid Anagram", "Move Zeroes", "Spiral Matrix")));

    private static PatternProblem p(String title, String difficulty, boolean highFreq) {
        return new PatternProblem(title, difficulty, highFreq);
    }

    private static Top50Entry t(int rank, String title, String pattern, String difficulty) {
        return new Top50Entry(rank, title, pattern, difficulty);
    }
}
