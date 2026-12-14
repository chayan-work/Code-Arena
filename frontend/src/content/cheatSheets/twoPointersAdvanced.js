import { sheet } from "./util";

// Cheat sheet 2 of 2 for "DSA: Two Pointers". Java solutions. § = backtick, ~~~ = code fence.
export const twoPointersAdvanced = sheet({
    id: "two-pointers-fast-slow-merge",
    module: "DSA: Two Pointers (2 of 2)",
    title: "Two Pointers: Fast/Slow, Linked Lists, Merging & k-Sum",
    blurb: "Floyd's cycle detection and its proof, middle/nth-from-end on linked lists, intersection, merging and intersecting sorted sequences, k-sum, and the merge patterns behind sorted joins, reconciliation and external sort.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** the second half of the two-pointer family: **fast/slow pointers** (different speeds over the same structure), **gap pointers** (one starts k steps ahead), and **one pointer per sequence** (merging, intersecting, diffing sorted data).

**Why it exists:** linked lists have no random access and no length, so the array tricks don't apply; relative speed and fixed gaps give you the **middle**, the **n-th from the end**, **cycles** and **intersections** in O(n) time and **O(1) space**. For sorted sequences, advancing the pointer at the smaller element yields linear-time merge/intersect/diff.

**Where it's used:** cycle detection, finding the duplicate in an array, linked-list manipulation, merge step of merge sort, sorted-merge joins in databases, reconciliation between two sorted feeds, k-way merge in external sort, k-sum.

**Why interviewers care:** linked-list problems are a staple, and Floyd's algorithm tests whether you can **prove** a result, not just memorise it. Merge patterns link directly to database and data-pipeline thinking.

**What a 3-5 year developer must know:** Floyd cycle detection (including finding the cycle start and **why** it works), middle node and n-th from end, reverse a list, merge two sorted lists/arrays, intersection of lists, interval intersections, k-sum recursion, and k-way merge with a heap.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Fast/slow: middle, cycle detection, cycle start (Floyd) | 🔴 P0 |
| B | Gap pointers: n-th node from the end | 🔴 P0 |
| C | Linked list basics: reverse, merge two sorted lists, dedupe | 🔴 P0 |
| D | Intersection of two lists; palindrome list | 🔴 P0 |
| E | Merging/intersecting/diffing sorted arrays; interval intersection | 🔴 P0 |
| F | k-sum recursion; k-way merge; Floyd on arrays (find duplicate, happy number) | 🟡 P1 |

> Sheet 1 covers **opposite-end pointers, read/write compaction, Dutch flag and merging arrays in place**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Fast/slow pointers** | Two pointers with speeds 2 and 1 | Middle, cycle detection without extra memory | fast stops at §null§ if no cycle | tortoise and hare |
| 🔴 **Floyd's algorithm** | Detect a cycle, then locate its start | O(n) time, O(1) space | reset one pointer to head, move both by 1 | linked list cycle II |
| 🔴 **Gap pointers** | Advance one pointer n steps first | n-th from end in one pass | then move both until the lead hits the end | remove nth from end |
| 🔴 **Dummy (sentinel) head** | Fake node before the real head | Uniform handling of head removal/insertion | return §dummy.next§ | merge lists |
| 🔴 **Pointer per sequence** | One index/node per sorted input | Linear merge/intersect/diff | advance the pointer at the smaller key | merge sorted arrays |
| 🔴 **Merge step** | Take the smaller front element | Core of merge sort, sorted joins | stable if ties take from the left | merge two lists |
| 🔴 **List reversal** | Iteratively flip §next§ pointers | Needed for palindrome, reorder, k-group | keep §prev§, §cur§, §next§ | reverse list |
| 🟡 **Cycle length** | Steps to return to the meeting point | Extra information from Floyd | loop once after meeting | |
| 🟡 **Implicit linked list** | Array values act as "next" pointers | Floyd works on functions §f(x)§ | find duplicate, happy number | |
| 🟡 **Sorted-merge join** | Join two key-sorted inputs with pointers | Database join algorithm | handle duplicate key runs | |
| 🟢 **k-way merge** | Merge k sorted inputs with a min-heap | External sort, log merging | O(N log k) | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Linked list node (Java) 🔴
~~~java
class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }
~~~

### Middle of a linked list 🔴
~~~java
ListNode slow = head, fast = head;
while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
// slow = middle (second middle for even length)
~~~
When fast reaches the end, slow has covered half the distance.

### Cycle detection (Floyd) and the cycle start 🔴
- **Detect:** move §slow§ by 1 and §fast§ by 2. If they meet there is a cycle; if §fast§ reaches §null§ there isn't. **O(n) / O(1)**.
- **Why they must meet:** once both are inside the cycle, the gap between them shrinks by 1 each step (fast gains 1), so it reaches 0 and cannot skip over.
- **Find the start:** after they meet, put a pointer at §head§ and move it and §slow§ **one step at a time**; they meet at the cycle entry.
- **Proof sketch:** let §a§ = distance head → entry, §b§ = entry → meeting point, §c§ = cycle length. Slow travelled §a + b§, fast travelled §a + b + m·c§ = **2(a + b)** ⇒ §a + b = m·c§ ⇒ **§a = m·c − b§**. So walking §a§ steps from the meeting point (inside the cycle) lands exactly on the entry, the same as walking §a§ from the head.
- **Cycle length:** after the meeting, advance one pointer until it returns to the meeting node.

### n-th node from the end (gap pointers) 🔴
Advance §fast§ **n** steps from a **dummy** head, then move §fast§ and §slow§ together until §fast.next == null§; §slow.next§ is the node to remove. One pass, O(1). The dummy handles removing the head.

### Reverse a linked list 🔴
~~~java
ListNode prev = null, cur = head;
while (cur != null) { ListNode nxt = cur.next; cur.next = prev; prev = cur; cur = nxt; }
return prev;
~~~

### Palindrome linked list 🔴
Find the middle with fast/slow, **reverse the second half**, compare it with the first half (optionally restore the list). **O(n) / O(1).**

### Intersection of two lists 🔴
Two pointers, each switches to the **other list's head** when it hits the end. Both then travel §lenA + lenB§ nodes and meet at the intersection (or both reach §null§). **O(m+n) / O(1).** Alternative: compute lengths and align.

### Merge two sorted lists / arrays 🔴
Dummy head + tail pointer; append the smaller front node; attach the remainder. **O(m+n)**; **stable** if ties take from the first list. Arrays: one index per array writing into a result (or from the back in place, see sheet 1).

### Intersect / union / diff sorted sequences 🔴
| Operation | Rule at each step (§i§ in A, §j§ in B) |
|---|---|
| **Intersection** | equal → emit, both++; else advance the smaller |
| **Union (merge, unique)** | take the smaller; if equal take once and advance both |
| **Difference A−B** | smaller in A → emit; equal → both++; smaller in B → j++ |
| **Reconciliation (what differs)** | smaller side is "only in that feed"; equal → match |
| **Interval intersection** | overlap §[max(starts), min(ends)]§ if valid; advance the interval that **ends first** |

### Sorted-merge join 🟡
Both inputs sorted by the join key: advance the smaller key; on equal keys take the **run** of equal keys on each side and emit the cross product. O(n + m + output), no hashing or index needed; the input sort may dominate.

### k-sum 🟡
Sort once; recurse on k until 2-sum with opposite pointers; skip duplicates at **each level**. **O(n^(k−1)).** Use §long§ for sums.

### Floyd on implicit lists 🟡
- **Find the duplicate** in §n+1§ numbers within §[1, n]§ (no modification, O(1) space): treat §i → a[i]§ as a linked list; the duplicate is the **cycle entry**.
- **Happy number:** repeated "sum of squares of digits"; it either reaches 1 or enters a cycle: detect with fast/slow.

### k-way merge 🟡
Min-heap of (value, list index, element index): pop the smallest, push the next from the same list: **O(N log k)** time, O(k) heap. This is the merge phase of external merge sort.

### Common pitfalls 🔴
- **Null checks in fast/slow:** loop on §fast != null && fast.next != null§.
- **Losing the next pointer** while reversing (save §next§ first).
- **Forgetting the dummy head** when the head can be removed.
- **Moving pointers inside a cycle without bounds** when no cycle exists.
- **Intersection by value instead of reference** (compare nodes with §==§, not §.val§).
- **Merge: forgetting the remainder** of the non-empty list.
- **Join with duplicate keys** emitting the wrong number of pairs (need the cross product of runs).
- **Starting fast one step off** and changing the middle choice (first vs second middle).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Floyd: meeting and entry 🔴
~~~
 head -> 1 -> 2 -> 3 -> 4 -> 5
                    ^         |
                    |_________|        a = 2 (head to entry 3), cycle length c = 3

 slow: 1 2 3 4 5 3 ...                   fast: 1 3 5 4 3 5 ...   (they meet at node 4)
 meeting point is b = 1 steps past the entry
 a = m*c - b  ->  2 = 1*3 - 1 : walking 2 steps from the meeting node (4 -> 5 -> 3) hits the entry,
                                walking 2 from head (1 -> 2 -> 3) hits the same node.
~~~
**Why fast can't jump over slow:** inside the cycle fast gains exactly 1 node per step, so the distance reduces by 1 each iteration and must hit 0.

### Middle node: the speed argument 🔴
~~~
 1 -> 2 -> 3 -> 4 -> 5            fast ends at 5.next==null  -> slow at 3 (true middle)
 1 -> 2 -> 3 -> 4                 fast becomes null          -> slow at 3 (second middle)
 when fast has walked the whole list (n steps), slow has walked n/2
~~~

### n-th from end with a gap 🔴
~~~
 list: d -> 1 -> 2 -> 3 -> 4 -> 5      n = 2 (remove 4)
 fast starts at d and moves 2 steps: fast = 2
 move both until fast.next == null:   fast = 5, slow = 3
 slow.next (4) is the target ; slow.next = slow.next.next
 the gap of n nodes between them stays constant, so when fast is at the end, slow is n+1 from the end
~~~

### Intersection trick (switch heads) 🔴
~~~
 A:  a1 a2 \
             c1 c2 c3          lenA = 5 (a1 a2 c1 c2 c3), lenB = 6 (b1 b2 b3 c1 c2 c3)
 B:  b1 b2 b3 /
 pointer pA walks A then B ; pB walks B then A : both walk lenA + lenB steps in total
 so after the switch they are aligned and meet at c1 (or both reach null together)
~~~

### Merge two sorted lists 🔴
~~~
 dummy -> [] ; tail = dummy
 l1: 1 -> 4 -> 6      l2: 2 -> 3 -> 7
 pick 1 (l1) ; pick 2 (l2) ; pick 3 (l2) ; pick 4 (l1) ; pick 6 (l1) ; l1 empty -> tail.next = l2 remainder (7)
 result: 1 2 3 4 6 7  (reuses nodes, O(1) extra space)
~~~

### Sorted-merge join with duplicate keys 🟡
~~~
 L keys: 1 2 2 4        R keys: 2 2 2 5
 i->2 (L idx1), j->2 (R idx0): equal
   run in L: [1,2] (2 rows) ; run in R: [0,1,2] (3 rows)
   emit 2 x 3 = 6 pairs, then jump past both runs
 smaller key side advances when keys differ
~~~

### Interval intersection 🟡
~~~
 A = [0,2] [5,10] [13,23]        B = [1,5] [8,12] [15,24]
 [0,2] ∩ [1,5] = [1,2]   -> A[0] ends first (2<5) -> i++
 [5,10] ∩ [1,5] = [5,5]  -> B[0] ends first (5<10) -> j++
 [5,10] ∩ [8,12] = [8,10] ...   always advance the interval that ends first; it can't overlap anything later
~~~

### k-way merge 🟡
~~~
 heap holds the current head of each of k sorted lists
 pop min -> append to output -> push that list's next element
 N total elements, each pushed/popped once at O(log k) -> O(N log k)
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Cycle detection approaches 🔴
| Approach | Time | Space | Finds entry | Notes |
|---|---|---|---|---|
| HashSet of visited nodes | O(n) | O(n) | ✅ (first repeat) | simplest |
| **Floyd (fast/slow)** | **O(n)** | **O(1)** | ✅ (second phase) | needs a node graph with one outgoing edge |
| Marking nodes (mutating) | O(n) | O(1) | ✅ | modifies the data: usually not allowed |
| Brent's algorithm | O(n) | O(1) | ✅ | fewer steps, rarely asked |

### Linked list tasks 🔴
| Task | Technique | Time | Space |
|---|---|---|---|
| Middle node | fast/slow | O(n) | O(1) |
| Cycle? / entry | Floyd | O(n) | O(1) |
| n-th from end | gap pointers + dummy | O(n) one pass | O(1) |
| Palindrome | middle + reverse half | O(n) | O(1) |
| Intersection | switch heads / length align | O(m+n) | O(1) |
| Merge two sorted | dummy + tail | O(m+n) | O(1) |
| Reverse | prev/cur/next | O(n) | O(1) |
| Remove duplicates (sorted) | cur/cur.next | O(n) | O(1) |

### Merging approaches 🔴
| Inputs | Technique | Time | Space |
|---|---|---|---|
| 2 sorted arrays → new array | pointer per array | O(m+n) | O(m+n) |
| 2 sorted arrays, buffer in first | from the back | O(m+n) | O(1) |
| 2 sorted lists | dummy + tail | O(m+n) | O(1) |
| **k sorted inputs** | min-heap | **O(N log k)** | O(k) |
| k sorted, pairwise | divide and conquer | O(N log k) | O(1)-O(log k) |
| Concatenate + sort | sort | O(N log N) | varies |

### Set operations on sorted sequences 🔴
| Operation | Pointer rule | Time | Alternative |
|---|---|---|---|
| Intersection | equal → emit; advance smaller | O(m+n) | HashSet O(m+n) memory |
| Difference | advance, emit unmatched | O(m+n) | HashSet |
| Merge unique | take smaller, dedupe | O(m+n) | TreeSet O((m+n) log) |
| When pointers win | already sorted, streaming, O(1) space | | |
| When hashing wins | unsorted, random lookups | | |

### Join algorithms 🟡
| | Nested loop | Hash join | **Sorted-merge join** |
|---|---|---|---|
| Needs sorted input | ❌ | ❌ | ✅ (or sort first) |
| Time | O(n·m) | O(n+m) | O(n+m) after sort |
| Memory | O(1) | O(smaller side) | O(1) (+ sort) |
| Good for | tiny inputs, indexed lookups | one small side | large pre-sorted/range joins |

### Same-direction fast/slow vs opposite-end vs sliding window 🟡
| | Fast/slow | Opposite ends | Sliding window |
|---|---|---|---|
| Moves | same direction, different speed | towards each other | both forward, window constraint |
| Data | linked structure / functional graph | sorted/symmetric array | contiguous range |
| Typical result | cycle, middle, nth from end | pair, palindrome | longest/shortest subarray |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Floyd:** slow +1, fast +2; meet ⇒ cycle; reset one pointer to head, move both +1 ⇒ they meet at the **cycle entry**. Proof: **a = m·c − b**.
- **Loop condition for fast:** §fast != null && fast.next != null§.
- **Middle:** when fast finishes, slow is the middle (**second** middle for even length with this loop).
- **n-th from end:** dummy head, advance fast n steps, move both until §fast.next == null§, delete §slow.next§.
- **Always use a dummy head** when the head may change.
- **Reverse:** save §next§ before overwriting §cur.next§.
- **Intersection:** compare **references**, switch to the other head at the end: both walk §lenA + lenB§.
- **Merge:** append the smaller front, then attach the **remainder**; ties from the first list keep it stable.
- **Sorted intersection:** equal → emit and advance both; else advance the **smaller**.
- **Interval intersection:** overlap = §[max(starts), min(ends)]§ when §lo <= hi§; advance the one that ends first.
- **k-sum:** sort once, recurse to 2-sum, skip duplicates at every level, §long§ sums.
- **Palindrome list:** find middle → reverse second half → compare (restore if input must remain intact).

### Important 🟡
- Floyd works on any structure with a deterministic "next" (array as function §i → a[i]§, digit-square map).
- Find duplicate requires values in §[1, n]§ with n+1 elements; no mutation, O(1) space.
- Merge join must handle **runs of duplicate keys** (cross product).
- k-way merge via heap costs O(N log k); divide and conquer merging pairs has the same bound.
- Merge sort's merge step is exactly the two-list merge; stability relies on taking from the left on ties.
- Recursion on long lists risks §StackOverflowError§: prefer iterative solutions.
- Singly linked list deletion needs the **previous** node.

### Good to know 🟢
- Brent's cycle detection is an alternative to Floyd with fewer comparisons.
- Doubly linked lists and §LinkedList§ in Java still don't give you O(1) middle access.
- In production, prefer arrays/§ArrayList§ for cache locality; linked lists mostly appear in interviews and low-level structures (LRU caches, queues).
- Reconciliation between sorted feeds is the same loop as merge/diff.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Problem | Brute force | Pointers | Space |
|---|---|---|---|
| Middle of list | O(n) two passes | **O(n)** one pass | O(1) |
| Cycle detection | O(n) with a set | **O(n)** Floyd | **O(1)** vs O(n) |
| Cycle start | O(n) with a set | O(n) Floyd | O(1) |
| n-th from end | two passes | **one pass** | O(1) |
| Palindrome list | O(n) with a copy | O(n) | O(1) |
| List intersection | O(m·n) or set O(m+n) | **O(m+n)** | O(1) |
| Merge two sorted | O(m+n) | O(m+n) | O(1) lists / O(m+n) arrays |
| Interval intersection | O(m·n) | **O(m+n)** | O(output) |
| k-sum | O(n^k) | **O(n^(k−1))** | O(k) |
| k-way merge | O(N log N) sort | **O(N log k)** | O(k) |
| Find duplicate (Floyd) | O(n) with a set | O(n) | O(1) |

### Reasoning about cost 🟡
- Floyd: at most **O(n)** steps; the meeting happens within the first loop around the cycle, and the entry-finding phase walks ≤ n steps.
- One-pass solutions are still two traversals' worth of pointer moves; the win is **space** and a single scan of the data.
- Heap-based k-way merge: log k per element, versus log N for a full sort.
- Linked lists are cache-unfriendly: constant factors are much worse than arrays even with equal big-O.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | merge loops are branchy but sequential; sorted-merge joins stream with no hash table |
| **Memory** | O(1) merges/diffs enable processing inputs larger than RAM (external sort, streaming joins) |
| **IO** | sequential reads of sorted runs; k-way merge reads k streams in parallel |
| **Scalability** | partition by key, sort runs independently, merge: the basis of MapReduce shuffles and LSM-tree compaction |

### Performance habits 🟡
- Prefer iterative to recursive for long lists.
- Avoid boxing in hot merge loops; use primitive arrays.
- For huge data use buffered, sequential reads; limit k by merging in passes.
- Use §removeIf§/compaction rather than node-by-node removal on arrays.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Linked list cycle detection 🔴
~~~java
boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) return true;
    }
    return false;
}
~~~

