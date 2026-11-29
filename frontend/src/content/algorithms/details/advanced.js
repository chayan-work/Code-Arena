import { A, V, P } from "./helpers";

export const advanced = [
A({
 slug: "union-find", title: "Union-Find (Disjoint Set Union)", category: "Advanced", level: "Advanced", visualizer: "union-find",
 summary: "Track connected components with near-constant-time find and union.",
 cx: ["O(α(n))", "O(α(n))", "O(α(n))", "O(n)"],
 overview: "Union-Find maintains a partition of elements into disjoint sets. find(x) returns the set's representative; union(a, b) merges two sets. Path compression flattens trees during find, and union by rank/size keeps trees shallow, giving near-constant amortized time (inverse Ackermann).",
 why: "BFS/DFS can answer connectivity for a static graph, but when edges arrive over time, re-running a traversal is wasteful. DSU answers 'are these connected?' instantly.",
 realWorld: "Network connectivity, image segmentation, Kruskal's MST, and grouping accounts that share an identifier.",
 intuition: "Every group has a leader. To check whether two people are in the same group compare leaders; to merge groups make one leader report to the other.",
 invariant: "Following parent pointers from any node reaches its set's unique root; the root is its own parent.",
 brute: ["Re-run BFS/DFS after every new edge, or relabel components on every union.", "O(V + E) or O(n) per operation"],
 opt: ["parent[] with path compression and union by size/rank.", "O(α(n)) amortized per operation", "Compression flattens long chains and union by size prevents tall trees."],
 patterns: ["Dynamic connectivity", "Detect a cycle in an undirected graph", "Group items by equivalence (accounts, equations)", "Kruskal's MST / offline queries"],
 variants: [
  V("Basic connectivity / component count", "Union endpoints; decrement the component count when roots differ.", "Number of components.", "O(α)", [P("Number of Provinces", "Medium", "Count components."), P("Number of Connected Components in an Undirected Graph", "Medium", "Edges as unions.", "number-of-connected-components-in-an-undirected-graph"), P("Number of Islands II", "Hard", "Online union as land is added.", "number-of-islands-ii")]),
  V("Cycle detection (redundant edge)", "If both endpoints already share a root, the edge closes a cycle.", "Find the edge that makes a tree into a cycle.", "O(α)", [P("Redundant Connection", "Medium", "First edge closing a cycle."), P("Graph Valid Tree", "Medium", "Exactly n-1 unions and no cycle.", "graph-valid-tree")]),
  V("Grouping by equivalence (merge accounts / strings)", "Union items that share a key, then group by root.", "Merge records by shared identifiers.", "O(n α)", [P("Accounts Merge", "Medium", "Union emails by account."), P("Satisfiability of Equality Equations", "Medium", "Union '==' then check '!='."), P("Most Stones Removed with Same Row or Column", "Medium", "Union rows and columns.")]),
  V("Weighted DSU (ratios / offsets)", "Store each node's offset relative to its root and update on find.", "Equations with ratios or distances.", "O(α)", [P("Evaluate Division", "Medium", "Weighted union-find on ratios."), P("Couples Holding Hands", "Hard", "Count cycles (components) of couple swaps.")]),
  V("DSU by size / largest component", "Track component sizes at the root.", "Largest group queries.", "O(α)", [P("Largest Component Size by Common Factor", "Hard", "Union numbers by prime factors."), P("Longest Consecutive Sequence", "Medium", "Union adjacent values (or use a hash set).")]),
  V("Offline / reverse-time unions", "Process queries in reverse to turn deletions into unions.", "Hit bricks, removal queries.", "O((n + q) α)", [P("Bricks Falling When Hit", "Hard", "Reverse the hits and union.", "bricks-falling-when-hit"), P("Checking Existence of Edge Length Limited Paths", "Hard", "Sort edges and queries together.")]),
  V("DSU with extra constraints (Kruskal & beyond)", "Combine DSU with sorting to build an MST or classify edges.", "MST and bottleneck paths.", "O(E log E)", [P("Min Cost to Connect All Points", "Medium", "Kruskal with DSU."), P("Swim in Rising Water", "Hard", "Union cells as water rises.")]),
 ],
 mistakes: ["Skipping path compression (degenerates to O(n)).", "Union without finding roots first.", "Forgetting to decrement the component count only on successful unions."],
 revision: ["find with path compression.", "union by size/rank.", "Same root => already connected (cycle if adding an edge).", "Kruskal = sort + DSU."],
 java: `class DSU {
    int[] parent, size; int components;
    DSU(int n) {
        parent = new int[n]; size = new int[n]; components = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
        return parent[x];
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;                       // already connected
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra; size[ra] += size[rb]; components--;
        return true;
    }
}`,
 python: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path compression
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                                  # already connected
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True`,
}),
A({
 slug: "fenwick-tree", title: "Fenwick Tree (Binary Indexed Tree)", category: "Advanced", level: "Advanced",
 summary: "Prefix sums with point updates in O(log n) using a compact array and lowbit jumps.",
 cx: ["O(log n)", "O(log n)", "O(log n)", "O(n)"],
 overview: "A Fenwick tree stores partial sums in an array where index i is responsible for a block whose length is the lowest set bit of i. Prefix queries walk down by subtracting lowbit; updates walk up by adding lowbit. It supports point update + prefix/range sum, and with tricks, range update + point query.",
 why: "It is half the code of a segment tree and has a tiny constant, making it the default for counting, inversion, and order-statistic problems.",
 realWorld: "Live leaderboards (rank queries), cumulative frequency tables, and online counting of events.",
 intuition: "Each slot summarizes a power-of-two sized block ending at it. A prefix is the sum of O(log n) disjoint blocks.",
 invariant: "tree[i] = sum of a[i - lowbit(i) + 1 .. i].",
 brute: ["Recompute the prefix sum on every query (O(n)) or rebuild prefix array on every update (O(n)).", "O(n) per operation"],
 opt: ["update: i += i & -i; query: i -= i & -i.", "O(log n)", "Each index belongs to O(log n) blocks and each prefix decomposes into O(log n) blocks."],
 patterns: ["Prefix sums with updates", "Count smaller/greater elements to the right", "Inversion counting", "Range update + point query (difference BIT)"],
 variants: [
  V("Point update, prefix/range query", "tree update at i, query(r) - query(l-1).", "Dynamic range sum.", "O(log n)", [P("Range Sum Query - Mutable", "Medium", "The base BIT."), P("Range Sum Query 2D - Mutable", "Hard", "2D BIT.")]),
  V("Counting with coordinate compression", "BIT over ranks; add 1 at a value, query prefix counts.", "Smaller/larger counts, inversions.", "O(n log n)", [P("Count of Smaller Numbers After Self", "Hard", "Process right to left."), P("Reverse Pairs", "Hard", "Count with halved comparison."), P("Count of Range Sum", "Hard", "BIT over prefix sums.")]),
  V("Inversions / permutation statistics", "Count elements greater than the current one seen so far.", "Inversions, ordered statistics.", "O(n log n)", [P("Global and Local Inversions", "Medium", "Reason about inversions (contrast with O(n) trick)."), P("Create Sorted Array through Instructions", "Hard", "Cost = min(smaller, larger) via BIT.")]),
  V("Range update, point query (difference array)", "Store differences; update(l, +v) and update(r+1, -v); point value = prefix sum.", "Many range adds.", "O(log n)", [P("Corporate Flight Bookings", "Medium", "Range adds then read (BIT or difference array)."), P("Range Addition", "Medium", "Difference-array version of the same idea.", "range-addition")]),
  V("Find k-th element / binary lifting on BIT", "Descend over powers of two to find the smallest index with prefix >= k.", "Order statistics.", "O(log n)", [P("Find Median from Data Stream", "Hard", "BIT-based order statistics alternative to two heaps."), P("Longest Increasing Subsequence II", "Hard", "BIT/segment tree maximum over values.")]),
  V("Max / min BIT (monotone updates only)", "Replace + with max for prefix-max when values only increase.", "Prefix maximum with increasing updates.", "O(log n)", [P("Number of Longest Increasing Subsequence", "Medium", "BIT of (length, count) over values."), P("Russian Doll Envelopes", "Hard", "BIT prefix max over compressed heights.")]),
 ],
 mistakes: ["Using index 0 (BITs are 1-indexed).", "Forgetting coordinate compression for large values.", "Using the same tree for range updates without the difference trick."],
 revision: ["1-indexed.", "lowbit = i & -i.", "update: i += lowbit; query: i -= lowbit.", "Compress coordinates first."],
 java: `class Fenwick {
    private final long[] tree;
    Fenwick(int n) { tree = new long[n + 1]; }            // 1-indexed
    void add(int i, long delta) {
        for (; i < tree.length; i += i & -i) tree[i] += delta;
    }
    long prefix(int i) {
        long s = 0;
        for (; i > 0; i -= i & -i) s += tree[i];
        return s;
    }
    long range(int l, int r) { return prefix(r) - prefix(l - 1); }
}`,
 python: `class Fenwick:
    def __init__(self, n):
        self.tree = [0] * (n + 1)                          # 1-indexed

    def add(self, i, delta):
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def prefix(self, i):
        s = 0
        while i > 0:
            s += self.tree[i]
            i -= i & -i
        return s

    def range(self, l, r):
        return self.prefix(r) - self.prefix(l - 1)`,
}),
A({
 slug: "sparse-table", title: "Sparse Table", category: "Advanced Graph Algorithms", level: "Advanced",
 summary: "Precompute answers for ranges of length 2^k so idempotent range queries (min/max/gcd) take O(1).",
 cx: ["O(1)", "O(1)", "O(1)", "O(n log n)"],
 overview: "A sparse table stores st[k][i] = answer for the range starting at i of length 2^k. It is built in O(n log n) by combining two half-length ranges. For idempotent operations (min, max, gcd) a query overlaps two power-of-two ranges that cover [l, r], giving O(1) time. It is also the standard way to answer LCA through an Euler tour.",
 why: "Segment trees answer range-min in O(log n); when the array is static and you have many queries, a sparse table answers in O(1).",
 realWorld: "Static range-min queries in analytics engines, LCA preprocessing, and suffix-array LCP queries.",
 intuition: "Any range is covered by two (possibly overlapping) blocks of the same power-of-two length. For min/max the overlap doesn't matter.",
 invariant: "st[k][i] = op(st[k-1][i], st[k-1][i + 2^(k-1)]).",
 brute: ["Scan the range for every query.", "O(n) per query"],
 opt: ["Precompute log table and st; query with k = floor(log2(len)) and combine st[k][l] with st[k][r - 2^k + 1].", "O(n log n) build, O(1) query", "Idempotence means overlapping coverage does not change the result."],
 patterns: ["Static range minimum/maximum/gcd queries", "LCA via Euler tour + RMQ", "Binary lifting tables (same idea with parents)", "Longest common prefix queries"],
 variants: [
  V("Range minimum / maximum query (RMQ)", "Build min (or max) table; two overlapping blocks per query.", "Many queries on a static array.", "O(1) query", [P("Sliding Window Maximum", "Hard", "Static-array RMQ: sparse table is an alternative to the deque."), P("Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit", "Medium", "Window max and min via two RMQ tables.", "longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit")]),
  V("GCD / bitwise AND/OR tables", "Replace min with any idempotent operation.", "Range gcd, AND, OR queries.", "O(1) query", [P("Number of Subarrays With GCD Equal to K", "Hard", "Range gcd structure.", "number-of-subarrays-with-gcd-equal-to-k"), P("Bitwise ORs of Subarrays", "Medium", "Idempotent OR structure.")]),
  V("LCA with Euler tour + RMQ", "Store depths along the Euler tour; LCA = min-depth node between first occurrences.", "O(1) LCA queries on a static tree.", "O(n log n) build", [P("Lowest Common Ancestor of a Binary Tree", "Medium", "Understand LCA first, then precompute."), P("Find Distance in a Binary Tree", "Medium", "d(u) + d(v) - 2·d(lca) with O(1) LCA.", "find-distance-in-a-binary-tree"), P("Company Queries II (CSES)", "Medium", "Many LCA queries on a static tree.", "https://cses.fi/problemset/task/1688")]),
  V("Binary lifting tables (sparse table over parents)", "up[k][v] = 2^k-th ancestor, built from up[k-1].", "Ancestor and jump queries.", "O(log n) query", [P("Kth Ancestor of a Tree Node", "Hard", "The canonical binary lifting."), P("Company Queries I (CSES)", "Medium", "k-th boss of an employee via jump pointers.", "https://cses.fi/problemset/task/1687")]),
  V("Sparse table + binary search", "Binary search on the answer using O(1) range queries.", "Largest window satisfying a range condition.", "O(n log n)", [P("Maximum Number of Robots Within Budget", "Hard", "Window max cost with RMQ; binary search the window size.", "maximum-number-of-robots-within-budget")]),
 ],
 mistakes: ["Using a sparse table for non-idempotent operations such as sum (needs O(log n) disjoint blocks).", "Off-by-one in the log table.", "Building for dynamic arrays (updates are expensive)."],
 revision: ["Idempotent ops only for O(1) queries.", "k = floor(log2(r - l + 1)).", "st[k][i] = op(st[k-1][i], st[k-1][i + 2^(k-1)]).", "Static data only."],
 java: `class SparseTable {
    private final int[][] st; private final int[] log;
    SparseTable(int[] a) {
        int n = a.length, K = 32 - Integer.numberOfLeadingZeros(n);
        st = new int[K][n]; log = new int[n + 1];
        for (int i = 2; i <= n; i++) log[i] = log[i / 2] + 1;
        System.arraycopy(a, 0, st[0], 0, n);
        for (int k = 1; k < K; k++)
            for (int i = 0; i + (1 << k) <= n; i++)
                st[k][i] = Math.min(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]);
    }
    int min(int l, int r) {                               // inclusive
        int k = log[r - l + 1];
        return Math.min(st[k][l], st[k][r - (1 << k) + 1]);
    }
}`,
 python: `class SparseTable:
    def __init__(self, a):
        n = len(a)
        self.log = [0] * (n + 1)
        for i in range(2, n + 1):
            self.log[i] = self.log[i // 2] + 1
        self.st = [a[:]]
        k = 1
        while (1 << k) <= n:
            prev = self.st[-1]
            self.st.append([min(prev[i], prev[i + (1 << (k - 1))])
                            for i in range(n - (1 << k) + 1)])
            k += 1

    def min(self, l, r):                                  # inclusive
        k = self.log[r - l + 1]
        return min(self.st[k][l], self.st[k][r - (1 << k) + 1])`,
}),
A({
 slug: "heavy-light-decomposition", title: "Heavy-Light Decomposition", category: "Advanced", level: "Expert", visualizer: "tree",
 summary: "Split a tree into heavy chains so any path query becomes O(log n) range queries on a segment tree.",
 cx: ["O(log² n)", "O(log² n)", "O(log² n)", "O(n)"],
 overview: "HLD labels, for every node, its heavy child (the child with the largest subtree). Chains of heavy edges are laid out contiguously in an array, so every root-to-node path crosses at most O(log n) light edges and therefore O(log n) chains. A segment tree or BIT over the array answers path aggregates and updates in O(log² n).",
 why: "Path queries on trees (sum, max, update along u-v) are otherwise O(n). HLD reduces them to a handful of range queries.",
 realWorld: "Hierarchical systems with live updates (org budgets, network hop metrics) and competitive-programming tree problems.",
 intuition: "Highways and side streets: every node keeps one 'highway' to its heaviest child. Any trip uses only a few highways joined by side streets, so you only need range queries on highways.",
 invariant: "Nodes on the same heavy chain have consecutive positions; head[v] is the top of v's chain.",
 brute: ["Walk the path node by node.", "O(n) per query"],
 opt: ["Compute subtree sizes and heavy children; assign positions with chains contiguous; to query u-v, repeatedly jump the deeper chain head upward with a range query, then finish inside one chain.", "O(log² n) per query", "Each upward jump crosses a light edge, and a light edge at least halves the subtree size, so there are O(log n) jumps."],
 patterns: ["Path sum / max with point updates", "Subtree queries via Euler positions", "Edge-weighted paths (store on child node)", "LCA via chain heads"],
 variants: [
  V("Path query with node values", "Jump chain heads; range-query each chain segment and combine.", "Sum/max along a path with point updates.", "O(log² n)", [P("Path Queries II (CSES)", "Hard", "Max on a path with point updates; the textbook HLD.", "https://cses.fi/problemset/task/2134"), P("Query on a Tree (SPOJ QTREE)", "Hard", "Edge-weight changes and path max.", "https://www.spoj.com/problems/QTREE/")]),
  V("Edge-weighted paths", "Store each edge's weight on its child node and exclude the LCA in the final segment.", "Edge-based path queries.", "O(log² n)", [P("Query on a Tree (SPOJ QTREE)", "Hard", "Edge weights stored on the child node.", "https://www.spoj.com/problems/QTREE/"), P("Minimum Edge Weight Equilibrium Queries in a Tree", "Hard", "Path edge counts per weight via LCA / chain decomposition.", "minimum-edge-weight-equilibrium-queries-in-a-tree")]),
  V("Subtree queries (Euler tour positions)", "A subtree occupies a contiguous interval in HLD order, so subtree sum/update is one range operation.", "Subtree sum/update.", "O(log n)", [P("Subtree Queries (CSES)", "Medium", "Subtree sum with point updates.", "https://cses.fi/problemset/task/1137"), P("Path Queries (CSES)", "Medium", "Root-to-node sums with updates.", "https://cses.fi/problemset/task/1138")]),
  V("LCA via chain heads", "Climb the deeper chain head until both are on the same chain; the shallower node is the LCA.", "O(log n) LCA without binary lifting memory.", "O(log n)", [P("Company Queries II (CSES)", "Medium", "LCA queries on a tree.", "https://cses.fi/problemset/task/1688"), P("Lowest Common Ancestor of a Binary Tree", "Medium", "Compare with the recursive version.")]),
  V("HLD + lazy segment tree (range update on path)", "Range-add on each chain segment with a lazy segment tree.", "Add a value along a path, query max/sum.", "O(log² n)", [P("Water Tree (Codeforces 343D)", "Hard", "Subtree fill and path empty operations.", "https://codeforces.com/problemset/problem/343/D"), P("My Calendar III", "Hard", "Practice the lazy segment tree you will place on top.", "my-calendar-iii")]),
 ],
 mistakes: ["Using subtree depth instead of subtree size for the heavy child.", "Recursion depth issues on 10^5-node chains (iterate).", "Mixing node-value and edge-value conventions."],
 revision: ["Heavy child = largest subtree.", "Chains contiguous in the position array.", "Jump the deeper chain head each step.", "Edge weights live on the child node."],
 java: `// Outline: 1) dfs1 computes size[] and heavy[]; 2) dfs2 assigns head[] and pos[].
int pathQuery(int u, int v) {
    int res = 0;
    while (head[u] != head[v]) {
        if (depth[head[u]] < depth[head[v]]) { int t = u; u = v; v = t; }
        res += seg.query(pos[head[u]], pos[u]);          // whole chain segment
        u = parent[head[u]];                             // jump over a light edge
    }
    if (depth[u] > depth[v]) { int t = u; u = v; v = t; }
    res += seg.query(pos[u], pos[v]);                    // same chain
    return res;
}`,
 python: `# Outline: 1) dfs1 computes size[] and heavy[]; 2) dfs2 assigns head[] and pos[].
def path_query(u, v):
    res = 0
    while head[u] != head[v]:
        if depth[head[u]] < depth[head[v]]:
            u, v = v, u
        res += seg.query(pos[head[u]], pos[u])           # whole chain segment
        u = parent[head[u]]                              # jump over a light edge
    if depth[u] > depth[v]:
        u, v = v, u
    return res + seg.query(pos[u], pos[v])               # same chain`,
}),
A({
 slug: "bit-tricks", title: "Bit Manipulation", category: "Bit Manipulation", level: "Core",
 summary: "Use binary representation for O(1) tests, compact sets, and XOR cancellation tricks.",
 cx: ["O(1)", "O(n)", "O(n)", "O(1)"],
 overview: "Bit manipulation works directly on the binary form of integers. Key tools: AND (test/clear bits), OR (set bits), XOR (toggle; a ^ a = 0), shifts (multiply/divide by 2), x & (x-1) (clear the lowest set bit), x & -x (isolate the lowest set bit). Bitmasks represent small sets.",
 why: "Bit tricks give O(1) memory and branch-free solutions to counting, parity, uniqueness, and subset problems.",
 realWorld: "Permissions/flags, compression, hashing, graphics, and low-level protocol parsing.",
 intuition: "Integers are arrays of 32 booleans that the CPU can process at once. XOR cancels pairs; masks select subsets.",
 invariant: "Operations act on each bit independently (except shifts and carries).",
 brute: ["Loop over bits individually or use extra hash sets.", "O(bits) or O(n) space"],
 opt: ["Use identities: n & (n-1) removes the lowest set bit; XOR of all elements cancels duplicates; masks enumerate subsets.", "O(1) per operation", "The identities are exact properties of two's-complement arithmetic."],
 patterns: ["Single number via XOR", "Count set bits / power of two", "Subset enumeration with masks", "Bitwise AND of a range, swapping without temp"],
 variants: [
  V("XOR cancellation", "a ^ a = 0 and a ^ 0 = a, so duplicates vanish.", "Find the unique element.", "O(n) time, O(1) space", [P("Single Number", "Easy", "XOR everything."), P("Single Number II", "Medium", "Count bits modulo 3."), P("Single Number III", "Medium", "Split into two groups by a differing bit."), P("Missing Number", "Easy", "XOR index and value.")]),
  V("Counting and testing bits", "n & (n-1) clears the lowest set bit; popcount loops that many times.", "Hamming weight, power-of-two checks.", "O(set bits)", [P("Number of 1 Bits", "Easy", "Brian Kernighan."), P("Counting Bits", "Easy", "dp[i] = dp[i >> 1] + (i & 1)."), P("Power of Two", "Easy", "n > 0 and n & (n - 1) == 0.")]),
  V("Subset enumeration with masks", "Iterate mask from 0 to 2^n - 1; bit i says whether element i is chosen.", "Small-n power sets.", "O(2ⁿ)", [P("Subsets", "Medium", "Bitmask enumeration."), P("Maximum Product of Word Lengths", "Medium", "Letter masks and AND."), P("Maximum Score Words Formed by Letters", "Hard", "Subset mask + letter counts.")]),
  V("Bit-by-bit construction / reversal", "Process bits one at a time using shifts.", "Reverse bits, add without +.", "O(32)", [P("Reverse Bits", "Easy", "Shift and OR."), P("Sum of Two Integers", "Medium", "XOR for sum, AND<<1 for carry."), P("Add Binary", "Easy", "Manual carry propagation.")]),
  V("Bitwise operations on ranges", "Common prefix of binary representations survives AND.", "Range AND, maximum XOR.", "O(32)", [P("Bitwise AND of Numbers Range", "Medium", "Shift until l == r."), P("Maximum XOR of Two Numbers in an Array", "Medium", "Greedy over bits with a prefix set / trie.")]),
  V("Bitmask state compression", "Use a mask as a visited set or DP state.", "Visited-set encoding.", "O(2ⁿ)", [P("Shortest Path Visiting All Nodes", "Hard", "BFS over (node, mask)."), P("Gray Code", "Medium", "i ^ (i >> 1).")]),
 ],
 mistakes: ["Operator precedence ((x & 1) == 1 needs parentheses).", "Signed shifts (use >>> in Java for logical shift).", "Overflow when shifting 1 << 31 or beyond (use long)."],
 revision: ["x & (x-1) clears the lowest set bit.", "x & -x isolates the lowest set bit.", "a ^ a = 0; XOR is commutative.", "Use >>> for unsigned shifts."],
 java: `int singleNumber(int[] nums) {
    int x = 0;
    for (int n : nums) x ^= n;           // pairs cancel
    return x;
}
int hammingWeight(int n) {
    int c = 0;
    while (n != 0) { n &= n - 1; c++; }  // clear the lowest set bit
    return c;
}`,
 python: `def single_number(nums):
    x = 0
    for n in nums:
        x ^= n                           # pairs cancel
    return x

def hamming_weight(n):
    c = 0
    while n:
        n &= n - 1                       # clear the lowest set bit
        c += 1
    return c`,
}),
];
