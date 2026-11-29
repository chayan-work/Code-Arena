import { A, V, P } from "./helpers";

export const arrays = [
A({
 slug: "two-pointers", title: "Two Pointers", category: "Arrays", level: "Core", visualizer: "two-pointers",
 summary: "Move two indices with an invariant instead of revisiting the same pairs.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Two Pointers keeps two indices into a sequence and moves them according to a rule, so that each element is examined a constant number of times. It replaces a nested loop over all pairs (O(n²)) with a single coordinated pass (O(n)). The pointers can start at opposite ends, travel in the same direction at different speeds, or split the array into regions.",
 why: "Many pair/partition questions have structure (sorted order, a monotonic condition, or a region invariant) that tells you which pointer to move. Exploiting that structure removes whole families of candidates at once.",
 realWorld: "Merging sorted result lists in a search engine, deduplicating sorted log streams, and in-place compaction of buffers all use pointer sweeps.",
 intuition: "Picture two people walking toward each other along a sorted number line holding a rope. If the rope is too short (sum too small) the left person must step right to make it longer; if too long, the right person steps left. A pair that is skipped can never be the answer, because the move was justified by order.",
 invariant: "Every pair that includes an index outside [left, right] has already been ruled out.",
 brute: ["Check every pair (i, j) with two nested loops and test the condition.", "O(n²) time, O(1) space"],
 opt: ["Sort (if needed), place pointers at the ends, compare, and move exactly one pointer in the direction that can still improve the result.", "O(n) after sorting (O(n log n) with sort), O(1) space", "When the sum is too small, nums[left] paired with ANY remaining right value is too small too, so left can be discarded safely (symmetric for right)."],
 patterns: ["Sorted array + pair/triplet target", "In-place partition or removal of elements", "Palindrome / symmetry checks", "Maximize an area or distance between two boundaries"],
 variants: [
  V("Opposite ends (converging)", "Start at index 0 and n-1 and move inward based on a comparison. Needs sorted data or a monotonic quantity such as width.", "Pair-sum in sorted data, palindrome check, container/area maximization.", "O(n) time, O(1) space", [P("Two Sum II - Input Array Is Sorted", "Medium", "The canonical converging pair search."), P("Container With Most Water", "Medium", "Move the shorter wall: the proof of discarding is the lesson."), P("Valid Palindrome", "Easy", "Converge while skipping non-alphanumerics.")]),
  V("Same direction (reader/writer)", "A fast 'read' pointer scans everything while a slow 'write' pointer marks where the next kept element goes. Used for in-place filtering.", "Remove duplicates, remove an element, move zeroes, compact an array.", "O(n) time, O(1) space", [P("Remove Duplicates from Sorted Array", "Easy", "Write pointer only advances on a new value."), P("Move Zeroes", "Easy", "Stable partition with reader/writer."), P("Remove Element", "Easy", "Overwrite unwanted values in place.")]),
  V("Fixed pivot + inner pair (k-Sum)", "Fix one index and run converging pointers on the remainder, skipping duplicates to avoid repeated answers. Generalizes to 4Sum with two fixed indices.", "Find all unique triplets / quadruplets that hit a target.", "O(n^(k-1))", [P("3Sum", "Medium", "Duplicate-skipping is the main trap."), P("3Sum Closest", "Medium", "Track the best difference instead of exact match."), P("4Sum", "Medium", "Two fixed indices then converging pair.")]),
  V("Partition pointers (three regions)", "Maintain regions for 'less / equal / greater' with several pointers and swap elements into place.", "Sort colors, partition around a pivot with one pass.", "O(n) time, O(1) space", [P("Sort Colors", "Medium", "Dutch flag with low/mid/high."), P("Partition Array According to Given Pivot", "Medium", "Stable three-way partition.", "partition-array-according-to-given-pivot")]),
  V("Trapped region (water / bars)", "Converge while tracking the best boundary seen from each side; the smaller side is always the limiting one and can be finalized.", "Rain-water trapping, histogram-like boundary problems.", "O(n) time, O(1) space", [P("Trapping Rain Water", "Hard", "Left-max / right-max pointers replace two arrays.")]),
 ],
 mistakes: ["Moving both pointers on a match when duplicates may still pair up.", "Using converging pointers on unsorted data without a monotonic reason.", "Forgetting to skip duplicates in k-Sum, producing repeated results.", "Off-by-one: use left < right for pairs and left <= right when a single middle element is valid."],
 revision: ["Sort first when order enables a monotonic decision.", "Write the pointer invariant before moving either pointer.", "Do not move both pointers unless the proof allows it.", "k-Sum: fix k-2 indices, converge on the rest, skip duplicates."],
 java: `int[] twoSumSorted(int[] nums, int target) {
    int left = 0, right = nums.length - 1;
    while (left < right) {
        int sum = nums[left] + nums[right];
        if (sum == target) return new int[]{left, right};
        if (sum < target) left++;   // need a bigger sum
        else right--;               // need a smaller sum
    }
    return new int[]{-1, -1};
}`,
 python: `def two_sum_sorted(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return [left, right]
        if s < target:
            left += 1      # need a bigger sum
        else:
            right -= 1     # need a smaller sum
    return [-1, -1]`,
}),
A({
 slug: "sliding-window", title: "Sliding Window", category: "Arrays", level: "Core", visualizer: "sliding-window",
 summary: "Maintain a moving range whose state updates in O(1) as the window grows or shrinks.",
 cx: ["O(n)", "O(n)", "O(n)", "O(k)"],
 overview: "A sliding window is a contiguous subarray/substring [left, right] whose summary (sum, counts, distinct set) is updated incrementally. Right expands to take in new data; left shrinks to restore validity. Each index enters and leaves at most once, so the whole scan is linear.",
 why: "Questions about the best contiguous segment normally need O(n²) enumeration. If adding an element and removing an element are both cheap, you can reuse the previous window's state.",
 realWorld: "Rate limiting over the last N seconds, rolling averages on metrics dashboards, and TCP's congestion/receive windows.",
 intuition: "Imagine a frame sliding over a ribbon of text. You never re-read the characters already inside the frame; you only account for the one that entered and the one that left.",
 invariant: "The window [left, right] always satisfies (or is the closest to satisfying) the constraint after the shrink step.",
 brute: ["Enumerate all start/end pairs and recompute the window state from scratch.", "O(n²) or O(n³)"],
 opt: ["Expand right, update state; while the window is invalid, shrink left and undo its contribution; record the best valid window.", "O(n) time, O(k) space for the state", "Left and right each only move forward, so total pointer movement is at most 2n."],
 patterns: ["Longest/shortest substring with a constraint", "Fixed-size window aggregates", "At most K distinct / replacements", "Count subarrays by 'at most K' minus 'at most K-1'"],
 variants: [
  V("Fixed-size window", "Window length is constant k. Add the new element, drop the one that falls off, and update the answer each step.", "Maximum average/sum of every k elements, anagram windows.", "O(n) time, O(1) space", [P("Maximum Average Subarray I", "Easy", "Pure fixed-size rolling sum."), P("Permutation in String", "Medium", "Fixed window with a frequency match."), P("Find All Anagrams in a String", "Medium", "Slide a count array and compare.")]),
  V("Variable window — longest valid", "Expand freely and shrink only when the constraint breaks; record the maximum length at every step.", "Longest substring without repeats, with at most K distinct or K replacements.", "O(n) time", [P("Longest Substring Without Repeating Characters", "Medium", "Classic last-seen jump of left."), P("Longest Repeating Character Replacement", "Medium", "Window valid when len - maxFreq <= k."), P("Fruit Into Baskets", "Medium", "At most two distinct values.")]),
  V("Variable window — shortest valid", "Expand until valid, then shrink as much as possible while staying valid, recording the minimum length.", "Minimum size subarray with sum >= target, minimum window containing all characters.", "O(n) time", [P("Minimum Size Subarray Sum", "Medium", "Shrink while sum >= target."), P("Minimum Window Substring", "Hard", "Track 'formed' counter for need vs have.")]),
  V("Counting subarrays: at-most(K) − at-most(K−1)", "Exact-K constraints are not monotonic, but at-most-K is. Count windows ending at each right and subtract.", "Subarrays with exactly K distinct values or K odd numbers.", "O(n) time", [P("Subarrays with K Different Integers", "Hard", "The textbook at-most trick."), P("Count Number of Nice Subarrays", "Medium", "Treat odd numbers as 1s then apply at-most.")]),
  V("Window + monotonic deque (extreme value)", "Pair the window with a deque so the max/min inside it is available in O(1).", "Sliding window maximum, shortest subarray with sum at least K.", "O(n) time, O(k) space", [P("Sliding Window Maximum", "Hard", "Deque of decreasing values."), P("Shortest Subarray with Sum at Least K", "Hard", "Monotonic deque over prefix sums.")]),
 ],
 mistakes: ["Using a sliding window when negative numbers break monotonicity (use prefix sums + hash map).", "Forgetting to remove the outgoing element's contribution from the state.", "Updating the answer before the window is valid again.", "Shrinking with 'if' instead of 'while'."],
 revision: ["Expand right, fix validity with left, record the answer.", "Shortest valid: record inside the shrink loop; longest valid: record after it.", "Exact K = atMost(K) - atMost(K-1).", "Negative numbers in sum constraints => not a window problem."],
 java: `int lengthOfLongestSubstring(String s) {
    Map<Character, Integer> last = new HashMap<>();
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        if (last.containsKey(c)) left = Math.max(left, last.get(c) + 1);
        last.put(c, right);
        best = Math.max(best, right - left + 1);
    }
    return best;
}`,
 python: `def length_of_longest_substring(s):
    last, left, best = {}, 0, 0
    for right, c in enumerate(s):
        if c in last:
            left = max(left, last[c] + 1)
        last[c] = right
        best = max(best, right - left + 1)
    return best`,
}),
A({
 slug: "prefix-sum", title: "Prefix Sum", category: "Arrays", level: "Core",
 summary: "Precompute cumulative totals so any range sum becomes a single subtraction.",
 cx: ["O(n)", "O(n)", "O(n)", "O(n)"],
 overview: "A prefix sum array P stores P[i] = a[0] + ... + a[i-1]. The sum of any range [l, r] is then P[r+1] - P[l]. Combined with a hash map it also answers 'how many subarrays sum to K' in one pass, and in two dimensions it answers rectangle sums.",
 why: "Repeated range queries cost O(n) each if recomputed. A one-time O(n) preprocessing step makes each query O(1).",
 realWorld: "Analytics dashboards (sum over a date range), image processing with summed-area tables, and cumulative billing.",
 intuition: "Think of mile markers along a road. The distance between two cities is the difference of their markers; you never re-measure the road in between.",
 invariant: "P[i] always equals the sum of the first i elements, so P[r+1] - P[l] equals the sum of a[l..r].",
 brute: ["Loop from l to r for every query and add the values.", "O(n) per query"],
 opt: ["Build P once, answer each query by subtraction. For 'subarray sum equals K', store counts of earlier prefix sums in a hash map and look up (current - K).", "O(n) build, O(1) per query", "Subarray (i, j] sums to K exactly when P[j] - P[i] = K, so counting earlier prefixes equal to P[j] - K counts every valid i."],
 patterns: ["Many range-sum queries", "Subarray sum equals / divisible by K", "Balance of two quantities (+1/-1 trick)", "Difference array for many range updates"],
 variants: [
  V("1D range-sum queries", "Build the prefix array once and subtract for every query.", "Immutable array with many sum queries.", "O(n) build, O(1) query", [P("Range Sum Query - Immutable", "Easy", "The base template."), P("Find Pivot Index", "Easy", "Left sum equals total - left - value.")]),
  V("Prefix sum + hash map", "Store how often each prefix value has occurred; look up current - K to count subarrays ending here.", "Subarray sum equals K (negatives allowed), longest subarray with a given sum.", "O(n) time, O(n) space", [P("Subarray Sum Equals K", "Medium", "Count prefix frequencies."), P("Contiguous Array", "Medium", "Map 0 to -1, then find equal prefix values."), P("Longest Well-Performing Interval", "Medium", "Prefix balance with first-occurrence map.", "longest-well-performing-interval")]),
  V("Prefix remainder (modulo K)", "Track prefix sum mod K; two equal remainders mean the segment between them is divisible by K.", "Subarrays divisible by K, continuous subarray sum multiples.", "O(n) time, O(K) space", [P("Subarray Sums Divisible by K", "Medium", "Normalize negative remainders."), P("Continuous Subarray Sum", "Medium", "Remember first index of each remainder.")]),
  V("2D prefix sum (summed-area table)", "P[i][j] stores the sum of the top-left rectangle; any rectangle is four lookups via inclusion–exclusion.", "Matrix region sum queries.", "O(mn) build, O(1) query", [P("Range Sum Query 2D - Immutable", "Medium", "Inclusion–exclusion on four corners."), P("Matrix Block Sum", "Medium", "Clamp the block to grid bounds.")]),
  V("Difference array (range updates)", "Store deltas: add v at l and subtract v at r+1, then prefix-sum once to recover the array. The inverse of prefix sum.", "Many range additions followed by a single read.", "O(n + q)", [P("Range Addition", "Medium", "Pure difference array.", "range-addition"), P("Corporate Flight Bookings", "Medium", "Bookings as range updates."), P("Car Pooling", "Medium", "Capacity check via running difference.")]),
  V("Prefix / suffix products", "Same idea with multiplication: combine left-of-i and right-of-i aggregates without division.", "Product of array except self.", "O(n) time", [P("Product of Array Except Self", "Medium", "Prefix and suffix products in one array.")]),
 ],
 mistakes: ["Off-by-one between P[r+1] and P[r].", "Forgetting to seed the map with prefix 0 -> 1 (subarrays starting at index 0).", "Negative remainders when taking modulo.", "Integer overflow in long sums."],
 revision: ["P[r+1] - P[l] = sum(l..r).", "Seed the map with {0: 1}.", "Equal prefixes (or remainders) bound a qualifying segment.", "Range updates -> difference array."],
 java: `int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> seen = new HashMap<>();
    seen.put(0, 1);               // empty prefix
    int prefix = 0, count = 0;
    for (int x : nums) {
        prefix += x;
        count += seen.getOrDefault(prefix - k, 0);
        seen.merge(prefix, 1, Integer::sum);
    }
    return count;
}`,
 python: `def subarray_sum(nums, k):
    seen = {0: 1}                 # empty prefix
    prefix = count = 0
    for x in nums:
        prefix += x
        count += seen.get(prefix - k, 0)
        seen[prefix] = seen.get(prefix, 0) + 1
    return count`,
}),
A({
 slug: "kadane", title: "Kadane's Algorithm", category: "Arrays", level: "Core", visualizer: "dp",
 summary: "Best subarray ending here = extend the previous best or restart.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Kadane's algorithm finds the maximum-sum contiguous subarray in one pass. At each index it decides whether the best subarray ending here extends the previous one or starts fresh. It is the simplest example of dynamic programming collapsed to O(1) state.",
 why: "Trying all subarrays is quadratic. The local decision 'is the running sum helping or hurting?' is enough to find the global optimum.",
 realWorld: "Finding the best streak in profit/loss series, peak-activity detection in time series, and maximum-gain windows in signal processing.",
 intuition: "Carry a running total. If it ever drops below zero it can only drag any future subarray down, so throw it away and start again at the next element.",
 invariant: "cur = best sum of a subarray ending exactly at index i; best = max over all i so far.",
 brute: ["Try every (i, j) and sum it, optionally with prefix sums.", "O(n²)"],
 opt: ["cur = max(a[i], cur + a[i]); best = max(best, cur).", "O(n) time, O(1) space", "An optimal subarray ending at i either includes the optimal one ending at i-1 (if that is positive) or only a[i]."],
 patterns: ["Maximum/minimum contiguous sum", "Best streak or profit window", "Circular array variants", "Product instead of sum"],
 variants: [
  V("Maximum subarray sum", "The standard recurrence; works with negative numbers and handles the all-negative case when cur is seeded with the first element.", "Largest contiguous sum.", "O(n) time, O(1) space", [P("Maximum Subarray", "Medium", "The base problem.")]),
  V("Maximum subarray with indices", "Track where the current run started so the actual subarray can be returned, not just its sum.", "When the segment itself is needed.", "O(n) time", [P("Maximum Subarray", "Medium", "Extend your solution to also return the bounds."), P("Best Time to Buy and Sell Stock", "Easy", "Kadane on daily differences / min-so-far.")]),
  V("Circular maximum subarray", "Answer is max(normal Kadane, total - minimum subarray). Handle the all-negative case separately.", "Array that wraps around.", "O(n) time", [P("Maximum Sum Circular Subarray", "Medium", "Max vs total minus min subarray.")]),
  V("Maximum product subarray", "Track both max and min ending here, because a negative can turn the smallest product into the largest.", "Products with negatives and zeros.", "O(n) time", [P("Maximum Product Subarray", "Medium", "Keep a (max, min) pair and swap on negatives.")]),
  V("Kadane on a transformed array", "Reduce the question to maximum sum by mapping elements, e.g. to +1/-1 or to differences.", "Best time to buy/sell, max difference, balanced segments.", "O(n) time", [P("Best Time to Buy and Sell Stock II", "Medium", "Sum of positive differences."), P("Maximum Absolute Sum of Any Subarray", "Medium", "Run Kadane for max and for min.", "maximum-absolute-sum-of-any-subarray")]),
 ],
 mistakes: ["Initializing best to 0, which breaks all-negative arrays.", "Resetting cur to 0 instead of a[i].", "Product version: forgetting the minimum."],
 revision: ["cur = max(a[i], cur + a[i]).", "Seed with the first element.", "Circular: total - min subarray, guard all-negative.", "Product: track max AND min."],
 java: `int maxSubArray(int[] nums) {
    int cur = nums[0], best = nums[0];
    for (int i = 1; i < nums.length; i++) {
        cur = Math.max(nums[i], cur + nums[i]);   // restart or extend
        best = Math.max(best, cur);
    }
    return best;
}`,
 python: `def max_sub_array(nums):
    cur = best = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)        # restart or extend
        best = max(best, cur)
    return best`,
}),
A({
 slug: "dutch-national-flag", title: "Dutch National Flag", category: "Arrays", level: "Core", visualizer: "two-pointers",
 summary: "Partition into three regions in one pass using low, mid and high pointers.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Dijkstra's Dutch National Flag problem sorts an array containing three kinds of values in a single pass and constant space. Three pointers divide the array into four zones: finished 'low' values, finished 'mid' values, an unexplored middle, and finished 'high' values.",
 why: "Sorting costs O(n log n) and counting sort needs two passes. When only a small number of categories exist, a single in-place pass is optimal.",
 realWorld: "Three-way quicksort partitioning (handles many duplicate keys efficiently) and bucketing records into low/medium/high priority in place.",
 intuition: "Sweep a conveyor belt of red, white, and blue items. Red goes to the front, blue to the back, and white stays in the middle; the unsorted region shrinks every step.",
 invariant: "a[0..low) < pivot, a[low..mid) == pivot, a(high..n-1] > pivot; a[mid..high] is unknown.",
 brute: ["Sort the array, or count each value then overwrite.", "O(n log n) or two passes"],
 opt: ["Walk mid forward: swap smaller values to low, larger values to high (without advancing mid for the swapped-in unknown), advance on equal.", "O(n) time, O(1) space", "Every element is classified exactly once and swapped at most once into its final region."],
 patterns: ["Sort a few distinct categories", "Three-way partition around a pivot", "Quickselect with many duplicates", "Rearrange by predicate in place"],
 variants: [
  V("Three colors (0/1/2)", "Classic low/mid/high swap loop.", "Sort array of three values in place.", "O(n) time, O(1) space", [P("Sort Colors", "Medium", "The exact original problem.")]),
  V("Three-way partition around a pivot value", "Same pointers but compared against an arbitrary pivot instead of fixed labels.", "Quicksort with duplicates, wiggle sort variants.", "O(n) time", [P("Wiggle Sort II", "Medium", "Three-way partition around the median.", "wiggle-sort-ii"), P("Partition Array According to Given Pivot", "Medium", "Stable partition into less / equal / greater.", "partition-array-according-to-given-pivot")]),
  V("Two-way partition (binary)", "Collapse to two regions with a reader/writer or two converging pointers.", "Segregate zeros/ones, even/odd.", "O(n) time, O(1) space", [P("Sort Array By Parity", "Easy", "Swap odds to the back."), P("Move Zeroes", "Easy", "Stable two-way partition.")]),
  V("Partition + selection (Quickselect)", "Use a three-way partition repeatedly, recursing only into the side that holds the k-th element.", "k-th largest/smallest in expected linear time.", "O(n) average, O(n²) worst", [P("Kth Largest Element in an Array", "Medium", "Quickselect with three-way partition."), P("Top K Frequent Elements", "Medium", "Quickselect on frequency buckets.")]),
 ],
 mistakes: ["Advancing mid after swapping with high (the swapped value is unexamined).", "Using while mid < n instead of mid <= high.", "Forgetting that low-swap CAN advance mid because the swapped-in value is a known 'mid'."],
 revision: ["Swap with low => low++, mid++.", "Swap with high => high-- only.", "Loop while mid <= high.", "Four zones: low | mid | unknown | high."],
 java: `void sortColors(int[] a) {
    int low = 0, mid = 0, high = a.length - 1;
    while (mid <= high) {
        if (a[mid] == 0) swap(a, low++, mid++);
        else if (a[mid] == 1) mid++;
        else swap(a, mid, high--);   // do not advance mid: new value unseen
    }
}
void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`,
 python: `def sort_colors(a):
    low = mid = 0
    high = len(a) - 1
    while mid <= high:
        if a[mid] == 0:
            a[low], a[mid] = a[mid], a[low]
            low += 1; mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[high] = a[high], a[mid]
            high -= 1              # new value at mid is unseen`,
}),
];
