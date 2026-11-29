// Curated DSA bank: pattern-first, ordered Easy -> Hard inside each pattern.
// Row format: [title, difficulty (E/M/H), leetcode slug]

export const PATTERNS = [
    {
        id: "arrays-hashing", name: "Arrays & Hashing", phase: 1,
        signal: "You need fast lookup, counting, or de-duplication; brute force is a nested loop over pairs.",
        idea: "Trade memory for time. A HashMap/HashSet turns 'have I seen X?' from O(n) into O(1). Frequency maps turn 'compare two collections' into 'compare two counts'.",
        hints: [
            "What is the brute force, and which repeated question does it keep asking?",
            "Can you store answers to that repeated question as you scan once?",
            "What should the key be, and what should the value be (index, count, list)?",
            "Check the edge cases: empty input, duplicates, negative numbers, a single element.",
        ],
        problems: [
            ["Two Sum", "E", "two-sum"], ["Contains Duplicate", "E", "contains-duplicate"], ["Valid Anagram", "E", "valid-anagram"],
            ["Best Time to Buy and Sell Stock", "E", "best-time-to-buy-and-sell-stock"], ["Majority Element", "E", "majority-element"],
            ["Move Zeroes", "E", "move-zeroes"], ["Group Anagrams", "M", "group-anagrams"], ["Top K Frequent Elements", "M", "top-k-frequent-elements"],
            ["Product of Array Except Self", "M", "product-of-array-except-self"], ["Longest Consecutive Sequence", "M", "longest-consecutive-sequence"],
            ["Valid Sudoku", "M", "valid-sudoku"], ["Set Matrix Zeroes", "M", "set-matrix-zeroes"], ["Rotate Array", "M", "rotate-array"],
            ["Spiral Matrix", "M", "spiral-matrix"], ["Rotate Image", "M", "rotate-image"], ["Subarray Sum Equals K", "M", "subarray-sum-equals-k"],
            ["First Missing Positive", "H", "first-missing-positive"],
        ],
    },
    {
        id: "strings", name: "Strings", phase: 1,
        signal: "Characters, substrings, palindromes, parsing. Think of a String as an array of chars that Java will not let you mutate.",
        idea: "Use int[26]/int[128] counters, StringBuilder for building, and expand-around-center or two pointers for palindromes.",
        hints: [
            "Is the work about characters, substrings, or the whole string?",
            "Would a fixed-size counter array beat a HashMap here?",
            "Do you need a StringBuilder to avoid O(n^2) concatenation?",
            "Walk through an empty string, a single char and an all-same-char string.",
        ],
        problems: [
            ["Valid Palindrome", "E", "valid-palindrome"], ["Longest Common Prefix", "E", "longest-common-prefix"],
            ["Reverse Words in a String", "M", "reverse-words-in-a-string"], ["String to Integer (atoi)", "M", "string-to-integer-atoi"],
            ["Longest Palindromic Substring", "M", "longest-palindromic-substring"], ["Palindromic Substrings", "M", "palindromic-substrings"],
            ["Longest Substring Without Repeating Characters", "M", "longest-substring-without-repeating-characters"],
        ],
    },
    {
        id: "prefix-sum", name: "Prefix Sums", phase: 1,
        signal: "Many range-sum queries or 'subarray with sum/balance equal to K'.",
        idea: "prefix[i] = sum of first i elements, so any range sum is prefix[j] - prefix[i]. Pair with a HashMap of prefix -> count to find subarrays in one pass.",
        hints: [
            "Write the prefix array for a tiny example by hand.",
            "Express the target subarray sum as a difference of two prefixes.",
            "Which earlier prefix value are you looking for at index j?",
            "Do not forget the empty prefix (0 seen once) as the starting entry.",
        ],
        problems: [
            ["Range Sum Query - Immutable", "E", "range-sum-query-immutable"], ["Find Pivot Index", "E", "find-pivot-index"],
            ["Continuous Subarray Sum", "M", "continuous-subarray-sum"], ["Contiguous Array", "M", "contiguous-array"],
        ],
    },
    {
        id: "two-pointers", name: "Two Pointers", phase: 1,
        signal: "Sorted input, pairs/triplets that meet a condition, in-place partitioning, or palindromes.",
        idea: "Two indices move toward each other (or one chases the other) so that each step discards part of the search space. O(n^2) pairs become O(n).",
        hints: [
            "Is the array sorted, or can you sort it without losing information?",
            "If the current pair is too big/small, which pointer must move and why?",
            "How will you skip duplicates so the answer has no repeats?",
            "What invariant stays true after every move?",
        ],
        problems: [
            ["Remove Duplicates from Sorted Array", "E", "remove-duplicates-from-sorted-array"], ["Squares of a Sorted Array", "E", "squares-of-a-sorted-array"],
            ["Two Sum II - Input Array Is Sorted", "M", "two-sum-ii-input-array-is-sorted"], ["Sort Colors", "M", "sort-colors"],
            ["Container With Most Water", "M", "container-with-most-water"], ["3Sum", "M", "3sum"], ["3Sum Closest", "M", "3sum-closest"],
            ["Trapping Rain Water", "H", "trapping-rain-water"],
        ],
    },
    {
        id: "sliding-window", name: "Sliding Window", phase: 1,
        signal: "Longest/shortest/any contiguous subarray or substring satisfying a condition.",
        idea: "Keep a window [l, r]. Expand r to include elements; shrink l while the window is invalid. Each element enters and leaves once, so O(n).",
        hints: [
            "Is the window fixed size or variable size?",
            "What state do you maintain inside the window (count, sum, frequency map)?",
            "When exactly does the window become invalid, and how do you repair it?",
            "Where do you record the answer: before or after shrinking?",
        ],
        problems: [
            ["Maximum Average Subarray I", "E", "maximum-average-subarray-i"], ["Minimum Size Subarray Sum", "M", "minimum-size-subarray-sum"],
            ["Longest Repeating Character Replacement", "M", "longest-repeating-character-replacement"], ["Permutation in String", "M", "permutation-in-string"],
            ["Find All Anagrams in a String", "M", "find-all-anagrams-in-a-string"], ["Max Consecutive Ones III", "M", "max-consecutive-ones-iii"],
            ["Minimum Window Substring", "H", "minimum-window-substring"], ["Sliding Window Maximum", "H", "sliding-window-maximum"],
        ],
    },
    {
        id: "binary-search", name: "Binary Search", phase: 2,
        signal: "Sorted or rotated data, or a monotonic yes/no question over a range of answers ('minimum X such that feasible').",
        idea: "Halve the search space each step. Search on the answer: if feasible(x) flips from false to true exactly once, binary search the boundary.",
        hints: [
            "What is the search space, and what makes it monotonic?",
            "Define precisely what lo and hi mean (inclusive/exclusive) before writing the loop.",
            "Does a match mean 'stop' or 'keep searching for the left/right-most'?",
            "Check termination: can lo = mid cause an infinite loop?",
        ],
        problems: [
            ["Binary Search", "E", "binary-search"], ["Search Insert Position", "E", "search-insert-position"],
            ["Find First and Last Position of Element in Sorted Array", "M", "find-first-and-last-position-of-element-in-sorted-array"],
            ["Search in Rotated Sorted Array", "M", "search-in-rotated-sorted-array"], ["Find Minimum in Rotated Sorted Array", "M", "find-minimum-in-rotated-sorted-array"],
            ["Find Peak Element", "M", "find-peak-element"], ["Search a 2D Matrix", "M", "search-a-2d-matrix"], ["Koko Eating Bananas", "M", "koko-eating-bananas"],
            ["Capacity To Ship Packages Within D Days", "M", "capacity-to-ship-packages-within-d-days"], ["Split Array Largest Sum", "H", "split-array-largest-sum"],
            ["Median of Two Sorted Arrays", "H", "median-of-two-sorted-arrays"],
        ],
    },
    {
        id: "linked-list", name: "Linked Lists", phase: 2,
        signal: "Pointer rewiring, cycles, middle element, merging, or O(1) extra space.",
        idea: "Draw the nodes. Use a dummy head to avoid special cases, fast/slow pointers for middle and cycles, and reverse in place with prev/curr/next.",
        hints: [
            "Draw three nodes and the pointers before and after the operation.",
            "Would a dummy node remove the head special case?",
            "Which pointer do you save before overwriting next?",
            "What happens for an empty list, one node, and two nodes?",
        ],
        problems: [
            ["Reverse Linked List", "E", "reverse-linked-list"], ["Merge Two Sorted Lists", "E", "merge-two-sorted-lists"], ["Linked List Cycle", "E", "linked-list-cycle"],
            ["Middle of the Linked List", "E", "middle-of-the-linked-list"], ["Palindrome Linked List", "E", "palindrome-linked-list"],
            ["Intersection of Two Linked Lists", "E", "intersection-of-two-linked-lists"], ["Linked List Cycle II", "M", "linked-list-cycle-ii"],
            ["Remove Nth Node From End of List", "M", "remove-nth-node-from-end-of-list"], ["Reorder List", "M", "reorder-list"], ["Add Two Numbers", "M", "add-two-numbers"],
            ["Copy List with Random Pointer", "M", "copy-list-with-random-pointer"], ["LRU Cache", "M", "lru-cache"],
            ["Merge k Sorted Lists", "H", "merge-k-sorted-lists"], ["Reverse Nodes in k-Group", "H", "reverse-nodes-in-k-group"],
        ],
    },
    {
        id: "stack-queue", name: "Stack & Queue", phase: 2,
        signal: "Matching brackets, 'next greater/smaller', undo/nesting, or processing in arrival order.",
        idea: "A stack remembers unfinished work. A monotonic stack keeps candidates in sorted order so each element is pushed and popped once: O(n).",
        hints: [
            "What are you waiting to resolve, and what resolves it?",
            "Should the stack hold values or indices?",
            "Should the stack be increasing or decreasing, and when do you pop?",
            "What is left on the stack at the end, and does it need handling?",
        ],
        problems: [
            ["Valid Parentheses", "E", "valid-parentheses"], ["Implement Queue using Stacks", "E", "implement-queue-using-stacks"], ["Next Greater Element I", "E", "next-greater-element-i"],
            ["Min Stack", "M", "min-stack"], ["Evaluate Reverse Polish Notation", "M", "evaluate-reverse-polish-notation"], ["Daily Temperatures", "M", "daily-temperatures"],
            ["Decode String", "M", "decode-string"], ["Car Fleet", "M", "car-fleet"], ["Largest Rectangle in Histogram", "H", "largest-rectangle-in-histogram"],
        ],
    },
    {
        id: "trees", name: "Binary Trees", phase: 2,
        signal: "Hierarchies, recursion on left/right subtrees, level-by-level work, or paths.",
        idea: "Most tree problems are 'solve left, solve right, combine'. DFS (recursion) for depth/paths, BFS (queue) for levels. Return one thing, update another (e.g. diameter).",
        hints: [
            "What does the function return for a null node?",
            "What do you need from each child, and what do you do with it at this node?",
            "Is the answer returned up the recursion or tracked in a global/field?",
            "Would BFS with a level-size loop be simpler?",
        ],
        problems: [
            ["Maximum Depth of Binary Tree", "E", "maximum-depth-of-binary-tree"], ["Invert Binary Tree", "E", "invert-binary-tree"], ["Same Tree", "E", "same-tree"],
            ["Symmetric Tree", "E", "symmetric-tree"], ["Subtree of Another Tree", "E", "subtree-of-another-tree"], ["Diameter of Binary Tree", "E", "diameter-of-binary-tree"],
            ["Balanced Binary Tree", "E", "balanced-binary-tree"], ["Path Sum", "E", "path-sum"], ["Binary Tree Level Order Traversal", "M", "binary-tree-level-order-traversal"],
            ["Binary Tree Zigzag Level Order Traversal", "M", "binary-tree-zigzag-level-order-traversal"], ["Binary Tree Right Side View", "M", "binary-tree-right-side-view"],
            ["Count Good Nodes in Binary Tree", "M", "count-good-nodes-in-binary-tree"], ["Lowest Common Ancestor of a Binary Tree", "M", "lowest-common-ancestor-of-a-binary-tree"],
            ["Construct Binary Tree from Preorder and Inorder Traversal", "M", "construct-binary-tree-from-preorder-and-inorder-traversal"],
            ["Binary Tree Maximum Path Sum", "H", "binary-tree-maximum-path-sum"], ["Serialize and Deserialize Binary Tree", "H", "serialize-and-deserialize-binary-tree"],
        ],
    },
    {
        id: "bst", name: "Binary Search Trees", phase: 2,
        signal: "Ordered structure: inorder traversal is sorted, left < node < right.",
        idea: "Use the ordering to discard half the tree. Validate with (min, max) bounds, not just parent comparisons. Inorder traversal gives sorted order.",
        hints: [
            "What does the BST ordering let you skip?",
            "What bounds must every node in this subtree respect?",
            "Would an inorder traversal solve it directly?",
            "How do you handle deletion of a node with two children?",
        ],
        problems: [
            ["Convert Sorted Array to Binary Search Tree", "E", "convert-sorted-array-to-binary-search-tree"], ["Insert into a Binary Search Tree", "M", "insert-into-a-binary-search-tree"],
            ["Lowest Common Ancestor of a Binary Search Tree", "M", "lowest-common-ancestor-of-a-binary-search-tree"], ["Validate Binary Search Tree", "M", "validate-binary-search-tree"],
            ["Kth Smallest Element in a BST", "M", "kth-smallest-element-in-a-bst"], ["Delete Node in a BST", "M", "delete-node-in-a-bst"],
        ],
    },
    {
        id: "heap", name: "Heap / Priority Queue", phase: 3,
        signal: "Top K, K-th largest/smallest, streaming data, merging sorted sources, or 'always take the best next'.",
        idea: "A heap gives the min or max in O(1) and insert/remove in O(log n). For top-K largest keep a min-heap of size K, so each element costs O(log K).",
        hints: [
            "Which element do you repeatedly need: the smallest or the largest?",
            "Is a heap of size K better than sorting everything?",
            "What does the comparator compare, and is it safe from integer overflow?",
            "Can two heaps (low half / high half) model the problem?",
        ],
        problems: [
            ["Last Stone Weight", "E", "last-stone-weight"], ["Kth Largest Element in an Array", "M", "kth-largest-element-in-an-array"],
            ["K Closest Points to Origin", "M", "k-closest-points-to-origin"], ["Top K Frequent Words", "M", "top-k-frequent-words"], ["Task Scheduler", "M", "task-scheduler"],
            ["Reorganize String", "M", "reorganize-string"], ["Kth Smallest Element in a Sorted Matrix", "M", "kth-smallest-element-in-a-sorted-matrix"],
            ["Find Median from Data Stream", "H", "find-median-from-data-stream"],
        ],
    },
    {
        id: "graphs", name: "Graphs", phase: 3,
        signal: "Connections, grids, dependencies, shortest paths, connected components.",
        idea: "Model nodes and edges (adjacency list). BFS gives shortest path in unweighted graphs, DFS explores components and detects cycles, topological sort orders dependencies, Dijkstra handles weights.",
        hints: [
            "What are the nodes and what are the edges?",
            "Do you need shortest path (BFS) or reachability/components (DFS)?",
            "How do you avoid revisiting nodes (visited set or in-place marking)?",
            "Is there a dependency order or a cycle to detect (topological sort / colours)?",
        ],
        problems: [
            ["Flood Fill", "E", "flood-fill"], ["Number of Islands", "M", "number-of-islands"], ["Max Area of Island", "M", "max-area-of-island"],
            ["Clone Graph", "M", "clone-graph"], ["Rotting Oranges", "M", "rotting-oranges"], ["Number of Provinces", "M", "number-of-provinces"],
            ["Surrounded Regions", "M", "surrounded-regions"], ["Pacific Atlantic Water Flow", "M", "pacific-atlantic-water-flow"], ["Is Graph Bipartite?", "M", "is-graph-bipartite"],
            ["Course Schedule", "M", "course-schedule"], ["Course Schedule II", "M", "course-schedule-ii"], ["Redundant Connection", "M", "redundant-connection"],
            ["Network Delay Time", "M", "network-delay-time"], ["Cheapest Flights Within K Stops", "M", "cheapest-flights-within-k-stops"],
            ["Path With Minimum Effort", "M", "path-with-minimum-effort"], ["Word Ladder", "H", "word-ladder"],
        ],
    },
    {
        id: "backtracking", name: "Backtracking", phase: 3,
        signal: "Generate all combinations, permutations, subsets or valid configurations.",
        idea: "Choose, explore, un-choose. Build a partial answer, recurse, then undo the last decision. Prune early when a branch cannot lead to a valid answer.",
        hints: [
            "What is the decision at each step, and what are the choices?",
            "What is the base case that records a finished answer?",
            "How do you undo a choice so siblings start from a clean state?",
            "How do you avoid duplicates (sort + skip, or a start index)?",
        ],
        problems: [
            ["Subsets", "M", "subsets"], ["Subsets II", "M", "subsets-ii"], ["Permutations", "M", "permutations"], ["Combinations", "M", "combinations"],
            ["Combination Sum", "M", "combination-sum"], ["Combination Sum II", "M", "combination-sum-ii"],
            ["Letter Combinations of a Phone Number", "M", "letter-combinations-of-a-phone-number"], ["Generate Parentheses", "M", "generate-parentheses"],
            ["Palindrome Partitioning", "M", "palindrome-partitioning"], ["Word Search", "M", "word-search"], ["N-Queens", "H", "n-queens"],
        ],
    },
    {
        id: "greedy-intervals", name: "Greedy & Intervals", phase: 3,
        signal: "Make the locally best choice and never revisit it; overlapping ranges; scheduling.",
        idea: "Sort by the right key, then sweep once. Greedy needs a proof: an exchange argument shows the local choice never hurts the global answer.",
        hints: [
            "What should you sort by: start, end, or some ratio?",
            "What is the local choice, and why can it never make the answer worse?",
            "For intervals, what exactly counts as overlapping (touching or strictly)?",
            "Try to build a counter-example; if you can, greedy is wrong and you need DP.",
        ],
        problems: [
            ["Assign Cookies", "E", "assign-cookies"], ["Lemonade Change", "E", "lemonade-change"], ["Maximum Subarray", "M", "maximum-subarray"], ["Jump Game", "M", "jump-game"],
            ["Jump Game II", "M", "jump-game-ii"], ["Gas Station", "M", "gas-station"], ["Hand of Straights", "M", "hand-of-straights"], ["Partition Labels", "M", "partition-labels"],
            ["Merge Intervals", "M", "merge-intervals"], ["Insert Interval", "M", "insert-interval"], ["Non-overlapping Intervals", "M", "non-overlapping-intervals"],
            ["Minimum Number of Arrows to Burst Balloons", "M", "minimum-number-of-arrows-to-burst-balloons"],
        ],
    },
    {
        id: "dp-1d", name: "Dynamic Programming - 1D", phase: 3,
        signal: "Overlapping subproblems with an optimal-substructure choice at each step (count ways, min/max cost).",
        idea: "Define dp[i] in words, write the recurrence from earlier states, set base cases, then optimise space. Memoization is recursion + cache; tabulation is the iterative version.",
        hints: [
            "State in one sentence what dp[i] means.",
            "Write the brute-force recursion first and find the repeated calls.",
            "Which earlier states does dp[i] depend on?",
            "Can you keep only the last one or two values?",
        ],
        problems: [
            ["Fibonacci Number", "E", "fibonacci-number"], ["Climbing Stairs", "E", "climbing-stairs"], ["Min Cost Climbing Stairs", "E", "min-cost-climbing-stairs"],
            ["House Robber", "M", "house-robber"], ["House Robber II", "M", "house-robber-ii"], ["Coin Change", "M", "coin-change"], ["Decode Ways", "M", "decode-ways"],
            ["Word Break", "M", "word-break"], ["Longest Increasing Subsequence", "M", "longest-increasing-subsequence"], ["Maximum Product Subarray", "M", "maximum-product-subarray"],
            ["Perfect Squares", "M", "perfect-squares"], ["Combination Sum IV", "M", "combination-sum-iv"], ["Coin Change II", "M", "coin-change-ii"],
            ["Partition Equal Subset Sum", "M", "partition-equal-subset-sum"], ["Target Sum", "M", "target-sum"],
        ],
    },
    {
        id: "dp-2d", name: "Dynamic Programming - 2D", phase: 3,
        signal: "Two sequences, a grid, or two changing parameters (index + capacity).",
        idea: "dp[i][j] describes a prefix pair or a grid cell. Fill by increasing i and j. Most can be compressed to one row.",
        hints: [
            "What do i and j each represent?",
            "What happens when the characters/cells match vs. do not match?",
            "What are the base rows and columns?",
            "Which neighbours does dp[i][j] read, and can you roll the array?",
        ],
        problems: [
            ["Unique Paths", "M", "unique-paths"], ["Unique Paths II", "M", "unique-paths-ii"], ["Minimum Path Sum", "M", "minimum-path-sum"], ["Triangle", "M", "triangle"],
            ["Maximal Square", "M", "maximal-square"], ["Longest Common Subsequence", "M", "longest-common-subsequence"], ["Longest Palindromic Subsequence", "M", "longest-palindromic-subsequence"],
            ["Edit Distance", "M", "edit-distance"], ["Interleaving String", "M", "interleaving-string"],
            ["Best Time to Buy and Sell Stock with Cooldown", "M", "best-time-to-buy-and-sell-stock-with-cooldown"],
            ["Distinct Subsequences", "H", "distinct-subsequences"], ["Regular Expression Matching", "H", "regular-expression-matching"],
        ],
    },
];