### 2. Cycle start (Floyd phase 2) 🔴
~~~java
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {
            ListNode p = head;
            while (p != slow) { p = p.next; slow = slow.next; }
            return p;
        }
    }
    return null;
}
~~~

### 3. Middle node 🔴
~~~java
ListNode middleNode(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    return slow;
}
~~~

### 4. Remove n-th node from the end 🔴
~~~java
ListNode removeNthFromEnd(ListNode head, int n) {        // precondition: 1 <= n <= length
    ListNode dummy = new ListNode(0);
    dummy.next = head;
    ListNode fast = dummy, slow = dummy;
    for (int i = 0; i < n; i++) fast = fast.next;
    while (fast.next != null) { fast = fast.next; slow = slow.next; }
    slow.next = slow.next.next;
    return dummy.next;
}
~~~

### 5. Reverse list and palindrome list 🔴
~~~java
ListNode reverse(ListNode head) {
    ListNode prev = null, cur = head;
    while (cur != null) { ListNode nxt = cur.next; cur.next = prev; prev = cur; cur = nxt; }
    return prev;
}

boolean isPalindromeList(ListNode head) {
    if (head == null || head.next == null) return true;
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; }
    ListNode second = reverse(slow), p1 = head, p2 = second;
    boolean ok = true;
    while (p2 != null) { if (p1.val != p2.val) { ok = false; break; } p1 = p1.next; p2 = p2.next; }
    reverse(second);                                       // optional: restore the second half
    return ok;
}
~~~
(After restoring, the middle node's §next§ points back correctly, so the list is intact.)

### 6. Intersection of two lists 🔴
~~~java
ListNode getIntersectionNode(ListNode headA, ListNode headB) {
    ListNode a = headA, b = headB;
    while (a != b) {
        a = (a == null) ? headB : a.next;
        b = (b == null) ? headA : b.next;
    }
    return a;                                              // intersection node or null
}
~~~

### 7. Merge two sorted lists and dedupe a sorted list 🔴
~~~java
ListNode mergeTwoLists(ListNode l1, ListNode l2) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (l1 != null && l2 != null) {
        if (l1.val <= l2.val) { tail.next = l1; l1 = l1.next; }      // <= keeps it stable
        else                  { tail.next = l2; l2 = l2.next; }
        tail = tail.next;
    }
    tail.next = (l1 != null) ? l1 : l2;
    return dummy.next;
}

