import { sheet } from "./util";

// Cheat sheet 1 of 2 for "DSA: Binary Search". Java solutions; the "interview questions" are the classic problems.
// § = backtick, ~~~ = code fence.
export const binarySearchFundamentals = sheet({
    id: "binary-search-fundamentals",
    module: "DSA: Binary Search (1 of 2)",
    title: "Binary Search: Boundaries, Templates & Rotated Arrays",
    blurb: "Writing binary search without off-by-one bugs: the invariant approach, lower/upper bound, first/last occurrence, insertion point, rotated arrays, peaks, sqrt, 2D matrices and the Java library semantics.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** binary search repeatedly **halves a search space** by testing the middle and discarding the half that cannot contain the answer. It finds a target in a sorted array in **O(log n)**, and more generally finds the **boundary** where a monotonic yes/no condition flips.

**Why it exists:** a linear scan costs O(n). When the data (or the answer space) has **order**, one comparison eliminates **half** of the remaining candidates: 1 billion items need about 30 comparisons.

**Where it's used:** sorted arrays and lists, database index lookups (B-trees are the disk-friendly cousin), §git bisect§, version/threshold searches, rotated and bitonic arrays, range queries (first/last position), square roots and numeric root finding, and "search on the answer" optimisation (sheet 2).

**Why interviewers care:** it's **simple to describe and notoriously easy to get wrong** (off-by-one, infinite loops, overflow, duplicates). It tests whether you can reason with **invariants** instead of guessing +1/−1.

**What a 3-5 year developer must know:** a template you can derive from an invariant, the difference between closed and half-open intervals, lower bound vs upper bound, first/last occurrence, rotated array search, peak finding, overflow-safe mid, the Java library's return value for "not found", and the monotonic-predicate view.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Classic search with an invariant; overflow-safe mid | 🔴 P0 |
| B | Lower bound / upper bound; first and last occurrence; insertion point | 🔴 P0 |
| C | The "first true" predicate template | 🔴 P0 |
| D | Rotated sorted arrays (search, minimum, duplicates) | 🔴 P0 |
| E | Peak element, mountain arrays, sqrt, 2D matrix | 🟡 P1 |
| F | Java library semantics, exponential search, pitfalls | 🟡 P1 |

> Sheet 2 covers **binary search on the answer** (capacity, speed, split problems), the k-th element family, median of two sorted arrays, floating-point search and time-based lookups.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Search space** | The set of candidate indices/values still possible | What each step shrinks | indices or an answer range | §[lo, hi]§ |
| 🔴 **Invariant** | A statement true before every iteration | Lets you derive the loop instead of guessing | e.g. "target, if present, is in §[lo, hi]§" | closed interval |
| 🔴 **Monotonic predicate** | A condition that is false…false, true…true | The real requirement for binary search | sortedness is one example | §a[i] >= target§ |
| 🔴 **Closed interval §[lo, hi]§** | Both ends are candidates | Classic form | loop §while (lo <= hi)§, moves §mid ± 1§ | exact match search |
| 🔴 **Half-open interval §[lo, hi)§** | §hi§ is one past the end | Clean boundary searches | loop §while (lo < hi)§, §hi = mid§ | lower bound |
| 🔴 **Lower bound** | First index with §a[i] >= target§ | Insertion point, first occurrence | returns §n§ if none | |
| 🔴 **Upper bound** | First index with §a[i] > target§ | Last occurrence = upper − 1 | count = upper − lower | |
| 🔴 **Overflow-safe mid** | §lo + (hi - lo) / 2§ or §(lo + hi) >>> 1§ | §(lo + hi)§ can overflow int | famous JDK bug (fixed in Java 6) | |
| 🔴 **Rotated sorted array** | Sorted array shifted by k | One half is always sorted | compare with §a[lo]§/§a[hi]§ | §[4 5 6 1 2 3]§ |
| 🟡 **Peak element** | Larger than its neighbours | Binary search needs only a slope direction | follow the rising side | |
| 🟡 **Exponential search** | Double the bound, then binary search | Unknown/infinite size | O(log position) | |
| 🟢 **Fractional cascading / interpolation** | Guess position from value | Faster on uniform data | O(log log n) average, O(n) worst | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### The mental model: find the boundary of a monotonic predicate 🔴
Almost every binary search is "find the **first index where a predicate becomes true**" over a predicate that is **false… false, true… true**.
- Exact search: predicate §a[i] >= target§, then check equality at the result.
- Lower bound: §a[i] >= target§. Upper bound: §a[i] > target§.
- Rotated minimum: §a[i] <= a[n-1]§.
- Search on answer: §feasible(x)§ (sheet 2).

### Template A: closed interval, exact match 🔴
~~~java
int lo = 0, hi = a.length - 1;                  // invariant: target, if present, is in [lo, hi]
while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) lo = mid + 1;          // mid is ruled out, discard it
    else hi = mid - 1;
}
return -1;                                      // [lo, hi] is empty
~~~

### Template B: half-open interval, lower bound (first true) 🔴
~~~java
int lo = 0, hi = a.length;                      // answer is in [lo, hi]; hi = n means "none"
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;               // mid < hi always
    if (a[mid] >= target) hi = mid;             // mid may be the answer: keep it
    else lo = mid + 1;                          // mid is too small: discard it
}
return lo;                                      // first index with a[i] >= target (n if none)
~~~
**Why it terminates:** each branch shrinks §[lo, hi]§ (either §hi = mid < hi§ or §lo = mid + 1 > lo§). **Why §hi = mid§ not §mid - 1§:** §mid§ itself might be the first true.

### Template C: last true (round the mid up) 🔴
~~~java
int lo = 0, hi = n - 1;                         // find the last index where pred is true
while (lo < hi) {
    int mid = lo + (hi - lo + 1) / 2;           // ROUND UP, otherwise lo = mid can loop forever
    if (pred(mid)) lo = mid; else hi = mid - 1;
}
~~~
**Rule:** whenever a branch sets §lo = mid§ you **must** round §mid§ up; whenever a branch sets §hi = mid§ round down (the default).

