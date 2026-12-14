import { sheet } from "./util";

// Cheat sheet 2 of 2 for "DSA: Trees". Java solutions. § = backtick, ~~~ = code fence.
export const treesBstHeapsTries = sheet({
    id: "trees-bst-heaps-tries",
    module: "DSA: Trees (2 of 2)",
    title: "BSTs, Balanced Trees, Heaps, Tries, Range-Query Trees & Tree DP",
    blurb: "BST operations and validation, AVL/Red-Black/TreeMap, B-trees in databases, the binary heap and PriorityQueue, tries, Fenwick and segment trees, tree DP, and fast LCA.",
    minutes: 55,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** trees with **extra structure** that buys speed: **BSTs** (ordered search), **balanced trees** (guaranteed O(log n)), **heaps** (fast min/max), **tries** (prefix search), **Fenwick/segment trees** (range queries with updates), plus **tree DP** and fast **LCA** for hierarchy queries.

**Why it exists:** plain binary trees only give you traversal. Adding an **invariant** (order, heap property, prefix sharing) makes lookups, priority operations or range queries logarithmic instead of linear.

**Where it's used:** §TreeMap§/§TreeSet§, §PriorityQueue§ schedulers and top-k, database indexes (B+ trees), autocomplete and routing (tries), analytics over ranges (Fenwick/segment trees), HashMap bucket collisions (red-black trees inside the JDK), hierarchy queries (LCA).

**Why interviewers care:** BST validation/deletion/successor are staples; heaps and tries are core data-structure fluency; and "which structure fits this requirement?" is a design-round question.

**What a 3-5 year developer must know:** the BST invariant and its traps, delete with two children, why unbalanced BSTs degrade, AVL vs Red-Black at a high level, how §TreeMap§/§PriorityQueue§ behave and their complexities, trie operations, when to use Fenwick/segment trees, and a few tree DP patterns.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | BST invariant, search/insert/delete, validation, successor, k-th | 🔴 P0 |
| B | Balanced trees: why, AVL rotations, Red-Black, TreeMap, B-trees | 🔴 P0 |
| C | Binary heap and PriorityQueue: sift up/down, heapify, top-k | 🔴 P0 |
| D | Trie: insert/search/prefix, memory trade-offs | 🔴 P0 |
| E | Tree DP (House Robber III), Path Sum III, LCA for BST and at scale | 🟡 P1 |
| F | Fenwick tree and segment tree (range sum, point update) | 🟡 P1 |

> Sheet 1 covers **binary tree terminology, traversals, recursion patterns, path problems, LCA, construction and serialization**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **BST invariant** | For every node: all left-subtree keys < key < all right-subtree keys | Enables O(h) search | it's about the **whole subtree**, not just children | |
| 🔴 **Inorder successor** | Next larger key | Iteration, range queries | min of right subtree, else nearest ancestor where we went left | |
| 🔴 **Height-balanced** | Subtree heights differ by ≤ 1 (AVL) or within a factor (RB) | Guarantees O(log n) | skewed insertions break plain BSTs | |
| 🔴 **Rotation** | Local restructure preserving inorder order | How AVL/RB rebalance | left / right, single / double | |
| 🔴 **Heap property** | Parent ≤ children (min-heap) | Fast min/max, priority queues | **not** sorted; only parent-child order | |
| 🔴 **Complete tree in an array** | Children of §i§ at §2i+1§, §2i+2§ | Heaps need no pointers | parent §(i-1)/2§ | |
| 🔴 **Sift up / sift down** | Restore the heap property after insert / extract | Core heap operations | O(log n) | |
| 🔴 **Heapify** | Build a heap from an array | O(n), better than n inserts | sift down from §n/2 − 1§ to 0 | |
| 🔴 **Trie (prefix tree)** | Tree where each edge is a character | Prefix queries in O(length) | memory heavy: compress with radix trees | |
| 🟡 **B-tree / B+ tree** | Wide balanced tree with many keys per node | Disk-friendly database indexes | B+ keeps data in linked leaves | |
| 🟡 **Fenwick (BIT)** | Array that stores partial sums by lowest set bit | Prefix sums with updates in O(log n) | needs an invertible operation | |
| 🟡 **Segment tree** | Tree of aggregates over array ranges | Range query + point update | works for any associative operation | |
| 🟡 **Tree DP** | Compute per-node states bottom-up | Optimisation on trees | return a small tuple per node | house robber III |
| 🟢 **Binary lifting** | Ancestors at powers of two | O(log n) LCA / k-th ancestor | O(n log n) preprocessing | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### BST basics 🔴
~~~java
// search: O(h)
TreeNode cur = root;
while (cur != null && cur.val != key) cur = key < cur.val ? cur.left : cur.right;
~~~
- **Insert:** walk down as in search, attach a new leaf. **O(h).**
- **Delete (3 cases):** leaf → remove; **one child** → replace the node with that child; **two children** → copy the **inorder successor** (min of the right subtree) into the node and delete the successor from the right subtree.
- **Inorder successor:** if the node has a right child, the **minimum of the right subtree**; otherwise the **lowest ancestor for which the node is in its left subtree** (search from the root keeping the last node where you went left).
- **Inorder traversal visits keys in sorted order** ⇒ k-th smallest = k-th visited node (stop early).
- **Height** is O(log n) for random insertions but **O(n)** for sorted insertions: plain BSTs don't self-balance.

### Validating a BST 🔴
**Wrong:** checking only §left.val < val < right.val§ (misses a node deeper in a subtree that violates an ancestor). **Right:** pass **bounds** down (§(lo, hi)§ exclusive) with §long§ bounds, **or** run an inorder traversal and check it is **strictly increasing**. Decide up front whether **duplicates** are allowed.

### Other BST classics 🔴
- **LCA in a BST:** walk from the root; if both keys are smaller go left, both larger go right, otherwise the current node is the LCA. **O(h)**, no recursion needed.
- **Sorted array → height-balanced BST:** take the middle as the root and recurse on halves. O(n).
- **BST iterator:** stack of the left spine; §next()§ pops and pushes the left spine of the right child. **O(h) space**, amortised O(1) per call.
- **Two-sum on a BST:** two pointers over the inorder sequence (or two iterators: ascending and descending), or a HashSet.
- **Recover a BST with two swapped nodes:** inorder scan; the first descent (§prev > cur§) marks the first node (§prev§), the last descent marks the second (§cur§); swap their values.

### Balanced trees 🔴
- **AVL:** keeps §|height(left) − height(right)| ≤ 1§ at every node; after insert/delete rebalance with **rotations**: **LL → right rotation**, **RR → left rotation**, **LR → left on the child then right**, **RL → right on the child then left**. Height ≤ ~1.44 log₂ n. Faster lookups, more rotations on writes.
- **Red-Black:** colouring rules (root black, no red-red parent/child, every root-to-null path has the same number of black nodes) give height ≤ 2 log₂(n+1). **Fewer rotations** on writes than AVL; used by Java §TreeMap§/§TreeSet§ and by §HashMap§ for long collision chains (a bucket becomes a tree when it holds ≥ 8 entries and the table has ≥ 64 slots).
- **B-tree / B+ tree:** nodes hold many keys (hundreds), so the tree is very shallow (3-4 levels for millions of rows) and each node maps to a disk page. **B+ tree:** all data in leaves, leaves **linked** for fast range scans (InnoDB, PostgreSQL indexes).
- **Others:** treaps, skip lists (§ConcurrentSkipListMap§ for concurrent sorted maps), splay trees.

### Java collections on trees 🔴
| Class | Structure | Operations |
|---|---|---|
| §TreeMap§ / §TreeSet§ | Red-Black tree | get/put/remove **O(log n)**; §floorKey§, §ceilingKey§, §higherKey§, §lowerKey§, §headMap§, §subMap§, §pollFirstEntry§ |
| §PriorityQueue§ | binary min-heap in an array | §offer§/§poll§ **O(log n)**, §peek§ O(1), §remove(Object)§ **O(n)**, build from a collection O(n); iteration order is **not sorted** |
| §HashMap§ bucket | linked list → red-black tree | treeify at ≥ 8 entries (table ≥ 64) |

### Binary heap 🔴
- **Array layout:** parent §(i − 1) / 2§, children §2i + 1§ and §2i + 2§; it is a **complete** tree.
- **Insert:** append, **sift up** while smaller than the parent. **Extract-min:** move the last element to the root, **sift down** swapping with the smaller child. **O(log n).**
- **Heapify (build-heap):** sift down from §n/2 − 1§ to 0: **O(n)**, because most nodes are near the bottom.
- **Top-k:** keep a **min-heap of size k** for the k largest (O(n log k)); a **max-heap of size k** for the k smallest. **QuickSelect** gives O(n) average. **Median of a stream:** two heaps (max-heap for the lower half, min-heap for the upper half).
- **Not stable:** equal priorities have no guaranteed order (add a sequence number as a tiebreaker).

### Trie 🔴
- Each node has up to |Σ| children (array of 26 or a map) plus an **end-of-word** flag and optionally a **pass count**.
- **Insert / search / startsWith: O(L)** for a word of length L, independent of the number of words.
- Uses: autocomplete, spell-check, dictionary prefix matching, IP routing (longest-prefix match), word search on grids.
- Memory is the cost: use **maps** for large alphabets, **compressed (radix/Patricia) tries**, or DAWGs.

### Range-query trees 🟡
- **Fenwick tree (BIT):** point update and **prefix sum** in O(log n) using the lowest set bit (§i += i & -i§ to update, §i -= i & -i§ to query); range sum = prefix(r) − prefix(l−1). Small and fast; needs an **invertible** operation (sum, xor).
- **Segment tree:** each node stores an aggregate of a range; **query and update in O(log n)** for any associative operation (sum, min, max, gcd); lazy propagation supports range updates. Build O(n), memory ≈ 2n (iterative) or 4n (recursive).

### Tree DP and path counting 🟡
- **House Robber III:** per node return §{take, skip}§: §take = val + skip(left) + skip(right)§, §skip = best(left) + best(right)§ where §best = max(take, skip)§.
- **Path Sum III (any downward path):** DFS with a **prefix-sum map** (count of earlier prefixes equal to §sum − target§), **backtrack** the map entry when leaving the node. O(n).
- **Other:** longest univalue path, binary tree cameras, tree diameter variants (same return-partial pattern as sheet 1).

### LCA at scale 🟡
For many queries: **binary lifting** (§up[k][v]§ = 2^k-th ancestor; O(n log n) preprocess, O(log n) per query) or **Euler tour + RMQ** (O(1) per query). In a BST use the O(h) direct walk.

### Common pitfalls 🔴
- **Validating a BST by comparing only with children.**
- **Using §int§ bounds** (a node equal to §Integer.MIN_VALUE§/§MAX_VALUE§): use §long§ or null bounds.
- **Delete with two children:** forgetting to delete the successor from the right subtree.
- **Plain BST with sorted input** ⇒ linked list: use a balanced structure.
- **Assuming PriorityQueue iterates in order** or that §remove(Object)§ is cheap.
- **Heap: wrong child choice in sift down** (must pick the smaller child for a min-heap).
- **Trie: marking words by "node exists"** instead of an explicit end flag (prefixes are not words).
- **Fenwick indices:** it's 1-based internally; off-by-one when converting from 0-based.
- **Segment tree: confusing inclusive and half-open ranges.**`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### BST delete with two children 🔴
~~~
 delete 5 from:        5                       successor = min of right subtree = 6
                     /   \\                     copy 6 into the node, then delete 6 from the right subtree
                    3     8                            6
                         / \\                         /   \\
                        6   9                       3     8
                                                            \\
                                                             9
 inorder order is preserved: 3 6 8 9
~~~

### The classic validation trap 🔴
~~~
            5
          /   \\
         4     6          each node is fine versus its children,
              / \\         but 3 is in the RIGHT subtree of 5 and 3 < 5 -> NOT a BST
             3   7        bounds: node 3 is checked against (5, 6) -> fails
~~~

### Inorder successor without parent pointers 🔴
~~~
 target p: walk from the root:   if p < cur : succ = cur ; go left      (cur is a candidate: larger than p)
                                 else        go right                    (cur is not larger)
 the last remembered candidate is the smallest key greater than p
~~~

### AVL rotations 🔴
~~~
 LL case (left-heavy, new key in left.left)       rotateRight(y):        y            x
                                                                        / \\          / \\
                                                                       x   C   ->   A   y
                                                                      / \\              / \\
                                                                     A   B            B   C
 LR case: rotateLeft(y.left) first (turns it into LL), then rotateRight(y)
 RR / RL mirror the above. Each rotation is O(1) and preserves the inorder sequence.
~~~

### Heap operations 🔴
~~~
 min-heap array: [1, 3, 2, 7, 4, 5]        tree: 1 -> (3 -> (7,4), 2 -> (5))
 insert 0: append -> [1,3,2,7,4,5,0] ; sift up: 0 < parent(2) swap -> 0 < parent(1) swap -> [0,3,1,7,4,5,2]
 extract-min: take 0 ; move last (2) to root -> [2,3,1,7,4,5] ; sift down: smaller child is 1 -> swap -> [1,3,2,7,4,5]
 each operation walks one root-leaf path: O(log n)
~~~

### Why heapify is O(n) 🔴
~~~
 sift-down cost of a node = its HEIGHT, not its depth
 n/2 nodes have height 0 (cost 0), n/4 have height 1, n/8 have height 2 ...
 total = sum over h of (n / 2^(h+1)) * h = O(n)       (while n separate inserts cost O(n log n))
~~~

### Trie structure 🔴
~~~
 words: "to", "tea", "ted", "ten"            root
                                              |
                                              t
                                             / \\
                                            o*  e
                                               /|\\
                                              a* d* n*          (* = end of word)
 startsWith("te") -> follow t,e : exists -> true ; search("te") -> node exists but not an end -> false
~~~

### Fenwick tree: which range does tree[i] cover? 🟡
~~~
 tree[i] = sum of the last (i & -i) elements ending at i (1-based)
 i=8 (1000b): covers 1..8     i=6 (0110b): covers 5..6     i=7 (0111b): covers 7..7
 prefix(7): tree[7] + tree[6] + tree[4]      (7 -> 6 -> 4 -> 0 by i -= i & -i)
 update(3): tree[3], tree[4], tree[8]         (3 -> 4 -> 8 by i += i & -i)
~~~

### Iterative segment tree (size n, leaves at n..2n-1) 🟡
~~~
 t[n + i] = a[i] ; t[i] = t[2i] + t[2i+1]
 query [l, r): l += n, r += n ; while l < r: if l odd -> take t[l++] ; if r odd -> take t[--r] ; l >>= 1 ; r >>= 1
 each level contributes at most two nodes -> O(log n)
~~~

### Binary lifting 🟡
~~~
 up[0][v] = parent ; up[k][v] = up[k-1][ up[k-1][v] ]      (2^k-th ancestor)
 lca(a, b): lift the deeper node by the depth difference (bits of diff), then
            for k from high to low: if up[k][a] != up[k][b] move both ; answer = parent of a
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Which ordered structure? 🔴
| | Sorted array | Plain BST | AVL | Red-Black (§TreeMap§) | HashMap | Skip list |
|---|---|---|---|---|---|---|
| Search | O(log n) | O(h) (n worst) | **O(log n)** | O(log n) | **O(1)** avg | O(log n) exp. |
| Insert | O(n) | O(h) | O(log n) | O(log n) | O(1) avg | O(log n) exp. |
| Ordered iteration | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| Range / floor / ceiling | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ |
| Worst-case guarantee | ✅ (reads) | ❌ | ✅ | ✅ | ❌ (degenerate) | probabilistic |
| Concurrency friendly | ❌ | ❌ | ❌ | ❌ | partly | ✅ (§ConcurrentSkipListMap§) |

### AVL vs Red-Black 🔴
| | AVL | Red-Black |
|---|---|---|
| Balance | strict (height diff ≤ 1) | looser (≤ 2× shortest path) |
| Max height | ≈ 1.44 log₂ n | ≈ 2 log₂ n |
| Lookups | slightly faster | slightly slower |
| Insert/delete rotations | more | fewer (≤ 2 / ≤ 3 per op) |
| **Best for** | read-heavy | write-heavy (JDK §TreeMap§) |

### Heap vs BST vs sorted array 🔴
| | Binary heap | BST (balanced) | Sorted array |
|---|---|---|---|
| Find min/max | **O(1)** | O(log n) | O(1) |
| Extract min | O(log n) | O(log n) | O(n) (front) |
| Insert | O(log n) | O(log n) | O(n) |
| Search arbitrary key | O(n) | **O(log n)** | O(log n) |
| Sorted traversal | ❌ | ✅ | ✅ |
| Memory | compact (array) | node objects | compact |

### Top-k strategies 🔴
| Method | Time | Space | Notes |
|---|---|---|---|
| Sort all | O(n log n) | O(1)-O(n) | simplest |
| **Min-heap of size k** | **O(n log k)** | O(k) | streaming-friendly |
| QuickSelect | O(n) avg, O(n²) worst | O(1) | mutates the array |
| TreeSet of size k | O(n log k) | O(k) | needs unique keys |
| Counting / bucket | O(n + range) | O(range) | bounded values |

### Prefix search structures 🔴
| | Trie | HashSet of words | Sorted array + binary search | Radix tree |
|---|---|---|---|---|
| Prefix query | **O(L)** | O(n·L) scan | O(L log n) | O(L) |
| Memory | high | moderate | low | lower than trie |
| Ordered output | ✅ (DFS) | ❌ | ✅ | ✅ |
| Dynamic updates | ✅ | ✅ | O(n) | ✅ |

### Range-query structures 🟡
| | Prefix-sum array | Fenwick | Segment tree | Sparse table |
|---|---|---|---|---|
| Build | O(n) | O(n) | O(n) | O(n log n) |
| Point update | O(n) | **O(log n)** | O(log n) | rebuild |
| Range query | **O(1)** | O(log n) | O(log n) | **O(1)** (idempotent ops) |
| Operations | sum | sum/xor (invertible) | any associative | min/max/gcd |
| Range update | ❌ | with tricks | lazy propagation | ❌ |

### Database index trees 🟡
| | B-tree | B+ tree | LSM tree |
|---|---|---|---|
| Data location | all nodes | leaves only | sorted runs on disk |
| Range scans | in-order walk | **linked leaves, fast** | merge of runs |
| Reads / writes | balanced | read-optimised | **write-optimised** |
| Typical | older/file systems | InnoDB, PostgreSQL | RocksDB, Cassandra |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **BST invariant is about whole subtrees;** validate with **bounds** (long) or by checking that **inorder is strictly increasing**.
- **BST ops are O(h);** h = O(log n) only if the tree is balanced; sorted inserts make it O(n).
- **Delete with two children:** replace with the **inorder successor** (or predecessor), then delete that node.
- **Inorder of a BST is sorted.**
- **Heap array indexes:** parent §(i−1)/2§, children §2i+1§, §2i+2§.
- **Heap: insert = sift up, extract = move last to root + sift down (smaller child for a min-heap); heapify is O(n).**
- **PriorityQueue is a min-heap by default;** use a comparator for max-heap; iteration isn't sorted; §remove(Object)§ is O(n).
- **Top-k largest = min-heap of size k;** O(n log k).
- **Trie ops are O(L);** use an **end-of-word flag** (prefix ≠ word).
- **TreeMap/TreeSet: O(log n);** use §floorKey/ceilingKey/higherKey/lowerKey§ for neighbours.
- **AVL rotations:** LL → right, RR → left, LR → left child left then right, RL → right child right then left.
- **Red-Black tree:** root black, no two reds in a row, equal black height on every path; JDK §TreeMap§ and treeified §HashMap§ buckets use it.
- **Databases use B+ trees:** wide nodes ⇒ few disk reads; linked leaves ⇒ fast range scans.

### Important 🟡
- Fenwick tree: update §i += i & -i§, query §i -= i & -i§, 1-based internally.
- Segment tree: O(log n) query/update for any associative operation; lazy propagation for range updates.
- Path Sum III uses a prefix-sum **map with backtracking**.
- Tree DP returns a small tuple per node (e.g. take/skip).
- LCA in a BST needs no recursion: walk until the keys split.
- Heaps aren't stable: add a sequence number for FIFO among equal priorities.
- Median of a stream = two heaps balanced within one element.
- Decide about **duplicates** in BSTs (reject, count, or go to one side consistently).

### Good to know 🟢
- Treaps combine BST order with random heap priorities; skip lists give probabilistic O(log n).
- Splay trees move accessed nodes to the root (amortised O(log n)).
- Radix trees compress chains of single-child trie nodes.
- Merkle trees, k-d trees and R-trees extend the idea to hashing and spatial queries.
- HashMap treeification kicks in at 8 entries per bucket with table size ≥ 64 and reverts at 6.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Structure / operation | Average | Worst | Space |
|---|---|---|---|
| Plain BST search/insert/delete | O(log n) (random) | **O(n)** (sorted input) | O(n) |
| AVL / Red-Black (TreeMap) | O(log n) | **O(log n)** | O(n) |
| BST inorder successor / LCA | O(h) | O(h) | O(1) |
| Binary heap insert / extract-min | O(log n) | O(log n) | O(n) |
| Heap peek | O(1) | O(1) | |
| **Heapify** | **O(n)** | O(n) | O(1) in place |
| PriorityQueue remove(Object) | O(n) | O(n) | |
| Trie insert / search / prefix | O(L) | O(L) | O(total chars × alphabet) |
| Fenwick update / prefix query | O(log n) | O(log n) | O(n) |
| Segment tree build / query / update | O(n) / O(log n) / O(log n) | same | O(2n)-O(4n) |
| Binary lifting preprocess / LCA | O(n log n) / O(log n) | same | O(n log n) |
| Tree DP / Path Sum III | O(n) | O(n) | O(h) |
| Top-k with a size-k heap | O(n log k) | O(n log k) | O(k) |

### Reasoning about cost 🟡
- **log n comes from height:** every operation follows one root-to-leaf path; balancing keeps the height logarithmic.
- **B-trees reduce IO, not comparisons:** fan-out of ~100+ turns log₂ into log₁₀₀ levels (3-4 page reads for millions of keys).
- **Heap vs sort for top-k:** heap wins when k ≪ n or the data streams.
- **Trie cost is independent of the number of words,** but memory is proportional to total characters × child pointers.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | pointer chasing in node-based trees causes cache misses; arrays (heaps, Fenwick, iterative segment trees) are cache-friendly |
| **Memory** | a §TreeMap§ entry costs ~40+ bytes plus key/value objects; tries can blow up with large alphabets |
| **Concurrency** | §TreeMap§ is not thread-safe: use §ConcurrentSkipListMap§ or external locking |
| **Storage** | B+ trees (and LSM trees) are the backbone of database indexes |

### Performance habits 🟡
- Use §PriorityQueue§ with a comparator and avoid §remove(Object)§ in hot loops (use lazy deletion).
- Prefer primitive arrays for heaps/Fenwick/segment trees when possible.
- Pre-size collections if the size is known; bulk-build heaps with heapify.
- For prefix search at scale consider compressed tries or sorted arrays with binary search.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Validate a BST (bounds) 🔴
~~~java
boolean isValidBST(TreeNode root) { return valid(root, Long.MIN_VALUE, Long.MAX_VALUE); }
private boolean valid(TreeNode n, long lo, long hi) {      // keys must lie strictly between lo and hi
    if (n == null) return true;
    if (n.val <= lo || n.val >= hi) return false;
    return valid(n.left, lo, n.val) && valid(n.right, n.val, hi);
}
~~~

### 2. BST search, insert, delete 🔴
~~~java
TreeNode searchBST(TreeNode root, int key) {
    while (root != null && root.val != key) root = key < root.val ? root.left : root.right;
    return root;
}

TreeNode insertIntoBST(TreeNode root, int key) {
    if (root == null) return new TreeNode(key);
    if (key < root.val) root.left = insertIntoBST(root.left, key);
    else if (key > root.val) root.right = insertIntoBST(root.right, key);   // duplicates ignored
    return root;
}

TreeNode deleteNode(TreeNode root, int key) {
    if (root == null) return null;
    if (key < root.val) root.left = deleteNode(root.left, key);
    else if (key > root.val) root.right = deleteNode(root.right, key);
    else {
        if (root.left == null) return root.right;           // zero or one child
        if (root.right == null) return root.left;
        TreeNode succ = root.right;                          // two children: inorder successor
        while (succ.left != null) succ = succ.left;
        root.val = succ.val;
        root.right = deleteNode(root.right, succ.val);
    }
    return root;
}
~~~

### 3. k-th smallest, inorder successor, LCA in a BST 🔴
~~~java
int kthSmallest(TreeNode root, int k) {
    Deque<TreeNode> st = new ArrayDeque<>();
    TreeNode cur = root;
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop();
        if (--k == 0) return cur.val;                        // stop early
        cur = cur.right;
    }
    throw new NoSuchElementException();
}

TreeNode inorderSuccessor(TreeNode root, TreeNode p) {
    TreeNode succ = null;
    while (root != null) {
        if (p.val < root.val) { succ = root; root = root.left; } else root = root.right;
    }
    return succ;
}

TreeNode lcaBST(TreeNode root, TreeNode p, TreeNode q) {
    while (root != null) {
        if (p.val < root.val && q.val < root.val) root = root.left;
        else if (p.val > root.val && q.val > root.val) root = root.right;
        else return root;                                    // keys split here
    }
    return null;
}
~~~

### 4. Sorted array to balanced BST; BST iterator; two-sum on a BST 🟡
~~~java
TreeNode sortedArrayToBST(int[] a) { return build(a, 0, a.length - 1); }
private TreeNode build(int[] a, int lo, int hi) {
    if (lo > hi) return null;
    int mid = lo + (hi - lo) / 2;
    TreeNode n = new TreeNode(a[mid]);
    n.left = build(a, lo, mid - 1);
    n.right = build(a, mid + 1, hi);
    return n;
}

class BSTIterator {
    private final Deque<TreeNode> st = new ArrayDeque<>();
    BSTIterator(TreeNode root) { pushLeft(root); }
    boolean hasNext() { return !st.isEmpty(); }
    int next() { TreeNode n = st.pop(); pushLeft(n.right); return n.val; }
    private void pushLeft(TreeNode n) { while (n != null) { st.push(n); n = n.left; } }
}

boolean findTarget(TreeNode root, int k) {                  // two pointers over the inorder sequence
    List<Integer> in = new ArrayList<>();
    Deque<TreeNode> st = new ArrayDeque<>();
    for (TreeNode cur = root; cur != null || !st.isEmpty(); ) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop(); in.add(cur.val); cur = cur.right;
    }
    int l = 0, r = in.size() - 1;
    while (l < r) {
        long sum = (long) in.get(l) + in.get(r);
        if (sum == k) return true;
        if (sum < k) l++; else r--;
    }
    return false;
}
~~~

### 5. Recover a BST with two swapped nodes 🟡
~~~java
void recoverTree(TreeNode root) {
    TreeNode first = null, second = null, prev = null, cur = root;
    Deque<TreeNode> st = new ArrayDeque<>();
    while (cur != null || !st.isEmpty()) {
        while (cur != null) { st.push(cur); cur = cur.left; }
        cur = st.pop();
        if (prev != null && prev.val > cur.val) {            // a descent in the inorder sequence
            if (first == null) first = prev;
            second = cur;
        }
        prev = cur;
        cur = cur.right;
    }
    int t = first.val; first.val = second.val; second.val = t;
}
~~~

### 6. AVL insertion with rotations 🔴
~~~java
class AvlNode { int key, height = 1; AvlNode left, right; AvlNode(int k) { key = k; } }

int h(AvlNode n) { return n == null ? 0 : n.height; }
void update(AvlNode n) { n.height = 1 + Math.max(h(n.left), h(n.right)); }

AvlNode rotateRight(AvlNode y) {
    AvlNode x = y.left;
    y.left = x.right; x.right = y;
    update(y); update(x);
    return x;
}
AvlNode rotateLeft(AvlNode x) {
    AvlNode y = x.right;
    x.right = y.left; y.left = x;
    update(x); update(y);
    return y;
}

AvlNode insert(AvlNode n, int key) {
    if (n == null) return new AvlNode(key);
    if (key < n.key) n.left = insert(n.left, key);
    else if (key > n.key) n.right = insert(n.right, key);
    else return n;                                           // duplicates ignored
    update(n);
    int balance = h(n.left) - h(n.right);
    if (balance > 1) {                                       // left-heavy
        if (key > n.left.key) n.left = rotateLeft(n.left);   // LR case
        return rotateRight(n);                               // LL case
    }
    if (balance < -1) {                                      // right-heavy
        if (key < n.right.key) n.right = rotateRight(n.right);   // RL case
        return rotateLeft(n);                                // RR case
    }
    return n;
}
~~~

### 7. Min-heap from scratch (sift up/down, heapify) 🔴
~~~java
class MinHeap {
    private int[] a;
    private int size;

    MinHeap() { a = new int[4]; }
    MinHeap(int[] src) {                                     // heapify: O(n)
        a = src.clone(); size = a.length;
        for (int i = size / 2 - 1; i >= 0; i--) siftDown(i);
    }

    void offer(int v) {
        if (size == a.length) a = Arrays.copyOf(a, Math.max(4, size * 2));
        a[size] = v;
        siftUp(size++);
    }
    int peek() { if (size == 0) throw new NoSuchElementException(); return a[0]; }
    int poll() {
        if (size == 0) throw new NoSuchElementException();
        int top = a[0];
        a[0] = a[--size];
        if (size > 0) siftDown(0);
        return top;
    }
    int size() { return size; }

    private void siftUp(int i) {
        while (i > 0) {
            int p = (i - 1) / 2;
            if (a[p] <= a[i]) break;
            swap(i, p); i = p;
        }
    }
    private void siftDown(int i) {
        while (true) {
            int l = 2 * i + 1, r = l + 1, m = i;
            if (l < size && a[l] < a[m]) m = l;              // pick the smaller child
            if (r < size && a[r] < a[m]) m = r;
            if (m == i) break;
            swap(i, m); i = m;
        }
    }
    private void swap(int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
}
~~~

### 8. Top-k with a heap, and TreeMap neighbour queries 🔴
~~~java
int kthLargest(int[] nums, int k) {                          // min-heap of the k largest seen so far
    PriorityQueue<Integer> pq = new PriorityQueue<>();
    for (int x : nums) { pq.offer(x); if (pq.size() > k) pq.poll(); }
    return pq.peek();
}

Integer floorAndCeiling(TreeMap<Integer, String> prices, int x) {
    Integer floor = prices.floorKey(x);                      // greatest key <= x (or null)
    Integer ceil = prices.ceilingKey(x);                     // smallest key >= x (or null)
    return floor != null ? floor : ceil;
}
~~~

### 9. Trie 🔴
~~~java
class Trie {
    private static class Node { Node[] next = new Node[26]; int pass, end; }
    private final Node root = new Node();

    void insert(String w) {
        Node n = root;
        for (char c : w.toCharArray()) {
            int i = c - 'a';
            if (n.next[i] == null) n.next[i] = new Node();
            n = n.next[i];
            n.pass++;
        }
        n.end++;
    }
    boolean search(String w) { Node n = find(w); return n != null && n.end > 0; }
    boolean startsWith(String p) { return find(p) != null; }
    int countPrefix(String p) { Node n = find(p); return n == null ? 0 : n.pass; }   // non-empty p

    private Node find(String s) {
        Node n = root;
        for (char c : s.toCharArray()) { n = n.next[c - 'a']; if (n == null) return null; }
        return n;
    }
}
~~~

### 10. Fenwick tree and iterative segment tree 🟡
~~~java
class Fenwick {
    private final long[] t;
    Fenwick(int n) { t = new long[n + 1]; }
    void add(int i, long delta) { for (i++; i < t.length; i += i & -i) t[i] += delta; }     // 0-based index
    long prefix(int i) { long s = 0; for (i++; i > 0; i -= i & -i) s += t[i]; return s; }  // sum of [0..i]
    long range(int l, int r) { return prefix(r) - (l > 0 ? prefix(l - 1) : 0); }
}

class SegTree {                                              // sum; query on the half-open range [l, r)
    private final int n;
    private final long[] t;
    SegTree(int[] a) {
        n = a.length; t = new long[2 * n];
        for (int i = 0; i < n; i++) t[n + i] = a[i];
        for (int i = n - 1; i > 0; i--) t[i] = t[2 * i] + t[2 * i + 1];
    }
    void set(int p, int v) { for (t[p += n] = v; p > 1; p >>= 1) t[p >> 1] = t[p] + t[p ^ 1]; }
    long query(int l, int r) {
        long s = 0;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if ((l & 1) == 1) s += t[l++];
            if ((r & 1) == 1) s += t[--r];
        }
        return s;
    }
}
~~~

### 11. Tree DP (House Robber III) and Path Sum III 🟡
~~~java
int rob(TreeNode root) { int[] r = robDfs(root); return Math.max(r[0], r[1]); }
private int[] robDfs(TreeNode n) {                          // {take, skip}
    if (n == null) return new int[]{0, 0};
    int[] l = robDfs(n.left), r = robDfs(n.right);
    int take = n.val + l[1] + r[1];
    int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);
    return new int[]{take, skip};
}

int pathSumIII(TreeNode root, int target) {                 // any downward path with the given sum
    Map<Long, Integer> prefix = new HashMap<>();
    prefix.put(0L, 1);
    return countPaths(root, 0L, target, prefix);
}
private int countPaths(TreeNode n, long sum, int target, Map<Long, Integer> prefix) {
    if (n == null) return 0;
    sum += n.val;
    int res = prefix.getOrDefault(sum - target, 0);
    prefix.merge(sum, 1, Integer::sum);
    res += countPaths(n.left, sum, target, prefix) + countPaths(n.right, sum, target, prefix);
    prefix.merge(sum, -1, Integer::sum);                     // backtrack
    return res;
}
~~~

### 12. LCA with binary lifting (many queries) 🟡
~~~java
class LcaBinaryLifting {
    private final int log;
    private final int[][] up;
    private final int[] depth;

    LcaBinaryLifting(int[] parent) {                         // parent[root] == root; parent[i] < i for i != root
        int n = parent.length, l = 1;
        while ((1 << l) < n) l++;
        log = l; up = new int[log][n]; depth = new int[n];
        for (int v = 0; v < n; v++) { up[0][v] = parent[v]; depth[v] = parent[v] == v ? 0 : depth[parent[v]] + 1; }
        for (int k = 1; k < log; k++) for (int v = 0; v < n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
    }

    int lca(int a, int b) {
        if (depth[a] < depth[b]) { int t = a; a = b; b = t; }
        int diff = depth[a] - depth[b];
        for (int k = 0; k < log; k++) if (((diff >> k) & 1) == 1) a = up[k][a];
        if (a == b) return a;
        for (int k = log - 1; k >= 0; k--) if (up[k][a] != up[k][b]) { a = up[k][a]; b = up[k][b]; }
        return up[0][a];
    }
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Validate a Binary Search Tree.", a: "Pass exclusive bounds down (§long§ to survive §Integer.MIN/MAX§ values), or check that an inorder traversal is strictly increasing. Comparing only with the direct children is wrong: a deep node can violate an ancestor. **O(n) / O(h).** Clarify duplicates.", follow: ["Show a counter-example to the child-only check.", "Why long bounds?"] },
                        { q: "Search, insert and delete in a BST.", a: "Search/insert walk down by comparison, O(h). Delete: leaf → drop; one child → splice; two children → copy the inorder successor's value and delete the successor from the right subtree. All **O(h)**, which is O(n) for a degenerate tree.", follow: ["Predecessor instead of successor?"] },
                        { q: "Kth smallest element in a BST.", a: "Inorder traversal with early exit after k nodes (iterative stack). **O(h + k) time, O(h) space.** If the tree is queried and updated often, store subtree sizes in nodes for O(h) order statistics.", follow: ["Follow-up with frequent updates?"] },
                        { q: "Sorted array to a height-balanced BST.", a: "Pick the middle as root, recurse on the halves. **O(n).** Guarantees heights differ by at most 1.", follow: ["Sorted linked list version?"] },
                        { q: "Lowest common ancestor in a BST.", a: "Walk from the root: both keys smaller → left, both larger → right, otherwise the current node is the LCA. **O(h), O(1) space**, no recursion.", follow: ["What if the keys might be missing?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Inorder successor of a node in a BST.", a: "If the node has a right child, the minimum there. Otherwise search from the root remembering the last node where you went left. **O(h).**", follow: ["With parent pointers?"] },
                        { q: "Implement a BST iterator with O(h) memory.", a: "Keep a stack of the left spine; §next()§ pops, then pushes the left spine of the popped node's right child. Amortised **O(1) per call**, O(h) space.", follow: ["Why amortised O(1)?"] },
                        { q: "Kth largest element in an array.", a: "Min-heap of size k: offer each value and poll when the size exceeds k; the top is the answer. **O(n log k) / O(k).** QuickSelect is O(n) average. Sorting is O(n log n).", follow: ["Streaming data?", "Which is best for k close to n?"] },
                        { q: "Implement a Trie (insert, search, startsWith).", a: "Nodes with 26 children (or a map), an end-of-word flag/counter, optional pass counts. All operations **O(L)**. A word is present only if the end flag is set, since prefixes of words are not words.", follow: ["Unicode alphabet?", "Memory optimisations?"] },
                        { q: "Two Sum IV on a BST.", a: "Inorder list + two pointers (O(n) time/space), or two iterators (ascending and descending) for O(h) space; a HashSet also works.", follow: ["How do two iterators avoid the list?"] },
                        { q: "House Robber III (no two directly linked nodes).", a: "Tree DP returning {take, skip} per node: take = val + skip(left) + skip(right); skip = best(left) + best(right). **O(n).** The naive recursion without state is exponential.", follow: ["Why do we need a pair?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Recover a BST where two nodes were swapped.", a: "Inorder scan tracking the previous node: the first descent (§prev > cur§) gives the first node (§prev§); the last descent gives the second node (§cur§); swap values. Adjacent swaps produce only one descent. **O(n) / O(h)** (O(1) with Morris).", follow: ["Why one descent for adjacent nodes?"] },
                        { q: "Why do we need balanced BSTs, and how does AVL keep balance?", a: "A plain BST degrades to O(n) on sorted inserts. AVL keeps |height(left) − height(right)| ≤ 1; after an insert it walks back up updating heights and fixes the first violated node with rotations: LL → right rotation, RR → left rotation, LR → left on the child then right, RL → right on the child then left. Each rotation is O(1) and preserves inorder order.", follow: ["AVL vs Red-Black?"] },
                        { q: "How does a heap work and why is heapify O(n)?", a: "A complete tree stored in an array with the heap property. Insert sifts up, extract moves the last element to the root and sifts down, both O(log n). Heapify sifts down from the last internal node; most nodes are near the leaves and sift only a few levels, so the total is O(n), not O(n log n).", follow: ["Why is the cost proportional to height, not depth?"] },
                        { q: "Path Sum III: count downward paths with a given sum.", a: "DFS with a running sum and a HashMap of prefix-sum counts; at each node add §map[sum − target]§, then insert the current sum, recurse, and **remove** it when returning (backtracking). **O(n).** The brute force is O(n²) for skewed trees. Use §long§ sums.", follow: ["Why backtrack the map?"] },
                        { q: "Fast LCA for millions of queries on a static tree.", a: "Binary lifting: precompute 2^k-th ancestors in O(n log n), lift the deeper node to the same depth, then lift both while their ancestors differ; answer in O(log n). Euler tour + sparse table gives O(1) per query.", follow: ["Memory cost?", "Offline alternative (Tarjan)?"] },
                        { q: "Median of a data stream.", a: "Two heaps: a max-heap for the lower half and a min-heap for the upper half, sizes differing by at most one. Median is the larger top or the average of both tops. **O(log n) per insert, O(1) median.**", follow: ["Sliding window median?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Choose a structure for a leaderboard that supports score updates and top-N queries.", a: "A sorted structure keyed by (score, id): §TreeMap§/§TreeSet§ gives O(log n) updates and ordered iteration for top-N; Redis sorted sets implement a similar skip list + hash. A heap alone cannot update arbitrary entries efficiently; use lazy deletion or an indexed heap.", follow: ["Millions of users?", "Ranking of a given user?"] },
                        { q: "Build autocomplete for a product catalogue.", a: "A trie (or sorted array + binary search for the prefix range) with per-node top suggestions precomputed by popularity; a radix tree reduces memory; for large scale use a search engine (n-gram/prefix indexes). Updates via incremental inserts and periodic rebuilds.", follow: ["Typos?", "Ranking suggestions?"] },
                        { q: "Why do databases use B+ trees rather than binary trees?", a: "Disk access is by page: a B+ tree node fills a page with hundreds of keys, so lookups touch 3-4 pages for millions of rows, and linked leaves make range scans sequential. A binary tree would need ~20+ random reads.", follow: ["What about write-heavy workloads?", "LSM trees?"] },
                        { q: "Maintain running totals per time bucket with frequent updates and range queries.", a: "A Fenwick tree (or segment tree) over buckets: point updates and prefix/range sums in O(log n), versus O(n) updates for a prefix-sum array. Use a segment tree when you need min/max or range updates.", follow: ["Persistent/range-update needs?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Ordered lookups become slow after sorted bulk inserts",
                    body: `**Problem:** a custom BST-based index slows down dramatically after importing sorted data.

**Possible causes**
- A plain BST degenerates into a linked list (height n).

**Investigation**
- Measure tree height and per-operation depth; check the insertion order.

**Solutions**
- Use a self-balancing structure (§TreeMap§, AVL/Red-Black), or bulk-build from sorted data with the middle-element method, or shuffle input.

**Trade-offs:** balanced trees add per-insert overhead and complexity; bulk building needs all data upfront.`
                },
                {
                    title: "PriorityQueue-based scheduler is slow or unfair",
                    body: `**Problem:** cancelling tasks and re-prioritising is slow; equal-priority tasks run in random order.

**Possible causes**
- §remove(Object)§ is O(n); heaps aren't stable; priority changes require removal and re-insertion.

**Investigation**
- Profile the queue operations; check the cancellation rate and queue size.

**Solutions**
- Lazy deletion (mark cancelled, skip on poll), a sequence-number tiebreaker, an indexed heap or a §TreeSet§ for updates, or a delay queue for time-based tasks.

**Trade-offs:** lazy deletion grows memory until polled; indexed structures cost more per operation.`
                },
                {
                    title: "Autocomplete or routing trie consumes too much memory",
                    body: `**Problem:** a trie with millions of entries uses gigabytes of heap.

**Possible causes**
- Array-of-26 child pointers per node; Unicode alphabets; no compression; per-node object overhead.

**Investigation**
- Heap dump: node count, average children per node, depth distribution.

**Solutions**
- Radix/Patricia tries, map-based or sorted-array children, double-array tries, or a sorted array with binary search for static dictionaries; move to a search service.

**Trade-offs:** compressed structures are harder to update and implement.`
                },
                {
                    title: "Thread-safety problems with TreeMap or a custom tree",
                    body: `**Problem:** random exceptions, lost updates or corrupted ordering under concurrent access.

**Possible causes**
- §TreeMap§/§TreeSet§ aren't thread-safe; rotations during concurrent reads/writes.

**Investigation**
- Reproduce with a multi-threaded test; look for §ConcurrentModificationException§ or inconsistent iteration.

**Solutions**
- §ConcurrentSkipListMap§, read-write locks, immutable copy-on-write snapshots, or confine the structure to a single thread/actor.

**Trade-offs:** skip lists use more memory and give weaker snapshot semantics; locks limit throughput.`
                },
                {
                    title: "Range sums over a large series are recomputed from scratch",
                    body: `**Problem:** a dashboard recomputes sums over arbitrary ranges with O(n) loops on every request while values keep changing.

**Possible causes**
- No incremental structure; prefix sums go stale on each update.

**Investigation**
- Profile request latency vs series length; check the ratio of updates to queries.

**Solutions**
- Fenwick tree (sums) or segment tree (min/max/other aggregates), or time-bucketed rollups.

**Trade-offs:** tree structures add complexity and O(log n) per operation; for static data a prefix-sum array is simpler.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "A BST is valid if each node is between its children." | Every node must respect **all ancestors**: use bounds or inorder. |
| "int bounds are fine." | Values equal to §Integer.MIN_VALUE§/§MAX_VALUE§ break them: use §long§. |
| "BST operations are O(log n)." | O(h): O(n) if the tree is skewed. |
| "Delete just removes the node." | Two children need the successor/predecessor replacement. |
| "A heap is sorted." | Only the parent-child relation holds; the array isn't sorted. |
| "PriorityQueue iteration is sorted." | It prints in heap order: poll repeatedly for sorted output. |
| "PriorityQueue.remove(x) is O(log n)." | O(n): search plus removal; use lazy deletion. |
| "Building a heap is O(n log n)." | Heapify is O(n). |
| "Max-heap needs a different class." | §new PriorityQueue<>(Comparator.reverseOrder())§. |
| "Trie search: node exists means the word exists." | Need an end-of-word marker. |
| "Tries are always space efficient." | Memory heavy for large alphabets; compress or use maps. |
| "AVL and Red-Black are the same." | AVL is stricter (faster reads), RB does fewer rotations (faster writes). |
| "TreeMap is thread-safe." | Use §ConcurrentSkipListMap§ or locking. |
| "Fenwick indices start at 0." | Internally 1-based; convert carefully. |
| "Segment tree ranges: inclusive and half-open mixed." | Pick one convention and keep it. |
| "Interview mistake: forgetting duplicates policy in BST questions." | Ask: reject, count, or place consistently on one side. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (BST invariant? duplicates? balanced? static or dynamic? sizes) → Brute force → Which invariant gives the speed-up? → Structure choice and operations → Code → Edge cases (empty, one node, skew, duplicates, extremes) → Complexity (time and memory)**

### Example: "Validate a binary search tree."
**⛔ Weak answer**
> "I'll check that the left child is smaller and the right child is larger than the node, recursively."

Why weak: wrong: it misses violations deeper in the tree.

**✅ Strong answer**
> "A BST requires every key in the left subtree to be smaller and every key in the right subtree to be larger than the node, so checking only the children is not enough: a value deep in the right subtree could be smaller than the root. I'll pass a valid open interval down: the root can be anything, the left child must be strictly less than the root's value (so I tighten the upper bound), and the right child strictly greater (tightening the lower bound). A node is invalid if its value is outside the interval. I'll use long bounds so Integer.MIN_VALUE and MAX_VALUE as node values still work, and I'll ask whether duplicates are allowed; if they are, the comparison becomes non-strict on one side. An equivalent approach is an inorder traversal checking that values strictly increase. Both are O(n) time and O(h) space; the inorder version can use an iterative stack to avoid deep recursion. Edge cases: empty tree, single node, extreme values and skewed trees."

### Drills
- **State the invariant** for BST, heap, trie and AVL in one sentence each.
- **Dry-run** deletion with two children and a heap extract.
- **Draw** the four AVL rotation cases.
- **Compare** two structures for the same requirement (TreeMap vs heap vs sorted array).
- **Explain** why databases use B+ trees.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Ordered maps/sets:** §TreeMap§ for price tiers, time ranges, floor/ceiling lookups, interval bookkeeping.
- **Schedulers and rate limiters:** §PriorityQueue§/§DelayQueue§ for timers, retries, event simulation.
- **Top-k and leaderboards:** heaps, sorted sets (Redis ZSET: skip list + hash).
- **Autocomplete, routing and filtering:** tries/radix trees (URL routers, IP longest-prefix match, ACL rules).

### Production use cases 🟡
- **Database indexes:** B+ trees (InnoDB, PostgreSQL), LSM trees (RocksDB, Cassandra).
- **HashMap internals:** red-black bins for collision resistance.
- **Analytics:** Fenwick/segment trees for rolling aggregates, histograms, order statistics.
- **Hierarchy queries:** LCA for org charts, category trees, permission inheritance.

### Architectural use cases 🟡
- **File systems:** B-tree/B+ tree metadata (ext4 HTree, NTFS, ZFS).
- **Search engines:** tries/FSTs for term dictionaries (Lucene's FST), skip lists in posting lists.
- **Distributed systems:** Merkle trees for anti-entropy, consistent hashing rings as sorted structures.

### Performance use cases 🟡
- Bulk build with heapify or from sorted data; use arrays for cache-friendly heaps and Fenwick trees; precompute LCA tables for static hierarchies.

### Failure scenarios ⚠️
- Degenerate BSTs under ordered input, O(n) removals from PriorityQueue, trie memory explosions, non-thread-safe tree maps under concurrency, mismatched comparator and equals semantics (TreeSet drops "duplicates"), stale prefix sums.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ BST
Invariant over **whole subtrees** · validate with long bounds (or strictly increasing inorder) · ops O(h) (skew ⇒ O(n)) · delete: 0/1 child splice, 2 children → successor · successor: right-min, else last "went left" ancestor · LCA: first node where keys split.

### ⚡ Balanced
AVL: |h diff| ≤ 1, rotations LL→R, RR→L, LR→L then R, RL→R then L · Red-Black: fewer rotations, JDK TreeMap/HashMap bins · B+ tree: wide nodes, linked leaves (databases).

### ⚡ Heap
Array: parent (i−1)/2, kids 2i+1, 2i+2 · insert sift up · extract: last→root, sift down (smaller child) · heapify O(n) · PriorityQueue: min-heap, remove(Object) O(n), not sorted on iteration · top-k = min-heap size k · median = two heaps.

### ⚡ Trie
O(L) insert/search/prefix · end flag (prefix ≠ word) · memory: compress/radix.

### ⚡ Range trees
Fenwick: update i += i&-i, query i -= i&-i, 1-based · Segment tree: any associative op, O(log n), iterative [l, r).

### ⚡ Tree DP / paths
House Robber III {take, skip} · Path Sum III prefix map + backtrack · binary lifting LCA O(log n).

### ⚡ Traps
Child-only BST check · int bounds · skewed BST · heap not sorted · PQ remove O(n) · trie end flag · Fenwick off-by-one · TreeMap not thread-safe.

### 🎯 Critical questions
1. Validate BST. 2. Delete node. 3. AVL rotations. 4. Heap ops/heapify O(n). 5. Trie. 6. Why B+ trees in databases.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
TREES: BST / HEAP / TRIE / RANGE TREES: ONE-PAGE SHEET (Java)
==============================================================================
BST         left < node < right for WHOLE subtrees ; inorder = sorted ; ops O(h) (skewed -> O(n))
VALIDATE    valid(n, long lo, long hi): n.val<=lo || n.val>=hi -> false ; recurse (lo,val),(val,hi)
DELETE      leaf: null | one child: return child | two: copy successor (min of right), delete it from right subtree
SUCCESSOR   while(root!=null){ if(p.val<root.val){succ=root;root=root.left;} else root=root.right; }
LCA (BST)   both < node -> left ; both > node -> right ; else node
ITERATOR    stack of left spine ; next(): pop, pushLeft(right) ; O(h) space, amortised O(1)

AVL         |h(L)-h(R)|<=1 ; LL: rotR | RR: rotL | LR: rotL(child) then rotR | RL: rotR(child) then rotL
RED-BLACK   root black, no red-red, equal black height ; TreeMap/TreeSet ; HashMap bin treeify at >=8 entries & table>=64
B+ TREE     wide nodes (page-sized), data in linked leaves ; DB indexes

HEAP        parent (i-1)/2 ; kids 2i+1, 2i+2 ; offer: siftUp | poll: last->root, siftDown(smaller child)
            heapify: i=n/2-1..0 siftDown -> O(n) | PriorityQueue: min-heap, remove(Object) O(n), iteration unsorted
TOP-K       k largest: min-heap size k  O(n log k) | median: max-heap(lower) + min-heap(upper)
TRIE        node: children[26], end flag (pass count) ; insert/search/startsWith O(L) ; prefix != word
FENWICK     add: for(i++; i<=n; i+=i&-i) | prefix: for(i++; i>0; i-=i&-i) | 1-based inside
SEGTREE     t[n+i]=a[i] ; t[i]=t[2i]+t[2i+1] ; query [l,r): l+=n,r+=n; if(l&1) s+=t[l++]; if(r&1) s+=t[--r]; l>>=1; r>>=1
TREE DP     rob: take = val + skipL + skipR ; skip = max(L) + max(R)
PATH SUM 3  prefix-sum map, add map[sum-target], put sum, recurse, remove sum (backtrack), long sums
LCA SCALE   binary lifting up[k][v] ; depth equalise then lift while ancestors differ ; O(log n)/query

CRITICAL MISTAKES
  - BST check against children only    - int bounds
  - skewed plain BST                   - PriorityQueue.remove(Object) in hot path
  - trie word vs prefix                - TreeMap shared across threads
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- BST invariant, search/insert/delete, validation, successor, k-th smallest, LCA in a BST.
- Why balancing matters; AVL rotations at a conceptual level; §TreeMap§ complexities.
- Binary heap operations, heapify O(n), §PriorityQueue§ behaviour, top-k.
- Trie insert/search/prefix.
- B+ trees as database indexes (why wide nodes).

### 🟡 P1: Strongly recommended
- BST iterator, two-sum on a BST, sorted array to BST, recover BST.
- Median of a stream with two heaps; kth largest strategies.
- Tree DP (House Robber III) and Path Sum III.
- Fenwick and segment trees; Red-Black vs AVL trade-offs.
- Concurrent alternatives (§ConcurrentSkipListMap§).

### 🟢 P2: Advanced differentiators
- Binary lifting / Euler tour LCA; lazy propagation segment trees.
- Radix tries, LSM trees vs B+ trees, HashMap treeification details.
- Indexed heaps and lazy deletion for schedulers.

### ⚪ P3: Specialised
- Treaps, splay trees, skip list internals, k-d trees, R-trees.
- Persistent segment trees and wavelet trees.
- Heavy-light decomposition, centroid decomposition.`
        }
    ],

    flashcards: [
        { q: "BST invariant?", a: "Every key in the left subtree is smaller and every key in the right subtree is larger than the node (whole subtrees)." },
        { q: "Why does checking only the children fail to validate a BST?", a: "A deeper node can violate an ancestor's bound." },
        { q: "How to validate a BST?", a: "Pass (lo, hi) bounds down using long, or check that inorder is strictly increasing." },
        { q: "BST delete with two children?", a: "Replace with the inorder successor (min of right subtree) and delete the successor from the right subtree." },
        { q: "Inorder successor without parent pointers?", a: "Walk from the root; when going left remember that node; the last remembered node is the successor." },
        { q: "BST operations complexity?", a: "O(h): O(log n) when balanced, O(n) when skewed." },
        { q: "LCA in a BST?", a: "The first node where p and q fall on different sides (or equal the node)." },
        { q: "AVL balance condition?", a: "Subtree heights differ by at most 1 at every node." },
        { q: "AVL LR case fix?", a: "Rotate the left child left, then rotate the node right." },
        { q: "AVL vs Red-Black?", a: "AVL is stricter (faster reads); Red-Black does fewer rotations (faster writes), used by TreeMap." },
        { q: "When does HashMap use a tree for a bucket?", a: "When the bucket has 8 or more entries and the table has at least 64 slots." },
        { q: "Why B+ trees in databases?", a: "Wide nodes match disk pages (few reads) and linked leaves make range scans sequential." },
        { q: "Heap array index formulas?", a: "Parent (i-1)/2; children 2i+1 and 2i+2." },
        { q: "How does extract-min work?", a: "Move the last element to the root and sift down, swapping with the smaller child." },
        { q: "Complexity of building a heap from an array?", a: "O(n) with bottom-up heapify." },
        { q: "PriorityQueue.remove(Object) complexity?", a: "O(n)." },
        { q: "Top-k largest with a heap?", a: "Keep a min-heap of size k: O(n log k)." },
        { q: "Median of a stream?", a: "Two heaps: max-heap for the lower half, min-heap for the upper half." },
        { q: "Trie operation cost?", a: "O(L) for insert, search and prefix queries, independent of the number of words." },
        { q: "Why a trie needs an end-of-word flag?", a: "A prefix of a stored word is not necessarily a stored word." },
        { q: "Fenwick tree update and query loops?", a: "Update: i += i & -i; query: i -= i & -i (1-based)." },
        { q: "Segment tree vs Fenwick?", a: "Segment trees support any associative operation and range updates; Fenwick is smaller and simpler but needs invertible operations." },
        { q: "House Robber III state?", a: "Per node return {take, skip}: take = val + skip(left) + skip(right); skip = best(left) + best(right)." },
        { q: "Path Sum III technique?", a: "DFS with a prefix-sum count map and backtracking of the current prefix." }
    ],

    checklist: {
        Beginner: [
            "I can search and insert in a BST and explain why inorder is sorted.",
            "I know the array layout and basic operations of a binary heap.",
            "I can use TreeMap, TreeSet and PriorityQueue correctly.",
            "I can explain what a trie is and what it is used for."
        ],
        Intermediate: [
            "I can validate a BST correctly and delete a node with two children.",
            "I can find the k-th smallest and the inorder successor in a BST.",
            "I can solve kth largest with a heap and explain O(n log k).",
            "I can implement a trie with insert, search and startsWith.",
            "I can implement a BST iterator."
        ],
        "Interview-ready": [
            "I can explain AVL rotations and compare AVL with Red-Black trees.",
            "I can explain why heapify is O(n) and PriorityQueue's limitations.",
            "I can solve recover-BST, Path Sum III and House Robber III.",
            "I can choose between heap, TreeMap, sorted array and HashMap for a requirement.",
            "I can explain why databases use B+ trees."
        ],
        Strong: [
            "I can implement Fenwick and segment trees and know when to use each.",
            "I can design autocomplete, leaderboards and schedulers with the right trees.",
            "I can answer LCA queries at scale with binary lifting or Euler tour.",
            "I can fuzz-test tree structures against reference implementations."
        ]
    }
});