ListNode deleteDuplicates(ListNode head) {                 // keep one copy of each value
    ListNode cur = head;
    while (cur != null && cur.next != null) {
        if (cur.val == cur.next.val) cur.next = cur.next.next; else cur = cur.next;
    }
    return head;
}
~~~

### 8. Find the duplicate number (Floyd on an array) 🟡
~~~java
int findDuplicate(int[] a) {                               // n+1 values in [1, n]
    int slow = a[0], fast = a[0];
    do { slow = a[slow]; fast = a[a[fast]]; } while (slow != fast);
    slow = a[0];
    while (slow != fast) { slow = a[slow]; fast = a[fast]; }
    return slow;
}
~~~

### 9. Happy number (cycle detection on a number sequence) 🟡
~~~java
boolean isHappy(int n) {
    int slow = n, fast = next(n);
    while (fast != 1 && slow != fast) { slow = next(slow); fast = next(next(fast)); }
    return fast == 1;
}
private int next(int n) { int s = 0; while (n > 0) { int d = n % 10; s += d * d; n /= 10; } return s; }
~~~

### 10. Interval list intersections 🟡
~~~java
int[][] intervalIntersection(int[][] A, int[][] B) {
    List<int[]> res = new ArrayList<>();
    int i = 0, j = 0;
    while (i < A.length && j < B.length) {
        int lo = Math.max(A[i][0], B[j][0]), hi = Math.min(A[i][1], B[j][1]);
        if (lo <= hi) res.add(new int[]{lo, hi});
        if (A[i][1] < B[j][1]) i++; else j++;              // advance the one that ends first
    }
    return res.toArray(new int[0][]);
}
~~~

