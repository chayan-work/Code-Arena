import { A, V, P } from "./helpers";

export const greedy = [
A({
 slug: "interval-scheduling", title: "Interval Scheduling & Merging", category: "Greedy", level: "Core",
 summary: "Sort intervals, then sweep: pick by earliest end to schedule, by start to merge.",
 cx: ["O(n log n)", "O(n log n)", "O(n log n)", "O(1)–O(n)"],
 overview: "Interval problems become simple after sorting. To maximize the number of non-overlapping intervals, sort by END time and greedily take any interval that starts after the last chosen end. To merge overlaps, sort by START and extend the current interval while the next start is within it. Sweep-line and heaps handle 'how many overlap at once'.",
 why: "Sorting turns a 2D overlap question into a linear scan, and the exchange argument proves that earliest-end-first never hurts.",
 realWorld: "Meeting-room booking, CPU/job scheduling, calendar free/busy merging, and resource allocation.",
 intuition: "Finishing early leaves the most room for later intervals. If an optimal solution picks a different first interval, swap it with the earliest-ending one without breaking anything.",
 invariant: "All chosen intervals are non-overlapping and the last chosen end is as small as possible.",
 brute: ["Try every subset of intervals and check overlaps.", "O(2^n)"],
 opt: ["Sort by end (selection) or start (merging); scan once keeping the last end / current merged interval.", "O(n log n) for the sort + O(n) scan", "Exchange argument: replacing the first interval of any optimal solution with the earliest-ending one remains valid."],
 patterns: ["Maximum non-overlapping intervals / minimum removals", "Merge overlapping intervals", "Minimum rooms / maximum concurrent events", "Insert an interval into a sorted list"],
 variants: [
  V("Maximum non-overlapping (activity selection)", "Sort by end time; take the next interval whose start >= last end.", "Maximize the number of scheduled events.", "O(n log n)", [P("Non-overlapping Intervals", "Medium", "Minimum removals = n - max kept."), P("Minimum Number of Arrows to Burst Balloons", "Medium", "Sort by end; one arrow per group.")]),
  V("Merge overlapping intervals", "Sort by start and merge while next.start <= current.end.", "Combine overlaps.", "O(n log n)", [P("Merge Intervals", "Medium", "The canonical merge."), P("Insert Interval", "Medium", "Add one interval into a sorted list."), P("Interval List Intersections", "Medium", "Two-pointer over sorted lists.")]),
  V("Minimum resources (rooms) via sweep / heap", "Sort starts and ends separately, or use a min-heap of end times.", "Maximum overlap at any time.", "O(n log n)", [P("Meeting Rooms", "Easy", "Check for any overlap."), P("Meeting Rooms II", "Medium", "Min-heap of end times."), P("Car Pooling", "Medium", "Sweep with capacity changes.")]),
  V("Cover a range with the fewest intervals", "Greedy: among intervals starting before the current reach choose the one that extends furthest.", "Minimum intervals / clips to cover a segment.", "O(n log n)", [P("Video Stitching", "Medium", "Greedy farthest reach."), P("Minimum Number of Taps to Open to Water a Garden", "Hard", "Convert to intervals and cover [0, n].")]),
  V("Weighted interval scheduling (DP)", "When intervals have profits, greedy fails; use dp with binary search for the last compatible job.", "Maximize total profit.", "O(n log n)", [P("Maximum Profit in Job Scheduling", "Hard", "Sort by end, DP + binary search."), P("Maximum Earnings From Taxi", "Medium", "DP over positions/rides.")]),
  V("Event sweep / calendar", "Convert intervals to +1/-1 events and sort to track active counts.", "Booking conflicts, skyline-like merges.", "O(n log n)", [P("My Calendar II", "Medium", "Track double bookings."), P("Employee Free Time", "Hard", "Merge all busy intervals then gaps.", "employee-free-time"), P("The Skyline Problem", "Hard", "Sweep + max-heap of heights.")]),
 ],
 mistakes: ["Sorting by start for selection problems (use end).", "Treating touching intervals ([1,2],[2,3]) as overlapping when the problem says otherwise.", "Using greedy on weighted intervals."],
 revision: ["Select => sort by END.", "Merge => sort by START.", "Rooms => heap of end times or sweep.", "Weighted => DP."],
 java: `int eraseOverlapIntervals(int[][] iv) {
    Arrays.sort(iv, (a, b) -> Integer.compare(a[1], b[1]));   // earliest end first
    int kept = 0, end = Integer.MIN_VALUE;
    for (int[] x : iv) {
        if (x[0] >= end) { kept++; end = x[1]; }
    }
    return iv.length - kept;
}`,
 python: `def erase_overlap_intervals(iv):
    iv.sort(key=lambda x: x[1])                  # earliest end first
    kept, end = 0, float("-inf")
    for s, e in iv:
        if s >= end:
            kept += 1
            end = e
    return len(iv) - kept`,
}),
A({
 slug: "activity-selection", title: "Activity Selection & Greedy Choice", category: "Greedy", level: "Core",
 summary: "Pick the locally best option that provably extends to a global optimum, justified by an exchange argument.",
 cx: ["O(n log n)", "O(n log n)", "O(n log n)", "O(1)"],
 overview: "A greedy algorithm builds a solution by repeatedly making the choice that looks best right now. It works when the problem has the greedy-choice property (a locally optimal choice is part of some global optimum) and optimal substructure. The standard proof is an exchange argument: transform any optimal solution so it agrees with the greedy choice without getting worse.",
 why: "Greedy is the fastest and simplest technique when it applies, and recognizing WHEN it applies (versus needing DP) is a core interview skill.",
 realWorld: "Job scheduling, gas-station routing, charging/refueling stops, and resource allocation with simple priorities.",
 intuition: "Ask: 'if I take the obviously best option now, can it ever hurt me later?' If you can prove it cannot, take it.",
 invariant: "After each choice, the partial solution can still be extended to an optimal one.",
 brute: ["Explore every possible choice sequence.", "Exponential"],
 opt: ["Sort or use a heap so the best candidate is available, then commit to it.", "O(n log n)", "Exchange argument: swapping a non-greedy choice for the greedy one never decreases the objective."],
 patterns: ["Reach / jump / gas-station feasibility", "Sort by a key then take", "Heap of best candidates", "Two-sided greedy (candy, assign cookies)"],
 variants: [
  V("Reachability / farthest-reach greedy", "Track the furthest index reachable; fail if the current index exceeds it.", "Can you reach the end / minimum jumps.", "O(n)", [P("Jump Game", "Medium", "Track max reach."), P("Jump Game II", "Medium", "Level-by-level farthest reach."), P("Gas Station", "Medium", "Reset the start when the tank goes negative.")]),
  V("Sort + pair greedily (matching)", "Sort both lists and match smallest sufficient with smallest need.", "Assignment with thresholds.", "O(n log n)", [P("Assign Cookies", "Easy", "Match smallest cookie that satisfies a child."), P("Boats to Save People", "Medium", "Two pointers on sorted weights."), P("Queue Reconstruction by Height", "Medium", "Place tallest first then insert by index.")]),
  V("Two-pass greedy (left and right constraints)", "Satisfy constraints from the left, then fix from the right, take the max.", "Neighbor-dependent distributions.", "O(n)", [P("Candy", "Hard", "Left pass and right pass."), P("Trapping Rain Water", "Hard", "Left-max pass and right-max pass, then take the min.")]),
  V("Heap-assisted greedy (best available)", "Keep candidates in a heap and always take the best feasible one.", "Maximize profit with a capital limit, schedule with deadlines.", "O(n log n)", [P("IPO", "Hard", "Max-heap of profits among affordable projects."), P("Course Schedule III", "Hard", "Take then drop the longest course if over budget."), P("Maximum Performance of a Team", "Hard", "Sort by efficiency, heap of speeds.")]),
  V("Greedy string / number construction", "Build the lexicographically best answer one position at a time.", "Largest/smallest number or string under rules.", "O(n log n)", [P("Largest Number", "Medium", "Sort by a·b vs b·a."), P("Monotone Increasing Digits", "Medium", "Decrease then fill with 9s."), P("Partition Labels", "Medium", "Extend to the last occurrence.")]),
  V("Counting-based greedy (frequency)", "Greedily place the most frequent element to avoid conflicts.", "Rearrangements and scheduling.", "O(n)", [P("Task Scheduler", "Medium", "Max frequency determines idle slots."), P("Reorganize String", "Medium", "Alternate the most frequent chars."), P("Hand of Straights", "Medium", "Start from the smallest card.")]),
 ],
 mistakes: ["Assuming greedy works without proof (counter-example: coin change with arbitrary coins).", "Sorting by the wrong key.", "Forgetting tie-breaking."],
 revision: ["Prove with an exchange argument.", "If a counter-example exists, use DP.", "Sort by the key that frees the most future options.", "Heap when the best candidate changes over time."],
 java: `boolean canJump(int[] nums) {
    int farthest = 0;
    for (int i = 0; i < nums.length; i++) {
        if (i > farthest) return false;          // stuck before reaching i
        farthest = Math.max(farthest, i + nums[i]);
    }
    return true;
}`,
 python: `def can_jump(nums):
    farthest = 0
    for i, x in enumerate(nums):
        if i > farthest:                         # stuck before reaching i
            return False
        farthest = max(farthest, i + x)
    return True`,
}),
A({
 slug: "huffman-coding", title: "Huffman Coding", category: "Greedy", level: "Advanced",
 summary: "Build an optimal prefix code by repeatedly merging the two least frequent symbols.",
 cx: ["O(n log n)", "O(n log n)", "O(n log n)", "O(n)"],
 overview: "Huffman coding assigns shorter bit strings to frequent symbols and longer ones to rare symbols, producing an optimal prefix-free code. The algorithm puts all symbols in a min-heap by frequency, repeatedly removes the two smallest, merges them into a parent with their summed frequency, and pushes it back. The tree's left/right edges give the codes.",
 why: "It is the cleanest example of a greedy algorithm with a heap and a proof, and the same 'merge the two smallest' pattern appears in many cost-minimization problems.",
 realWorld: "File compression (DEFLATE, JPEG, MP3 use Huffman stages) and efficient encoding in protocols.",
 intuition: "The two rarest symbols should be the deepest (longest codes) — and siblings. Merge them into one pseudo-symbol and repeat.",
 invariant: "The heap always holds the roots of the current forest; total merge cost equals the weighted path length.",
 brute: ["Try all binary tree shapes and assignments.", "Super-exponential"],
 opt: ["Min-heap of nodes; merge two smallest until one tree remains; DFS to assign codes.", "O(n log n)", "Exchange argument: in some optimal tree the two least frequent symbols are siblings at maximum depth."],
 patterns: ["Merge the two smallest repeatedly", "Optimal merge pattern / ropes", "Prefix-free codes", "Greedy with a heap"],
 variants: [
  V("Build the Huffman tree and codes", "Heap of (freq, node); merge and then traverse to assign '0'/'1'.", "Compression.", "O(n log n)", [P("Minimum Cost to Connect Sticks", "Medium", "Same merge process, cost is the sum of merges.", "minimum-cost-to-connect-sticks"), P("Last Stone Weight", "Easy", "Heap with two extractions per step.")]),
  V("Optimal merge cost", "Total cost = sum of all intermediate merge sums.", "Merging files/ropes cheaply.", "O(n log n)", [P("Minimum Cost to Connect Sticks", "Medium", "Sum of merged sizes."), P("Minimum Cost to Merge Stones", "Hard", "Contrast: adjacency constraint forces interval DP.")]),
  V("Encode / decode with a prefix-free tree", "Walk bits down the tree; leaf means output a symbol.", "Decoding streams.", "O(length)", [P("Encode and Decode Strings", "Medium", "Design a reversible encoding scheme.", "encode-and-decode-strings"), P("Implement Trie (Prefix Tree)", "Medium", "Prefix-free codes are root-to-leaf trie paths.")]),
  V("Frequency-sorted greedy with a heap", "Always process the most/least frequent item using a heap.", "Frequency-based questions.", "O(n log n)", [P("Sort Characters By Frequency", "Medium", "Heap/bucket by frequency."), P("Top K Frequent Words", "Medium", "Heap with a custom comparator.")]),
 ],
 mistakes: ["Merging the largest instead of the smallest.", "Single-symbol alphabets (needs a 1-bit code).", "Non-deterministic tie-breaking producing different (but equal-cost) trees."],
 revision: ["Merge the two smallest frequencies.", "Cost = sum of merged weights.", "Codes are prefix-free (leaves only).", "Heap makes it O(n log n)."],
 java: `int mergeCost(int[] weights) {                 // Huffman-style total merge cost
    PriorityQueue<Integer> pq = new PriorityQueue<>();
    for (int w : weights) pq.offer(w);
    int cost = 0;
    while (pq.size() > 1) {
        int a = pq.poll(), b = pq.poll();      // two smallest
        cost += a + b;
        pq.offer(a + b);
    }
    return cost;
}`,
 python: `import heapq

def merge_cost(weights):                       # Huffman-style total merge cost
    heapq.heapify(weights)
    cost = 0
    while len(weights) > 1:
        a, b = heapq.heappop(weights), heapq.heappop(weights)   # two smallest
        cost += a + b
        heapq.heappush(weights, a + b)
    return cost`,
}),
];