### Deriving bounds from the invariant 🔴
1. State the invariant (what's guaranteed about the interval).
2. Choose the loop condition so that when it fails the interval is **empty or a single decided point**.
3. Each branch must either **keep** the answer in the interval or **prove** it is outside.
4. Make sure every branch **strictly shrinks** the interval (no infinite loop).

### Duplicates: first and last occurrence 🔴
- **First occurrence** = lower bound (check §a[lo] == target§).
- **Last occurrence** = upper bound − 1.
- **Count** = upper − lower. **Insertion point** (before equals) = lower bound.
Don't search for "a match" then walk linearly: that degrades to O(n).

### Rotated sorted array 🔴
At least one half of §[lo, hi]§ is sorted.
- **Search (distinct):** if §a[lo] <= a[mid]§ the left half is sorted: check whether the target lies in §[a[lo], a[mid])§, else go right; otherwise the right half is sorted: check §(a[mid], a[hi]]§.
- **Minimum:** compare §a[mid]§ with §a[hi]§: §a[mid] > a[hi]§ ⇒ the minimum is right of mid (§lo = mid + 1§), else §hi = mid§.
- **Duplicates:** when §a[lo] == a[mid] == a[hi]§ you can't tell which half is sorted: shrink both ends by one (§lo++§, §hi--§ or just §hi--§ for the minimum): **worst case O(n)**.

### Peak element 🟡
Binary search works with only a **slope**: if §a[mid] < a[mid + 1]§ a peak exists on the right (§lo = mid + 1§), otherwise at §mid§ or left (§hi = mid§). Finds **a** peak in O(log n) (neighbours are distinct; ends treated as −∞).

### Integer square root 🟡
Find the **last** §m§ with §m·m <= x§ (template C). Use §long§ for §m·m§ or compare with §x / m§ to avoid overflow.

### 2D matrix 🟡
- **Rows sorted and each row starts after the previous row ends:** treat as one sorted array of §rows × cols§ elements: §mid / cols§, §mid % cols§. **O(log(mn))**.
- **Rows and columns sorted independently:** staircase from the top-right (or bottom-left): **O(m + n)**; not a binary search.

### Unknown or infinite size 🟡
**Exponential search:** probe §1, 2, 4, 8…§ until the value ≥ target (or out of bounds), then binary search in the last range. **O(log position).**

### Java library semantics 🔴
- §Arrays.binarySearch(a, key)§ and §Collections.binarySearch(list, key)§ return the index if found; if not found they return **§-(insertionPoint) - 1§** (always negative). Decode with §-(r + 1)§.
- With duplicates, **which** equal element is returned is **unspecified**.
- The array **must be sorted** (per the same comparator), otherwise the result is undefined.
- §Collections.binarySearch§ on a §LinkedList§ is O(n) traversal with O(log n) comparisons.
- Overflow of §(low + high) / 2§ was a real bug in the JDK (fixed in Java 6 with §>>>§).

### Common pitfalls 🔴
- **Infinite loop:** §lo = mid§ with a round-down mid (e.g. when §lo + 1 == hi§).
- **Mixing conventions:** closed-interval loop (§<=§) with half-open updates (§hi = mid§).
- **Overflow:** §(lo + hi) / 2§ with large indices or values.
- **Searching unsorted data** or with a **non-monotonic predicate**.
- **Duplicates:** returning any match when you need the first/last.
- **Comparator/ordering mismatch:** searching with a different ordering than the sort.
- **Off-by-one on the result:** forgetting that lower bound can return §n§ (no valid index).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Closed-interval trace (exact match) 🔴
~~~
 a = [1 3 5 7 9 11 13]   target = 9
 lo=0 hi=6 mid=3 a=7  < 9 -> lo=4
 lo=4 hi=6 mid=5 a=11 > 9 -> hi=4
 lo=4 hi=4 mid=4 a=9  == 9 -> found at 4
 each iteration halves the candidate range: ceil(log2(n+1)) iterations at most
~~~

### Lower bound trace (half-open, first >= target) 🔴
~~~
 a = [1 2 2 2 3 5]   target = 2
 lo=0 hi=6 mid=3 a=2 >= 2 -> hi=3
 lo=0 hi=3 mid=1 a=2 >= 2 -> hi=1
 lo=0 hi=1 mid=0 a=1 <  2 -> lo=1
 lo=1 hi=1 -> stop: lower bound = 1 (first 2)        upper bound (a[i] > 2) would give 4 -> count = 3
~~~

### Why mid must round up for "last true" 🔴
~~~
 lo=3 hi=4, pred(3)=true, pred(4)=false, branch: if pred(mid) lo = mid
 mid = (3+4)/2 = 3  ->  lo = 3  ->  nothing changed -> INFINITE LOOP
 mid = 3 + (4-3+1)/2 = 4 -> pred(4) false -> hi = 3 -> lo == hi -> done
~~~

### Rotated array: one half is always sorted 🔴
~~~
 a = [4 5 6 7 0 1 2]   target = 0
 lo=0 hi=6 mid=3 (7): a[lo]=4 <= 7 -> left [4..7] sorted ; 0 not in [4,7) -> go right: lo=4
 lo=4 hi=6 mid=5 (1): a[lo]=0 <= 1 -> left [0..1] sorted ; 0 in [0,1) -> hi=4
 lo=4 hi=4 mid=4 (0): found at 4
 the rotation point is where the order breaks; comparing with a[lo] tells which side contains it
~~~

### Rotated minimum: compare with the right end 🔴
~~~
 [4 5 6 7 0 1 2]  lo=0 hi=6  mid=3 (7) > a[hi]=2 -> the break is right of mid -> lo=4
                  lo=4 hi=6  mid=5 (1) < 2       -> min is at mid or left   -> hi=5
                  lo=4 hi=5  mid=4 (0) < 1       -> hi=4 -> lo==hi -> min = 0
 duplicates [2 2 2 0 2]: a[mid]==a[hi] gives no information -> hi-- (O(n) worst case)
~~~

### Peak finding: follow the slope 🟡
~~~
 [1 2 1 3 5 6 4]  mid=3 (3) < a[4]=5 -> peak to the right: lo=4
 lo=4 hi=6 mid=5 (6) > a[6]=4 -> peak at mid or left: hi=5
 lo=4 hi=5 mid=4 (5) < 6 -> lo=5 -> peak at 5 (value 6)
 a rising slope guarantees a peak ahead (the array must eventually fall or end)
~~~

### Overflow of the midpoint 🔴
~~~
 lo = 1_500_000_000, hi = 2_000_000_000
 (lo + hi) = 3_500_000_000 > Integer.MAX_VALUE -> wraps negative -> mid negative -> ArrayIndexOutOfBounds
 lo + (hi - lo) / 2 = 1_750_000_000  (safe)      (lo + hi) >>> 1 is also safe for non-negative ints
~~~

### Decoding Arrays.binarySearch 🔴
~~~
 a = [10 20 30]
 binarySearch(a, 20) =  1
 binarySearch(a, 25) = -3   ->  insertion point = -(-3) - 1 = 2
 binarySearch(a,  5) = -1   ->  insertion point = 0
 binarySearch(a, 99) = -4   ->  insertion point = 3 (= length)
~~~

### Why it is O(log n) 🔴
~~~
 size after k steps <= n / 2^k  -> stops when it reaches 0 or 1 -> k <= log2(n) + 1
 n = 1_000_000 -> ~20 steps ; n = 1_000_000_000 -> ~30 steps
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Interval conventions 🔴
| | Closed §[lo, hi]§ | Half-open §[lo, hi)§ |
|---|---|---|
| Init | §hi = n - 1§ | §hi = n§ |
| Loop | §while (lo <= hi)§ | §while (lo < hi)§ |
| Discard | §lo = mid + 1§ / §hi = mid - 1§ | §lo = mid + 1§ / §hi = mid§ |
| Best for | exact match | lower/upper bound, "first true" |
| Result | return inside loop or §-1§ | §lo§ after the loop |
| Typical bug | using §hi = mid§ (loops forever) | using §hi = mid - 1§ (skips the answer) |

### Lower bound vs upper bound 🔴
| | Lower bound | Upper bound |
|---|---|---|
| Predicate | §a[i] >= x§ | §a[i] > x§ |
| Returns | first index not less than x | first index greater than x |
| Insertion point | before equal elements | after equal elements |
| First occurrence | §lower§ (if §a[lower] == x§) | n/a |
| Last occurrence | n/a | §upper - 1§ |
| Count of x | §upper - lower§ | §upper - lower§ |

### Search methods 🔴
| Method | Time | Space | Needs sorted | Notes |
|---|---|---|---|---|
| Linear scan | O(n) | O(1) | ❌ | fine for small n |
| **Binary search** | **O(log n)** | O(1) iterative | ✅ | random access required |
| HashSet / HashMap | O(1) avg | O(n) | ❌ | no order, no ranges |
| TreeSet/TreeMap | O(log n) | O(n) | maintained | floor/ceiling, dynamic inserts |
| Interpolation search | O(log log n) avg | O(1) | ✅ uniform | O(n) worst case |
| B-tree index (DB) | O(log n) page reads | disk | maintained | high fan-out |

### Recursive vs iterative 🟡
| | Iterative | Recursive |
|---|---|---|
| Space | O(1) | O(log n) stack |
| Clarity | invariant-friendly | maps to the definition |
| **Use** | default | when explaining |

### Rotated array variants 🔴
| Variant | Key comparison | Time |
|---|---|---|
| Search, distinct values | which half is sorted via §a[lo] <= a[mid]§ | O(log n) |
| Search, duplicates | when §a[lo]==a[mid]==a[hi]§ shrink both | O(log n) typical, **O(n) worst** |
| Minimum, distinct | §a[mid] > a[hi]§ → right | O(log n) |
| Minimum, duplicates | §a[mid] == a[hi]§ → §hi--§ | O(n) worst |

### Sorted structure choice 🟡
| Need | Choose |
|---|---|
| Static data, many lookups | sorted array + binary search |
| Dynamic inserts + ordered queries | §TreeMap§/§TreeSet§ |
| Pure membership | §HashSet§ |
| Range scans on disk | B-tree index |
| Predecessor/successor | §floor/ceiling§ or lower/upper bound |

### Java API 🔴
| API | Behaviour |
|---|---|
| §Arrays.binarySearch(arr, key)§ | index or §-(ip)-1§; unspecified match among duplicates |
| §Arrays.binarySearch(arr, from, to, key)§ | searches a sub-range |
| §Collections.binarySearch(list, key[, cmp])§ | same semantics on a sorted list |
| §TreeSet.floor / ceiling / higher / lower§ | ordered neighbours in O(log n) |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Binary search needs a monotonic predicate** (sortedness is the common case).
- **State the invariant first;** derive loop condition and updates from it.
- **Closed interval:** §lo <= hi§, §lo = mid + 1§, §hi = mid - 1§. **Half-open:** §lo < hi§, §hi = mid§, §lo = mid + 1§.
- **If a branch sets §lo = mid§ round mid up** (§lo + (hi - lo + 1) / 2§).
- **Mid = §lo + (hi - lo) / 2§** (never §(lo + hi) / 2§ with large values).
- **Lower bound** = first §a[i] >= x§; **upper bound** = first §a[i] > x§; **count** = upper − lower; **last occurrence** = upper − 1.
- **Lower bound can return §n§:** guard before indexing.
- **Rotated array:** one half is always sorted; use §a[lo] <= a[mid]§ (with §<=§ for the two-element case) to decide.
- **Rotated minimum:** compare §a[mid]§ with §a[hi]§ (not with §a[lo]§).
- **Duplicates in rotated arrays force an O(n) worst case.**
- **Arrays.binarySearch not found ⇒ §-(insertionPoint) - 1§;** duplicates: any match.
- **Complexity: O(log n) time, O(1) space** (iterative).

### Important 🟡
- Peak finding only needs the slope: §a[mid] < a[mid + 1]§ ⇒ go right.
- Integer sqrt: last §m§ with §m·m <= x§, compute in §long§.
- 2D matrix flattened: row = §mid / cols§, col = §mid % cols§.
- Exponential search for unknown size: double the bound, then binary search.
- The search key and the sort order must use the same comparator.
- To find "first element greater than or equal" in a list use §Collections.binarySearch§ and decode the negative result, or write the lower bound yourself.
- Binary search over **values** (not indices) needs correct lower/upper limits of the answer space.
- With floating point, loop a fixed number of iterations (e.g. 60-100) rather than comparing for equality.

### Good to know 🟢
- Interpolation search is O(log log n) on uniform data but O(n) worst case.
- B-trees are binary search generalised to high fan-out nodes (fewer disk reads).
- §git bisect§ is binary search over commit history with a "good/bad" predicate.
- Branchless binary search and Eytzinger layouts improve cache behaviour at scale.
- The midpoint overflow bug sat unnoticed in the JDK's own binary search for years before it was fixed.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Operation | Time | Space |
|---|---|---|
| Binary search (iterative) | **O(log n)** | O(1) |
| Binary search (recursive) | O(log n) | O(log n) stack |
| Lower/upper bound, first/last occurrence | O(log n) | O(1) |
| Count of a value in a sorted array | O(log n) (two searches) | O(1) |
| Rotated array search / minimum (distinct) | O(log n) | O(1) |
| Rotated array with duplicates | O(log n) typical, **O(n) worst** | O(1) |
| Peak element | O(log n) | O(1) |
| Integer sqrt | O(log x) | O(1) |
| 2D matrix (flattened) | O(log(mn)) | O(1) |
| 2D matrix (staircase) | O(m + n) | O(1) |
| Exponential search | O(log p) (p = position) | O(1) |
| Sort + binary search once | O(n log n) | varies: sorting dominates |

### Reasoning about cost 🟡
- Each iteration discards at least half of the candidates ⇒ **⌈log₂(n+1)⌉** iterations.
- **Preprocessing matters:** binary search pays off when the data is already sorted or queried many times. A single lookup in unsorted data should use a linear scan, not sort + search.
- **Many queries:** sort once, then each query is O(log n).
- **Cache effects:** on large arrays the first probes are cache misses; B-trees and Eytzinger layouts reduce them.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | ~30 comparisons for a billion items; branch mispredictions dominate in tight loops |
| **Memory** | O(1) extra; works on memory-mapped sorted files without loading everything |
| **IO** | on disk each probe is a random read: B-trees use wide nodes to cut probes |
| **Scalability** | sorted immutable segments (LSM SSTables, Lucene segments) are searched with binary search + indexes |

### Performance habits 🟡
- Keep the data in a primitive array for cache-friendly probes.
- Use a sorted array + binary search for read-heavy static data, §TreeMap§ for mutable ordered data.
- Avoid searching a §LinkedList§ (O(n) traversal per probe).
- Batch lookups on sorted keys can use merging instead of repeated searches.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Classic binary search (exact match) 🔴
~~~java
int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
~~~

### 2. Lower bound, upper bound, insert position, count 🔴
~~~java
int lowerBound(int[] a, int x) {                 // first index with a[i] >= x   (n if none)
    int lo = 0, hi = a.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid; else lo = mid + 1;
    }
    return lo;
}