### 11. Intersect, merge-unique and diff of sorted arrays 🔴
~~~java
int[] intersect(int[] a, int[] b) {                        // multiset intersection of sorted arrays
    List<Integer> out = new ArrayList<>();
    int i = 0, j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] == b[j]) { out.add(a[i]); i++; j++; }
        else if (a[i] < b[j]) i++; else j++;
    }
    return out.stream().mapToInt(Integer::intValue).toArray();
}

int[] mergeUnique(int[] a, int[] b) {                      // sorted union without duplicates
    List<Integer> out = new ArrayList<>();
    int i = 0, j = 0;
    while (i < a.length || j < b.length) {
        int v = (j >= b.length || (i < a.length && a[i] <= b[j])) ? a[i] : b[j];
        if (out.isEmpty() || out.get(out.size() - 1) != v) out.add(v);
        if (i < a.length && a[i] == v) i++;
        if (j < b.length && b[j] == v) j++;
    }
    return out.stream().mapToInt(Integer::intValue).toArray();
}

List<List<Integer>> reconcile(int[] a, int[] b) {          // [onlyInA, onlyInB], multiset semantics
    List<Integer> onlyA = new ArrayList<>(), onlyB = new ArrayList<>();
    int i = 0, j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] == b[j]) { i++; j++; }
        else if (a[i] < b[j]) onlyA.add(a[i++]); else onlyB.add(b[j++]);
    }
    while (i < a.length) onlyA.add(a[i++]);
    while (j < b.length) onlyB.add(b[j++]);
    return List.of(onlyA, onlyB);
}
~~~

