import { A, V, P } from "./helpers";

export const stacks = [
A({
 slug: "monotonic-stack", title: "Monotonic Stack", category: "Stacks & Queues", level: "Core",
 summary: "Keep a stack in sorted order so each element finds its next greater/smaller neighbor in amortized O(1).",
 cx: ["O(n)", "O(n)", "O(n)", "O(n)"],
 overview: "A monotonic stack stores indices whose values are strictly increasing or decreasing. When a new element breaks the order, it pops items off the top, and each popped item has just discovered its 'next greater' (or 'next smaller') element. Every index is pushed and popped once, so the total work is O(n).",
 why: "'Next greater element', 'previous smaller', 'largest rectangle' and 'span' questions look quadratic but collapse to linear with this structure.",
 realWorld: "Stock span calculation, computing visible skyline buildings, and temperature trend alerts.",
 intuition: "People standing in a line looking right: a taller person blocks everyone shorter behind them in the stack. Once blocked, shorter ones never matter for later arrivals, so we remove them and record who blocked them.",
 invariant: "Stack values are monotonic from bottom to top; every popped element has had its answer determined by the element that popped it.",
 brute: ["For each element scan right (or left) until a larger/smaller value is found.", "O(n²)"],
 opt: ["Iterate once; while the stack top violates the order against the current value, pop it and resolve its answer; then push the current index.", "O(n) time, O(n) space", "An element is removed only when something better arrives, so no future element could prefer it."],
 patterns: ["Next greater / smaller element", "Largest rectangle / maximal area", "Stock span, daily temperatures", "Remove K digits for the smallest number"],
 variants: [
  V("Next greater element (decreasing stack)", "Maintain a decreasing stack; pop while top < current.", "Distance or value of the next larger element.", "O(n)", [P("Next Greater Element I", "Easy", "Map answers with a stack and hash map."), P("Daily Temperatures", "Medium", "Store indices to compute distances."), P("Next Greater Element II", "Medium", "Circular array: iterate twice.")]),
  V("Previous smaller / span", "Process left to right and keep an increasing stack to find the nearest smaller to the left.", "Stock span, nearest smaller value.", "O(n)", [P("Online Stock Span", "Medium", "Streaming monotonic stack with counts."), P("Sum of Subarray Minimums", "Medium", "Previous and next smaller give each element's contribution.")]),
  V("Histogram / rectangle (increasing stack)", "When a lower bar arrives, pop and compute the area using the popped bar as the height.", "Largest area under bars or in a binary matrix.", "O(n)", [P("Largest Rectangle in Histogram", "Hard", "The canonical use."), P("Maximal Rectangle", "Hard", "Histogram per row."), P("Trapping Rain Water", "Hard", "Stack-based water layers.")]),
  V("Lexicographic minimization (greedy stack)", "Pop larger previous characters/digits while removals remain, producing the smallest result.", "Remove digits / duplicate letters to minimize or maximize.", "O(n)", [P("Remove K Digits", "Medium", "Pop while previous > current and k > 0."), P("Remove Duplicate Letters", "Medium", "Pop only if the char appears later."), P("Smallest Subsequence of Distinct Characters", "Medium", "Same technique as Remove Duplicate Letters.", "smallest-subsequence-of-distinct-characters")]),
  V("Parentheses / expression with a stack", "A normal stack tracks open brackets or operands; monotonic ideas help with 'longest valid' variants.", "Bracket validity and expression evaluation.", "O(n)", [P("Valid Parentheses", "Easy", "Match closers to the last opener."), P("Longest Valid Parentheses", "Hard", "Stack of indices.")]),
  V("Max pairs / ramps with a stack", "Build a decreasing stack of candidate left endpoints, then scan from the right to match them.", "Widest ramp, 132 pattern.", "O(n)", [P("Maximum Width Ramp", "Medium", "Decreasing stack of left candidates."), P("132 Pattern", "Medium", "Scan right to left keeping the best 'third' value.")]),
 ],
 mistakes: ["Storing values when indices (for distance/width) are needed.", "Wrong strictness (< vs <=) causing duplicate-value errors.", "Forgetting a sentinel to flush remaining stack items at the end."],
 revision: ["Stack of indices, monotonic by value.", "Pop = answer found for the popped item.", "Append a sentinel to flush the stack.", "Strict vs non-strict breaks ties; decide deliberately."],
 java: `int[] dailyTemperatures(int[] t) {
    int n = t.length;
    int[] ans = new int[n];
    Deque<Integer> stack = new ArrayDeque<>();   // indices, decreasing temperatures
    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && t[stack.peek()] < t[i]) {
            int j = stack.pop();
            ans[j] = i - j;                      // next warmer day found
        }
        stack.push(i);
    }
    return ans;
}`,
 python: `def daily_temperatures(t):
    ans = [0] * len(t)
    stack = []                               # indices, decreasing temperatures
    for i, x in enumerate(t):
        while stack and t[stack[-1]] < x:
            j = stack.pop()
            ans[j] = i - j                   # next warmer day found
        stack.append(i)
    return ans`,
}),
A({
 slug: "deque", title: "Deque & Monotonic Queue", category: "Stacks & Queues", level: "Core", visualizer: "sliding-window",
 summary: "Double-ended queue; a monotonic deque gives window min/max in O(1) amortized.",
 cx: ["O(1)", "O(1)", "O(1)", "O(k)"],
 overview: "A deque supports O(1) insertion and removal at both ends. It is the right structure for BFS with 0/1 weights, for sliding window extremes (monotonic deque), and for DP optimizations where only recent states matter.",
 why: "A heap can find window extremes in O(log n) but needs lazy deletion. A monotonic deque is simpler and linear because outdated or dominated candidates are dropped from the ends.",
 realWorld: "Moving-window max/min in monitoring, task schedulers with front/back insertion, and undo/redo plus work-stealing queues.",
 intuition: "Keep only candidates that could still become the best. A smaller older value that arrives before a larger new value can never be the max of any future window, so discard it from the back; discard from the front when it leaves the window.",
 invariant: "Deque holds indices with strictly decreasing values; the front is always the window maximum.",
 brute: ["Recompute the maximum of every window in O(k).", "O(n·k)"],
 opt: ["For each i: pop back while values <= nums[i]; push i; pop front if out of the window; the front is the answer.", "O(n)", "Each index is pushed once and popped once."],
 patterns: ["Window maximum / minimum", "0-1 BFS (shortest path with 0/1 edges)", "DP with sliding-window transitions", "Queue/stack/deque design problems"],
 variants: [
  V("Sliding window maximum / minimum", "Decreasing (max) or increasing (min) deque of indices.", "Window extremes.", "O(n)", [P("Sliding Window Maximum", "Hard", "The canonical monotonic deque."), P("Longest Continuous Subarray With Absolute Diff <= Limit", "Medium", "Two deques: one for max, one for min.", "longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit")]),
  V("Deque as a DP optimizer", "When dp[i] depends on the best of the last k states, keep those candidates in a monotonic deque.", "Bounded-jump DP.", "O(n)", [P("Jump Game VI", "Medium", "dp[i] = nums[i] + max of the last k dp values."), P("Constrained Subsequence Sum", "Hard", "Deque of the best previous dp values.")]),
  V("0-1 BFS", "Push 0-cost neighbors to the front and 1-cost neighbors to the back of the deque.", "Shortest path when edge weights are only 0 or 1.", "O(V + E)", [P("Minimum Cost to Make at Least One Valid Path in a Grid", "Hard", "Following the arrow costs 0, changing costs 1."), P("Shortest Path in a Grid with Obstacles Elimination", "Hard", "BFS with extra state (consider 0-1 reasoning).")]),
  V("Design with deque", "Implement circular or two-ended structures supporting O(1) operations at both ends.", "Interview design questions.", "O(1) per op", [P("Design Circular Deque", "Medium", "Array-backed deque."), P("Design Front Middle Back Queue", "Medium", "Two deques balanced by size.", "design-front-middle-back-queue")]),
  V("Shortest subarray with a constraint (prefix sums + deque)", "Keep an increasing deque of prefix sums so the front is the best earlier start.", "Shortest subarray with sum >= K with negatives allowed.", "O(n)", [P("Shortest Subarray with Sum at Least K", "Hard", "Deque over prefix sums.")]),
 ],
 mistakes: ["Storing values and losing the ability to expire by index.", "Popping from the back with a strict inequality that keeps duplicates incorrectly.", "Forgetting to pop front when the index leaves the window."],
 revision: ["Deque holds indices, monotonic by value.", "Back pops dominated items; front pops expired ones.", "Front = window answer.", "0-1 BFS: weight 0 to front, weight 1 to back."],
 java: `int[] maxSlidingWindow(int[] nums, int k) {
    int n = nums.length;
    int[] ans = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();         // indices, decreasing values
    for (int i = 0; i < n; i++) {
        while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
        dq.offerLast(i);
        if (dq.peekFirst() <= i - k) dq.pollFirst(); // expired
        if (i >= k - 1) ans[i - k + 1] = nums[dq.peekFirst()];
    }
    return ans;
}`,
 python: `from collections import deque

def max_sliding_window(nums, k):
    dq, ans = deque(), []                       # indices, decreasing values
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()
        dq.append(i)
        if dq[0] <= i - k:                      # expired
            dq.popleft()
        if i >= k - 1:
            ans.append(nums[dq[0]])
    return ans`,
}),
A({
 slug: "min-stack", title: "Min Stack & Stack Design", category: "Stacks & Queues", level: "Core",
 summary: "Augment a stack so push, pop, top and getMin are all O(1).",
 cx: ["O(1)", "O(1)", "O(1)", "O(n)"],
 overview: "A min stack stores, alongside each value, the minimum of everything at or below it (or a second stack of minima). Because stack order is LIFO, the minimum 'so far' at each depth never changes after it is pushed. The same trick extends to max stacks, frequency stacks, and queues built from two stacks.",
 why: "Scanning for the minimum is O(n). Recording it at push time turns it into a lookup.",
 realWorld: "Editors tracking the smallest/largest value in undo history, call-stack profilers, and expression evaluators.",
 intuition: "Each box in a stack carries a sticker: 'smallest box at or below me'. Removing the top box just exposes the sticker of the box beneath.",
 invariant: "minAtDepth[i] = min(values[0..i]) for every position i.",
 brute: ["Loop over the stack to find the minimum on each getMin.", "O(n) per getMin"],
 opt: ["Push (value, currentMin) pairs, or maintain a parallel stack of minima.", "O(1) per operation, O(n) space", "LIFO order means the stored min is valid until that element is popped."],
 patterns: ["Constant-time aggregate over a stack", "Queue via two stacks", "Frequency / maximum-frequency stack", "Stack-based expression evaluation"],
 variants: [
  V("Min stack with a parallel stack", "Push to the min stack only when the value is <= current min.", "Standard design question.", "O(1)", [P("Min Stack", "Medium", "The base design.")]),
  V("Max stack / pop-max", "Track the maximum per level; pop-max requires a linked structure or a sorted map.", "Maximum with deletion of the max.", "O(1) peekMax, O(log n) popMax", [P("Max Stack", "Hard", "Doubly linked list + TreeMap.", "max-stack")]),
  V("Frequency stack", "Group values by frequency; pop returns the most frequent, ties by recency.", "Most-frequent-first stack semantics.", "O(1) per op", [P("Maximum Frequency Stack", "Hard", "Map from frequency to stack.")]),
  V("Queue using two stacks (and vice versa)", "Lazy transfer from the input stack to the output stack gives amortized O(1).", "Convert one structure to another.", "O(1) amortized", [P("Implement Queue using Stacks", "Easy", "Two stacks with lazy transfer."), P("Implement Stack using Queues", "Easy", "Rotate the queue on push.")]),
  V("Stack for parsing / evaluation", "Use an operand stack and operator handling to evaluate expressions.", "Calculators, RPN, nested decoding.", "O(n)", [P("Evaluate Reverse Polish Notation", "Medium", "Operand stack."), P("Basic Calculator II", "Medium", "Defer + and - with a stack."), P("Decode String", "Medium", "Stack of (count, partial string).")]),
  V("Stack simulation with collisions/removals", "Push items and resolve interactions with the top as new items arrive.", "Collisions, adjacent duplicates.", "O(n)", [P("Asteroid Collision", "Medium", "Pop while collision conditions hold."), P("Remove All Adjacent Duplicates In String", "Easy", "Compare with the top before pushing.")]),
 ],
 mistakes: ["Pushing to the min stack only when strictly smaller, losing duplicates of the minimum.", "Forgetting to pop the min stack when the main stack pops the minimum.", "Using Integer == comparison in Java on boxed values."],
 revision: ["Store the running min with each element.", "Push to min stack when value <= min.", "Pop both when the popped value equals min.", "Two stacks make a queue with amortized O(1)."],
 java: `class MinStack {
    private final Deque<int[]> stack = new ArrayDeque<>();  // {value, minSoFar}

    void push(int x) {
        int min = stack.isEmpty() ? x : Math.min(x, stack.peek()[1]);
        stack.push(new int[]{x, min});
    }
    void pop()      { stack.pop(); }
    int top()       { return stack.peek()[0]; }
    int getMin()    { return stack.peek()[1]; }
}`,
 python: `class MinStack:
    def __init__(self):
        self.stack = []                      # (value, min_so_far)

    def push(self, x):
        m = min(x, self.stack[-1][1]) if self.stack else x
        self.stack.append((x, m))

    def pop(self):    self.stack.pop()
    def top(self):    return self.stack[-1][0]
    def get_min(self): return self.stack[-1][1]`,
}),
];
