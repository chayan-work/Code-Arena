import { A, V, P } from "./helpers";

export const trees = [
A({
 slug: "tree-dfs", title: "Tree DFS", category: "Trees", level: "Core", visualizer: "tree",
 summary: "Recurse into children and combine their answers; pre/in/post-order decide when you act.",
 cx: ["O(n)", "O(n)", "O(n)", "O(h)"],
 overview: "Depth-first search visits a node and fully explores one subtree before the next. The moment you process the node defines the order: pre-order (before children), in-order (between), post-order (after). Most tree problems become 'what does each child return, and how does the parent combine it?'.",
 why: "Trees are recursive structures; DFS mirrors their definition, making correctness arguments and code short.",
 realWorld: "File-system traversal, parsing expression trees, DOM traversal, and dependency resolution.",
 intuition: "Ask each child a question, trust its answer, and combine the answers at the parent. You only have to define the base case (null) and the combination.",
 invariant: "A call on node v returns the correct answer for the subtree rooted at v, assuming its children's calls do.",
 brute: ["Recompute subtree information repeatedly (e.g. height at every node separately).", "O(n²) for skewed trees"],
 opt: ["Return the needed information bottom-up in a single post-order pass, passing context top-down only when required.", "O(n) time, O(h) stack", "Every node is visited once and each computes its answer from children."],
 patterns: ["Height / diameter / balanced checks", "Path sums and root-to-leaf paths", "Serialize / compare / invert trees", "Validate properties with top-down bounds"],
 variants: [
  V("Pre-order (root first)", "Act on a node, then recurse. Natural for copying, serializing, and top-down context passing.", "Build, serialize, or push constraints downward.", "O(n)", [P("Binary Tree Preorder Traversal", "Easy", "Recursive and iterative stack versions."), P("Construct Binary Tree from Preorder and Inorder Traversal", "Medium", "Preorder gives roots."), P("Serialize and Deserialize Binary Tree", "Hard", "Preorder with null markers.")]),
  V("In-order (left, node, right)", "Visits a BST in sorted order; iterative form uses a stack of left spines.", "Ordered traversal, validate BST, k-th smallest.", "O(n)", [P("Binary Tree Inorder Traversal", "Easy", "Master the iterative stack."), P("Kth Smallest Element in a BST", "Medium", "Stop early after k visits."), P("Validate Binary Search Tree", "Medium", "In-order must be strictly increasing.")]),
  V("Post-order (children first)", "Combine child results at the parent: height, size, diameter, deletion.", "Bottom-up aggregation.", "O(n)", [P("Maximum Depth of Binary Tree", "Easy", "Simplest post-order return."), P("Diameter of Binary Tree", "Easy", "Return height, update diameter globally."), P("Binary Tree Maximum Path Sum", "Hard", "Return one-sided gain, update with both sides.")]),
  V("Top-down with accumulated state", "Pass sums, bounds, or paths down as parameters.", "Path sum, good nodes, range checks.", "O(n)", [P("Path Sum", "Easy", "Subtract as you descend."), P("Path Sum II", "Medium", "Backtracking path list."), P("Count Good Nodes in Binary Tree", "Medium", "Pass max-so-far down.")]),
  V("Iterative DFS with an explicit stack", "Replace recursion with a stack to avoid deep-stack overflow and to control order.", "Very deep or skewed trees; interviews asking for no recursion.", "O(n) time, O(h) space", [P("Binary Tree Postorder Traversal", "Easy", "Trickiest iterative order."), P("Flatten Binary Tree to Linked List", "Medium", "Morris-like / stack rewiring.")]),
  V("Tree transformation / comparison", "Recurse on two trees in lock-step or restructure a tree in place.", "Equality, symmetry, inversion, subtree.", "O(n)", [P("Invert Binary Tree", "Easy", "Swap children post-order."), P("Symmetric Tree", "Easy", "Mirror recursion on two nodes."), P("Subtree of Another Tree", "Easy", "Match at every node.")]),
 ],
 mistakes: ["Missing the null base case.", "Using a global variable and forgetting to reset it between test cases.", "Confusing the return value (what parent needs) with the global answer (what you record)."],
 revision: ["Base case first: null.", "Decide pre / in / post order explicitly.", "Return what the parent needs; record what the answer needs.", "BST in-order = sorted."],
 java: `int maxDepth(TreeNode root) {
    if (root == null) return 0;                    // base case
    int left = maxDepth(root.left);                // trust the child
    int right = maxDepth(root.right);
    return 1 + Math.max(left, right);              // combine at parent
}`,
 python: `def max_depth(root):
    if not root:                       # base case
        return 0
    left = max_depth(root.left)        # trust the child
    right = max_depth(root.right)
    return 1 + max(left, right)        # combine at parent`,
}),
A({
 slug: "tree-bfs", title: "Tree BFS (Level Order)", category: "Trees", level: "Core", visualizer: "tree",
 summary: "Process a tree level by level with a queue, snapshotting the queue size each round.",
 cx: ["O(n)", "O(n)", "O(n)", "O(w)"],
 overview: "Breadth-first search uses a queue so all nodes at depth d are processed before depth d+1. Taking the queue size at the start of each round tells you exactly how many nodes belong to the current level.",
 why: "Questions about levels, minimum depth, or per-level aggregates are naturally level-based, and BFS also finds the shortest path in an unweighted structure.",
 realWorld: "Printing an org chart by level, social-network 'degrees of separation', and finding the nearest resource in a map.",
 intuition: "Drop a stone in a pond: ripples reach all points at distance 1, then distance 2. The queue holds the current ripple.",
 invariant: "At the start of each loop the queue contains exactly the nodes of one level, in left-to-right order.",
 brute: ["DFS that stores depth for each node, then regroup by depth.", "O(n) time, O(n) extra grouping"],
 opt: ["Queue + level-size loop; push children as you pop.", "O(n) time, O(width) space", "Queue order ensures shallower nodes are always processed first."],
 patterns: ["Level order traversal", "Right-side view / zigzag", "Minimum depth / shortest path", "Connect next pointers per level"],
 variants: [
  V("Plain level order", "Loop levelSize times and collect values per level.", "Group nodes by depth.", "O(n)", [P("Binary Tree Level Order Traversal", "Medium", "The template.")]),
  V("Zigzag / bottom-up ordering", "Same BFS, but reverse alternate levels (or the final list).", "Alternating directions.", "O(n)", [P("Binary Tree Zigzag Level Order Traversal", "Medium", "Toggle a direction flag."), P("Binary Tree Level Order Traversal II", "Medium", "Reverse the result.")]),
  V("Side view / per-level aggregate", "Take the last (or first) node of each level, or aggregate per level.", "Right side view, level averages, largest per row.", "O(n)", [P("Binary Tree Right Side View", "Medium", "Last node per level."), P("Average of Levels in Binary Tree", "Easy", "Aggregate per level."), P("Find Largest Value in Each Tree Row", "Medium", "Max per level.")]),
  V("Minimum depth / nearest target (early exit)", "Stop at the first level containing a leaf or target.", "Shortest root-to-leaf or nearest match.", "O(n) worst", [P("Minimum Depth of Binary Tree", "Easy", "First leaf found."), P("Populating Next Right Pointers in Each Node", "Medium", "Link siblings level by level.")]),
  V("Vertical / column order", "BFS with (node, column) pairs, grouping by column then row.", "Vertical traversal, top view.", "O(n log n) with sorting", [P("Vertical Order Traversal of a Binary Tree", "Hard", "Sort by column, row, value."), P("Binary Tree Vertical Order Traversal", "Medium", "BFS with column map.", "binary-tree-vertical-order-traversal")]),
  V("Multi-source BFS", "Seed the queue with several sources so distance expands from all at once.", "Nearest source for every node/cell.", "O(V + E)", [P("Rotting Oranges", "Medium", "All rotten oranges start together."), P("01 Matrix", "Medium", "Nearest zero for each cell."), P("Maximum Width of Binary Tree", "Medium", "Level BFS with index numbering.")]),
 ],
 mistakes: ["Not capturing the level size before the loop (queue size changes inside).", "Using DFS recursion for 'shortest' questions.", "Adding null children to the queue."],
 revision: ["size = queue.size() before the inner loop.", "Enqueue non-null children only.", "Early exit on first match gives minimum depth.", "Multi-source BFS: enqueue all sources first."],
 java: `List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>();
    q.offer(root);
    while (!q.isEmpty()) {
        int size = q.size();                 // nodes in this level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode n = q.poll();
            level.add(n.val);
            if (n.left != null) q.offer(n.left);
            if (n.right != null) q.offer(n.right);
        }
        res.add(level);
    }
    return res;
}`,
 python: `from collections import deque

def level_order(root):
    res = []
    if not root:
        return res
    q = deque([root])
    while q:
        level = []
        for _ in range(len(q)):              # nodes in this level
            n = q.popleft()
            level.append(n.val)
            if n.left:  q.append(n.left)
            if n.right: q.append(n.right)
        res.append(level)
    return res`,
}),
A({
 slug: "lowest-common-ancestor", title: "Lowest Common Ancestor", category: "Trees", level: "Core", visualizer: "tree",
 summary: "The deepest node that has both targets in its subtree, found by one post-order pass or binary lifting.",
 cx: ["O(n)", "O(n)", "O(n)", "O(h)"],
 overview: "The LCA of nodes p and q is the lowest node having both as descendants (a node counts as its own descendant). In a general tree you recurse: if the two targets appear in different child subtrees the current node is the LCA. In a BST you use ordering to walk directly. For many queries, binary lifting or Euler tour + sparse table answers each in O(log n) or O(1).",
 why: "LCA underlies tree distances, path queries, and many graph problems on trees.",
 realWorld: "Finding the common manager in an org chart, shared ancestors in version-control history, and the nearest common folder in a file system.",
 intuition: "Walk up from both nodes; the first meeting place is the LCA. Recursively: ask each subtree whether it contains p or q — the node that gets a 'yes' from both sides is the answer.",
 invariant: "The call returns the LCA if both targets are in the subtree, else whichever single target (or null) it contains.",
 brute: ["Store each node's path from the root and compare the paths.", "O(n) time and space per query"],
 opt: ["Post-order: return the node if it equals p or q; if both children return non-null, current is the LCA; otherwise pass up the non-null result.", "O(n) per query; O(n log n) build and O(log n) per query with binary lifting", "The first node where the two searches converge is by definition the lowest shared ancestor."],
 patterns: ["Common ancestor in a binary tree or BST", "Distance between two nodes", "Many LCA queries on a static tree", "Path queries via LCA + prefix values"],
 variants: [
  V("LCA in a binary tree (recursive)", "Return the node when it matches p or q; combine left and right results.", "General binary tree.", "O(n)", [P("Lowest Common Ancestor of a Binary Tree", "Medium", "The canonical recursive LCA.")]),
  V("LCA in a BST", "Use ordering: if both values are smaller go left, if both larger go right, else the current node splits them.", "Binary search tree.", "O(h)", [P("Lowest Common Ancestor of a Binary Search Tree", "Medium", "Split point of the values.")]),
  V("LCA with parent pointers", "Treat the parent chains as two linked lists and find their intersection.", "Nodes with parent links.", "O(h)", [P("Lowest Common Ancestor of a Binary Tree III", "Medium", "Intersection of two lists.", "lowest-common-ancestor-of-a-binary-tree-iii")]),
  V("LCA when targets may be missing / many targets", "Verify existence of each target, or generalize to a set of nodes.", "Robust LCA.", "O(n)", [P("Lowest Common Ancestor of a Binary Tree II", "Medium", "Targets may be absent.", "lowest-common-ancestor-of-a-binary-tree-ii"), P("Lowest Common Ancestor of a Binary Tree IV", "Medium", "Multiple target nodes.", "lowest-common-ancestor-of-a-binary-tree-iv")]),
  V("Binary lifting (many queries)", "Precompute up[k][v] = 2^k-th ancestor; lift the deeper node, then lift both while ancestors differ.", "Thousands of queries on a static tree.", "O(n log n) build, O(log n) query", [P("Kth Ancestor of a Tree Node", "Hard", "Binary lifting table."), P("Closest Node to Path in Tree", "Hard", "LCA and path membership checks.", "closest-node-to-path-in-tree")]),
  V("Deepest-leaves ancestor / distance", "Combine depth with LCA to find the common ancestor of the deepest nodes or distance = d(u) + d(v) - 2·d(lca).", "Distance and 'deepest' questions.", "O(n)", [P("Lowest Common Ancestor of Deepest Leaves", "Medium", "Return (depth, lca) from each subtree."), P("Find Distance in a Binary Tree", "Medium", "Distance through the LCA.", "find-distance-in-a-binary-tree")]),
 ],
 mistakes: ["Assuming p and q always exist.", "Using BST shortcuts on a non-BST.", "Not treating a node as its own ancestor."],
 revision: ["Both children non-null => current is LCA.", "BST: split point between p and q.", "Distance = depth(u) + depth(v) - 2·depth(lca).", "Many queries => binary lifting."],
 java: `TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) return root;
    TreeNode left = lca(root.left, p, q);
    TreeNode right = lca(root.right, p, q);
    if (left != null && right != null) return root;   // split here
    return left != null ? left : right;
}`,
 python: `def lca(root, p, q):
    if not root or root is p or root is q:
        return root
    left = lca(root.left, p, q)
    right = lca(root.right, p, q)
    if left and right:                  # split here
        return root
    return left or right`,
}),
A({
 slug: "tree-dp", title: "Tree DP", category: "Trees", level: "Advanced", visualizer: "tree",
 summary: "Compute DP states bottom-up on a tree, usually with 'take / skip' or 'through / not through' states per node.",
 cx: ["O(n)", "O(n)", "O(n)", "O(h)"],
 overview: "Tree DP defines a state for each node's subtree and computes it from its children. Typical states: (node chosen vs not chosen), (best path ending here vs passing through), or counts per depth/budget. Because every subtree is independent, results combine cleanly in post-order.",
 why: "Many optimization problems on trees (independent sets, covers, longest paths) have optimal substructure along parent–child edges.",
 realWorld: "Placing cameras/guards on a network tree, maximizing value under an org-chart constraint, and network latency analysis.",
 intuition: "Each node asks its children, 'what is your best score if I take you, and what if I don't?' and then decides its own two numbers from those answers.",
 invariant: "dp[v][state] is optimal for the subtree of v given that v is in 'state'.",
 brute: ["Enumerate every subset of nodes and test validity.", "O(2^n)"],
 opt: ["Post-order DFS computing a small tuple per node from its children's tuples.", "O(n) time, O(h) space", "Children subtrees do not interact except through the parent's state, so combining tuples is sufficient."],
 patterns: ["House robber on a tree", "Diameter / longest path", "Cameras / dominating set on a tree", "Rerooting: answer for every node as root"],
 variants: [
  V("Take / skip (independent set)", "Return (best with node, best without node); skipping node lets children be free.", "Pick nodes with no two adjacent.", "O(n)", [P("House Robber III", "Medium", "Two-value return per node.")]),
  V("Through / ending-here (paths)", "Return the best one-sided path while updating a global best for paths passing through the node.", "Diameter, max path sum, longest same-value path.", "O(n)", [P("Diameter of Binary Tree", "Easy", "Height return + global diameter."), P("Binary Tree Maximum Path Sum", "Hard", "Clamp negative branches to zero."), P("Longest Univalue Path", "Medium", "Extend only matching children.")]),
  V("Three-state DP (cover / covered / needs)", "Each node is in one of several states depending on whether it, or a neighbor, is monitored.", "Cameras, dominating-set style problems.", "O(n)", [P("Binary Tree Cameras", "Hard", "Greedy-state tree DP.")]),
  V("Subtree aggregates (size, sum, count)", "Compute sums or counts per subtree and use them to answer a global question.", "Most frequent subtree sum, tilt, count of valid subtrees.", "O(n)", [P("Most Frequent Subtree Sum", "Medium", "Post-order sum with a counter."), P("Binary Tree Tilt", "Easy", "Sum and tilt together."), P("Count Nodes Equal to Average of Subtree", "Medium", "Return (sum, count).")]),
  V("Rerooting (all-roots answers)", "Compute downward answers once, then push parent contributions down to get the answer for every node as root.", "Sum of distances to all nodes.", "O(n)", [P("Sum of Distances in Tree", "Hard", "Classic rerooting."), P("Minimum Height Trees", "Medium", "Centers of the tree (leaf peeling).")]),
  V("Knapsack on a tree (budget per subtree)", "dp[v][j] = best using j nodes/budget inside v's subtree, merged child by child like a knapsack.", "Select at most j nodes with constraints.", "O(n·k)", [P("Collect Coins in a Tree", "Hard", "Prune leaves, count remaining edges.", "collect-coins-in-a-tree"), P("Maximum Score After Applying Operations on a Tree", "Medium", "Keep/skip with subtree sums.", "maximum-score-after-applying-operations-on-a-tree")]),
 ],
 mistakes: ["Returning only the global answer and not the state the parent needs.", "Not clamping negative contributions.", "Recursion depth overflow on skewed trees."],
 revision: ["Define the per-node state tuple first.", "Return for the parent, record for the answer.", "Combine children independently.", "Rerooting: down pass + up pass."],
 java: `int[] rob(TreeNode node) {              // {skip, take}
    if (node == null) return new int[]{0, 0};
    int[] l = rob(node.left), r = rob(node.right);
    int take = node.val + l[0] + r[0];
    int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);
    return new int[]{skip, take};
}
int houseRobberIII(TreeNode root) {
    int[] res = rob(root);
    return Math.max(res[0], res[1]);
}`,
 python: `def rob_tree(root):
    def dfs(node):                       # returns (skip, take)
        if not node:
            return 0, 0
        ls, lt = dfs(node.left)
        rs, rt = dfs(node.right)
        take = node.val + ls + rs
        skip = max(ls, lt) + max(rs, rt)
        return skip, take
    return max(dfs(root))`,
}),
A({
 slug: "segment-tree", title: "Segment Tree", category: "Trees", level: "Advanced",
 summary: "A tree over array ranges answering range queries and point/range updates in O(log n).",
 cx: ["O(log n)", "O(log n)", "O(log n)", "O(n)"],
 overview: "A segment tree stores an aggregate (sum, min, max, gcd, count) for every node's range. Querying combines O(log n) nodes that exactly cover the requested range; updating a position rewrites the O(log n) ancestors. With lazy propagation, whole-range updates are also O(log n).",
 why: "Prefix sums answer range sums only for static arrays; once updates arrive, you need a structure that supports both.",
 realWorld: "Time-series dashboards with live updates, game engines' range queries, and range minimum queries in databases.",
 intuition: "Split the array in halves recursively. A query asks only the few big blocks that fit inside it, instead of every single element.",
 invariant: "Node = combine(left child, right child) for its range; lazy tags record pending range updates for the whole subtree.",
 brute: ["Loop over the range for each query; update the array directly.", "O(n) query, O(1) update"],
 opt: ["Build in O(n); query/update by descending, visiting at most four nodes per level.", "O(log n) per operation", "Any range decomposes into O(log n) canonical segments."],
 patterns: ["Range sum/min/max with updates", "Range add + range sum (lazy)", "Counting inversions / smaller after self", "Coordinate-compressed frequency queries"],
 variants: [
  V("Point update, range query", "Iterative or recursive tree; update a leaf then recompute parents.", "Dynamic range sum / min.", "O(log n)", [P("Range Sum Query - Mutable", "Medium", "The base segment tree."), P("Count of Smaller Numbers After Self", "Hard", "Segment tree (or BIT) over compressed values.")]),
  V("Range update with lazy propagation", "Store pending adds/assignments on nodes and push them down only when a child is visited.", "Range add with range sum/min queries.", "O(log n)", [P("My Calendar III", "Hard", "Range increment + global max.", "my-calendar-iii"), P("Falling Squares", "Hard", "Range assign/max with coordinate compression.")]),
  V("Non-sum merge functions (min / max / gcd / custom)", "Replace + with any associative operation and an appropriate identity.", "RMQ, gcd of ranges, 'first element >= x'.", "O(log n)", [P("Number of Longest Increasing Subsequence", "Medium", "Segment tree over values storing (length, count) pairs."), P("Longest Increasing Subsequence II", "Hard", "Segment tree maximum over value ranges.", "longest-increasing-subsequence-ii")]),
  V("Descent queries (find first/kth)", "Walk the tree choosing left or right using node aggregates.", "k-th element, first index with prefix >= x.", "O(log n)", [P("Booking Concert Tickets in Groups", "Hard", "Segment tree descent on row max and sums.", "booking-concert-tickets-in-groups")]),
  V("Offline queries / coordinate compression", "Sort queries, compress values, and use the tree as a frequency structure.", "Count inversions, reverse pairs.", "O(n log n)", [P("Reverse Pairs", "Hard", "Count with BIT/segment tree."), P("Count of Range Sum", "Hard", "Prefix sums + ordered counting.")]),
  V("2D / merge-sort tree ideas", "Extend to 2D or store sorted lists in nodes for counting queries.", "Rectangle or order-statistics in range.", "O(log² n)", [P("Range Sum Query 2D - Mutable", "Hard", "2D BIT / segment tree.")]),
 ],
 mistakes: ["Wrong identity element for empty ranges.", "Forgetting to push lazy tags before descending.", "Array size too small (use 4n for recursive trees)."],
 revision: ["Size 4n for recursion.", "combine(left, right) must be associative.", "Push down lazy before visiting children.", "Compress coordinates for large value ranges."],
 java: `class SegTree {
    int n; long[] t;
    SegTree(int[] a) { n = a.length; t = new long[2 * n]; for (int i = 0; i < n; i++) t[n + i] = a[i];
                       for (int i = n - 1; i > 0; i--) t[i] = t[2 * i] + t[2 * i + 1]; }
    void update(int i, int v) {               // point update
        for (t[i += n] = v; i > 1; i >>= 1) t[i >> 1] = t[i] + t[i ^ 1];
    }
    long query(int l, int r) {                // sum of [l, r)
        long s = 0;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if ((l & 1) == 1) s += t[l++];
            if ((r & 1) == 1) s += t[--r];
        }
        return s;
    }
}`,
 python: `class SegTree:
    def __init__(self, a):
        self.n = len(a)
        self.t = [0] * self.n + list(a)
        for i in range(self.n - 1, 0, -1):
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]

    def update(self, i, v):                  # point update
        i += self.n
        self.t[i] = v
        while i > 1:
            i >>= 1
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]

    def query(self, l, r):                   # sum of [l, r)
        s, l, r = 0, l + self.n, r + self.n
        while l < r:
            if l & 1: s += self.t[l]; l += 1
            if r & 1: r -= 1; s += self.t[r]
            l >>= 1; r >>= 1
        return s`,
}),
A({
 slug: "bst-search", title: "BST Search & Traversal", category: "BST", level: "Core", visualizer: "tree",
 summary: "Use the ordering invariant to discard half the tree at each step.",
 cx: ["O(log n)", "O(log n)", "O(n)", "O(h)"],
 overview: "In a binary search tree every node's left subtree holds smaller keys and its right subtree larger keys. Search, floor/ceiling, k-th smallest, and range queries all exploit this ordering to prune entire subtrees. In-order traversal visits keys in sorted order.",
 why: "Ordering turns a linear scan into a root-to-leaf walk (O(h)), and h is O(log n) when the tree is balanced.",
 realWorld: "Ordered maps/sets (TreeMap), database index lookups, and range queries over sorted data.",
 intuition: "It is binary search on a tree: compare with the node and go left or right, never looking back.",
 invariant: "All keys in node.left < node.key < all keys in node.right.",
 brute: ["Scan all nodes for the key (or collect and sort).", "O(n)"],
 opt: ["Compare and descend one branch; for ranges, skip subtrees that cannot overlap the range.", "O(h) per query", "The ordering guarantees the discarded subtree cannot contain the target."],
 patterns: ["Search / floor / ceiling", "Validate a BST", "Range sum and k-th smallest", "Two-sum on a BST via iterators"],
 variants: [
  V("Search for a key", "Descend left or right based on comparison.", "Membership lookup.", "O(h)", [P("Search in a Binary Search Tree", "Easy", "The base search.")]),
  V("Validate with bounds", "Pass (low, high) down; each node must lie strictly inside.", "BST validity.", "O(n)", [P("Validate Binary Search Tree", "Medium", "Bounds, not just parent comparison.")]),
  V("Range query with pruning", "Skip the left subtree if node <= low and the right if node >= high.", "Sum or collect keys in [low, high].", "O(h + k)", [P("Range Sum of BST", "Easy", "Prune out-of-range subtrees."), P("Trim a Binary Search Tree", "Medium", "Rebuild while pruning.")]),
  V("Order statistics (k-th, floor, ceiling)", "Use in-order counting or subtree sizes to find k-th smallest; track the best candidate while descending for floor/ceiling.", "Closest value, k-th element.", "O(h)", [P("Kth Smallest Element in a BST", "Medium", "In-order with early exit."), P("Closest Binary Search Tree Value", "Easy", "Track best while descending.", "closest-binary-search-tree-value"), P("Inorder Successor in BST", "Medium", "Ceiling-style descent.", "inorder-successor-in-bst")]),
  V("BST iterator / two-sum on BST", "Controlled in-order traversal using a stack; two iterators (forward and reverse) give two-sum.", "Lazy ordered iteration.", "O(h) space", [P("Binary Search Tree Iterator", "Medium", "Stack-based in-order iterator."), P("Two Sum IV - Input is a BST", "Easy", "Two-pointer on iterators or a set.")]),
  V("Build / convert BSTs", "Construct balanced BSTs from sorted data or flatten them.", "Sorted array/list to height-balanced BST.", "O(n)", [P("Convert Sorted Array to Binary Search Tree", "Easy", "Pick the middle as root."), P("Recover Binary Search Tree", "Medium", "Find two swapped nodes via in-order.")]),
 ],
 mistakes: ["Comparing only with the parent instead of full bounds.", "Using int sentinels that collide with node values (use Long or null bounds).", "Assuming balance when the tree may be skewed."],
 revision: ["Left < node < right for the whole subtree.", "In-order = sorted.", "Validate with bounds.", "Prune by comparing with the range ends."],
 java: `TreeNode search(TreeNode root, int key) {
    while (root != null && root.val != key) {
        root = key < root.val ? root.left : root.right;   // discard half
    }
    return root;
}
boolean isValid(TreeNode n, long lo, long hi) {
    if (n == null) return true;
    if (n.val <= lo || n.val >= hi) return false;
    return isValid(n.left, lo, n.val) && isValid(n.right, n.val, hi);
}`,
 python: `def search(root, key):
    while root and root.val != key:
        root = root.left if key < root.val else root.right   # discard half
    return root

def is_valid(n, lo=float("-inf"), hi=float("inf")):
    if not n:
        return True
    if not (lo < n.val < hi):
        return False
    return is_valid(n.left, lo, n.val) and is_valid(n.right, n.val, hi)`,
}),
A({
 slug: "bst-insert", title: "BST Insert & Delete", category: "BST", level: "Core", visualizer: "tree",
 summary: "Insert at the leaf position found by search; delete by replacing with the in-order successor.",
 cx: ["O(log n)", "O(log n)", "O(n)", "O(h)"],
 overview: "Insertion walks down like a search and attaches a new leaf where the search falls off the tree. Deletion has three cases: leaf (remove), one child (splice), two children (replace with in-order successor or predecessor, then delete that node). Self-balancing trees add rotations to keep h = O(log n).",
 why: "Without rebalancing, sorted insertion creates a linked list and degrades every operation to O(n). Knowing why balancing exists is a common interview follow-up.",
 realWorld: "Java's TreeMap/TreeSet (red-black trees), database indexes (B-trees), and Linux's scheduler (red-black tree).",
 intuition: "Search for where the key should be; that empty slot is exactly where it belongs. To delete, plug the hole with the nearest value in sorted order so the ordering invariant holds.",
 invariant: "After any insert or delete the BST ordering property still holds for every node.",
 brute: ["Append to an array and re-sort, or rebuild the tree each time.", "O(n log n) per insert"],
 opt: ["Recursive insert returns the (possibly new) subtree root; deletion handles the three cases using the successor.", "O(h) per operation", "Inserting at the null position keeps ordering; the successor is the smallest value larger than all in the left subtree."],
 patterns: ["Insert / delete in a BST", "Construct a BST from traversals", "Self-balancing (AVL / red-black) ideas", "Convert BST to a greater-sum tree"],
 variants: [
  V("Insert a key", "Recurse left/right until null and create the node.", "Dynamic ordered set.", "O(h)", [P("Insert into a Binary Search Tree", "Medium", "The base insertion.")]),
  V("Delete a key (three cases)", "Leaf, one child, two children via successor.", "Dynamic removal.", "O(h)", [P("Delete Node in a BST", "Medium", "All three cases.")]),
  V("Build a BST from traversal data", "Use the ordering with bounds to place preorder values in O(n).", "Reconstruct from preorder or sorted order.", "O(n)", [P("Construct Binary Search Tree from Preorder Traversal", "Medium", "Bounds-based linear build."), P("Convert Sorted List to Binary Search Tree", "Medium", "Middle of list as root.")]),
  V("Transform using the ordering", "Reverse in-order accumulation rewrites values in place.", "Greater-sum / cumulative transforms.", "O(n)", [P("Convert BST to Greater Tree", "Medium", "Reverse in-order running sum."), P("Binary Search Tree to Greater Sum Tree", "Medium", "Same transformation.")]),
  V("Balanced structures (AVL / treap / skip list)", "Rotations or randomization keep the height logarithmic. Interview focus: how and why.", "Guaranteed O(log n) operations.", "O(log n)", [P("Balance a Binary Search Tree", "Medium", "Re-build balanced from in-order."), P("Design Skiplist", "Hard", "A balanced-by-randomness alternative.")]),
  V("Ordered-set use cases (sliding / calendar)", "Maintain a sorted set to find neighbors in O(log n).", "Closest element, scheduling conflicts.", "O(log n)", [P("My Calendar I", "Medium", "Ordered set / BST to detect overlaps."), P("Contains Duplicate III", "Hard", "Sorted window of values to find a close neighbor.")]),
 ],
 mistakes: ["Forgetting to reassign the child (root.left = insert(...)).", "In deletion, not handling the case where the successor has a right child.", "Assuming insertions keep the tree balanced."],
 revision: ["Return the subtree root from recursive insert/delete.", "Two-child delete: copy successor value, delete successor.", "Sorted input => skewed tree.", "Balanced trees use rotations."],
 java: `TreeNode insert(TreeNode root, int val) {
    if (root == null) return new TreeNode(val);
    if (val < root.val) root.left = insert(root.left, val);
    else root.right = insert(root.right, val);
    return root;
}
TreeNode delete(TreeNode root, int key) {
    if (root == null) return null;
    if (key < root.val) root.left = delete(root.left, key);
    else if (key > root.val) root.right = delete(root.right, key);
    else {
        if (root.left == null) return root.right;
        if (root.right == null) return root.left;
        TreeNode s = root.right;
        while (s.left != null) s = s.left;       // in-order successor
        root.val = s.val;
        root.right = delete(root.right, s.val);
    }
    return root;
}`,
 python: `def insert(root, val):
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def delete(root, key):
    if not root:
        return None
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:
        if not root.left:  return root.right
        if not root.right: return root.left
        s = root.right
        while s.left:
            s = s.left                      # in-order successor
        root.val = s.val
        root.right = delete(root.right, s.val)
    return root`,
}),
A({
 slug: "heap-priority-queue", title: "Heap / Priority Queue", category: "Heap", level: "Core",
 summary: "Always access the best (min or max) element in O(1) and update in O(log n).",
 cx: ["O(1)", "O(log n)", "O(log n)", "O(n)"],
 overview: "A binary heap is a complete tree stored in an array where each parent is <= (min-heap) or >= (max-heap) its children. Push and pop cost O(log n); peek costs O(1); building from an array costs O(n). Heaps power top-k, scheduling, merging sorted streams, and Dijkstra.",
 why: "Sorting everything is O(n log n) when you only need the top k or a running extreme. Heaps give exactly that with less work and streaming support.",
 realWorld: "Task schedulers by priority, 'trending' leaderboards, and merging log streams ordered by timestamp.",
 intuition: "A tournament bracket where the champion sits at the top: removing the champion only requires a short replay (sift-down) along one path.",
 invariant: "Heap property holds for every parent-child pair; the tree is complete, so height is log n.",
 brute: ["Sort the whole collection or linearly scan for the extreme each time.", "O(n log n) or O(n) per query"],
 opt: ["Keep a heap of size k for top-k (min-heap for the k largest), or two heaps for medians.", "O(n log k) for top-k", "The heap root is always the weakest member of the current top-k, so it is the only one that needs comparing."],
 patterns: ["Top-k elements", "Merge k sorted streams", "Running median with two heaps", "Greedy scheduling with a priority queue"],
 variants: [
  V("Top-k with a bounded heap", "Min-heap of size k for the k largest (and vice versa).", "K largest / most frequent / closest.", "O(n log k)", [P("Kth Largest Element in an Array", "Medium", "Min-heap of size k."), P("Top K Frequent Elements", "Medium", "Heap over frequency map."), P("K Closest Points to Origin", "Medium", "Max-heap of size k by distance.")]),
  V("Two heaps (running median)", "A max-heap for the lower half and a min-heap for the upper half, kept balanced in size.", "Streaming median or balancing.", "O(log n) per insert, O(1) median", [P("Find Median from Data Stream", "Hard", "The classic two-heap design."), P("Sliding Window Median", "Hard", "Two heaps with lazy deletion.")]),
  V("Merge k sorted sources", "Heap holds the current head of each source; pop smallest and push its successor.", "k-way merge.", "O(N log k)", [P("Merge k Sorted Lists", "Hard", "Heap of list heads."), P("Kth Smallest Element in a Sorted Matrix", "Medium", "Heap over row heads."), P("Find K Pairs with Smallest Sums", "Medium", "Frontier expansion with a heap.")]),
  V("Greedy scheduling with a heap", "Always choose the best available item according to a priority that changes over time.", "Task schedulers, meeting rooms, reorganizing strings.", "O(n log n)", [P("Task Scheduler", "Medium", "Max-heap of remaining counts."), P("Meeting Rooms II", "Medium", "Min-heap of end times."), P("Reorganize String", "Medium", "Pick the most frequent not equal to previous.")]),
  V("Heap with lazy deletion / custom comparator", "When arbitrary removal is needed, mark stale entries and discard them when they surface.", "Dijkstra, sliding window extremes, event simulation.", "O(log n) amortized", [P("Network Delay Time", "Medium", "Dijkstra with a priority queue."), P("The Skyline Problem", "Hard", "Sweep line + heap with lazy deletion."), P("Furthest Building You Can Reach", "Medium", "Min-heap of the largest climbs.")]),
  V("Heap-based construction (Huffman, ropes)", "Repeatedly combine the two smallest items.", "Minimum total cost to merge.", "O(n log n)", [P("Minimum Cost to Connect Sticks", "Medium", "Huffman-style merging.", "minimum-cost-to-connect-sticks"), P("Last Stone Weight", "Easy", "Repeated extraction of the two largest.")]),
 ],
 mistakes: ["Using a max-heap when a min-heap of size k is needed (and vice versa).", "Comparator overflow with subtraction (use Integer.compare).", "Expecting a heap to give sorted iteration without repeated polls."],
 revision: ["Top-k largest => min-heap of size k.", "Two heaps: sizes differ by at most 1.", "Heapify is O(n).", "Lazy deletion for arbitrary removals."],
 java: `int[] topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> freq = new HashMap<>();
    for (int x : nums) freq.merge(x, 1, Integer::sum);
    PriorityQueue<Map.Entry<Integer, Integer>> pq =
        new PriorityQueue<>((a, b) -> Integer.compare(a.getValue(), b.getValue()));
    for (Map.Entry<Integer, Integer> e : freq.entrySet()) {
        pq.offer(e);
        if (pq.size() > k) pq.poll();              // drop the weakest
    }
    int[] res = new int[k];
    for (int i = k - 1; i >= 0; i--) res[i] = pq.poll().getKey();
    return res;
}`,
 python: `import heapq
from collections import Counter

def top_k_frequent(nums, k):
    heap = []
    for val, cnt in Counter(nums).items():
        heapq.heappush(heap, (cnt, val))
        if len(heap) > k:
            heapq.heappop(heap)                   # drop the weakest
    return [v for _, v in heap]`,
}),
];