### 12. Sorted-merge join with duplicate keys (returns index pairs) 🟡
~~~java
List<int[]> mergeJoin(int[] left, int[] right) {           // both sorted by key; emits (leftIdx, rightIdx)
    List<int[]> out = new ArrayList<>();
    int i = 0, j = 0;
    while (i < left.length && j < right.length) {
        if (left[i] < right[j]) i++;
        else if (left[i] > right[j]) j++;
        else {
            int key = left[i], iEnd = i, jEnd = j;
            while (iEnd < left.length && left[iEnd] == key) iEnd++;
            while (jEnd < right.length && right[jEnd] == key) jEnd++;
            for (int x = i; x < iEnd; x++) for (int y = j; y < jEnd; y++) out.add(new int[]{x, y});
            i = iEnd; j = jEnd;
        }
    }
    return out;
}
~~~

### 13. k-sum (generic, sorted + recursion) 🟡
~~~java
List<List<Integer>> fourSum(int[] a, int target) {
    Arrays.sort(a);
    return kSum(a, 0, 4, target);
}

private List<List<Integer>> kSum(int[] a, int start, int k, long target) {
    List<List<Integer>> res = new ArrayList<>();
    if (start >= a.length) return res;
    if (k == 2) {
        int l = start, r = a.length - 1;
        while (l < r) {
            long sum = (long) a[l] + a[r];
            if (sum == target) {
                res.add(List.of(a[l], a[r]));
                l++; r--;
                while (l < r && a[l] == a[l - 1]) l++;
                while (l < r && a[r] == a[r + 1]) r--;
            } else if (sum < target) l++; else r--;
        }
        return res;
    }
    for (int i = start; i < a.length - k + 1; i++) {
        if (i > start && a[i] == a[i - 1]) continue;
        for (List<Integer> sub : kSum(a, i + 1, k - 1, target - a[i])) {
            List<Integer> list = new ArrayList<>();
            list.add(a[i]);
            list.addAll(sub);
            res.add(list);
        }
    }
    return res;
}
~~~