int upperBound(int[] a, int x) {                 // first index with a[i] > x    (n if none)
    int lo = 0, hi = a.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > x) hi = mid; else lo = mid + 1;
    }
    return lo;
}

int searchInsert(int[] a, int x) { return lowerBound(a, x); }
int count(int[] a, int x)        { return upperBound(a, x) - lowerBound(a, x); }
~~~

### 3. First and last position of a target 🔴
~~~java
int[] searchRange(int[] a, int target) {
    int first = lowerBound(a, target);
    if (first == a.length || a[first] != target) return new int[]{-1, -1};
    return new int[]{first, upperBound(a, target) - 1};
}
~~~

### 4. Generic "first true" template (e.g. First Bad Version) 🔴
~~~java
int firstTrue(int lo, int hi, IntPredicate pred) {   // search [lo, hi); returns hi if none is true
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (pred.test(mid)) hi = mid; else lo = mid + 1;
    }
    return lo;
}
~~~

### 5. Integer square root (last m with m*m <= x) 🟡
~~~java
int mySqrt(int x) {
    int lo = 0, hi = Math.min(x, 46340);             // 46340^2 < 2^31; keeps m*m within int range
    while (lo < hi) {
        int mid = lo + (hi - lo + 1) / 2;            // round up because lo = mid below
        if ((long) mid * mid <= x) lo = mid; else hi = mid - 1;
    }
    return lo;
}
~~~

