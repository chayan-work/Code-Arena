import { A, V, P } from "./helpers";

export const dp = [
A({
 slug: "linear-dp", title: "1D / Linear DP", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "dp[i] depends on a few earlier states; the foundation for every other DP pattern.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)–O(n)"],
 overview: "Linear DP defines dp[i] as the answer for the first i items (or ending at i) and fills it left to right using a recurrence over a constant or small window of earlier values. When only the last few values are needed, the array shrinks to a few variables.",
 why: "It is the cleanest way to learn the DP workflow: define the state, find the transition, set the base case, and decide the iteration order.",
 realWorld: "Optimal billing, scheduling jobs with cooldowns, and minimum-cost paths in sequential pipelines.",
 intuition: "To solve step i, assume every smaller step is already solved optimally, then choose the best way to extend one of those solutions by one move.",
 invariant: "dp[i] already stores the optimal answer for prefix i before it is used by dp[i+1].",
 brute: ["Recursive branching over every choice, recomputing the same suffix.", "O(2^n) or O(kⁿ)"],
 opt: ["Memoize or tabulate dp[i] from dp[i-1], dp[i-2], ...; compress to O(1) space when possible.", "O(n·k) for k transitions", "Overlapping subproblems are solved once and optimal substructure guarantees combining them is correct."],
 patterns: ["Fibonacci-like counting", "Take-or-skip with adjacency constraint", "Min cost to reach step i", "Segmentation (word break, decode ways)"],
 variants: [
  V("Counting ways (Fibonacci-style)", "dp[i] = sum of a few previous dp values.", "Number of ways to reach / build.", "O(n)", [P("Climbing Stairs", "Easy", "The simplest recurrence."), P("Decode Ways", "Medium", "Take 1 or 2 characters."), P("Unique Binary Search Trees", "Medium", "Catalan recurrence.")]),
  V("Take-or-skip with adjacency", "dp[i] = max(dp[i-1], dp[i-2] + value[i]).", "Select non-adjacent items for max value.", "O(n) time, O(1) space", [P("House Robber", "Medium", "Canonical take-or-skip."), P("House Robber II", "Medium", "Circular: solve twice."), P("Delete and Earn", "Medium", "Reduce to House Robber by value.")]),
  V("Minimum cost path / steps", "dp[i] = cost[i] + min(dp[i-1], dp[i-2]).", "Cheapest route along a line.", "O(n)", [P("Min Cost Climbing Stairs", "Easy", "Min of two previous states."), P("Jump Game II", "Medium", "Min jumps (DP or greedy)."), P("Paint House", "Medium", "State per color.", "paint-house")]),
  V("Segmentation / partition DP", "dp[i] = OR/min/sum over j < i of dp[j] if s[j..i) is valid.", "Split a string or array into valid pieces.", "O(n²)", [P("Word Break", "Medium", "Boolean segmentation."), P("Palindrome Partitioning II", "Hard", "Min cuts."), P("Partition Array for Maximum Sum", "Medium", "Best last block of size <= k.")]),
  V("State machine DP (holding / cooldown)", "Several dp variables per day representing states (hold, sold, rest).", "Stock trading with constraints.", "O(n)", [P("Best Time to Buy and Sell Stock with Cooldown", "Medium", "Three-state machine."), P("Best Time to Buy and Sell Stock with Transaction Fee", "Medium", "Two states."), P("Best Time to Buy and Sell Stock IV", "Hard", "State per transaction count.")]),
  V("Subsequence extension", "dp[i] = best subsequence ending at i built from earlier compatible j.", "Longest chains.", "O(n²)", [P("Longest Increasing Subsequence", "Medium", "Classic O(n²) DP before the O(n log n) trick."), P("Maximum Length of Pair Chain", "Medium", "Sort then DP / greedy.")]),
 ],
 mistakes: ["Wrong base cases (n = 0 and n = 1).", "Iterating in an order that reads uncomputed states.", "Overwriting values still needed when compressing space."],
 revision: ["State -> transition -> base -> order -> answer.", "Compress to variables if only k previous states are needed.", "Count vs optimize: sum vs max/min.", "Write the recurrence in words first."],
 java: `int rob(int[] nums) {
    int skip = 0, take = 0;                    // best up to previous / including previous
    for (int x : nums) {
        int next = Math.max(take, skip + x);   // skip x, or take x and skip its neighbor
        skip = take;
        take = next;
    }
    return take;
}`,
 python: `def rob(nums):
    skip = take = 0                            # best up to previous / including previous
    for x in nums:
        skip, take = take, max(take, skip + x)
    return take`,
}),
A({
 slug: "knapsack-01", title: "0/1 Knapsack", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "Choose each item at most once under a capacity; dp[w] = best value using capacity w.",
 cx: ["O(n·W)", "O(n·W)", "O(n·W)", "O(W)"],
 overview: "Given items with weights and values and a capacity W, choose a subset maximizing value without exceeding W. State dp[i][w] is the best value using the first i items with capacity w; transition: skip item i, or take it and use dp[i-1][w - weight]. Iterating capacity downwards lets one array do the job.",
 why: "Subset-sum, partition, target-sum, and many 'pick items under a budget' problems are knapsack in disguise.",
 realWorld: "Budget allocation, cargo loading, selecting features for a release under an effort budget.",
 intuition: "For every item ask: is the best solution with it better than the best without it? The answer reuses solutions to smaller capacities.",
 invariant: "dp[w] holds the best value achievable with capacity w using items processed so far, each used at most once.",
 brute: ["Try all 2^n subsets.", "O(2^n)"],
 opt: ["Iterate items; for each, loop capacity from W down to weight and update dp[w] = max(dp[w], dp[w - wt] + val).", "O(n·W) time, O(W) space", "Going downwards prevents reusing an item within the same pass."],
 patterns: ["Subset sum / can we reach exactly S", "Partition into equal subsets", "Count subsets with a target", "Maximize value under a budget (two constraints => 2D dp)"],
 variants: [
  V("Maximize value (classic)", "dp[w] = max(dp[w], dp[w - wt] + val).", "Best value under capacity.", "O(n·W)", [P("Ones and Zeroes", "Medium", "Two-dimensional capacity knapsack."), P("Last Stone Weight II", "Medium", "Minimize difference => subset sum near total/2.")]),
  V("Subset sum (boolean)", "dp[s] = dp[s] OR dp[s - x].", "Can a subset hit exactly the target?", "O(n·S)", [P("Partition Equal Subset Sum", "Medium", "Target = total/2.")]),
  V("Count the number of ways", "dp[s] += dp[s - x]; initialize dp[0] = 1.", "Number of subsets with sum S.", "O(n·S)", [P("Target Sum", "Medium", "Assign +/- => subset-sum count."), P("Number of Dice Rolls With Target Sum", "Medium", "Counting with bounded choices.")]),
  V("Minimize difference between two subsets", "Compute all reachable subset sums; the best split is the reachable sum closest to total/2.", "Balanced partitions.", "O(n·S)", [P("Partition Array Into Two Arrays to Minimize Sum Difference", "Hard", "Reachable sums with meet-in-the-middle for large n."), P("Last Stone Weight II", "Medium", "Min difference via reachable sums.")]),
  V("Multi-dimensional knapsack", "Two capacities (zeros and ones) add a second loop dimension.", "Multiple budgets.", "O(n·W1·W2)", [P("Ones and Zeroes", "Medium", "Two budgets."), P("Profitable Schemes", "Hard", "People and profit dimensions.")]),
  V("Grouped / bounded variants", "Each item has multiple copies (bounded) or only one per group.", "Binary splitting for bounded counts.", "O(n·W·log c)", [P("Tallest Billboard", "Hard", "State is the difference between two supports."), P("Maximum Value of K Coins From Piles", "Hard", "One choice of how many coins per pile (group knapsack).")]),
 ],
 mistakes: ["Iterating capacity upward (turns 0/1 into unbounded).", "Forgetting dp[0] = 1/true as the base.", "Using a 2D array without need, hitting memory limits."],
 revision: ["0/1: loop capacity downward.", "Unbounded: loop capacity upward.", "Counting: dp[0] = 1 and add.", "Subset sum to total/2 for partition problems."],
 java: `boolean canPartition(int[] nums) {
    int sum = 0;
    for (int x : nums) sum += x;
    if ((sum & 1) == 1) return false;
    int target = sum / 2;
    boolean[] dp = new boolean[target + 1];
    dp[0] = true;
    for (int x : nums)
        for (int s = target; s >= x; s--)       // downward: each item once
            dp[s] |= dp[s - x];
    return dp[target];
}`,
 python: `def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    dp = [False] * (target + 1)
    dp[0] = True
    for x in nums:
        for s in range(target, x - 1, -1):      # downward: each item once
            dp[s] = dp[s] or dp[s - x]
    return dp[target]`,
}),
A({
 slug: "unbounded-knapsack", title: "Unbounded Knapsack / Coin Change", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "Each item can be used many times; iterate capacity upward and decide whether order matters.",
 cx: ["O(n·W)", "O(n·W)", "O(n·W)", "O(W)"],
 overview: "In unbounded knapsack every item is available infinitely. The recurrence is the same as 0/1 but capacity is iterated upward so an item can contribute repeatedly. The loop ORDER (items outer vs amount outer) distinguishes combinations from permutations when counting.",
 why: "Coin change, rod cutting, and 'ways to make a sum' questions all live here, and the combination/permutation distinction is a favorite trap.",
 realWorld: "Making change in vending machines, cutting stock to maximize revenue, and composing resources from repeatable packages.",
 intuition: "For each amount ask which last coin could complete it; the rest is a smaller amount you already solved.",
 invariant: "dp[a] is the optimal answer for amount a using the allowed coins with unlimited supply.",
 brute: ["Recursion over every coin at every amount.", "Exponential"],
 opt: ["Bottom-up over amounts; combine dp[a - coin] for each coin.", "O(amount · coins) time, O(amount) space", "The last coin used in an optimal solution leaves an optimal solution for the remainder."],
 patterns: ["Fewest coins to make amount", "Number of combinations vs permutations", "Rod cutting / max revenue", "Perfect squares and repeatable parts"],
 variants: [
  V("Minimum number of items", "dp[a] = min(dp[a - c] + 1).", "Fewest coins.", "O(a·n)", [P("Coin Change", "Medium", "The canonical minimization."), P("Perfect Squares", "Medium", "Coins are squares.")]),
  V("Number of combinations (order does not matter)", "Items outer loop, amount inner loop; dp[a] += dp[a - c].", "Count unordered ways.", "O(a·n)", [P("Coin Change II", "Medium", "Combinations count.")]),
  V("Number of permutations (order matters)", "Amount outer loop, items inner loop.", "Count ordered sequences.", "O(a·n)", [P("Combination Sum IV", "Medium", "Ordered sequences summing to a target."), P("Climbing Stairs", "Easy", "Permutations of steps 1 and 2.")]),
  V("Repeatable parts (rod cutting style)", "dp[n] combines dp[n - part] over repeatable parts, maximizing a product/value or counting strings.", "Cutting and building by repeatable pieces.", "O(n·parts)", [P("Integer Break", "Medium", "Max product splitting."), P("Count Ways To Build Good Strings", "Medium", "Append zero/one blocks within a length range.")]),
  V("Unbounded with a feasibility / reachability twist", "Boolean dp over amounts reachable by repeated steps.", "Can a target be built from repeatable parts?", "O(a·n)", [P("Word Break", "Medium", "Reachable prefixes via repeatable words."), P("Concatenated Words", "Hard", "Word Break reused for every word.")]),
 ],
 mistakes: ["Swapping the loop order and getting permutations instead of combinations.", "Initializing dp with 0 for minimization instead of INF.", "Not returning -1 when the target is unreachable."],
 revision: ["Unbounded: amount loop upward.", "Items outer => combinations; amount outer => permutations.", "Min problems: INF default, dp[0] = 0.", "Return -1 if dp[amount] stays INF."],
 java: `int coinChange(int[] coins, int amount) {
    int INF = amount + 1;
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, INF);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] >= INF ? -1 : dp[amount];
}`,
 python: `def coin_change(coins, amount):
    INF = amount + 1
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return -1 if dp[amount] >= INF else dp[amount]`,
}),
A({
 slug: "lis", title: "Longest Increasing Subsequence", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "Longest strictly increasing subsequence: O(n²) DP or O(n log n) with patience sorting.",
 cx: ["O(n log n)", "O(n log n)", "O(n²)", "O(n)"],
 overview: "LIS asks for the longest subsequence (not necessarily contiguous) with increasing values. The DP version sets dp[i] = 1 + max(dp[j]) for j < i with a[j] < a[i]. The faster version maintains tails[k], the smallest tail of an increasing subsequence of length k+1, and binary-searches each new value.",
 why: "It is the template for chain/stacking problems and shows how a clever data structure turns a quadratic DP into O(n log n).",
 realWorld: "Version-compatibility chains, stacking boxes/envelopes, and finding longest consistent trends.",
 intuition: "Keep the 'lowest possible ending' for each length. A smaller tail is always better because it leaves more room to extend.",
 invariant: "tails is sorted; tails[k] is the minimum possible last value of an increasing subsequence with length k+1.",
 brute: ["Enumerate all subsequences.", "O(2^n)"],
 opt: ["For each x, binary-search the first tail >= x and replace it (or append).", "O(n log n)", "Replacing a tail with a smaller value never hurts future extensions; the length of tails is the LIS length."],
 patterns: ["Longest chain / nested items", "Minimum deletions to make sorted", "Count of LIS (needs extra state)", "Reduction from LCS to LIS"],
 variants: [
  V("O(n²) DP", "dp[i] = 1 + max(dp[j]) over compatible j.", "Small n; easy to extend with counts or reconstruction.", "O(n²)", [P("Longest Increasing Subsequence", "Medium", "Baseline DP."), P("Number of Longest Increasing Subsequence", "Medium", "Track (length, count).")]),
  V("O(n log n) patience / tails array", "Binary search to replace tails.", "Large n.", "O(n log n)", [P("Longest Increasing Subsequence", "Medium", "Binary search upgrade."), P("Minimum Operations to Make the Array K-Increasing", "Hard", "LIS on each residue class.", "minimum-operations-to-make-the-array-k-increasing")]),
  V("2D / nested chains (sort + LIS)", "Sort by one dimension (descending ties), then LIS on the other.", "Envelopes, boxes, pairs.", "O(n log n)", [P("Russian Doll Envelopes", "Hard", "Sort width asc, height desc, then LIS."), P("Maximum Length of Pair Chain", "Medium", "Sort by end then greedy/LIS."), P("Maximum Height by Stacking Cuboids", "Hard", "Sort dimensions then LIS DP.")]),
  V("Non-strict / decreasing / bitonic", "Use upper_bound for non-decreasing; combine LIS from both ends for bitonic.", "Mountains, non-decreasing subsequences.", "O(n log n)", [P("Longest Increasing Subsequence II", "Hard", "Bounded difference with a segment tree."), P("Minimum Number of Removals to Make Mountain Array", "Hard", "LIS from left + LDS from right.")]),
  V("LIS as an optimization primitive", "Answer = n - LIS for minimum deletions/moves to sort.", "Minimum removals/insertions.", "O(n log n)", [P("Delete Columns to Make Sorted III", "Hard", "Answer = columns - longest chain of kept columns."), P("Minimum Number of Removals to Make Mountain Array", "Hard", "n - best (LIS + LDS - 1).")]),
 ],
 mistakes: ["Using lower_bound vs upper_bound incorrectly for strict vs non-strict.", "Assuming tails[] is an actual subsequence (it isn't).", "Not sorting width ascending and height descending for envelopes."],
 revision: ["Strict: first tail >= x.", "Non-strict: first tail > x.", "tails[] length = LIS length (not the sequence).", "Envelopes: sort w asc, h desc."],
 java: `int lengthOfLIS(int[] nums) {
    int[] tails = new int[nums.length];
    int size = 0;
    for (int x : nums) {
        int lo = 0, hi = size;
        while (lo < hi) {                       // first tail >= x
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;
        if (lo == size) size++;
    }
    return size;
}`,
 python: `from bisect import bisect_left

def length_of_lis(nums):
    tails = []
    for x in nums:
        i = bisect_left(tails, x)               # first tail >= x
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)`,
}),
A({
 slug: "lcs", title: "Longest Common Subsequence", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "Two-sequence DP: match characters diagonally, otherwise take the better of dropping one character.",
 cx: ["O(n·m)", "O(n·m)", "O(n·m)", "O(min(n,m))"],
 overview: "LCS finds the longest sequence appearing in both strings in order (not necessarily contiguous). dp[i][j] is the LCS of the first i characters of A and first j of B: if the characters match, 1 + dp[i-1][j-1]; otherwise max(dp[i-1][j], dp[i][j-1]). It is the model for all two-sequence DP problems.",
 why: "Diff tools, edit distance, and 'minimum insertions/deletions' problems all share this table structure.",
 realWorld: "diff/patch tools, DNA sequence alignment, plagiarism detection, and merge conflict detection.",
 intuition: "Look at the last characters. If they match, they belong to the answer; otherwise at least one of them must be discarded.",
 invariant: "dp[i][j] is optimal for the prefixes A[0..i) and B[0..j).",
 brute: ["Enumerate subsequences of one string and test against the other.", "O(2^n · m)"],
 opt: ["Fill the (n+1)×(m+1) table row by row; keep only two rows if reconstruction is not needed.", "O(n·m) time", "Every optimal solution for the full strings extends an optimal solution of a smaller pair of prefixes."],
 patterns: ["Longest common subsequence", "Edit distance and variants", "Minimum insertions/deletions to transform", "Palindromic subsequence via LCS with reverse"],
 variants: [
  V("LCS length", "Diagonal on match, max of up/left otherwise.", "Basic two-string DP.", "O(n·m)", [P("Longest Common Subsequence", "Medium", "The template.")]),
  V("Reconstruct the actual sequence", "Walk back from dp[n][m] following the choices.", "Return the subsequence / diff.", "O(n·m)", [P("Shortest Common Supersequence", "Hard", "Build the SCS from the LCS table."), P("Uncrossed Lines", "Medium", "LCS in disguise.")]),
  V("Edit distance (insert / delete / replace)", "Same table but with three operations costing 1.", "Minimum transformations.", "O(n·m)", [P("Edit Distance", "Medium", "The classic."), P("Delete Operation for Two Strings", "Medium", "n + m - 2·LCS."), P("Minimum ASCII Delete Sum for Two Strings", "Medium", "Weighted deletions.")]),
  V("Palindromic subsequence (LCS with reverse)", "LPS(s) = LCS(s, reverse(s)), or interval DP directly.", "Longest palindromic subsequence, min insertions to make a palindrome.", "O(n²)", [P("Longest Palindromic Subsequence", "Medium", "LCS with the reversed string."), P("Minimum Insertion Steps to Make a String Palindrome", "Hard", "n - LPS.")]),
  V("Matching with wildcards / patterns", "dp[i][j] over string and pattern with rules for '?', '*' or '.'.", "Regex-like matching.", "O(n·m)", [P("Wildcard Matching", "Hard", "Two-sequence DP with '*'."), P("Regular Expression Matching", "Hard", "Star handles zero or more of the previous.")]),
  V("Counting subsequences / interleavings", "Count instead of maximizing: dp[i][j] += ways to match.", "Distinct subsequences, interleaving strings.", "O(n·m)", [P("Distinct Subsequences", "Hard", "Count ways to form t from s."), P("Interleaving String", "Medium", "Boolean two-sequence DP.")]),
  V("Common substring (contiguous)", "dp[i][j] = dp[i-1][j-1] + 1 on match, else 0; track the max.", "Longest common substring / subarray.", "O(n·m)", [P("Maximum Length of Repeated Subarray", "Medium", "Contiguous variant resets to 0.")]),
 ],
 mistakes: ["Confusing substring (reset to 0) with subsequence (carry max).", "Off-by-one: using 1-indexed dp with 0-indexed strings.", "Space optimization without a copy of the diagonal value."],
 revision: ["Match: dp[i-1][j-1] + 1; else max(up, left).", "Substring resets to 0.", "Edit distance has three moves.", "Reverse string + LCS = longest palindromic subsequence."],
 java: `int lcs(String a, String b) {
    int n = a.length(), m = b.length();
    int[][] dp = new int[n + 1][m + 1];
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++)
            dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                ? dp[i - 1][j - 1] + 1
                : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[n][m];
}`,
 python: `def lcs(a, b):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[n][m]`,
}),
A({
 slug: "grid-dp", title: "Grid / Matrix DP", category: "Dynamic Programming", level: "Core", visualizer: "dp",
 summary: "dp[r][c] combines the cells above and to the left; used for paths, squares, and cost minimization.",
 cx: ["O(R·C)", "O(R·C)", "O(R·C)", "O(C)"],
 overview: "In grid DP each cell's value depends on neighboring cells already computed (usually top and left). It handles counting paths, minimizing path cost, and finding the largest square or rectangle of a property. Rows can often be compressed into a single array.",
 why: "Many 2D problems have a monotone movement or a local dependency that makes a simple table sufficient.",
 realWorld: "Robot navigation with obstacles, image processing (largest uniform block), and resource planning on a grid.",
 intuition: "To reach a cell you must have come from the cell above or the cell to the left; the best way to the cell is the best of those two plus the cell's own cost.",
 invariant: "dp[r][c] depends only on cells earlier in the iteration order.",
 brute: ["DFS over all paths/choices.", "O(2^(R+C)) paths"],
 opt: ["Fill row by row; compress to one row if only the previous row is needed.", "O(R·C)", "Optimal substructure along monotone paths."],
 patterns: ["Unique paths / with obstacles", "Minimum path sum / triangle", "Largest square / rectangle", "Dungeon-style reverse DP"],
 variants: [
  V("Counting paths", "dp[r][c] = dp[r-1][c] + dp[r][c-1]; blocked cells are 0.", "Number of routes.", "O(R·C)", [P("Unique Paths", "Medium", "Basic count."), P("Unique Paths II", "Medium", "Obstacles reset to 0.")]),
  V("Minimum / maximum path sum", "Add the cell value to the best predecessor.", "Cheapest path.", "O(R·C)", [P("Minimum Path Sum", "Medium", "Cost to bottom-right."), P("Triangle", "Medium", "Bottom-up for O(n) space."), P("Minimum Falling Path Sum", "Medium", "Three predecessors.")]),
  V("Largest square / rectangle of ones", "dp = 1 + min(top, left, diagonal) when the cell is 1.", "Biggest uniform block.", "O(R·C)", [P("Maximal Square", "Medium", "Min of three neighbors."), P("Count Square Submatrices with All Ones", "Medium", "Sum of dp values."), P("Maximal Rectangle", "Hard", "Histogram per row.")]),
  V("Reverse DP (need to survive)", "Compute from the destination backwards when requirements depend on the future.", "Minimum initial health.", "O(R·C)", [P("Dungeon Game", "Hard", "Backward DP with max(1, ...)."), P("Cherry Pickup", "Hard", "Two walkers moving simultaneously.")]),
  V("DP with memoized DFS (arbitrary moves)", "When moves are not monotone, use DFS + memo on a DAG of increasing values.", "Longest path in a matrix.", "O(R·C)", [P("Longest Increasing Path in a Matrix", "Hard", "Memoized DFS on a DAG."), P("Out of Boundary Paths", "Medium", "Counting with a move budget.")]),
  V("Prefix-sum accelerated grid DP", "Combine DP with 2D prefix sums to evaluate rectangles in O(1).", "Counting submatrices and max sums.", "O(R²·C)", [P("Number of Submatrices That Sum to Target", "Hard", "Row pair + subarray sum trick."), P("Max Sum of Rectangle No Larger Than K", "Hard", "Row pair + sorted prefix set.")]),
 ],
 mistakes: ["Not initializing first row/column correctly.", "Mixing (row, col) with (x, y).", "Forgetting obstacles on the start or end."],
 revision: ["Base: first row/column.", "Order: row-major for top/left dependencies.", "Compress to a single row.", "Reverse DP when requirements come from the future."],
 java: `int minPathSum(int[][] g) {
    int R = g.length, C = g[0].length;
    int[] dp = new int[C];
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            if (r == 0 && c == 0) dp[c] = g[0][0];
            else if (r == 0) dp[c] = dp[c - 1] + g[r][c];
            else if (c == 0) dp[c] = dp[c] + g[r][c];
            else dp[c] = Math.min(dp[c], dp[c - 1]) + g[r][c];
        }
    return dp[C - 1];
}`,
 python: `def min_path_sum(g):
    R, C = len(g), len(g[0])
    dp = [0] * C
    for r in range(R):
        for c in range(C):
            if r == 0 and c == 0:
                dp[c] = g[0][0]
            elif r == 0:
                dp[c] = dp[c - 1] + g[r][c]
            elif c == 0:
                dp[c] += g[r][c]
            else:
                dp[c] = min(dp[c], dp[c - 1]) + g[r][c]
    return dp[-1]`,
}),
A({
 slug: "interval-dp", title: "Interval DP", category: "Dynamic Programming", level: "Advanced", visualizer: "dp",
 summary: "dp[l][r] solves a range by splitting at k; iterate by increasing length.",
 cx: ["O(n³)", "O(n³)", "O(n³)", "O(n²)"],
 overview: "Interval DP defines dp[l][r] as the best answer for the segment l..r and combines smaller sub-intervals: dp[l][r] = best over k of dp[l][k] + dp[k+1][r] + cost. It is used when the last (or first) operation on a segment splits it into independent parts.",
 why: "Problems about merging, bursting, or parenthesizing ranges are not solved by prefix DP because the order of operations matters; interval DP captures that.",
 realWorld: "Matrix-chain multiplication cost planning, optimal binary search trees, and RNA secondary-structure prediction.",
 intuition: "Ask which element is processed LAST in this range. Everything else then splits into two independent smaller ranges.",
 invariant: "All intervals shorter than the current length are already solved.",
 brute: ["Try every order of operations recursively.", "O(n!) or exponential"],
 opt: ["Iterate length from 1..n, then start l, compute r = l + len - 1, try every split k.", "O(n³) time, O(n²) space", "The last operation fixes a split into two independent subproblems."],
 patterns: ["Burst balloons / matrix chain", "Palindromic substring DP", "Optimal parenthesization", "Remove boxes / strange printer"],
 variants: [
  V("Last-operation split (burst / merge)", "Choose k as the last action in [l, r], adding left + right + cost of k.", "Order-dependent merging.", "O(n³)", [P("Burst Balloons", "Hard", "Choose the LAST balloon to burst."), P("Minimum Cost to Merge Stones", "Hard", "Merge in groups of k."), P("Minimum Cost Tree From Leaf Values", "Medium", "Split and combine maxima.")]),
  V("Palindromic ranges", "dp[l][r] depends on s[l] == s[r] and dp[l+1][r-1].", "Palindrome counting/partitioning.", "O(n²)", [P("Longest Palindromic Subsequence", "Medium", "Classic interval recurrence."), P("Palindromic Substrings", "Medium", "Boolean is-palindrome table."), P("Palindrome Partitioning II", "Hard", "Combine with a prefix DP.")]),
  V("Game on intervals (optimal play)", "dp[l][r] = best score difference for the current player.", "Two-player picking from ends.", "O(n²)", [P("Stone Game", "Medium", "Score difference DP."), P("Predict the Winner", "Medium", "Take left or right end."), P("Stone Game VII", "Medium", "Interval DP with prefix sums.")]),
  V("String compression / printing", "Split points where characters can be merged for free.", "Minimum turns or cost with merging.", "O(n³)", [P("Strange Printer", "Hard", "Merge equal characters into one print."), P("Remove Boxes", "Hard", "Extra state: count of equal boxes to the left.")]),
  V("Parenthesization / expression splitting", "Split an expression at an operator and combine left/right result sets.", "Different ways to compute / maximize.", "O(n³)", [P("Different Ways to Add Parentheses", "Medium", "Memoized split at operators."), P("Unique Binary Search Trees II", "Medium", "Choose root, build left and right."), P("Minimum Score Triangulation of Polygon", "Medium", "Pick the apex of the last triangle.")]),
  V("Minimax / cost-of-cuts over ranges", "Choose the split that minimizes the worst (or total) cost of the sub-intervals.", "Cutting a stick, guessing games.", "O(n³)", [P("Minimum Cost to Cut a Stick", "Hard", "Choose the last cut in the interval."), P("Guess Number Higher or Lower II", "Medium", "Minimax cost over ranges.")]),
 ],
 mistakes: ["Iterating l then r instead of by length.", "Choosing the FIRST operation instead of the LAST.", "Boundary sentinels missing (e.g. balloons with 1 at both ends)."],
 revision: ["Loop by length.", "Think 'which is last?'", "Pad boundaries if the recurrence references neighbors.", "O(n³) is typical; n is small (<= ~500)."],
 java: `int maxCoins(int[] nums) {
    int n = nums.length;
    int[] a = new int[n + 2];
    a[0] = a[n + 1] = 1;
    for (int i = 0; i < n; i++) a[i + 1] = nums[i];
    int[][] dp = new int[n + 2][n + 2];
    for (int len = 1; len <= n; len++)
        for (int l = 1; l + len - 1 <= n; l++) {
            int r = l + len - 1;
            for (int k = l; k <= r; k++)          // k is the LAST balloon burst
                dp[l][r] = Math.max(dp[l][r],
                    dp[l][k - 1] + a[l - 1] * a[k] * a[r + 1] + dp[k + 1][r]);
        }
    return dp[1][n];
}`,
 python: `def max_coins(nums):
    a = [1] + nums + [1]
    n = len(nums)
    dp = [[0] * (n + 2) for _ in range(n + 2)]
    for length in range(1, n + 1):
        for l in range(1, n - length + 2):
            r = l + length - 1
            for k in range(l, r + 1):             # k is the LAST balloon burst
                dp[l][r] = max(dp[l][r],
                               dp[l][k - 1] + a[l - 1] * a[k] * a[r + 1] + dp[k + 1][r])
    return dp[1][n]`,
}),
A({
 slug: "bitmask-dp", title: "Bitmask DP", category: "Dynamic Programming", level: "Advanced", visualizer: "dp",
 summary: "Encode a subset of up to ~20 items as an integer and DP over subsets.",
 cx: ["O(2ⁿ·n)", "O(2ⁿ·n)", "O(2ⁿ·n²)", "O(2ⁿ)"],
 overview: "When n is small (<= 20), a subset of items can be stored as a bitmask integer. dp[mask] (or dp[mask][last]) stores the best result for exactly that subset. Transitions add one element not yet in the mask. It solves assignment, travelling-salesman-style and partition-into-groups problems.",
 why: "Some problems have no polynomial structure but small n; bitmask DP reduces n! or 2^n·n! brute force to 2^n·n.",
 realWorld: "Small-scale routing (couriers), staff-to-task assignment, and feasibility planning with few items.",
 intuition: "Remember WHICH items were used, not the order. Two different orders that use the same set lead to the same future, so they share a state.",
 invariant: "dp[mask] is optimal over all orderings/assignments that use exactly the items in mask.",
 brute: ["Try all permutations / assignments.", "O(n!)"],
 opt: ["Iterate masks ascending; for each unused bit, transition to mask | bit.", "O(2ⁿ·n) typically", "States depend only on the set used, collapsing n! orders into 2ⁿ sets."],
 patterns: ["Assignment problems (workers vs tasks)", "TSP / visit all nodes", "Partition into k groups", "Subset enumeration (submask iteration)"],
 variants: [
  V("Assignment (task i to worker)", "Process workers by popcount(mask); try each unused task.", "Min cost assignment.", "O(2ⁿ·n)", [P("Minimum Number of Work Sessions to Finish the Tasks", "Medium", "Pack tasks into sessions."), P("Find Minimum Time to Finish All Jobs", "Hard", "Assign jobs to workers.", "find-minimum-time-to-finish-all-jobs"), P("Campus Bikes II", "Medium", "Match workers and bikes by mask.", "campus-bikes-ii")]),
  V("Travelling-salesman style (mask, last)", "dp[mask][last] = best cost visiting mask ending at last.", "Visit all nodes once.", "O(2ⁿ·n²)", [P("Shortest Path Visiting All Nodes", "Hard", "BFS over (node, mask)."), P("Find the Shortest Superstring", "Hard", "TSP over word overlaps.")]),
  V("Partition into groups", "Choose a subset as the next group and recurse on the remainder (submask enumeration).", "Equal sum / compatibility groups.", "O(3ⁿ)", [P("Partition to K Equal Sum Subsets", "Medium", "Bitmask over used elements."), P("Fair Distribution of Cookies", "Medium", "Assign cookies to k children.")]),
  V("Subset feasibility / counting", "dp[mask] boolean or count based on removing one element.", "Can/how many ways.", "O(2ⁿ·n)", [P("Can I Win", "Medium", "State is the set of numbers already chosen."), P("Number of Squareful Arrays", "Hard", "Permutations with adjacency constraints.")]),
  V("Profile / broken-profile DP (grid + mask)", "Use a mask to store the last row/column pattern while sweeping a grid.", "Tiling and placement on narrow grids.", "O(R·C·2^C)", [P("Maximum Students Taking Exam", "Hard", "Row masks with adjacency constraints."), P("Number of Ways to Wear Different Hats to Each Other", "Hard", "Mask over people, iterate hats.")]),
  V("Submask / superset iteration", "Enumerate submasks of a mask with sub = (sub - 1) & mask.", "Total O(3ⁿ) subset-pair transitions.", "O(3ⁿ)", [P("Smallest Sufficient Team", "Hard", "Mask of covered skills."), P("Maximum Product of Word Lengths", "Medium", "Letter masks and AND checks.")]),
 ],
 mistakes: ["n too large for 2ⁿ states.", "Using int for masks beyond 31 bits (use long).", "Forgetting to iterate masks in a valid order."],
 revision: ["mask = set of used items.", "popcount(mask) can define the step.", "TSP: dp[mask][last].", "Submask loop: sub = (sub - 1) & mask."],
 java: `int shortestHamiltonian(int[][] dist) {            // visit all nodes, start anywhere
    int n = dist.length, FULL = 1 << n, INF = 1_000_000_000;
    int[][] dp = new int[FULL][n];
    for (int[] row : dp) Arrays.fill(row, INF);
    for (int i = 0; i < n; i++) dp[1 << i][i] = 0;
    for (int mask = 1; mask < FULL; mask++)
        for (int last = 0; last < n; last++) {
            if ((mask & (1 << last)) == 0 || dp[mask][last] == INF) continue;
            for (int nxt = 0; nxt < n; nxt++) {
                if ((mask & (1 << nxt)) != 0) continue;
                int nm = mask | (1 << nxt);
                dp[nm][nxt] = Math.min(dp[nm][nxt], dp[mask][last] + dist[last][nxt]);
            }
        }
    int best = INF;
    for (int i = 0; i < n; i++) best = Math.min(best, dp[FULL - 1][i]);
    return best;
}`,
 python: `def shortest_hamiltonian(dist):
    n, FULL, INF = len(dist), 1 << len(dist), float("inf")
    dp = [[INF] * n for _ in range(FULL)]
    for i in range(n):
        dp[1 << i][i] = 0
    for mask in range(1, FULL):
        for last in range(n):
            if not mask & (1 << last) or dp[mask][last] == INF:
                continue
            for nxt in range(n):
                if mask & (1 << nxt):
                    continue
                nm = mask | (1 << nxt)
                dp[nm][nxt] = min(dp[nm][nxt], dp[mask][last] + dist[last][nxt])
    return min(dp[FULL - 1])`,
}),
A({
 slug: "digit-dp", title: "Digit DP", category: "Dynamic Programming", level: "Advanced", visualizer: "dp",
 summary: "Count numbers up to N with a digit property by building them digit by digit with a 'tight' flag.",
 cx: ["O(D·S·10)", "O(D·S·10)", "O(D·S·10)", "O(D·S)"],
 overview: "Digit DP counts integers in [0, N] satisfying a property that depends on digits (sum, no repeated digit, forbidden pattern). The state is (position, tight, started, extra state like remainder or mask). 'Tight' means the prefix equals N's prefix, restricting the next digit. Memoize only non-tight states.",
 why: "N can be up to 10^18, so enumeration is impossible; but the number of digits is only ~19, making the state space tiny.",
 realWorld: "Counting valid IDs/phone numbers under a limit, license-plate rules, and analytics over numeric ranges.",
 intuition: "Build the number from the most significant digit. While you are exactly on N's prefix you can't exceed N's next digit; once you go below, the rest is free and results can be cached.",
 invariant: "dp[pos][state] counts completions of the remaining digits when the prefix is already strictly smaller than N's prefix (free).",
 brute: ["Iterate every number up to N and test.", "O(N)"],
 opt: ["Recursive memoized DFS over positions with flags tight/started and a problem-specific state.", "O(digits · states · 10)", "Free (non-tight) suffix completions depend only on position and state, so they are shared."],
 patterns: ["Count numbers with digit constraints in [0, N]", "Range [L, R] = f(R) - f(L-1)", "Numbers without repeated digits / with specific digits", "Divisibility via remainder state"],
 variants: [
  V("Counting numbers with a digit-set restriction", "State: tight, started; allowed digits only.", "Numbers built from given digits.", "O(D·10)", [P("Numbers At Most N Given Digit Set", "Hard", "Count with allowed digits."), P("Count Numbers with Unique Digits", "Medium", "Permutation counting / digit DP.")]),
  V("Counting with a repeated-digit constraint (mask state)", "Track a bitmask of used digits.", "Numbers with all distinct digits or with at least one repeat.", "O(D·2^10·10)", [P("Numbers With Repeated Digits", "Hard", "Count unique then subtract."), P("Count Special Integers", "Hard", "Distinct-digit numbers up to N.")]),
  V("Counting occurrences of a digit", "Extra state: how many times the digit has appeared.", "Total count of digit d in [1, N].", "O(D·cnt)", [P("Number of Digit One", "Hard", "Count of the digit 1 in [1, n]."), P("Count Integers With Even Digit Sum", "Easy", "Warm-up for tracking digit-sum parity.")]),
  V("Divisibility / remainder state", "State includes (value mod K).", "Count numbers divisible by K or with digit sum constraints.", "O(D·K·10)", [P("Number of Beautiful Integers in the Range", "Hard", "State: remainder mod k and balance of even/odd digits."), P("Count of Integers", "Hard", "State: digit sum between min and max.")]),
  V("Range counting f(R) − f(L−1)", "Answer for [L, R] by subtracting two prefix counts.", "Any range query.", "O(D·states)", [P("Rotated Digits", "Medium", "Count numbers whose rotation is valid and different."), P("Non-negative Integers without Consecutive Ones", "Hard", "Fibonacci-like digit DP on binary.")]),
  V("Binary digit DP", "Base-2 digits; 'tight' against the binary representation of N.", "Counting bit-pattern numbers.", "O(log N · states)", [P("Non-negative Integers without Consecutive Ones", "Hard", "Binary digit DP."), P("Count Stepping Numbers in Range", "Hard", "State: previous digit; range via f(R) - f(L-1).")]),
 ],
 mistakes: ["Memoizing tight states (they depend on N).", "Not handling leading zeros with a 'started' flag.", "Forgetting to subtract f(L-1) for a range."],
 revision: ["State: (pos, tight, started, extra).", "Memoize only when not tight.", "Range = f(R) - f(L-1).", "Leading zeros need 'started'."],
 java: `// Count integers in [0, N] with all distinct digits.
int countDistinct(int N) {
    char[] d = Integer.toString(N).toCharArray();
    Integer[][] memo = new Integer[d.length][1 << 10];
    return go(0, 0, true, false, d, memo);
}
int go(int pos, int mask, boolean tight, boolean started, char[] d, Integer[][] memo) {
    if (pos == d.length) return 1;
    if (!tight && started && memo[pos][mask] != null) return memo[pos][mask];
    int limit = tight ? d[pos] - '0' : 9, total = 0;
    for (int x = 0; x <= limit; x++) {
        if (started && (mask & (1 << x)) != 0) continue;
        boolean nowStarted = started || x != 0;
        int nm = nowStarted ? (mask | (1 << x)) : mask;
        total += go(pos + 1, nm, tight && x == limit, nowStarted, d, memo);
    }
    if (!tight && started) memo[pos][mask] = total;
    return total;
}`,
 python: `from functools import lru_cache

def count_distinct(N):                       # integers in [0, N] with distinct digits
    d = list(map(int, str(N)))
    @lru_cache(None)
    def go(pos, mask, tight, started):
        if pos == len(d):
            return 1
        limit = d[pos] if tight else 9
        total = 0
        for x in range(limit + 1):
            if started and mask >> x & 1:
                continue
            now = started or x != 0
            total += go(pos + 1, mask | (1 << x) if now else mask,
                        tight and x == limit, now)
        return total
    return go(0, 0, True, False)`,
}),
];