export const DIFF_LABEL = { E: "Easy", M: "Medium", H: "Hard" };

export const PROBLEMS = PATTERNS.flatMap((pat) =>
    pat.problems.map(([title, diff, slug], i) => ({
        id: `${pat.id}:${slug}`,
        title,
        diff,
        pattern: pat.id,
        patternName: pat.name,
        order: i,
        url: `https://leetcode.com/problems/${slug}/`,
    }))
);

export const PROBLEM_BY_ID = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));

// How honest was the solve? Only "solo" and "resolved" count toward mastery.
export const STATUSES = [
    { id: "solo", label: "Solved alone", short: "Solo", mastery: 1 },
    { id: "hints", label: "Solved with hints", short: "Hints", mastery: 0.5 },
    { id: "solution", label: "Needed the solution", short: "Saw solution", mastery: 0 },
    { id: "resolved", label: "Re-solved later alone", short: "Re-solved", mastery: 1 },
];

export const SOLVE_PROTOCOL = [
    "Restate the problem in your own words and list 2-3 examples, including an edge case.",
    "Try it alone for 15-20 minutes. Write the brute force first and state its complexity.",
    "Ask for hints one at a time (use the hint ladder). Do not read the solution yet.",
    "Optimise: name the pattern, then the data structure that removes the repeated work.",
    "Code it in Java without autocomplete help from AI; dry-run it on your examples.",
    "Test edge cases (empty, single, duplicates, negatives, overflow) and fix bugs yourself.",
    "Explain the solution aloud in under two minutes, with time and space complexity.",
    "Log the status honestly. A problem is mastered only if you re-solve it alone days later.",
];