### 6. Search in a rotated sorted array (distinct values) 🔴
~~~java
int searchRotated(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[lo] <= a[mid]) {                        // left half [lo, mid] is sorted
            if (a[lo] <= target && target < a[mid]) hi = mid - 1; else lo = mid + 1;
        } else {                                      // right half [mid, hi] is sorted
            if (a[mid] < target && target <= a[hi]) lo = mid + 1; else hi = mid - 1;
        }
    }
    return -1;
}
~~~

### 7. Search in a rotated array with duplicates (boolean) 🟡
~~~java
boolean searchRotatedDup(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return true;
        if (a[lo] == a[mid] && a[mid] == a[hi]) { lo++; hi--; }      // cannot tell which half is sorted
        else if (a[lo] <= a[mid]) {
            if (a[lo] <= target && target < a[mid]) hi = mid - 1; else lo = mid + 1;
        } else {
            if (a[mid] < target && target <= a[hi]) lo = mid + 1; else hi = mid - 1;
        }
    }
    return false;
}
~~~

### 8. Minimum of a rotated sorted array (distinct and with duplicates) 🔴
~~~java
int findMin(int[] a) {                                // distinct values
    int lo = 0, hi = a.length - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > a[hi]) lo = mid + 1; else hi = mid;
    }
    return a[lo];
}

int findMinDup(int[] a) {                             // duplicates allowed
    int lo = 0, hi = a.length - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > a[hi]) lo = mid + 1;
        else if (a[mid] < a[hi]) hi = mid;
        else hi--;                                    // equal: the minimum can't be only at hi, drop it
    }
    return a[lo];
}
~~~