### 14. Merge k sorted arrays with a min-heap 🟡
~~~java
int[] mergeK(int[][] lists) {
    int total = 0;
    for (int[] l : lists) total += l.length;
    int[] out = new int[total];
    PriorityQueue<int[]> pq = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));   // {value, list, index}
    for (int li = 0; li < lists.length; li++) if (lists[li].length > 0) pq.offer(new int[]{lists[li][0], li, 0});
    int k = 0;
    while (!pq.isEmpty()) {
        int[] top = pq.poll();
        out[k++] = top[0];
        int li = top[1], idx = top[2] + 1;
        if (idx < lists[li].length) pq.offer(new int[]{lists[li][idx], li, idx});
    }
    return out;
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Find the middle of a linked list.", a: "Fast/slow pointers: slow +1, fast +2; when fast reaches the end slow is in the middle (second middle for even length). **O(n) time, O(1) space**, one pass without knowing the length.", follow: ["How do you get the first middle instead?"] },
                        { q: "Detect a cycle in a linked list.", a: "Floyd's tortoise and hare: if fast and slow ever meet there is a cycle; if fast hits null there isn't. **O(n) / O(1)**. A HashSet of visited nodes also works but uses O(n) space.", follow: ["Why must they meet?"] },
                        { q: "Merge two sorted linked lists.", a: "Dummy head and a tail pointer; append the smaller front node and advance; attach the leftover list at the end. **O(m+n) / O(1)**; take from the first list on ties for stability.", follow: ["Recursive version and its risk?"] },
                        { q: "Reverse a linked list.", a: "Iterate with §prev§, §cur§ and a saved §next§, flipping §cur.next = prev§. **O(n) / O(1).** The recursive version uses O(n) stack.", follow: ["Reverse between positions m and n?"] },
                        { q: "Remove duplicates from a sorted linked list.", a: "Walk with §cur§: if §cur.val == cur.next.val§ unlink the next node, otherwise advance. **O(n) / O(1).**", follow: ["Remove all values that are duplicated?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Linked List Cycle II: find where the cycle starts.", a: "Run Floyd to the meeting point, then reset one pointer to the head and move both one step at a time; they meet at the entry. Because §a = m·c − b§: the distance from head to entry equals the distance from the meeting point to the entry going around the cycle (mod the cycle length). **O(n) / O(1).**", follow: ["Prove it.", "Find the cycle length?"] },
                        { q: "Remove the n-th node from the end in one pass.", a: "Dummy head; advance §fast§ n steps; move §fast§ and §slow§ together until §fast.next == null§; unlink §slow.next§. The dummy handles removal of the head. **O(n) / O(1).**", follow: ["What if n > length?"] },
                        { q: "Intersection of Two Linked Lists.", a: "Two pointers, each continuing on the other list's head after reaching its end; both walk §lenA + lenB§ steps and meet at the intersection node (or both become null). Compare references, not values. **O(m+n) / O(1).**", follow: ["Why do they align?", "Alternative with lengths?"] },
                        { q: "Palindrome Linked List in O(1) space.", a: "Find the middle, reverse the second half, compare with the first half, optionally restore. **O(n) / O(1).** A stack or array copy is simpler but uses O(n).", follow: ["Why restore the list?"] },
                        { q: "Intersection of two sorted arrays / merge unique / diff.", a: "Pointer per array; equal → emit and advance both; otherwise advance the smaller. Union takes the smaller and dedupes; diff emits unmatched elements. **O(m+n).** Use a HashSet only when unsorted.", follow: ["Handling duplicates (multiset)?"] },
                        { q: "Interval List Intersections.", a: "Two pointers over two sorted, disjoint interval lists: overlap is §[max starts, min ends]§ if valid; advance the interval that ends first. **O(m+n).**", follow: ["What if intervals overlap within a list?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Find the Duplicate Number without modifying the array and in O(1) space.", a: "Treat §i → a[i]§ as a linked list: with n+1 values in [1, n] there is a cycle, and the duplicate is the cycle's entry. Floyd phase 1 finds a meeting point, phase 2 finds the entry. **O(n) / O(1).** Alternatives: binary search on the value range (O(n log n)) or sorting (modifies).", follow: ["Why is there a cycle?", "Why is index 0 safe as a start?"] },
                        { q: "Happy Number.", a: "The sequence of digit-square sums either reaches 1 or loops. Use fast/slow on the sequence (or a HashSet) to detect the loop. **O(log n) per step, O(1) space** with Floyd.", follow: ["Why can't it grow forever?"] },
                        { q: "4Sum / k-sum.", a: "Sort, recurse down to 2-sum with opposite pointers, skipping duplicates at every level; sums in §long§. **O(n^(k−1)).**", follow: ["Early exits to prune?"] },
                        { q: "Merge k sorted lists/arrays.", a: "Min-heap of the current head of each list: pop the smallest, push its successor. **O(N log k) / O(k)**. Alternative: merge pairs repeatedly (divide and conquer), also O(N log k).", follow: ["Compare to merging one by one."] },
                        { q: "Sorted-merge join on two key-sorted inputs.", a: "Pointers advance on the smaller key; on equal keys gather the runs on both sides and emit the cross product. **O(n + m + output)**. Needs sorted inputs (or an input sort).", follow: ["When does the hash join win?"] },
                        { q: "Reorder list (L0 → Ln → L1 → Ln−1 ...).", a: "Find the middle, reverse the second half, interleave the two halves. **O(n) / O(1)**; combines three two-pointer techniques.", follow: ["What are the three steps?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Reconcile two sorted feeds (e.g. bank vs ledger) and report what's missing on each side.", a: "One pointer per feed: equal → matched; smaller on a side → 'only in that feed'. **O(m+n) / O(1)** extra, streaming-friendly. Handle duplicates (multiset) and near-matches (amount tolerance) explicitly.", follow: ["How do you handle unsorted feeds?", "Very large files?"] },
                        { q: "Sort a file much larger than memory.", a: "External merge sort: sort chunks that fit in memory into runs on disk, then k-way merge the runs with a min-heap using buffered sequential reads. O(N log N) overall with sequential IO. Increase k (fan-in) to reduce passes.", follow: ["How many passes?"] },
                        { q: "Detect a loop in a chain of dependencies or redirects without extra memory.", a: "If each item has one 'next' (redirect chain, singly linked structure), use Floyd. For general dependency graphs (multiple outgoing edges) use DFS with colours or Kahn's algorithm.", follow: ["Cycle in a general graph?"] },
                        { q: "Merge the results of N paginated, individually sorted shard queries.", a: "K-way merge with a heap over shard cursors, streaming the first page lazily; fetch the next page from a shard only when its head is consumed. Be careful with global ordering ties (use a tiebreaker key).", follow: ["Deep pagination cost?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Reconciliation job loads both datasets into memory and runs out of heap",
                    body: `**Problem:** nightly matching of two large extracts uses HashMaps of everything and hits OOM.

**Possible causes**
- Hash-based comparison keeps one full side in memory.

**Investigation**
- Heap dump shows giant maps; check whether both extracts can be sorted by the business key.

**Solutions**
- Sort both by key (database ORDER BY or external sort) and reconcile with a streaming two-pointer pass; emit mismatches as you go.

**Trade-offs:** requires sorted/canonical keys and a sort step; much lower memory and fully streaming.`
                },
                {
                    title: "Redirect or reference chain hangs a request thread",
                    body: `**Problem:** a resolver following "next" references (aliases, redirects, parent pointers) loops forever for some data.

**Possible causes**
- A cycle introduced by bad data or a race; no hop limit or visited tracking.

**Investigation**
- Thread dumps show a thread spinning in the resolver; inspect the offending records for cycles.

**Solutions**
- Detect cycles (Floyd or visited set), cap hops, validate on write, and return a clear error.

**Trade-offs:** a visited set uses memory but gives the path for diagnostics; Floyd is O(1) space.`
                },
                {
                    title: "Linked-list based code overflows the stack or is slow",
                    body: `**Problem:** a recursive list utility fails with §StackOverflowError§ on long lists, or a §LinkedList§-heavy service is slower than expected.

**Possible causes**
- Recursion depth = list length; node-by-node pointer chasing causes cache misses.

**Investigation**
- Stack trace depth; profile cache misses; compare with array-backed structures.

**Solutions**
- Make algorithms iterative; use §ArrayList§/§ArrayDeque§ where random access or locality matters; keep linked structures for O(1) splice use cases (LRU).

**Trade-offs:** iterative code is slightly less elegant but safe and faster.`
                },
                {
                    title: "Sorted-merge join returns wrong row counts with duplicate keys",
                    body: `**Problem:** the join emits too few or too many rows when keys repeat.

**Possible causes**
- Advancing both pointers on equality (skipping the cross product), or never resetting the right pointer for each left row in a run.

**Investigation**
- Test with duplicate keys on both sides (§2,2§ vs §2,2,2§ ⇒ 6 rows) and compare with a nested-loop oracle.

**Solutions**
- Identify the run of equal keys on each side, emit the cross product, then advance both past the runs.

**Trade-offs:** the cross product can be large for skewed keys: cap or aggregate if appropriate.`
                },
                {
                    title: "Merging many sorted shard results is slow",
                    body: `**Problem:** a search service concatenates all shard results and sorts them, so latency grows with shard count and page depth.

**Possible causes**
- O(N log N) sort over everything instead of merging already-sorted shard outputs.

**Investigation**
- Profile sort time; check how many items each shard returns beyond what the page needs.

**Solutions**
- K-way merge with a heap, fetch only top-N per shard, lazy cursors; use a deterministic tiebreaker.

**Trade-offs:** heap merge saves CPU but deep pagination still needs more data from each shard.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Fast/slow only finds cycles." | Also middle, n-th from end variants, duplicates via implicit lists, happy numbers. |
| "§while (fast.next != null)§ is enough." | Also check §fast != null§ (even length) to avoid NPE. |
| "Fast and slow might skip over each other." | Inside a cycle fast gains exactly 1 per step, so they must meet. |
| "The meeting point is the cycle start." | It's somewhere in the cycle; reset one pointer to head to find the entry. |
| "Compare node values for intersection." | Intersection means the same **node** (reference), not equal values. |
| "Edit the list without a dummy head." | Head removal/insertion becomes a special case: use a dummy. |
| "Reverse without saving next." | You lose the rest of the list. |
| "Merge: stop when one list ends." | Attach the remainder of the other list. |
| "Merge join: advance both pointers on equal keys." | With duplicates you must emit the cross product of runs. |
| "Recursion is fine for long lists." | Depth = length: stack overflow risk. |
| "Linked lists are faster for insert/delete in Java." | Finding the position is O(n) and cache-unfriendly; usually ArrayList wins. |
| "HashSet cycle detection is the optimal solution." | Floyd uses O(1) space. |
| "Find duplicate can modify the array." | The classic constraints forbid modification: use Floyd/binary search. |
| "k-way merge by merging lists one after another is fine." | That is O(N·k); use a heap or pairwise divide and conquer. |
| "Interview mistake: not restoring or stating mutation of the input." | Say whether you mutate the list (palindrome) and restore if needed. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (singly/doubly linked? cycle possible? mutate allowed? sorted?) → Brute force (set/copy) → Which pointer relationship gives the answer? → Dummy head / null handling → Code → Dry run on even and odd lengths → Complexity**

### Example: "Detect a cycle and return where it starts."
**⛔ Weak answer**
> "I'll use a HashSet of visited nodes, or Floyd's algorithm."

Why weak: no explanation, no complexity, no justification of the second phase.

**✅ Strong answer**
> "The simple way is a HashSet of visited nodes: the first repeat is the entry, O(n) time and O(n) space. With O(1) space I'd use Floyd's algorithm: slow moves one step, fast moves two; if fast reaches null there's no cycle, otherwise they meet inside the cycle. To find the entry, I reset one pointer to the head and move both one step at a time. Let a be the distance from the head to the entry, b the distance from the entry to the meeting point, and c the cycle length. Slow walked a + b and fast walked twice that, so a + b is a multiple of c, which means a equals a multiple of c minus b: walking a steps from the meeting point lands on the entry, exactly like walking a steps from the head. Time is O(n) and space O(1). Edge cases: empty list, single node with no cycle, a self-loop, and the cycle starting at the head."

### Drills
- **Prove Floyd** (meeting and entry) on a whiteboard in under two minutes.
- **Dry-run** middle-node on lengths 1, 2, 3, 4.
- **Draw** the head-switching trick for list intersection.
- **State** why the dummy head simplifies deletion.
- **Explain** how the merge step connects merge sort, sorted joins and external sort.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Reconciliation/diff** between two sorted feeds or exports (payments, inventory, audit).
- **Sorted-merge joins** and range joins in databases and ETL.
- **Merging sorted shard/page results** for search and listing APIs.
- **Cycle detection** in redirect chains, alias resolution, parent pointers, linked structures.

### Production use cases 🟡
- **External merge sort** for data larger than memory (database sorts, log processing).
- **LSM-tree compaction** (Cassandra, RocksDB): k-way merge of sorted SSTables.
- **Log merging** across servers by timestamp.
- **Deduplication** of sorted streams.

### Architectural use cases 🟡
- MapReduce/Spark shuffle and merge of sorted partitions.
- Kafka-style consumers merging ordered partitions by timestamp or offset.
- Cache implementations (LRU) built on linked lists with O(1) splice.
- Garbage collectors and memory allocators using Floyd-like cycle checks in free lists/debug tooling.

### Performance use cases 🟡
- Streaming algorithms with O(1) memory; sequential IO instead of random lookups; avoid building hash tables for already sorted data.

### Failure scenarios ⚠️
- Infinite loops on cyclic data, off-by-one in merge boundaries, wrong join cardinality with duplicate keys, unbounded memory when merging without streaming, stack overflow on recursive list code, subtle tie-breaking bugs causing unstable ordering across merges.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Fast/slow
slow +1, fast +2 · loop §fast != null && fast.next != null§ · **middle** = slow at end · **cycle** = meet · **entry**: reset one to head, both +1, meet at entry (**a = m·c − b**).

### ⚡ Gap pointers
Dummy head · fast moves n · move both until fast.next == null · delete slow.next.

### ⚡ Linked list toolkit
Reverse (prev/cur/next) · palindrome = middle + reverse half · intersection = switch heads (compare **references**) · merge = dummy + tail + remainder · dedupe sorted: cur.next skip.

### ⚡ Sorted sequences
Intersection: equal emit, else advance smaller · union: smaller, dedupe · diff: unmatched side · interval intersect: [max starts, min ends], advance the one that **ends first** · merge join: runs of equal keys → cross product.

### ⚡ Bigger tools
k-sum: sort, recurse to 2-sum, skip dups at each level, long · k-way merge: heap, O(N log k) · Floyd on arrays: find duplicate, happy number.

### ⚡ Traps
Null checks · lost next pointer · no dummy · remainder not attached · references vs values · duplicate keys in joins · recursion depth.

### 🎯 Critical questions
1. Prove Floyd. 2. n-th from end in one pass. 3. List intersection trick. 4. Merge join duplicates. 5. External sort / k-way merge. 6. Cycle detection without extra memory.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
TWO POINTERS (FAST/SLOW + MERGE): ONE-PAGE SHEET (Java)
==============================================================================
FLOYD       slow=head, fast=head ; while(fast!=null && fast.next!=null){slow=slow.next; fast=fast.next.next; if(slow==fast)->cycle}
            entry: p=head ; while(p!=slow){p=p.next; slow=slow.next;}  -> p = entry     (proof: a = m*c - b)
            same idea: array i->a[i] (find duplicate), digit-square sequence (happy number)
MIDDLE      slow/fast loop above ; slow = (second) middle
NTH END     dummy ; fast moves n ; while(fast.next!=null){fast=fast.next; slow=slow.next;} slow.next=slow.next.next
REVERSE     prev=null ; while(cur!=null){nxt=cur.next; cur.next=prev; prev=cur; cur=nxt;}
PALINDROME  middle -> reverse second half -> compare (-> restore)
INTERSECT   a=(a==null)?headB:a.next ; b=(b==null)?headA:b.next ; until a==b   (references!)
MERGE       dummy,tail ; take smaller (ties from left) ; tail.next = remainder
SORTED OPS  intersect: == emit & both++ else advance smaller | union: take smaller, dedupe | diff: unmatched side
INTERVALS   lo=max(starts) hi=min(ends) ; if lo<=hi emit ; advance the interval that ENDS first
MERGE JOIN  smaller key advances ; equal -> runs on both sides -> cross product -> skip runs
K-SUM       sort ; recurse to 2-sum ; skip duplicates each level ; long sums    O(n^(k-1))
K-WAY MERGE min-heap of (value,list,idx) ; O(N log k) ; basis of external sort / LSM compaction

COMPLEXITY  all single pass O(n) time, O(1) space (k-way merge O(N log k), O(k))

CRITICAL MISTAKES
  - fast null checks              - values instead of references
  - no dummy head                 - dropping the remainder in a merge
  - join with duplicate keys      - deep recursion on long lists
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Floyd's cycle detection, cycle entry and the proof.
- Middle of list; n-th from end with gap pointers and a dummy head.
- Reverse a list; merge two sorted lists; list intersection.
- Merging/intersecting/diffing sorted arrays with a pointer per array.
- O(1)-space reasoning and null-safety.

### 🟡 P1: Strongly recommended
- Palindrome list, remove duplicates, reorder list.
- Interval list intersection; k-sum recursion.
- Find duplicate (Floyd on an array); happy number.
- k-way merge with a heap; external merge sort idea.
- Sorted-merge join with duplicate keys.

### 🟢 P2: Advanced differentiators
- Reconciliation of large sorted feeds with streaming memory.
- LSM-tree compaction and shuffle merges as merge applications.
- Cycle length and Brent's algorithm.
- Choosing between hash join, merge join and nested loops.

### ⚪ P3: Specialised
- Lock-free/concurrent list traversal subtleties.
- Cycle detection in functional graphs at scale (pointer jumping).
- Vectorised merge networks and SIMD merges.`
        }
    ],

    flashcards: [
        { q: "What are fast/slow pointers?", a: "Two pointers moving at different speeds (usually 2 and 1) over the same structure." },
        { q: "How do you detect a cycle in a linked list in O(1) space?", a: "Floyd's tortoise and hare: they meet iff there is a cycle." },
        { q: "Why must fast and slow meet inside a cycle?", a: "Fast gains exactly one node per step, so the gap shrinks to zero without being skipped." },
        { q: "How do you find the cycle start?", a: "After the meeting, put one pointer at head and move both one step at a time; they meet at the entry." },
        { q: "Why does the entry-finding phase work?", a: "With a, b, c: a + b = m*c so a = m*c - b: a steps from the meeting point reaches the entry." },
        { q: "Loop condition for fast pointer?", a: "fast != null && fast.next != null." },
        { q: "Middle node: which middle for even length?", a: "The second middle with the standard loop." },
        { q: "How do you find the n-th node from the end in one pass?", a: "Advance fast n steps, then move both until fast.next is null; slow.next is the target." },
        { q: "Why use a dummy head?", a: "To handle removal/insertion at the head without special cases." },
        { q: "How does the list intersection trick work?", a: "Each pointer switches to the other list's head at the end; both walk lenA+lenB and meet at the intersection." },
        { q: "Intersection compares what?", a: "Node references (==), not values." },
        { q: "Steps to check a linked-list palindrome in O(1) space?", a: "Find the middle, reverse the second half, compare, optionally restore." },
        { q: "How do you merge two sorted lists?", a: "Dummy head and tail; append the smaller front; attach the remainder." },
        { q: "How do you keep the merge stable?", a: "Take from the first list when values are equal." },
        { q: "Sorted array intersection rule?", a: "Equal: emit and advance both; otherwise advance the smaller." },
        { q: "Interval intersection: which pointer advances?", a: "The interval that ends first." },
        { q: "Overlap of two intervals?", a: "[max(starts), min(ends)] if max <= min." },
        { q: "Find duplicate number with Floyd: why does a cycle exist?", a: "n+1 values in [1,n] means two indices point to the same value, forming a cycle whose entry is the duplicate." },
        { q: "Happy number detection?", a: "Fast/slow on the digit-square-sum sequence: ends at 1 or loops." },
        { q: "k-sum approach?", a: "Sort, recurse down to 2-sum with opposite pointers, skip duplicates at every level." },
        { q: "k-way merge complexity?", a: "O(N log k) time with a min-heap, O(k) space." },
        { q: "Sorted-merge join with duplicate keys?", a: "Gather equal-key runs on both sides and emit their cross product." },
        { q: "Why prefer iterative over recursive list code?", a: "Recursion depth equals list length and can overflow the stack." },
        { q: "Where does the merge step appear in real systems?", a: "Merge sort, sorted joins, external sort, LSM-tree compaction, shuffle merges." }
    ],

    checklist: {
        Beginner: [
            "I can find the middle of a linked list with fast/slow pointers.",
            "I can reverse a linked list iteratively.",
            "I can merge two sorted lists or arrays.",
            "I can explain why a dummy head helps."
        ],
        Intermediate: [
            "I can detect a cycle and find its start with Floyd's algorithm.",
            "I can remove the n-th node from the end in one pass.",
            "I can find the intersection of two linked lists.",
            "I can check if a linked list is a palindrome in O(1) space.",
            "I can intersect, union and diff sorted arrays with pointers."
        ],
        "Interview-ready": [
            "I can prove Floyd's cycle entry result with a, b and c.",
            "I can solve find-the-duplicate with Floyd on an array.",
            "I can handle interval list intersections and k-sum with duplicates.",
            "I can implement a sorted-merge join with duplicate keys.",
            "I can choose between pointers, hashing and sorting and justify it."
        ],
        Strong: [
            "I can design streaming reconciliation and external merge sort pipelines.",
            "I can relate the merge step to LSM compaction and shuffle merges.",
            "I can discuss memory/IO trade-offs of k-way merge fan-in.",
            "I can fuzz-test list and merge code against brute force."
        ]
    }
});
