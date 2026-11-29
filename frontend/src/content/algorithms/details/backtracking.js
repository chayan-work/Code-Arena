import { A, V, P } from "./helpers";

export const backtracking = [
A({
 slug: "permutations", title: "Permutations & Backtracking Template", category: "Backtracking", level: "Core",
 summary: "Choose, explore, un-choose: enumerate arrangements by building them one position at a time.",
 cx: ["O(n·n!)", "O(n·n!)", "O(n·n!)", "O(n)"],
 overview: "Backtracking builds a candidate step by step; at each step it tries every legal choice, recurses, then undoes the choice. Permutations use a 'used' marker or in-place swaps. Duplicate inputs are handled by sorting and skipping equal choices at the same depth.",
 why: "It is the general template behind subsets, combinations, partitions, and constraint puzzles; learning it once unlocks dozens of problems.",
 realWorld: "Generating test orderings, scheduling permutations in small search spaces, and combinatorial configuration search.",
 intuition: "Walk a decision tree. At each node make a choice; when the branch is finished, step back and take the next choice.",
 invariant: "At every call, 'path' holds a valid partial solution and 'used' marks exactly the elements in it.",
 brute: ["Generate all n^n sequences and filter valid ones.", "O(nⁿ)"],
 opt: ["Only extend with unused elements; for duplicates, skip an equal element if its twin was not used in the current branch.", "O(n·n!) — output-bound", "Each permutation is built exactly once; pruning removes invalid branches early."],
 patterns: ["Generate all arrangements", "Handle duplicates via sort + skip", "Next permutation (lexicographic)", "Permutations with constraints (pruning)"],
 variants: [
  V("Permutations of distinct elements", "used[] array and a path list.", "All orderings.", "O(n·n!)", [P("Permutations", "Medium", "The canonical template.")]),
  V("Permutations with duplicates", "Sort; skip nums[i] if nums[i] == nums[i-1] and nums[i-1] is unused.", "Unique orderings from multisets.", "O(n·n!)", [P("Permutations II", "Medium", "Sort and skip duplicates."), P("Permutation Sequence", "Hard", "Compute the k-th without enumerating (factorial number system).")]),
  V("Next permutation (in-place)", "Find the rightmost ascent, swap with the next larger suffix element, reverse the suffix.", "Lexicographic iteration without recursion.", "O(n)", [P("Next Permutation", "Medium", "In-place O(n) algorithm."), P("Next Greater Element III", "Medium", "Same idea on digits.")]),
  V("Permutations with pruning / constraints", "Reject a branch as soon as a constraint is violated.", "Valid arrangements only.", "Pruned", [P("Beautiful Arrangement", "Medium", "Divisibility check prunes early."), P("Letter Tile Possibilities", "Medium", "Counting arrangements of tile multisets."), P("Number of Squareful Arrays", "Hard", "Adjacency constraint with duplicates.")]),
  V("String permutations / case changes", "Branch over character case or position.", "Letter case permutation and similar generation.", "O(n·2ⁿ)", [P("Letter Case Permutation", "Medium", "Branch only on letters."), P("Generate Parentheses", "Medium", "Valid by construction with open/close counts."), P("Palindrome Permutation II", "Medium", "Half-string permutations.", "palindrome-permutation-ii")]),
  V("Backtracking on a grid (path search)", "DFS with visited marking and undo.", "Words and paths in a matrix.", "O(R·C·4^L)", [P("Word Search", "Medium", "Mark visited then unmark."), P("Unique Paths III", "Hard", "Visit every empty cell exactly once.")]),
 ],
 mistakes: ["Forgetting to un-choose (remove from path / unmark used).", "Adding the path list itself instead of a copy.", "Duplicate-skip condition applied without sorting."],
 revision: ["choose -> recurse -> un-choose.", "Copy the path when saving a result.", "Sort + skip equal for duplicates.", "Prune early with constraints."],
 java: `List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    backtrack(nums, new boolean[nums.length], new ArrayList<>(), res);
    return res;
}
void backtrack(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> res) {
    if (path.size() == nums.length) { res.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true; path.add(nums[i]);               // choose
        backtrack(nums, used, path, res);                // explore
        path.remove(path.size() - 1); used[i] = false;   // un-choose
    }
}`,
 python: `def permute(nums):
    res, path, used = [], [], [False] * len(nums)
    def backtrack():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True; path.append(nums[i])        # choose
            backtrack()                                 # explore
            path.pop(); used[i] = False                 # un-choose
    backtrack()
    return res`,
}),
A({
 slug: "subsets-combinations", title: "Subsets, Combinations & Partitions", category: "Backtracking", level: "Core",
 summary: "Enumerate choices with a start index so each set is generated once and in order.",
 cx: ["O(n·2ⁿ)", "O(n·2ⁿ)", "O(n·2ⁿ)", "O(n)"],
 overview: "To generate subsets or combinations, recurse with a 'start' index: at each call, either record the current path or add any element from start onward. This avoids permutations of the same set. Combination-sum variants allow reuse (do not advance start) or forbid it (advance), and duplicates are skipped after sorting.",
 why: "These are the most common backtracking problems; they teach the difference between 'choose in order' and 'arrange in any order'.",
 realWorld: "Feature-flag combination testing, shopping-bundle generation, and configuration search.",
 intuition: "For each element decide include or exclude. Equivalently, loop over the next element to include, never looking back.",
 invariant: "Elements in path appear in input order and each uses an index >= the previous one.",
 brute: ["Generate all permutations then dedupe sets.", "O(n·n!)"],
 opt: ["start-index recursion; sort and skip equal siblings for duplicates; prune when the target is exceeded.", "O(n·2ⁿ) output-bound", "Each subset corresponds to exactly one increasing index sequence."],
 patterns: ["Power set", "Combination sum (reuse / no reuse)", "Partition a string/number", "k-combinations"],
 variants: [
  V("Power set", "Record at every node; loop from start.", "All subsets.", "O(n·2ⁿ)", [P("Subsets", "Medium", "The canonical template."), P("Subsets II", "Medium", "Sort and skip duplicates at the same level.")]),
  V("k-combinations", "Stop when path length is k; prune if not enough elements remain.", "Choose k of n.", "O(C(n,k)·k)", [P("Combinations", "Medium", "Prune with remaining count."), P("Combination Sum III", "Medium", "k numbers from 1–9 summing to n.")]),
  V("Combination sum (reuse allowed)", "Recurse with the same index so an element can repeat.", "Unbounded selection to a target.", "Exponential, pruned", [P("Combination Sum", "Medium", "Reuse allowed; sort to prune."), P("Combination Sum II", "Medium", "No reuse; skip duplicates.")]),
  V("String / number partitioning", "Cut the string at every legal position and recurse on the rest.", "Palindrome partitions, IP addresses.", "Exponential, pruned", [P("Palindrome Partitioning", "Medium", "Cut only at palindromes."), P("Restore IP Addresses", "Medium", "Four valid segments."), P("Word Break II", "Hard", "Segmentation with memoization.")]),
  V("Subset-sum style with pruning / meet in the middle", "Prune by remaining sum, or split in halves for large n.", "Find subsets meeting constraints.", "O(2^(n/2))", [P("Partition to K Equal Sum Subsets", "Medium", "Backtracking with bucket pruning."), P("Matchsticks to Square", "Medium", "Four buckets with pruning.")]),
  V("Generate structures (parentheses, gray codes)", "Constructive generation with invariants (open >= close).", "Valid structures only.", "Catalan-bounded", [P("Generate Parentheses", "Medium", "Count of open/close drives pruning."), P("Gray Code", "Medium", "Reflect-and-prefix construction."), P("Letter Combinations of a Phone Number", "Medium", "Cartesian product of mapped letters.")]),
 ],
 mistakes: ["Starting the loop at 0 each time (generates permutations).", "Duplicates: forgetting i > start in the skip condition.", "Not pruning when sum > target on sorted input."],
 revision: ["Loop i from start.", "Reuse => recurse with i; no reuse => i + 1.", "Skip: if i > start and nums[i] == nums[i-1].", "Prune when the target goes negative."],
 java: `List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    dfs(nums, 0, new ArrayList<>(), res);
    return res;
}
void dfs(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));                 // every node is a subset
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);
        dfs(nums, i + 1, path, res);
        path.remove(path.size() - 1);
    }
}`,
 python: `def subsets(nums):
    res, path = [], []
    def dfs(start):
        res.append(path[:])                         # every node is a subset
        for i in range(start, len(nums)):
            path.append(nums[i])
            dfs(i + 1)
            path.pop()
    dfs(0)
    return res`,
}),
A({
 slug: "n-queens", title: "N-Queens", category: "Backtracking", level: "Core",
 summary: "Place one queen per row, pruning with column and diagonal sets.",
 cx: ["O(n!)", "O(n!)", "O(n!)", "O(n)"],
 overview: "N-Queens places n queens on an n×n board so none attack each other. Place row by row; a position is safe if its column, main diagonal (r - c) and anti-diagonal (r + c) are free. Sets (or bitmasks) make the check O(1), and the search tree is pruned massively compared with trying all placements.",
 why: "It is the standard demonstration of constraint pruning and the model for many placement puzzles.",
 realWorld: "Resource placement with mutual exclusion and constraint-satisfaction scheduling.",
 intuition: "One queen per row is forced, so the only decision is which column. If a column or diagonal is taken, that branch is dead immediately.",
 invariant: "All queens placed in rows < r are mutually safe; cols/diag sets reflect exactly those queens.",
 brute: ["Choose n squares out of n² and test.", "C(n², n)"],
 opt: ["Row-by-row recursion with O(1) conflict checks via sets or bitmasks.", "O(n!) worst, far less in practice", "At most one queen per row/column/diagonal, so conflicts are detected on placement."],
 patterns: ["Place items with mutual exclusion", "Constraint sets for O(1) validity", "Bitmask backtracking", "Counting solutions vs listing them"],
 variants: [
  V("List all solutions", "Record the board when row == n.", "Return every layout.", "O(n!)", [P("N-Queens", "Hard", "Build the board strings.")]),
  V("Count solutions only", "Skip board construction; count when row == n.", "Number of distinct solutions.", "O(n!)", [P("N-Queens II", "Hard", "Counting; bitmask speeds it up.")]),
  V("Bitmask optimization", "Use integers for columns and diagonals; pick free squares with lowbit.", "Fastest counting.", "O(n!) with tiny constants", [P("N-Queens II", "Hard", "Implement with three bitmasks."), P("Maximum Students Taking Exam", "Hard", "Row masks with adjacency conflicts.")]),
  V("Other placement puzzles with exclusion", "Same row/choice framework with different conflict rules.", "Constraint-driven placement.", "Pruned search", [P("Android Unlock Patterns", "Medium", "Count valid patterns with skipped-key rules.", "android-unlock-patterns"), P("Unique Paths III", "Hard", "Visit every cell exactly once.")]),
  V("Matrix-based search with constraints", "Recursive fill with validity checks for rows/cols/blocks.", "Puzzle filling.", "Pruned", [P("Valid Sudoku", "Medium", "Constraint sets for rows, columns, boxes."), P("Sudoku Solver", "Hard", "Full backtracking on the 9×9 grid.")]),
 ],
 mistakes: ["Using (r - c) without an offset as an array index.", "Not undoing the sets after recursion.", "Generating boards inside the hot loop for counting problems."],
 revision: ["Diagonal id: r - c (offset n) and r + c.", "One queen per row.", "Add to sets, recurse, remove.", "Bitmask: free = ~(cols | d1 | d2) & mask."],
 java: `int totalNQueens(int n) {
    return place(0, n, new boolean[n], new boolean[2 * n], new boolean[2 * n]);
}
int place(int r, int n, boolean[] cols, boolean[] d1, boolean[] d2) {
    if (r == n) return 1;
    int count = 0;
    for (int c = 0; c < n; c++) {
        int a = r - c + n, b = r + c;
        if (cols[c] || d1[a] || d2[b]) continue;
        cols[c] = d1[a] = d2[b] = true;                 // place
        count += place(r + 1, n, cols, d1, d2);
        cols[c] = d1[a] = d2[b] = false;                // remove
    }
    return count;
}`,
 python: `def total_n_queens(n):
    cols, d1, d2 = set(), set(), set()
    def place(r):
        if r == n:
            return 1
        count = 0
        for c in range(n):
            if c in cols or (r - c) in d1 or (r + c) in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)     # place
            count += place(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)   # remove
        return count
    return place(0)`,
}),
A({
 slug: "sudoku", title: "Sudoku Solver", category: "Backtracking", level: "Advanced",
 summary: "Fill cells one by one with candidates that respect row/column/box constraints; backtrack on dead ends.",
 cx: ["O(9^m)", "O(9^m)", "O(9^m)", "O(m)"],
 overview: "Sudoku is a constraint-satisfaction problem. The solver picks an empty cell, tries digits 1–9 that do not conflict with its row, column, or 3×3 box, recurses, and undoes on failure. Maintaining bitmasks of used digits per row/column/box makes the validity test O(1), and choosing the cell with the fewest candidates (MRV heuristic) shrinks the search dramatically.",
 why: "It shows how pruning + heuristics make an exponential search practical and generalizes to scheduling and puzzle-solving.",
 realWorld: "Constraint solvers for timetabling, resource allocation, and puzzle generators.",
 intuition: "Fill the easiest cell first. If it leads to a contradiction later, erase and try the next candidate.",
 invariant: "All filled cells satisfy the row/column/box constraints at every recursion depth.",
 brute: ["Try every digit in every empty cell then validate.", "9^m, m empty cells"],
 opt: ["Backtracking with O(1) conflict checks via masks, plus most-constrained-cell ordering.", "Exponential worst case, near-instant on typical puzzles", "Pruning eliminates a branch the moment a conflict is created."],
 patterns: ["Constraint satisfaction", "Row/col/box masks", "Most-constrained-variable ordering", "Validate a partial board"],
 variants: [
  V("Validate a (partial) board", "Check rows, columns, and boxes with sets or masks.", "Verify without solving.", "O(81)", [P("Valid Sudoku", "Medium", "Set per row/col/box.")]),
  V("Solve with plain backtracking", "Scan for the next empty cell; try digits; undo.", "Baseline solver.", "Exponential, pruned", [P("Sudoku Solver", "Hard", "The canonical solver.")]),
  V("Solve with bitmasks + MRV", "Store used digits per unit as masks; pick the cell with the fewest candidates.", "Fast solver.", "Near-linear in practice", [P("Sudoku Solver", "Hard", "Optimize with masks and MRV."), P("N-Queens II", "Hard", "Same bitmask pruning idea.")]),
  V("Other grid constraint puzzles", "Same fill-and-validate framework with different constraints.", "Word/grid puzzles.", "Pruned search", [P("Word Search II", "Hard", "Trie-pruned grid search."), P("Word Squares", "Hard", "Fill rows using prefix constraints (trie).", "word-squares")]),
  V("Counting solutions / uniqueness", "Continue past the first solution to count; stop at 2 to prove uniqueness.", "Puzzle validity.", "Exponential, pruned", [P("N-Queens II", "Hard", "Counting vs listing."), P("Unique Paths III", "Hard", "Count full-coverage paths.")]),
 ],
 mistakes: ["Not restoring the cell value when backtracking.", "Computing the box index incorrectly (r/3)*3 + c/3.", "Scanning the board from scratch at every call."],
 revision: ["box = (r/3)*3 + c/3.", "Masks for used digits per unit.", "Pick the most constrained cell.", "Return true as soon as one solution is found."],
 java: `boolean solve(char[][] b, int[] row, int[] col, int[] box) {
    for (int r = 0; r < 9; r++)
        for (int c = 0; c < 9; c++) {
            if (b[r][c] != '.') continue;
            int bx = (r / 3) * 3 + c / 3;
            for (int d = 1; d <= 9; d++) {
                int bit = 1 << d;
                if (((row[r] | col[c] | box[bx]) & bit) != 0) continue;
                b[r][c] = (char) ('0' + d);
                row[r] |= bit; col[c] |= bit; box[bx] |= bit;     // place
                if (solve(b, row, col, box)) return true;
                row[r] &= ~bit; col[c] &= ~bit; box[bx] &= ~bit;  // undo
                b[r][c] = '.';
            }
            return false;                                          // dead end
        }
    return true;                                                   // no empty cell left
}`,
 python: `def solve(b):
    row = [set() for _ in range(9)]
    col = [set() for _ in range(9)]
    box = [set() for _ in range(9)]
    empties = []
    for r in range(9):
        for c in range(9):
            if b[r][c] == ".":
                empties.append((r, c))
            else:
                row[r].add(b[r][c]); col[c].add(b[r][c]); box[r // 3 * 3 + c // 3].add(b[r][c])
    def go(i):
        if i == len(empties):
            return True
        r, c = empties[i]
        k = r // 3 * 3 + c // 3
        for d in "123456789":
            if d in row[r] or d in col[c] or d in box[k]:
                continue
            b[r][c] = d
            row[r].add(d); col[c].add(d); box[k].add(d)            # place
            if go(i + 1):
                return True
            row[r].remove(d); col[c].remove(d); box[k].remove(d)   # undo
            b[r][c] = "."
        return False
    go(0)`,
}),
A({
 slug: "recursion-basics", title: "Recursion & Divide and Conquer", category: "Recursion", level: "Core",
 summary: "Define the base case, trust the smaller call, and combine; memoize when subproblems overlap.",
 cx: ["varies", "varies", "varies", "O(depth)"],
 overview: "Recursion solves a problem by reducing it to smaller instances of itself. Every recursive solution has three parts: a base case that stops the recursion, a smaller subproblem, and a way to combine results. Divide and conquer splits into independent halves (merge sort, binary search); memoization caches overlapping subproblems (Fibonacci, DP).",
 why: "Trees, graphs, backtracking and DP all rest on recursive thinking. The call stack IS the data structure that remembers where you are.",
 realWorld: "Parsing nested data (JSON, expressions), directory traversal, divide-and-conquer sorting, and fractal rendering.",
 intuition: "Imagine delegating to a clone of yourself who solves a slightly smaller problem. You only need to handle the trivial case and combine the clone's answer.",
 invariant: "Each recursive call works on a strictly smaller input that moves toward the base case.",
 brute: ["Recursion without caching can recompute subproblems exponentially (naive Fibonacci).", "O(2ⁿ)"],
 opt: ["Add memoization, convert to iteration, or use fast exponentiation / halving to cut the depth.", "Depends: O(n), O(log n), ...", "The recurrence's solution (Master theorem) gives the total cost: T(n) = a·T(n/b) + f(n)."],
 patterns: ["Base case + smaller case + combine", "Divide and conquer (split, solve, merge)", "Memoization for overlapping calls", "Recursion on structure (trees, strings, nested lists)"],
 variants: [
  V("Simple linear recursion", "One recursive call on n-1 (or on a shorter list).", "Factorial, reverse, list processing.", "O(n)", [P("Reverse String", "Easy", "Recursive two-pointer swap."), P("Pow(x, n)", "Medium", "Fast exponentiation by halving.", "powx-n"), P("Fibonacci Number", "Easy", "Naive vs memoized.")]),
  V("Divide and conquer", "Split into halves, solve independently, merge.", "Merge sort, counting inversions, closest pair.", "O(n log n)", [P("Sort an Array", "Medium", "Implement merge sort."), P("Maximum Subarray", "Medium", "Divide-and-conquer alternative to Kadane."), P("Merge k Sorted Lists", "Hard", "Pairwise merge by halves.")]),
  V("Recursion with memoization", "Cache results keyed by the parameters.", "Overlapping subproblems.", "O(states)", [P("Climbing Stairs", "Easy", "Memoize fib-like recursion."), P("Unique Paths", "Medium", "Memoized grid recursion."), P("Target Sum", "Medium", "Memo on (index, sum).")]),
  V("Recursion on nested structure", "Recurse on each element that is itself a structure.", "Nested lists, expression parsing.", "O(size)", [P("Flatten Nested List Iterator", "Medium", "Recursively flatten.", "flatten-nested-list-iterator"), P("Decode String", "Medium", "Recurse on bracketed segments."), P("Mini Parser", "Medium", "Parse nested integers.", "mini-parser")]),
  V("Tail recursion / converting to iteration", "Carry the accumulator as a parameter and loop instead.", "Avoid stack overflow.", "O(n) time, O(1) space", [P("Reverse Linked List", "Easy", "Write it recursively, then iteratively."), P("Swap Nodes in Pairs", "Medium", "Recursive pairs vs iterative relinking.")]),
  V("Mutual recursion / game recursion", "Two functions calling each other, e.g. player A / player B.", "Game-state recursion.", "Memoized", [P("Predict the Winner", "Medium", "Recursion on both players' choices."), P("Can I Win", "Medium", "Bitmask memo of used numbers.")]),
 ],
 mistakes: ["Missing or unreachable base case.", "Recomputing the same subproblem without memoization.", "Deep recursion causing stack overflow (convert to iteration)."],
 revision: ["Base case, smaller input, combine.", "Overlapping calls => memoize.", "T(n) = a·T(n/b) + f(n) for divide and conquer.", "Depth matters for stack limits."],
 java: `double myPow(double x, int n) {
    long e = n;
    if (e < 0) { x = 1 / x; e = -e; }
    return fastPow(x, e);
}
double fastPow(double x, long n) {
    if (n == 0) return 1;                  // base case
    double half = fastPow(x, n / 2);       // smaller problem
    return (n % 2 == 0) ? half * half : half * half * x;   // combine
}`,
 python: `def my_pow(x, n):
    if n < 0:
        x, n = 1 / x, -n
    def fast(n):
        if n == 0:                         # base case
            return 1.0
        half = fast(n // 2)                # smaller problem
        return half * half if n % 2 == 0 else half * half * x   # combine
    return fast(n)`,
}),
];