### 9. Find a peak element 🟡
~~~java
int findPeak(int[] a) {                               // adjacent elements are distinct; returns a peak index
    int lo = 0, hi = a.length - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < a[mid + 1]) lo = mid + 1; else hi = mid;
    }
    return lo;
}
~~~

### 10. Search a 2D matrix (rows sorted, each row after the previous) 🟡
~~~java
boolean searchMatrix(int[][] m, int target) {
    int rows = m.length, cols = m[0].length;
    int lo = 0, hi = rows * cols - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int v = m[mid / cols][mid % cols];
        if (v == target) return true;
        if (v < target) lo = mid + 1; else hi = mid - 1;
    }
    return false;
}

boolean searchMatrixII(int[][] m, int target) {       // rows and columns independently sorted: staircase
    int r = 0, c = m[0].length - 1;
    while (r < m.length && c >= 0) {
        if (m[r][c] == target) return true;
        if (m[r][c] > target) c--; else r++;
    }
    return false;
}
~~~

### 11. Exponential search (unknown size) 🟡
~~~java
int exponentialSearch(IntUnaryOperator get, int target) {   // get(i) returns Integer.MAX_VALUE past the end
    int hi = 1;
    while (get.applyAsInt(hi) < target) hi *= 2;
    int lo = hi / 2;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        int v = get.applyAsInt(mid);
        if (v == target) return mid;
        if (v < target) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
}
~~~
(Starting with §hi = 1§ gives §lo = 0§ on the first range, so index 0 is covered without a special case.)

