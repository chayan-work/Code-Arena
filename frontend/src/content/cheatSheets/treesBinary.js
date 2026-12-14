import { sheet } from "./util";

// Cheat sheet 1 of 2 for "DSA: Trees". Java solutions; the "interview questions" are the classic problems.
// § = backtick, ~~~ = code fence.
export const treesBinary = sheet({
    id: "trees-binary-traversals",
    module: "DSA: Trees (1 of 2)",
    title: "Binary Trees: Traversals, Recursion Patterns & Classic Problems",
    blurb: "Tree terminology, DFS and BFS traversals (recursive, iterative, Morris), the return-value vs global-answer recursion patterns, height/diameter/path problems, LCA, construction and serialization.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** a **tree** is a connected, acyclic structure of **nodes** with one **root** and parent→child edges. A **binary tree** gives each node at most two children (§left§, §right§). Almost every tree algorithm is a **traversal** plus some information passed **down** (arguments) or **up** (return values).

**Why it exists:** trees model **hierarchy** (file systems, org charts, DOM/JSON, ASTs) and enable **O(log n)** ordered operations when kept balanced (BSTs, heaps, B-trees: sheet 2).

**Where it's used:** parsers and expression evaluators, file/permission hierarchies, UI component trees, decision trees, indexes in databases, schedulers (heaps), autocomplete (tries), routing tables.

**Why interviewers care:** trees are the **most common** recursion topic. They test whether you can define a **recursive subproblem**, choose between **DFS and BFS**, manage **state** (return value vs shared variable), and reason about **stack depth** and skewed inputs.

**What a 3-5 year developer must know:** all four traversals (pre/in/post/level) both recursively and iteratively, height/depth/diameter, balanced check in O(n), path-sum family, LCA, constructing a tree from traversals, serialization, and the cost of recursion on degenerate (linked-list-shaped) trees.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Terminology and shapes (full, complete, perfect, balanced, skewed) | 🔴 P0 |
| B | DFS traversals: preorder, inorder, postorder; iterative versions | 🔴 P0 |
| C | BFS / level-order and its variants | 🔴 P0 |
| D | Recursion patterns: return value up vs global answer; height, diameter, balance | 🔴 P0 |
| E | Path problems: path sum, max path sum, LCA | 🔴 P0 |
| F | Construction (pre+in), serialization, flatten, Morris traversal, complete-tree count | 🟡 P1 |

> Sheet 2 covers **BSTs, balanced trees (AVL/Red-Black/TreeMap), tries, heaps, segment/Fenwick trees and tree DP**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Root / leaf / internal node** | Top node / node without children / node with ≥ 1 child | Base cases and terminology | leaf: §left == null && right == null§ | |
| 🔴 **Depth of a node** | Edges from the root to the node | Top-down information | root depth = 0 | |
| 🔴 **Height of a node** | Edges on the longest path down to a leaf | Bottom-up information | null height = −1 (edges) or 0 (nodes): **be consistent** | |
| 🔴 **Level** | All nodes of the same depth | Level-order traversal | level = depth | |
| 🔴 **Preorder / inorder / postorder** | Root-Left-Right / Left-Root-Right / Left-Right-Root | The three DFS orders | when you "visit" differs | |
| 🔴 **Level order (BFS)** | Visit level by level with a queue | Shortest path, views, zigzag | size-based loop per level | |
| 🔴 **Full tree** | Every node has 0 or 2 children | Counting properties | leaves = internal + 1 | |
| 🔴 **Complete tree** | All levels full except possibly the last, filled left to right | Array representation (heaps) | children at §2i+1§, §2i+2§ | |
| 🔴 **Perfect tree** | All leaves at the same depth, all internal nodes have 2 children | Max nodes for a height | 2^(h+1) − 1 nodes | |
| 🔴 **Balanced tree** | Heights of subtrees differ by ≤ 1 at every node | Guarantees O(log n) height | height-balanced (AVL-style) definition | |
| 🔴 **Degenerate (skewed) tree** | Each node has one child | Worst case: height n | recursion depth n ⇒ stack overflow | |
| 🟡 **Diameter** | Longest path between any two nodes | Not always through the root | edges or nodes: clarify | |
| 🟡 **Ancestor / LCA** | Node on the path to the root / deepest shared ancestor | Path and distance queries | | |
| 🟢 **Threaded / Morris** | Temporary pointers to traverse in O(1) space | Space-optimal traversal | modifies then restores the tree | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Node definition (Java) 🔴
~~~java
class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }
~~~

### Useful facts 🔴
- A binary tree with **n nodes** has **n − 1 edges** and **n + 1 null child pointers**.
- Max nodes at level §L§ (root = 0): **2^L**. Perfect tree of height §h§ (edges): **2^(h+1) − 1** nodes.
- Minimum possible height for n nodes: **⌊log₂ n⌋**; maximum: **n − 1** (skewed).
- In a **full** binary tree: leaves = internal nodes + 1.
- Complete tree stored in an array: parent §(i − 1) / 2§, children §2i + 1§, §2i + 2§.

### DFS traversals 🔴
| Order | Visit | Use |
|---|---|---|
| **Preorder** (root, left, right) | before children | copy a tree, serialize, prefix expression |
| **Inorder** (left, root, right) | between children | **sorted order of a BST** |
| **Postorder** (left, right, root) | after children | delete a tree, evaluate expressions, compute heights (children first) |

### Iterative DFS (explicit stack) 🔴
- **Inorder:** go left pushing nodes; pop → visit → move to the right child.
- **Preorder:** push root; pop → visit → push **right then left**.
- **Postorder:** do (root, right, left) and **reverse** the result, or track the last visited node.
Recursive depth equals the **tree height**; iterative versions avoid stack overflow for skewed trees (the heap stack still uses O(h) memory).

### BFS / level order 🔴
Queue of nodes; at each level take **§size = queue.size()§** and process exactly that many nodes. Variants: **zigzag** (alternate direction), **right side view** (last node of each level), **level averages**, **minimum depth** (first leaf), **connect next pointers**.

### Two recursion patterns 🔴
1. **Return value up (bottom-up):** the function returns information about the subtree (height, count, sum, balanced flag). Combine left and right results at the node. Used for height, balance, count, LCA.
2. **Global answer + return a partial value:** the answer can pass through the node using **both** children, but the value returned to the parent can use only **one** (diameter, maximum path sum). Update a shared variable at each node and return the best **single-branch** value.
Top-down alternative: pass information **down** as parameters (depth, remaining sum, allowed range for BST validation).

### Height, balance, diameter 🔴
- **Height:** §1 + max(h(left), h(right))§.
- **Balanced in O(n):** compute height bottom-up and return a **sentinel (−1)** as soon as a subtree is unbalanced (avoids the O(n²) recompute-at-every-node version).
- **Diameter (edges):** measure height in **nodes** (null = 0); the longest path through a node then has **§left + right§ edges**. Track the maximum and return §1 + max(left, right)§.

### Path problems 🔴
- **Has path sum (root-to-leaf):** subtract the node value going down; at a leaf check the remainder is 0. **Leaf check matters** (a path must end at a leaf in the classic problem).
- **All root-to-leaf paths:** backtracking: add node, recurse, **remove** on return.
- **Maximum path sum (any node to any node):** §gain(child) = max(0, dfs(child))§; candidate = §val + leftGain + rightGain§; return §val + max(leftGain, rightGain)§.
- **LCA of two nodes (general binary tree):** if the node is null or equals §p§ or §q§ return it; recurse on both sides; if both return non-null the current node is the LCA, otherwise return the non-null one. O(n).

### Symmetry, equality, inversion 🟡
- **Same tree:** same shape and values at every position.
- **Symmetric:** mirror(left, right): values equal, §left.left ↔ right.right§, §left.right ↔ right.left§.
- **Invert:** swap children at every node (any traversal).

### Building and serializing 🟡
- **Build from preorder + inorder (distinct values):** preorder's first element is the root; its index in inorder splits left/right subtrees. Use a **HashMap value → inorder index** to make it O(n).
- **Inorder alone does not define a tree**; you need inorder + (preorder or postorder). Preorder + postorder only defines a **full** tree uniquely.
- **Serialize:** preorder with **null markers**; deserialize by consuming tokens recursively. Or level order with nulls.

### Flatten to a linked list 🟡
For each node with a left child: find the **rightmost node of the left subtree**, attach the node's right subtree there, move left to right. Result follows preorder, using O(1) extra space.

### Count nodes in a complete tree 🟡
Compare leftmost and rightmost depths: equal ⇒ **perfect** (§2^h − 1§ nodes); otherwise recurse on both children. **O(log² n)** instead of O(n).

### Morris traversal (O(1) space) 🟢
Inorder without stack/recursion by temporarily linking each node's **inorder predecessor's right pointer** back to the node, then removing the link. O(n) time, O(1) space; **mutates the tree during traversal** (not safe for concurrent readers).

### Recursion depth and skewed trees 🔴
Java's default thread stack handles roughly **10-20 thousand** frames for simple recursion; a skewed tree of 100,000 nodes throws §StackOverflowError§. Mitigate with iterative traversals, a bigger thread stack, or balancing the tree.

### Common pitfalls 🔴
- **Null checks / forgetting the base case** (§if (node == null) return ...§).
- **Height definition mix-up** (edges vs nodes) leading to off-by-one in diameter/balance.
- **Leaf vs null base case** in path-sum (a node with one child is not a leaf).
- **Computing height repeatedly** inside the recursion (O(n²)).
- **Sharing a mutable list** across recursive calls without backtracking (paths).
- **Not removing the last element when backtracking.**
- **BFS without level separation** when the level matters.
- **Assuming a binary tree is a BST** (or sorted) without being told.
- **Using §int§ for large sums** (path sums overflow).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Example tree used below 🔴
~~~
            1
          /   \\
         2     3
        / \\     \\
       4   5     6
~~~
- **Preorder:** 1 2 4 5 3 6 · **Inorder:** 4 2 5 1 3 6 · **Postorder:** 4 5 2 6 3 1 · **Level order:** [1] [2 3] [4 5 6]

### Call stack of a recursive inorder 🔴
~~~
 inorder(1)
   inorder(2)
     inorder(4)  -> visit 4
     visit 2
     inorder(5)  -> visit 5
   visit 1
   inorder(3)
     visit 3
     inorder(6)  -> visit 6
 stack depth at most = height + 1 ; time O(n), each node entered once
~~~

### Iterative inorder with an explicit stack 🔴
~~~
 push 1,2,4 (go left)         stack [1,2,4]
 pop 4 -> visit 4; right null  stack [1,2]
 pop 2 -> visit 2; go right 5  push 5 ; stack [1,5]
 pop 5 -> visit 5              stack [1]
 pop 1 -> visit 1; go right 3  push 3 ; stack [3]
 pop 3 -> visit 3; go right 6  push 6 ; pop 6 -> visit 6
~~~

### BFS with a queue (level separation) 🔴
~~~
 queue [1]            size=1 -> level [1]      enqueue 2,3
 queue [2,3]          size=2 -> level [2,3]    enqueue 4,5,6
 queue [4,5,6]        size=3 -> level [4,5,6]
 capture size BEFORE the loop: the queue grows while you iterate
~~~

### Diameter: answer through a node vs value returned up 🔴
~~~
 depth() measures height in NODES (null = 0); a path through a node then has (left + right) EDGES
 node 4, 5, 6: left = 0, right = 0 -> through-node path 0 edges ; each returns 1
 node 2: left = 1 (node 4), right = 1 (node 5) -> path 4-2-5 = 2 edges ; global = 2 ; returns 2
 node 3: left = 0, right = 1 (node 6) -> path 3-6 = 1 edge ; returns 2
 node 1: left = 2, right = 2 -> path 4-2-1-3-6 = 4 edges ; global = 4 ; returns 3
 each node returns only its LONGER branch to the parent, because a path through the parent can't use both branches of a child
~~~

### Max path sum: two different quantities 🔴
~~~
 candidate at node  = val + max(0,leftGain) + max(0,rightGain)      (path may bend here)  -> update global
 value returned up  = val + max(0, max(leftGain, rightGain))          (path continues to the parent) -> one branch only
 negative gains are dropped (take 0 = do not extend into that child)
~~~

### LCA recursion 🔴
~~~
 p=4, q=6 in the example tree:
 lca(1): left = lca(2) -> finds 4 inside (returns 4) ; right = lca(3) -> finds 6 inside (returns 6)
         both non-null -> 1 is the LCA
 if only one side returns non-null, both targets are on that side (or one is an ancestor of the other)
~~~

### Build from preorder + inorder 🔴
~~~
 preorder [1 2 4 5 3 6]   inorder [4 2 5 1 3 6]
 root = 1 ; inorder index of 1 = 3 -> left size = 3 (4 2 5), right size = 2 (3 6)
 left subtree  : preorder [2 4 5], inorder [4 2 5]   -> root 2 ...
 right subtree : preorder [3 6],   inorder [3 6]     -> root 3 ...
 HashMap(value -> inorder index) avoids rescanning: O(n) total
~~~

### Morris inorder 🟢
~~~
 for cur with a left child: find predecessor = rightmost node of cur.left
   if predecessor.right == null : predecessor.right = cur ; cur = cur.left      (create thread)
   else                          : predecessor.right = null ; visit cur ; cur = cur.right   (remove thread)
 every edge is traversed at most 2-3 times -> O(n) ; no stack -> O(1) space ; tree restored at the end
~~~

### Complete tree count 🟡
~~~
 leftDepth == rightDepth  -> perfect subtree -> 2^h - 1 nodes, no recursion
 else recurse into both children: at most one of them is non-perfect at each level
 cost: O(log n) levels x O(log n) to compute depths = O(log^2 n)
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Traversal orders 🔴
| | Preorder | Inorder | Postorder | Level order |
|---|---|---|---|---|
| Order | N L R | L N R | L R N | by level |
| Technique | DFS | DFS | DFS | BFS (queue) |
| Space (balanced / skewed) | O(log n) / O(n) | same | same | O(width) (up to n/2) |
| BST output | root-first | **sorted** | children-first | by depth |
| Typical use | copy, serialize | BST order, k-th | delete, heights | shortest depth, views |

### DFS vs BFS 🔴
| | DFS | BFS |
|---|---|---|
| Structure | recursion / stack | queue |
| Memory | O(height) | O(max width) |
| Best for | paths, subtree properties, backtracking | shortest/minimum depth, levels, views |
| Weak when | very deep trees (stack) | very wide trees (memory) |
| Early exit for first leaf | explores deep first | finds the **closest** leaf first |

### Recursive vs iterative traversal 🔴
| | Recursive | Iterative (stack) | Morris |
|---|---|---|---|
| Code size | smallest | medium | tricky |
| Extra space | O(h) call stack | O(h) heap stack | **O(1)** |
| Stack overflow risk | **yes** (deep trees) | no | no |
| Mutates tree | no | no | temporarily |

### Tree shapes 🔴
| Shape | Definition | Height with n nodes |
|---|---|---|
| Perfect | all levels full | log₂(n+1) − 1 |
| Complete | full except the last level, left-aligned | ⌊log₂ n⌋ |
| Full | 0 or 2 children everywhere | between log n and n/2 |
| Balanced | subtree heights differ ≤ 1 everywhere | O(log n) |
| Degenerate | one child per node | n − 1 |

### Construction rules 🟡
| Given | Unique tree? |
|---|---|
| Inorder + preorder (distinct values) | ✅ |
| Inorder + postorder (distinct values) | ✅ |
| Preorder + postorder | ❌ (✅ only if every node has 0 or 2 children) |
| Level order + inorder | ✅ |
| Preorder with null markers | ✅ |
| Inorder alone | ❌ |

### Recursion patterns 🔴
| Pattern | Examples | Info flow |
|---|---|---|
| Return value up | height, count, balanced, LCA, invert | children → parent |
| Global best + return partial | diameter, max path sum, longest univalue path | update global, return one branch |
| Parameters down | path sum remaining, BST bounds, depth | parent → children |
| Backtracking | all root-to-leaf paths | add / recurse / remove |

### Balanced check approaches 🟡
| Approach | Time | Notes |
|---|---|---|
| Height at every node (naive) | O(n²) worst | recomputes subtrees |
| **Bottom-up with sentinel** | **O(n)** | return −1 on failure |

### Path problem variants 🟡
| Problem | Path allowed to | Answer |
|---|---|---|
| Path sum (classic) | root → leaf | boolean/list |
| Path sum III | any downward path | prefix-sum map |
| Max path sum | any node → any node | global max with single-branch return |
| Diameter | any node → any node (length) | global max |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **n nodes ⇒ n − 1 edges, n + 1 null pointers.** Perfect tree height h ⇒ 2^(h+1) − 1 nodes.
- **Preorder = root first; inorder = sorted for a BST; postorder = children first.**
- **Every recursive tree function needs a null base case;** decide what the null returns (0 or −1 for height).
- **Be consistent about height in nodes vs edges.**
- **Balanced in O(n):** bottom-up height with a −1 sentinel.
- **Diameter / max path sum:** update a **global** with the "through this node" value but **return only one branch** to the parent.
- **Max path sum: clamp child gains at 0.**
- **Path sum must end at a leaf** (check both children are null).
- **LCA (binary tree):** return the node if it is null, §p§ or §q§; both sides non-null ⇒ current node.
- **BFS: capture the level size first;** DFS depth is the tree height (stack overflow on skewed trees).
- **Build from traversals needs inorder + another;** use a HashMap for O(n).
- **Serialize with null markers** so the shape is recoverable.
- **Backtrack:** remove the element you added when returning.

### Important 🟡
- Iterative postorder = reverse of (root, right, left).
- Min depth: a node with one child is **not** a leaf; don't take the min with an empty side.
- Zigzag: toggle direction per level; use a deque or reverse at the end.
- Right side view: last node of each level (or DFS visiting right first with a depth check).
- Flatten: O(1) space with rightmost-of-left linking.
- Counting a complete tree is O(log² n).
- Morris traversal restores the tree but isn't thread-safe.
- Use §long§ for sums if values can overflow.

### Good to know 🟢
- Parent pointers allow upward traversal, LCA and distance queries without recursion.
- Euler tour + sparse table gives O(1) LCA queries after O(n log n) preprocessing; binary lifting gives O(log n).
- The number of distinct binary tree shapes with n nodes is the Catalan number.
- Serialization formats (JSON, protobuf) are trees; their parsers are tree builders.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Operation | Time | Space |
|---|---|---|
| Any DFS traversal | **O(n)** | O(h) (O(n) skewed, O(log n) balanced) |
| BFS / level order | O(n) | O(w) (width, up to n/2) |
| Height / count / sum | O(n) | O(h) |
| Balanced check (bottom-up) | O(n) | O(h) |
| Diameter / max path sum | O(n) | O(h) |
| LCA (general binary tree) | O(n) | O(h) |
| Build from preorder + inorder (HashMap) | O(n) | O(n) |
| Build without HashMap | O(n²) | O(h) |
| Serialize / deserialize | O(n) | O(n) |
| Flatten (iterative) | O(n) | O(1) |
| Morris traversal | O(n) | **O(1)** |
| Count nodes of a complete tree | **O(log² n)** | O(log n) |
| Check identical / symmetric | O(n) | O(h) |

### Reasoning about cost 🟡
- **Each node is visited once** in a traversal: O(n) regardless of shape.
- **Height** governs space for DFS: log n for balanced trees, n for degenerate.
- **Width** governs space for BFS: the last level of a perfect tree holds about n/2 nodes.
- Recomputing heights inside the recursion makes balance checks **O(n²)** on skewed trees.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | pointer chasing: poor cache locality versus arrays; fine for moderate n |
| **Memory** | each node is an object (header + 3 fields ≈ 24-32 bytes on 64-bit JVMs) |
| **Latency** | deep recursion risks StackOverflowError (a production incident for pathological input) |
| **Scalability** | large hierarchies are stored in databases (closure tables, nested sets, materialised paths) rather than in-memory trees |

### Performance habits 🟡
- Use iterative traversals or limit depth for untrusted input (JSON/XML parsers cap nesting).
- Prefer array-backed representations for complete trees (heaps).
- Avoid creating new lists at each recursion level; pass an accumulator.
- Avoid repeated subtree walks (compute information once, bottom-up).`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 0. Node 🔴
~~~java
class TreeNode { int val; TreeNode left, right; TreeNode(int v) { val = v; } }
~~~

### 1. Recursive and iterative DFS traversals 🔴
~~~java
void inorder(TreeNode n, List<Integer> out) {
    if (n == null) return;
    inorder(n.left, out); out.add(n.val); inorder(n.right, out);
}

List<Integer> inorderIter(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    Deque<TreeNode> st = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop();
        res.add(cur.val);
        cur = cur.right;
    }
    return res;
}

List<Integer> preorderIter(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    if (root == null) return res;
    Deque<TreeNode> st = new ArrayDeque<>();
    st.push(root);
    while (!st.isEmpty()) {
        TreeNode n = st.pop();
        res.add(n.val);
        if (n.right != null) st.push(n.right);             // right first so left is processed first
        if (n.left != null) st.push(n.left);
    }
    return res;
}

List<Integer> postorderIter(TreeNode root) {
    LinkedList<Integer> res = new LinkedList<>();
    if (root == null) return res;
    Deque<TreeNode> st = new ArrayDeque<>();
    st.push(root);
    while (!st.isEmpty()) {
        TreeNode n = st.pop();
        res.addFirst(n.val);                               // (root, right, left) reversed = (left, right, root)
        if (n.left != null) st.push(n.left);
        if (n.right != null) st.push(n.right);
    }
    return res;
}
~~~

### 2. Morris inorder traversal (O(1) space) 🟢
~~~java
List<Integer> morrisInorder(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    TreeNode cur = root;
    while (cur != null) {
        if (cur.left == null) { res.add(cur.val); cur = cur.right; }
        else {
            TreeNode pred = cur.left;
            while (pred.right != null && pred.right != cur) pred = pred.right;
            if (pred.right == null) { pred.right = cur; cur = cur.left; }          // create thread
            else { pred.right = null; res.add(cur.val); cur = cur.right; }         // remove thread
        }
    }
    return res;
}
~~~

### 3. Level order, zigzag, right side view 🔴
~~~java
List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    if (root == null) return res;
    Queue<TreeNode> q = new ArrayDeque<>();
    q.offer(root);
    while (!q.isEmpty()) {
        int size = q.size();                               // capture the level size first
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
}

List<List<Integer>> zigzag(TreeNode root) {
    List<List<Integer>> res = levelOrder(root);
    for (int i = 1; i < res.size(); i += 2) Collections.reverse(res.get(i));
    return res;
}

List<Integer> rightSideView(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    for (List<Integer> level : levelOrder(root)) res.add(level.get(level.size() - 1));
    return res;
}
~~~

### 4. Depth, balance, diameter 🔴
~~~java
int maxDepth(TreeNode n) { return n == null ? 0 : 1 + Math.max(maxDepth(n.left), maxDepth(n.right)); }

int minDepth(TreeNode n) {
    if (n == null) return 0;
    if (n.left == null) return 1 + minDepth(n.right);      // one child: not a leaf
    if (n.right == null) return 1 + minDepth(n.left);
    return 1 + Math.min(minDepth(n.left), minDepth(n.right));
}

boolean isBalanced(TreeNode root) { return height(root) != -1; }
private int height(TreeNode n) {                           // -1 means "unbalanced"
    if (n == null) return 0;
    int l = height(n.left);  if (l == -1) return -1;
    int r = height(n.right); if (r == -1) return -1;
    if (Math.abs(l - r) > 1) return -1;
    return 1 + Math.max(l, r);
}

int diameter(TreeNode root) {                              // in edges
    int[] best = {0};
    depth(root, best);
    return best[0];
}
private int depth(TreeNode n, int[] best) {                // height in nodes
    if (n == null) return 0;
    int l = depth(n.left, best), r = depth(n.right, best);
    best[0] = Math.max(best[0], l + r);                    // path through n, counted in edges
    return 1 + Math.max(l, r);                             // only one branch goes up
}
~~~

### 5. Same, symmetric, invert 🔴
~~~java
boolean isSameTree(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;
    return a.val == b.val && isSameTree(a.left, b.left) && isSameTree(a.right, b.right);
}

boolean isSymmetric(TreeNode root) { return root == null || mirror(root.left, root.right); }
private boolean mirror(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;
    return a.val == b.val && mirror(a.left, b.right) && mirror(a.right, b.left);
}

TreeNode invertTree(TreeNode n) {
    if (n == null) return null;
    TreeNode left = invertTree(n.left), right = invertTree(n.right);
    n.left = right; n.right = left;
    return n;
}
~~~

### 6. Path sum, all paths, max path sum 🔴
~~~java
boolean hasPathSum(TreeNode n, int target) {
    if (n == null) return false;
    if (n.left == null && n.right == null) return n.val == target;     // must end at a leaf
    return hasPathSum(n.left, target - n.val) || hasPathSum(n.right, target - n.val);
}

List<List<Integer>> pathSum(TreeNode root, int target) {
    List<List<Integer>> res = new ArrayList<>();
    collect(root, target, new ArrayList<>(), res);
    return res;
}
private void collect(TreeNode n, int remaining, List<Integer> path, List<List<Integer>> res) {
    if (n == null) return;
    path.add(n.val);
    if (n.left == null && n.right == null && remaining == n.val) res.add(new ArrayList<>(path));   // copy!
    collect(n.left, remaining - n.val, path, res);
    collect(n.right, remaining - n.val, path, res);
    path.remove(path.size() - 1);                                       // backtrack
}

int maxPathSum(TreeNode root) {
    int[] best = {Integer.MIN_VALUE};
    gain(root, best);
    return best[0];
}
private int gain(TreeNode n, int[] best) {
    if (n == null) return 0;
    int l = Math.max(0, gain(n.left, best)), r = Math.max(0, gain(n.right, best));
    best[0] = Math.max(best[0], n.val + l + r);            // path may bend at n
    return n.val + Math.max(l, r);                          // extend only one side upward
}
~~~

### 7. Lowest common ancestor (binary tree) 🔴
~~~java
TreeNode lca(TreeNode root, TreeNode p, TreeNode q) {      // assumes p and q exist in the tree
    if (root == null || root == p || root == q) return root;
    TreeNode l = lca(root.left, p, q), r = lca(root.right, p, q);
    if (l != null && r != null) return root;
    return l != null ? l : r;
}
~~~

### 8. Build from preorder + inorder; serialize / deserialize 🔴
~~~java
TreeNode buildTree(int[] preorder, int[] inorder) {         // distinct values
    Map<Integer, Integer> pos = new HashMap<>();
    for (int i = 0; i < inorder.length; i++) pos.put(inorder[i], i);
    return build(preorder, new int[]{0}, 0, inorder.length - 1, pos);
}
private TreeNode build(int[] pre, int[] idx, int lo, int hi, Map<Integer, Integer> pos) {
    if (lo > hi) return null;
    TreeNode root = new TreeNode(pre[idx[0]++]);
    int mid = pos.get(root.val);
    root.left = build(pre, idx, lo, mid - 1, pos);          // left subtree first (preorder)
    root.right = build(pre, idx, mid + 1, hi, pos);
    return root;
}

String serialize(TreeNode root) {
    StringBuilder sb = new StringBuilder();
    ser(root, sb);
    return sb.toString();
}
private void ser(TreeNode n, StringBuilder sb) {
    if (n == null) { sb.append("#,"); return; }
    sb.append(n.val).append(',');
    ser(n.left, sb); ser(n.right, sb);
}

TreeNode deserialize(String data) {
    return des(new ArrayDeque<>(Arrays.asList(data.split(","))));
}
private TreeNode des(Deque<String> tokens) {
    String t = tokens.poll();
    if (t.equals("#")) return null;
    TreeNode n = new TreeNode(Integer.parseInt(t));
    n.left = des(tokens); n.right = des(tokens);
    return n;
}
~~~

### 9. Flatten to a linked list (O(1) space) and count nodes of a complete tree 🟡
~~~java
void flatten(TreeNode root) {
    TreeNode cur = root;
    while (cur != null) {
        if (cur.left != null) {
            TreeNode pred = cur.left;
            while (pred.right != null) pred = pred.right;
            pred.right = cur.right;
            cur.right = cur.left;
            cur.left = null;
        }
        cur = cur.right;
    }
}

int countNodes(TreeNode root) {                             // complete tree
    if (root == null) return 0;
    int lh = 0, rh = 0;
    for (TreeNode n = root; n != null; n = n.left) lh++;
    for (TreeNode n = root; n != null; n = n.right) rh++;
    if (lh == rh) return (1 << lh) - 1;                     // perfect subtree
    return 1 + countNodes(root.left) + countNodes(root.right);
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Implement inorder, preorder and postorder traversals (recursive and iterative).", a: "Recursive: visit position differs (before/between/after the two recursive calls). Iterative: explicit stack. Inorder: go left pushing nodes, pop/visit, go right. Preorder: pop, visit, push right then left. Postorder: (root, right, left) then reverse. **O(n) time, O(h) space.**", follow: ["What is the space for a skewed tree?", "Which order sorts a BST?"] },
                        { q: "Maximum depth of a binary tree.", a: "§1 + max(depth(left), depth(right))§ with null returning 0. **O(n) / O(h).** BFS gives the same result by counting levels.", follow: ["Min depth pitfalls?"] },
                        { q: "Invert a binary tree / check if two trees are identical.", a: "Both are one-line recursions: swap children after (or before) recursing; identical = same value and identical left and right subtrees (null handling: both null ⇒ true, exactly one null ⇒ false). **O(n).**", follow: ["Iterative version?"] },
                        { q: "Symmetric tree.", a: "Mirror comparison: values equal, and §a.left↔b.right§, §a.right↔b.left§. **O(n).** Iterative with a queue of pairs.", follow: ["Why can't you just compare the left and right subtrees directly?"] },
                        { q: "Level order traversal.", a: "BFS with a queue, capturing the queue size at the start of each level. **O(n) time, O(width) space.**", follow: ["Zigzag, right side view?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Balanced binary tree.", a: "Bottom-up height with a sentinel: return −1 if any subtree is unbalanced or the heights differ by more than 1. The naive top-down version recomputes heights and is O(n²) on skewed trees. **O(n) / O(h).**", follow: ["Why is the naive version quadratic?"] },
                        { q: "Diameter of a binary tree.", a: "At each node the longest path through it is §leftHeight + rightHeight§ (in edges, with the right convention). Track the global maximum and return the height. The diameter may not pass through the root. **O(n).**", follow: ["Edges vs nodes?", "Why return only one branch?"] },
                        { q: "Path Sum (root-to-leaf) and Path Sum II (list all paths).", a: "Subtract node values on the way down; at a **leaf** check the remainder. For all paths: backtracking with a shared list, copy at the leaf, remove on return. **O(n)** time (O(n log n)–O(n²) output size for copying).", follow: ["Why must it be a leaf?", "Why copy the path?"] },
                        { q: "Lowest Common Ancestor of a binary tree.", a: "Return the node if it is null, p or q; recurse both sides; both non-null ⇒ current is the LCA, else return the non-null side. **O(n) / O(h).** Assumes both nodes exist; with parent pointers use the intersection-of-lists trick.", follow: ["What if one node isn't in the tree?"] },
                        { q: "Binary Tree Right Side View.", a: "Level order, taking the last node of each level. DFS alternative: visit right first and record the first node seen at each depth. **O(n).**", follow: ["Left side view?"] },
                        { q: "Count nodes in a complete binary tree faster than O(n).", a: "Compare leftmost and rightmost depth; equal ⇒ perfect: §2^h − 1§; else recurse on both children. **O(log² n).**", follow: ["Why is it log² n?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Binary Tree Maximum Path Sum.", a: "At each node compute gains of children clamped at 0; update the global answer with §val + leftGain + rightGain§ (path bends here); return §val + max(leftGain, rightGain)§ (only one branch can extend upward). Initialise the global to §Integer.MIN_VALUE§ (all-negative trees). **O(n) / O(h).**", follow: ["Why clamp at 0?", "What if all values are negative?"] },
                        { q: "Construct a tree from preorder and inorder traversals.", a: "Preorder gives the root; its position in inorder splits the left/right subtrees. Use a HashMap for O(1) lookups and a running preorder index; build left before right. **O(n).** Requires distinct values; inorder alone isn't enough.", follow: ["Preorder + postorder?", "Duplicates?"] },
                        { q: "Serialize and deserialize a binary tree.", a: "Preorder with null markers (or level order). Deserialize by consuming tokens recursively. **O(n).** Include delimiters so multi-digit and negative values parse; mention the stack depth for skewed trees.", follow: ["Compare preorder vs level-order formats."] },
                        { q: "Flatten a binary tree to a linked list in place.", a: "For each node with a left child, attach the right subtree to the rightmost node of the left subtree, move left to right, set left null. Follows preorder, **O(n) / O(1).**", follow: ["Recursive reverse-postorder version?"] },
                        { q: "Inorder traversal in O(1) extra space.", a: "Morris traversal: threads each node's inorder predecessor to the node, visits and unthreads on the second pass. O(n) time, O(1) space, mutates then restores the tree: not safe for concurrent readers.", follow: ["Why is it still O(n)?"] },
                        { q: "Why can recursion on trees be dangerous in production?", a: "Recursion depth equals tree height; a malicious or degenerate input (deeply nested JSON, a sorted insert into a plain BST) can overflow the stack (§StackOverflowError§). Mitigate with iterative traversals, depth limits, balanced structures, or running on a thread with a bigger stack.", follow: ["How do JSON parsers defend against this?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Render an organisation chart and compute the total headcount under every manager.", a: "Post-order DFS: headcount(node) = 1 + Σ headcount(children). For N-ary hierarchies stored as parent pointers, build a children map first. For very deep chains use an iterative post-order.", follow: ["Cycles in bad data?"] },
                        { q: "Find the nearest common manager of two employees.", a: "LCA on the hierarchy: with parent pointers climb from both nodes (equalise depths or use the intersection trick); for many queries precompute depths and use binary lifting or Euler tour + RMQ.", follow: ["How do you answer 10^6 queries quickly?"] },
                        { q: "Compute the total size of every directory in a file system tree.", a: "Post-order DFS: size(dir) = Σ file sizes + Σ size(subdirs), caching per directory. Watch symlink cycles and permission errors; use an explicit stack for very deep trees.", follow: ["Symlink loops?"] },
                        { q: "Compare two JSON documents for structural equality.", a: "Recursive tree equality: same type and keys, recurse into children (objects: compare key sets, order-insensitive; arrays: order-sensitive). Short-circuit on the first difference; add depth limits.", follow: ["Floating-point values?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "StackOverflowError when processing a deeply nested structure",
                    body: `**Problem:** a service crashes on certain payloads (deep JSON, long parent chains, skewed trees).

**Possible causes**
- Recursive traversal with depth proportional to input; adversarial or degenerate input.

**Investigation**
- Stack trace shows repeated recursion frames; reproduce with a depth-N input; log depth statistics.

**Solutions**
- Iterative traversal with an explicit stack, depth limits and input validation, balanced structures, a larger thread stack only as a last resort.

**Trade-offs:** iterative code is longer; depth limits reject some valid but extreme inputs.`
                },
                {
                    title: "Tree algorithm is unexpectedly O(n²)",
                    body: `**Problem:** balance checks, diameter or subtree sums are slow on large inputs.

**Possible causes**
- Recomputing subtree heights/sums at every node; building paths with repeated list copying; list concatenation per level.

**Investigation**
- Count calls per node; profile hot recursion; test on a skewed tree.

**Solutions**
- Compute information once bottom-up (return values), pass accumulators instead of copying, memoise per node.

**Trade-offs:** slightly more complex return types (pairs or sentinels).`
                },
                {
                    title: "Wrong results from path or diameter calculations",
                    body: `**Problem:** diameter or max path sum is off by one or too small on some trees.

**Possible causes**
- Mixing height in nodes vs edges, returning both branches to the parent, not clamping negative gains, requiring paths to go through the root, initialising the maximum to 0 for negative-only trees.

**Investigation**
- Hand-check tiny trees: single node, a chain, all negative values; compare against brute force over node pairs.

**Solutions**
- Separate "answer through this node" from "value returned to the parent"; define conventions up front; test edge shapes.

**Trade-offs:** none; tests are cheap.`
                },
                {
                    title: "Memory blow-up while traversing or serializing a huge tree",
                    body: `**Problem:** BFS on a very wide tree or full serialization consumes the heap.

**Possible causes**
- BFS queue holds an entire level (up to n/2 nodes); building huge strings/lists in memory.

**Investigation**
- Heap profile; measure width vs height of the data.

**Solutions**
- Use DFS for wide trees, stream the output (write as you traverse), paginate, or process by subtree.

**Trade-offs:** DFS has depth risk for tall trees: choose by shape.`
                },
                {
                    title: "Concurrent access to a tree during a Morris traversal or mutation",
                    body: `**Problem:** readers see a corrupted or cyclic structure while a traversal runs.

**Possible causes**
- Morris traversal temporarily rewires pointers; concurrent modification without synchronisation.

**Investigation**
- Reproduce with parallel readers; look for infinite loops or missing nodes.

**Solutions**
- Use the stack-based traversal for shared trees, take read locks or use immutable/persistent trees (copy-on-write), reserve Morris for single-threaded, memory-critical paths.

**Trade-offs:** O(h) stack memory versus safety.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Height of null is the same in every textbook." | It's 0 (nodes) or −1 (edges): choose one and stay consistent. |
| "Diameter always passes through the root." | It may lie entirely in a subtree: track a global max. |
| "Return both branches to the parent." | A parent path can extend through only one child branch. |
| "Path sum ends anywhere." | Classic path sum ends at a **leaf**; a node with one child isn't a leaf. |
| "Min depth = 1 + min(left, right)." | If one child is null you must follow the other. |
| "Balanced check by computing height at every node." | O(n²); use the bottom-up sentinel approach. |
| "Inorder gives a unique tree." | Inorder alone doesn't; need preorder/postorder too. |
| "Preorder + postorder uniquely define a tree." | Only for full trees. |
| "Collect paths without copying." | Add §new ArrayList<>(path)§ at the leaf, then backtrack. |
| "BFS: use queue.size() inside the loop condition." | It changes while you enqueue: capture it first. |
| "Recursion depth is not a concern." | Skewed trees overflow the stack. |
| "A binary tree is a BST." | Only if ordering holds: don't assume. |
| "LCA code works if a node is missing." | The simple version assumes both nodes exist. |
| "Morris traversal is free." | It temporarily mutates the tree. |
| "Interview mistake: not asking about duplicates, null input, or the definition of path/height." | Clarify definitions before coding. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (BST or not? duplicates? definition of path/height? size/skew?) → Pick DFS vs BFS → Define what a node returns (and what it receives) → Base case → Combine step → Code → Dry run on a small tree and edge cases → Complexity (time, stack)**

### Example: "Find the diameter of a binary tree."
**⛔ Weak answer**
> "For each node I'll compute the height of the left and right subtrees and take the maximum of left + right."

Why weak: recomputing heights at every node is O(n²); doesn't mention the global vs returned value.

**✅ Strong answer**
> "The longest path either passes through a node or lies entirely inside one of its subtrees, so I want to evaluate 'path through this node' at every node. That path is the height of the left subtree plus the height of the right subtree. If I compute heights bottom-up with one DFS, each node is visited once: the function returns the node's height to its parent, and before returning it updates a global maximum with leftHeight + rightHeight. It only returns one branch upward because a path can't fork. I'll define height of null as 0 in nodes, so the diameter in edges equals left + right. That gives O(n) time and O(h) stack space: O(log n) for balanced trees and O(n) for skewed ones, where I'd mention an iterative alternative. Edge cases: empty tree, a single node, a chain, and a diameter that bypasses the root."

### Drills
- **Say the two quantities** (answer through the node vs value returned) for diameter and max path sum.
- **Dry-run** inorder (recursive and iterative) on a 6-node tree.
- **Write BFS** with the level-size trick without looking.
- **State** the height convention and the null base case before coding.
- **Mention** stack depth and an iterative fallback.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Hierarchies:** org charts, category trees, comment threads, permission/role inheritance.
- **File systems and build graphs:** directory sizes, recursive deletes, dependency resolution (trees and DAGs).
- **JSON/XML/HTML parsing:** document trees, DOM traversal, schema validation.
- **Expression trees:** evaluators, query builders, rule engines (post-order evaluation).

### Production use cases 🟡
- **Abstract syntax trees (ASTs):** compilers, linters, code formatters, SQL planners.
- **Decision trees and rule engines:** pricing, fraud rules, feature flags.
- **UI component trees:** React/Android view hierarchies and diffing.
- **Merkle trees:** integrity verification in Git, blockchains, anti-entropy in Cassandra/Dynamo.

### Architectural use cases 🟡
- Database representation of trees: adjacency list, materialised path, nested sets, closure tables.
- Query plans as operator trees.
- Distributed tracing: spans form a tree rooted at the request.

### Performance use cases 🟡
- Post-order aggregation (sizes, counts) with caching; iterative traversal for untrusted depth; streaming serialization for huge trees.

### Failure scenarios ⚠️
- StackOverflowError on deep nesting, cycles in "tree" data (bad parent pointers) causing infinite loops, O(n²) subtree recomputation, memory growth from wide BFS, inconsistent definitions of height/diameter across teams.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Facts
n nodes → n−1 edges, n+1 nulls · perfect: 2^(h+1)−1 · complete array: children 2i+1, 2i+2 · min height ⌊log₂n⌋, max n−1.

### ⚡ Traversals
Pre: N L R · In: L N R (BST sorted) · Post: L R N · Level: BFS with **size capture**. Iterative: stack (in: go left, pop, go right · pre: push R then L · post: reverse of N R L). Morris: O(1) space, threads predecessor.

### ⚡ Patterns
Return up: height, count, balanced (−1 sentinel), LCA, invert.
Global + return one branch: **diameter**, **max path sum** (clamp gains ≥ 0).
Parameters down: remaining sum, depth, BST bounds.
Backtracking: add / recurse / remove (copy at leaf).

### ⚡ Classics
LCA: null/p/q → return; both sides non-null → node · Path sum: check **leaf** · Min depth: one child ≠ leaf · Build: preorder root + inorder split + HashMap · Serialize: preorder with null markers · Flatten: rightmost of left · Complete count O(log²n).

### ⚡ Complexity
Traversal O(n), stack O(h) (n skewed), BFS O(width).

### ⚡ Traps
Height convention · skew → stack overflow · O(n²) recompute · missing null base · uncopied path lists · assuming BST.

### 🎯 Critical questions
1. Traversals iteratively. 2. Diameter/max path sum pattern. 3. LCA. 4. Balanced in O(n). 5. Build from traversals. 6. Skewed tree risks.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
BINARY TREES: ONE-PAGE SHEET (Java)
==============================================================================
FACTS       n nodes -> n-1 edges, n+1 null ptrs | perfect h: 2^(h+1)-1 nodes | heap array: kids 2i+1, 2i+2
ORDERS      pre N L R | in L N R (BST sorted) | post L R N | level = BFS (capture size first)
ITER        in:  while(cur!=null||!st.isEmpty()){ while(cur!=null){push;cur=cur.left;} cur=pop; visit; cur=cur.right; }
            pre: push root ; pop,visit ; push right THEN left
            post: pre-variant (N,R,L) with addFirst  ->  L,R,N
            Morris: pred=rightmost(cur.left) ; pred.right==null -> thread, go left ; else unthread, visit, go right   O(1) space

HEIGHT      null -> 0 (nodes). consistent!        BALANCED: return -1 sentinel, O(n)
DIAMETER    global = max(global, l + r) ; return 1 + max(l, r)
MAX PATH    gain = max(0, child) ; global = max(global, val + l + r) ; return val + max(l, r) ; init MIN_VALUE
PATH SUM    leaf check (left==null && right==null) ; backtrack: add / recurse / remove ; copy list at the leaf
MIN DEPTH   one child null -> follow the other
LCA         null or p or q -> return ; l && r -> node ; else whichever non-null
BUILD       pre[idx++] = root ; inorder split (HashMap value->index) ; left then right      inorder alone is NOT enough
SERIALIZE   preorder + "#" for null ; deserialize recursively from a token queue
FLATTEN     if left: pred=rightmost(left); pred.right=cur.right; cur.right=cur.left; cur.left=null ; cur=cur.right
COMPLETE N  leftH==rightH ? 2^h-1 : 1+count(L)+count(R)   O(log^2 n)

COMPLEXITY  traversal O(n) ; stack O(h) = O(n) skewed ; BFS O(width)

CRITICAL MISTAKES
  - height convention mix-up      - returning both branches upward
  - O(n^2) height recomputation   - path not copied / not backtracked
  - skewed tree stack overflow    - treating a binary tree as a BST
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Terminology, shapes and basic counting facts.
- Pre/in/post-order and level-order traversals (recursive and iterative).
- The recursion patterns: return value up, global answer + one-branch return, parameters down.
- Height, balanced, diameter, symmetric/same/invert, path sum, LCA.
- Stack depth and skewed-tree behaviour.

### 🟡 P1: Strongly recommended
- Maximum path sum; right side view and zigzag.
- Build from preorder + inorder; serialize/deserialize.
- Flatten to a linked list; count nodes in a complete tree.
- Backtracking for all paths; N-ary and parent-pointer variants.

### 🟢 P2: Advanced differentiators
- Morris traversal and thread-safety implications.
- Binary lifting / Euler tour for fast LCA queries.
- Persistent/immutable trees for concurrent reads.
- Database tree storage patterns (closure table, materialised path).

### ⚪ P3: Specialised
- Merkle trees, tree isomorphism hashing, centroid and heavy-light decomposition.
- Tree automata and AST rewriting.
- Succinct tree representations.`
        }
    ],

    flashcards: [
        { q: "How many edges does a tree with n nodes have?", a: "n - 1 edges." },
        { q: "How many null pointers in a binary tree with n nodes?", a: "n + 1." },
        { q: "Max nodes in a perfect binary tree of height h (edges)?", a: "2^(h+1) - 1." },
        { q: "Inorder traversal of a BST yields?", a: "The values in sorted order." },
        { q: "Iterative preorder: what do you push?", a: "Right child first, then left, so left pops first." },
        { q: "Iterative postorder trick?", a: "Do root-right-left with a stack and reverse the output." },
        { q: "Why capture the queue size in level order?", a: "The queue grows while you process; the size at the start marks the level boundary." },
        { q: "How to check balance in O(n)?", a: "Bottom-up height returning -1 as soon as a subtree is unbalanced." },
        { q: "Diameter: what do you update and what do you return?", a: "Update the global with left + right at each node; return 1 + max(left, right) upward." },
        { q: "Why return only one branch in diameter / max path sum?", a: "A path that continues to the parent can use only one child branch." },
        { q: "Max path sum: why clamp child gains at 0?", a: "A negative branch would reduce the sum: skip it." },
        { q: "Path sum must end where?", a: "At a leaf (both children null)." },
        { q: "Min depth pitfall?", a: "A node with one child is not a leaf: follow the non-null child." },
        { q: "LCA recursion rule?", a: "Return the node if null, p or q; if both sides return non-null the node is the LCA; else return the non-null side." },
        { q: "What defines a tree uniquely?", a: "Inorder plus preorder or postorder (distinct values)." },
        { q: "Preorder + postorder unique when?", a: "Only for full binary trees." },
        { q: "How do you speed up build-from-traversals?", a: "A HashMap from value to inorder index: O(n)." },
        { q: "Serialization format for a binary tree?", a: "Preorder with null markers (or level order with nulls)." },
        { q: "How does flatten work in O(1) space?", a: "Attach the right subtree to the rightmost node of the left subtree, move left to right." },
        { q: "Complexity of counting nodes in a complete tree?", a: "O(log^2 n) by comparing leftmost and rightmost depths." },
        { q: "Morris traversal space and side effect?", a: "O(1) space; temporarily modifies right pointers (restored)." },
        { q: "DFS space for balanced vs skewed trees?", a: "O(log n) vs O(n)." },
        { q: "BFS space?", a: "O(width), up to about n/2 for a perfect tree." },
        { q: "Danger of recursion on trees?", a: "Depth equals height: a skewed tree can cause StackOverflowError." }
    ],

    checklist: {
        Beginner: [
            "I can define depth, height, leaf, level, full, complete and perfect trees.",
            "I can write recursive preorder, inorder and postorder traversals.",
            "I can write level-order traversal with a queue.",
            "I can compute the maximum depth of a tree."
        ],
        Intermediate: [
            "I can write all three DFS traversals iteratively.",
            "I can solve symmetric tree, invert tree and same tree.",
            "I can check balance in O(n) and compute the diameter.",
            "I can solve path sum, path sum II and right side view.",
            "I can find the LCA of two nodes in a binary tree."
        ],
        "Interview-ready": [
            "I can explain the 'answer through the node vs value returned up' pattern.",
            "I can solve maximum path sum including all-negative trees.",
            "I can build a tree from preorder + inorder in O(n) and serialize/deserialize.",
            "I can discuss recursion depth, skewed inputs and iterative fallbacks.",
            "I clarify definitions (height, path, duplicates) before coding."
        ],
        Strong: [
            "I can implement Morris traversal and explain its trade-offs.",
            "I can answer many LCA queries efficiently (binary lifting / Euler tour).",
            "I can choose tree storage patterns in a relational database.",
            "I can fuzz-test tree algorithms against brute-force implementations."
        ]
    }
});