### 12. Using the Java library correctly 🔴
~~~java
int r = Arrays.binarySearch(a, key);
int insertionPoint = r >= 0 ? r : -(r + 1);           // decode "not found"
boolean found = r >= 0;                                // with duplicates, r is some matching index
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Implement binary search on a sorted array.", a: "Closed interval §[lo, hi]§, loop while §lo <= hi§, §mid = lo + (hi - lo) / 2§, return on match, otherwise discard §mid§ with §lo = mid + 1§ or §hi = mid - 1§. **O(log n) / O(1).** State the invariant: the target, if present, lies in §[lo, hi]§.", follow: ["Why not (lo+hi)/2?", "What if the array has duplicates?"] },
                        { q: "Search Insert Position.", a: "Lower bound: the first index with §a[i] >= target§. Returns §n§ when the target is larger than everything. **O(log n).**", follow: ["Upper bound instead?"] },
                        { q: "First Bad Version.", a: "Predicate §isBad(v)§ is false…false, true…true: find the first true with a half-open search (§hi = mid§ on true, §lo = mid + 1§ on false). **O(log n)** API calls.", follow: ["How many calls in the worst case?"] },
                        { q: "Integer square root (floor).", a: "Find the last §m§ with §m·m <= x§. Use a round-up mid with §lo = mid§, compare in §long§ to avoid overflow. **O(log x).**", follow: ["Why round the mid up?", "Newton's method?"] },
                        { q: "Why is the naive midpoint formula a bug?", a: "§(lo + hi)§ can exceed §Integer.MAX_VALUE§ and wrap negative for very large arrays or ranges. Use §lo + (hi - lo) / 2§ or §(lo + hi) >>> 1§. The JDK itself had this bug until Java 6.", follow: ["Does it matter for long?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Find First and Last Position of an element in a sorted array.", a: "First = lower bound (verify the value), last = upper bound − 1. Two O(log n) searches ⇒ **O(log n)**. A linear walk after finding one match is O(n) in the worst case.", follow: ["Count occurrences?"] },
                        { q: "Search in a Rotated Sorted Array (distinct).", a: "At each step one half is sorted. If §a[lo] <= a[mid]§ the left half is sorted: if the target lies in §[a[lo], a[mid])§ go left, otherwise right; mirror for the right half. **O(log n).** The §<=§ handles the two-element case.", follow: ["Why a[lo] <= a[mid] and not <?", "Find the rotation index?"] },
                        { q: "Find Minimum in a Rotated Sorted Array.", a: "Compare §a[mid]§ with §a[hi]§: if larger the minimum is to the right (§lo = mid + 1§), else §hi = mid§. Compare with the right end because §a[lo]§ is ambiguous when the array isn't rotated. **O(log n).**", follow: ["With duplicates?"] },
                        { q: "Find Peak Element.", a: "Follow the rising slope: if §a[mid] < a[mid+1]§ a peak lies right (§lo = mid + 1§), else at mid or left (§hi = mid§). Works because ends are −∞. Returns **a** peak (not necessarily the largest). **O(log n).**", follow: ["Why does a peak always exist?"] },
                        { q: "Search a 2D Matrix (each row sorted, first of a row > last of the previous).", a: "Binary search the flattened index §[0, m·n)§ with row = §mid / n§, col = §mid % n§. **O(log(mn)).** For independently sorted rows/columns use the staircase walk from a corner in O(m+n).", follow: ["Why can't you binary search the second variant?"] },
                        { q: "Count how many times a number appears in a sorted array.", a: "§upperBound(x) - lowerBound(x)§: two binary searches, **O(log n)**.", follow: ["What if the array is rotated?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Search in a Rotated Sorted Array II (duplicates).", a: "Same idea, but when §a[lo] == a[mid] == a[hi]§ you can't tell which half is sorted, so shrink both ends. Worst case (all equal) degrades to **O(n)**; this is inherent, not a flaw of the algorithm.", follow: ["Why is O(n) unavoidable?"] },
                        { q: "Find Minimum in a Rotated Array with duplicates.", a: "Compare with §a[hi]§: greater ⇒ §lo = mid + 1§; smaller ⇒ §hi = mid§; equal ⇒ §hi--§ (the minimum can't be only at §hi§ because §a[mid]§ has the same value). **O(log n) typical, O(n) worst.**", follow: ["Why hi-- and not lo++?"] },
                        { q: "Why does the loop sometimes need the mid rounded up?", a: "If an update is §lo = mid§ and mid rounds down, then when §hi = lo + 1§ we get §mid == lo§ and the interval never shrinks: an infinite loop. Rounding up gives §mid = hi§ so the interval strictly shrinks.", follow: ["Which updates are safe with round-down?"] },
                        { q: "How do you reason about off-by-one errors systematically?", a: "Write the invariant (e.g. 'the answer is in [lo, hi)'), pick the loop condition so termination leaves a decided state, and check each branch both keeps the answer and strictly shrinks the interval. Test with n = 0, 1, 2, target smaller than all, larger than all, and duplicates.", follow: ["Show it on lower bound."] },
                        { q: "Search in a sorted array of unknown size (infinite).", a: "Exponential search: probe 1, 2, 4, 8… until the value is ≥ target or beyond the end, then binary search the last range. **O(log p)** where p is the target's position.", follow: ["How do you treat out-of-bounds reads?"] },
                        { q: "Find a rotation count or the pivot index.", a: "The pivot is the index of the minimum: use the rotated-minimum search. The array was rotated by that many positions.", follow: ["How with duplicates?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "A regression appeared somewhere in the last 1000 commits. How do you find it fastest?", a: "Binary search the commit history with 'is it broken?' as the predicate (§git bisect§): ~10 builds/tests instead of up to 1000. Requires a deterministic test and a monotonic good→bad history; flaky tests break the monotonic assumption.", follow: ["What if the test is flaky?", "What about merge commits?"] },
                        { q: "Look up which tax/pricing tier a value belongs to.", a: "Store tier thresholds in a sorted array and use an upper bound (or §TreeMap.floorEntry§): O(log tiers) per lookup versus a linear scan. For a handful of tiers a scan is fine; for thousands of ranges use binary search.", follow: ["How do you handle open-ended top tier?"] },
                        { q: "Find all orders within a time range in a sorted log.", a: "Two binary searches: lower bound of the start and upper bound of the end give the slice in O(log n); then iterate the slice. This is how sorted indexes serve range queries.", follow: ["How does a database do this?"] },
                        { q: "Lookup of an IP in a huge sorted list of blocked ranges.", a: "Sort ranges by start (non-overlapping), upper bound the IP to find the candidate range, then check the end. O(log n) per lookup; merge overlapping ranges first.", follow: ["What if ranges overlap?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Binary search hangs (infinite loop) in production",
                    body: `**Problem:** a lookup thread spins at 100% CPU for certain inputs.

**Possible causes**
- §lo = mid§ with a round-down midpoint, or §hi = mid§ in a closed-interval loop with §lo <= hi§.

**Investigation**
- Thread dump shows the thread in the search loop; reproduce with two-element ranges and boundary targets.

**Solutions**
- Pick one convention, fix the update (§mid + 1§ / §mid - 1§ for closed, round up when §lo = mid§), add property tests against a linear scan.

**Trade-offs:** none; it is a pure correctness fix.`
                },
                {
                    title: "Lookups return wrong or inconsistent results",
                    body: `**Problem:** sometimes a key that exists isn't found, or different duplicates are returned across runs.

**Possible causes**
- The data isn't actually sorted (unsorted inserts, mixed comparators, locale-sensitive string ordering), or duplicates and an unspecified match are assumed to be first.

**Investigation**
- Verify sortedness with a linear check; compare the sort comparator with the search comparator; inspect duplicates.

**Solutions**
- Use the same comparator for sorting and searching, enforce sort invariants on write, implement lower/upper bound for first/last semantics.

**Trade-offs:** maintaining order costs on insert; use §TreeMap§ if the data is dynamic.`
                },
                {
                    title: "ArrayIndexOutOfBounds or negative index from midpoint overflow",
                    body: `**Problem:** a search over a very large range throws exceptions or returns garbage.

**Possible causes**
- §(lo + hi) / 2§ overflowed §int§; values or indexes near 2³¹.

**Investigation**
- Reproduce with large ranges; log §lo§, §hi§, §mid§.

**Solutions**
- §lo + (hi - lo) / 2§ or §>>>§, use §long§ for value-space searches (sheet 2).

**Trade-offs:** none.`
                },
                {
                    title: "Slow lookups despite using binary search",
                    body: `**Problem:** an O(log n) search over a §LinkedList§ or a lazily loaded structure is slower than expected.

**Possible causes**
- No random access: each probe is O(n); sorting before every query; cache misses over huge arrays.

**Investigation**
- Profile where time goes (traversal vs comparison); check the data structure type and how often it's re-sorted.

**Solutions**
- Use an array-backed structure; sort once and reuse; cache-friendly layouts or B-tree style indexes for very large data.

**Trade-offs:** extra memory/preprocessing for faster reads.`
                },
                {
                    title: "Boundary queries (first/last, ranges) return off-by-one slices",
                    body: `**Problem:** a time-range API returns one record too many or too few at the boundaries.

**Possible causes**
- Confusion between lower/upper bound, inclusive/exclusive endpoints, or using exact-match search then walking.

**Investigation**
- Unit tests at exact boundary timestamps, duplicates at both ends, empty ranges.

**Solutions**
- Define ranges as §[start, end)§ and use lower bound of start and lower bound of end; reuse tested helpers.

**Trade-offs:** half-open ranges need clear API documentation.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Binary search requires a sorted array." | It requires a **monotonic predicate**; sorted arrays are one case. |
| "mid = (lo + hi) / 2 is fine." | It can overflow: use §lo + (hi - lo) / 2§. |
| "Use §hi = mid§ in a §lo <= hi§ loop." | That can loop forever; use §hi = mid - 1§ or switch to §lo < hi§. |
| "§lo = mid§ is fine with a round-down mid." | Round up, or you can loop forever when §hi = lo + 1§. |
| "Found a match, so walk left/right for duplicates." | O(n) worst case: use lower/upper bound. |
| "Lower bound returns a valid index." | It can return §n§: guard before reading §a[i]§. |
| "Arrays.binarySearch returns -1 when not found." | It returns §-(insertionPoint) - 1§, which can be any negative number. |
| "It returns the first duplicate." | Which duplicate is returned is unspecified. |
| "Rotated array minimum: compare with a[lo]." | Compare with §a[hi]§ (works for non-rotated input too). |
| "Rotated arrays with duplicates are still O(log n)." | Worst case O(n). |
| "Peak finding needs a unimodal array." | Any array with distinct neighbours: follow the slope to find a peak. |
| "Binary search works on a LinkedList." | Each probe is O(n); the comparison count is O(log n) but time isn't. |
| "int sqrt: mid*mid in int." | Overflows: use §long§. |
| "Floating-point search: loop until lo == hi." | Use a fixed iteration count or tolerance. |
| "Interview mistake: writing code from memory without the invariant." | State the invariant and test n = 0, 1, 2. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (sorted? duplicates? first/last/any? what if absent?) → Brute force → Monotonic predicate → Interval convention + invariant → Code → Dry run on edge cases → Complexity**

### Example: "Find the first and last position of a target in a sorted array."
**⛔ Weak answer**
> "I'll do a binary search, and when I find the target I'll expand left and right."

Why weak: expansion is O(n) with many duplicates; no invariant; no edge cases.

**✅ Strong answer**
> "A linear scan is O(n). Because the array is sorted, the predicate 'a[i] >= target' is false then true, so the first occurrence is the first index where it becomes true: a lower bound. The last occurrence is one before the first index where 'a[i] > target' becomes true: an upper bound minus one. I'd use a half-open interval [lo, hi) with hi = n, so the invariant is 'the answer is in [lo, hi]'. The loop runs while lo < hi, uses mid = lo + (hi - lo) / 2, sets hi = mid when the predicate holds (mid might be the answer) and lo = mid + 1 otherwise, so the interval always shrinks. After the lower bound I check the index is in range and equals the target; if not I return [-1, -1]. Two searches give O(log n) time and O(1) space. I'd test empty arrays, a single element, the target smaller than all, larger than all, and all-equal arrays."

### Drills
- **Write lower bound from memory** and explain each line via the invariant.
- **Trace** a 2-element array for both conventions.
- **Explain** why §lo = mid§ requires rounding up.
- **Compare** your answer with §Arrays.binarySearch§ semantics.
- **Test list:** n = 0, 1, 2; below all; above all; duplicates; negatives.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Range lookups:** pricing/tax tiers, rate-limit tiers, IP and CIDR blocklists (§floorEntry§ / upper bound).
- **Time-ordered data:** find the records between two timestamps in a sorted log.
- **Pagination by key (keyset):** locate the cursor position in a sorted list.
- **Autocomplete/prefix search** over a sorted list of strings (lower bound of the prefix).

### Production use cases 🟡
- **§git bisect§:** find the commit that introduced a bug.
- **Database indexes:** B-tree and B+tree lookups are binary search per node with high fan-out.
- **LSM-tree / Lucene segments:** sorted immutable files with sparse indexes searched by binary search.
- **Configuration or threshold tuning:** find the first value at which a metric breaks (load test search).

### Architectural use cases 🟡
- Consistent hashing rings: binary search over sorted virtual node positions to find the owner.
- Sharding by key ranges: map a key to a shard via the sorted split points.
- Version negotiation and feature flags over ordered release numbers.

### Performance use cases 🟡
- Replacing scans of sorted data with O(log n) probes; preferring arrays over lists for read-heavy lookups; batching queries by merging against the sorted data.

### Failure scenarios ⚠️
- Infinite loops from wrong updates, overflow of mid, searching unsorted or inconsistently ordered data, off-by-one at range boundaries, unspecified duplicate selection, O(n) behaviour from linked structures or rotated duplicates.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Model
Find the boundary of a **monotonic predicate** (false…false, true…true). Sorted array is one instance.

### ⚡ Templates
**Exact (closed):** lo=0, hi=n−1, while lo<=hi, mid=lo+(hi−lo)/2, ±1.
**Lower bound (half-open):** lo=0, hi=n, while lo<hi: if a[mid]>=x hi=mid else lo=mid+1 → return lo.
**Last true:** if branch sets lo=mid → mid = lo+(hi−lo+1)/2.

### ⚡ Bounds
lower = first ≥ x · upper = first > x · first occ = lower · last occ = upper−1 · count = upper−lower · insert pos = lower · lower can be n.

### ⚡ Rotated
One half sorted: a[lo] <= a[mid] ⇒ left sorted · min: a[mid] > a[hi] ⇒ lo=mid+1 else hi=mid · duplicates ⇒ shrink, O(n) worst.

### ⚡ Others
Peak: a[mid] < a[mid+1] ⇒ lo=mid+1 else hi=mid · sqrt: last m with m·m ≤ x (long) · 2D flat: r=mid/cols, c=mid%cols · exponential search for unknown size.

### ⚡ Java
Arrays.binarySearch → index or **−(insertion point)−1**; duplicates: any · must be sorted · LinkedList is O(n) per probe.

### ⚡ Traps
Overflow of (lo+hi) · infinite loop (lo=mid round-down) · mixing conventions · lower bound = n · unsorted/ comparator mismatch.

### 🎯 Critical questions
1. Write lower bound. 2. Why round up? 3. First/last position. 4. Rotated search/min. 5. Arrays.binarySearch return value. 6. Why not (lo+hi)/2?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
BINARY SEARCH (FUNDAMENTALS): ONE-PAGE SHEET (Java)
==============================================================================
IDEA        halve the search space ; needs a MONOTONIC predicate (F..F T..T) ; O(log n) time, O(1) space
MID         lo + (hi - lo) / 2   (never (lo+hi)/2)     round UP: lo + (hi-lo+1)/2 when a branch does lo = mid

EXACT       lo=0 hi=n-1 ; while(lo<=hi){ mid ; ==: return ; <: lo=mid+1 ; >: hi=mid-1 } return -1
LOWER BND   lo=0 hi=n ; while(lo<hi){ mid ; a[mid]>=x ? hi=mid : lo=mid+1 } return lo       (n if none)
UPPER BND   same with a[mid] > x
USES        first occ = lower | last occ = upper-1 | count = upper-lower | insert pos = lower
FIRST TRUE  while(lo<hi){ mid ; pred(mid) ? hi=mid : lo=mid+1 }
LAST TRUE   while(lo<hi){ mid(round up) ; pred(mid) ? lo=mid : hi=mid-1 }

ROTATED     search : a[lo]<=a[mid] -> left sorted ; target in [a[lo],a[mid]) ? left : right ; mirror otherwise
            min    : a[mid] > a[hi] ? lo=mid+1 : hi=mid        duplicates: equal -> hi--  (O(n) worst)
PEAK        a[mid] < a[mid+1] ? lo=mid+1 : hi=mid
SQRT        last m with (long)m*m <= x
2D MATRIX   flat index: row=mid/cols, col=mid%cols (O(log mn)) ; sorted rows+cols: staircase O(m+n)
UNKNOWN N   exponential search: 1,2,4,8.. then binary search

JAVA        Arrays/Collections.binarySearch -> index or -(insertionPoint)-1 ; duplicates: any ; LinkedList O(n)/probe

CRITICAL MISTAKES
  - overflow in (lo+hi)               - lo=mid with round-down mid (infinite loop)
  - mixing closed / half-open rules   - walking for duplicates (O(n))
  - lower bound == n unchecked        - unsorted data or wrong comparator
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- The invariant approach; closed vs half-open templates; overflow-safe mid.
- Lower/upper bound, first/last occurrence, insertion point.
- The monotonic predicate view ("first true").
- Rotated sorted arrays: search and minimum.
- Java library semantics (§-(insertionPoint) - 1§).

### 🟡 P1: Strongly recommended
- Peak element, integer sqrt, 2D matrix search.
- Rotated arrays with duplicates and the O(n) worst case.
- Exponential search for unknown size.
- Range queries on sorted logs and tier lookups.
- Debugging infinite loops and off-by-one errors.

### 🟢 P2: Advanced differentiators
- §git bisect§, consistent hashing ring lookups, shard maps.
- B-tree and LSM segment lookups as generalisations.
- Interpolation search and its worst case.

### ⚪ P3: Specialised
- Branchless and Eytzinger-layout searches.
- Fractional cascading, van Emde Boas layouts.
- Search in distributed sorted partitions.`
        }
    ],

    flashcards: [
        { q: "What does binary search really require?", a: "A monotonic predicate (false...false, true...true); a sorted array is one case." },
        { q: "Time and space of iterative binary search?", a: "O(log n) time, O(1) space." },
        { q: "Safe midpoint formula?", a: "lo + (hi - lo) / 2 (or (lo + hi) >>> 1)." },
        { q: "Why is (lo + hi) / 2 risky?", a: "lo + hi can overflow int and wrap negative." },
        { q: "Closed-interval loop condition and updates?", a: "while (lo <= hi); lo = mid + 1; hi = mid - 1." },
        { q: "Half-open lower-bound loop?", a: "lo=0, hi=n; while (lo < hi): a[mid] >= x ? hi = mid : lo = mid + 1; return lo." },
        { q: "Lower bound definition?", a: "First index with a[i] >= x (n if none)." },
        { q: "Upper bound definition?", a: "First index with a[i] > x (n if none)." },
        { q: "How to find the last occurrence?", a: "upperBound(x) - 1, then verify the value." },
        { q: "How to count occurrences in a sorted array?", a: "upperBound(x) - lowerBound(x)." },
        { q: "When must the mid be rounded up?", a: "When a branch sets lo = mid (otherwise it can loop forever)." },
        { q: "Why hi = mid and not mid - 1 in lower bound?", a: "mid itself might be the first index satisfying the predicate." },
        { q: "Rotated search: how do you pick the sorted half?", a: "If a[lo] <= a[mid] the left half is sorted, otherwise the right half is." },
        { q: "Rotated minimum: what do you compare with?", a: "a[hi]: if a[mid] > a[hi] go right, else hi = mid." },
        { q: "Rotated arrays with duplicates: complexity?", a: "O(log n) typical but O(n) worst case." },
        { q: "Find peak element rule?", a: "If a[mid] < a[mid + 1] go right (lo = mid + 1), else hi = mid." },
        { q: "Integer sqrt with binary search?", a: "Find the last m with m*m <= x using long arithmetic and a round-up mid." },
        { q: "2D matrix with sorted rows and first > previous last?", a: "Binary search the flattened index: row = mid / cols, col = mid % cols." },
        { q: "Matrix with independently sorted rows and columns?", a: "Staircase from the top-right corner in O(m + n)." },
        { q: "Exponential search idea?", a: "Double the bound until it passes the target, then binary search that range." },
        { q: "What does Arrays.binarySearch return when not found?", a: "-(insertionPoint) - 1 (always negative)." },
        { q: "Which duplicate does Arrays.binarySearch return?", a: "Unspecified; any matching index." },
        { q: "Binary search on a LinkedList?", a: "Still O(log n) comparisons but O(n) traversal per probe overall." },
        { q: "Where does git bisect use binary search?", a: "On commit history with a good/bad predicate to find the first bad commit." }
    ],

    checklist: {
        Beginner: [
            "I can write a classic binary search that returns an index or -1.",
            "I know the safe midpoint formula and why it matters.",
            "I can explain why binary search is O(log n).",
            "I know Arrays.binarySearch's return value for not found."
        ],
        Intermediate: [
            "I can write lower bound and upper bound from memory.",
            "I can find the first and last position and the count of a value.",
            "I can solve search insert position and first bad version.",
            "I can search and find the minimum in a rotated sorted array.",
            "I can find a peak element and an integer square root."
        ],
        "Interview-ready": [
            "I state an invariant and derive the updates instead of guessing.",
            "I know when to round the midpoint up and why.",
            "I can handle rotated arrays with duplicates and explain the O(n) worst case.",
            "I test n = 0, 1, 2, below-all, above-all and duplicate cases.",
            "I can pick between binary search, hashing and tree structures."
        ],
        Strong: [
            "I can express range and tier lookups with lower/upper bound or floorEntry.",
            "I can relate binary search to B-trees, LSM segments and consistent hashing.",
            "I can debug hangs and off-by-one issues in production code.",
            "I can fuzz-test searches against linear scans."
        ]
    }
});
