import { sheet } from "./util";

// Cheat sheet 2 of 2 for "DSA: Arrays". Java solutions; the "interview questions" are the classic problems.
// § = backtick, ~~~ = code fence.
export const dsaArraysPatterns = sheet({
    id: "dsa-arrays-patterns",
    module: "DSA: Arrays (2 of 2)",
    title: "Array Patterns & Classic Problems",
    blurb: "Hashing, two pointers, prefix sums, Kadane, in-place tricks, cyclic sort, intervals and matrices, with a pattern-recognition table, Java solutions and complexity for the classic interview problems.",
    minutes: 60,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** a toolkit of **patterns** that turn brute-force array solutions (usually O(n²)) into O(n) or O(n log n): hashing, two pointers, prefix sums, Kadane's algorithm, in-place read/write pointers, cyclic sort, sorting + intervals, and matrix techniques.

**Why it exists:** most array problems are not new; they are one of a dozen patterns in disguise. Recognising the pattern is the skill interviewers test.

**Where it's used:** real code uses the same ideas: deduplicating ids, windowed metrics (prefix sums), merging sorted streams, bucketing, range updates, top-K, scheduling/meeting-room overlap checks.

**Why interviewers care:** array rounds are the standard warm-up and filter. They check whether you can find the **repeated work**, choose a pattern, code it without off-by-one errors and reason about complexity.

**What a 3-5 year developer must know:** the pattern signals, why each pattern is correct (the invariant), the classic problems (Two Sum, 3Sum, max subarray, product except self, merge intervals, subarray sum = K, trapping rain water, first missing positive, rotated-array search), and how to explain trade-offs (time vs space, in-place vs extra memory).

### Subtopic map (study in this order)

| # | Pattern | Typical problems | Priority |
|---|---|---|---|
| A | Hashing (seen set / frequency / complement) | Two Sum, duplicates, longest consecutive | 🔴 P0 |
| B | Two pointers (opposite ends and read/write) | sorted pair sum, 3Sum, dedupe, move zeroes, container | 🔴 P0 |
| C | Prefix sums (+ hash map), difference arrays | subarray sum = K, product except self, range updates | 🔴 P0 |
| D | Kadane / running best | max subarray, stock profit | 🔴 P0 |
| E | In-place: reversal, partition, Dutch flag, rotation | rotate array, sort colors, next permutation | 🔴 P0 |
| F | Cyclic sort / index as hash | missing/duplicate numbers | 🟡 P1 |
| G | Sorting + intervals; heaps for top-K / merge-K | merge intervals, meeting rooms, kth largest | 🟡 P1 |
| H | Binary search on arrays (rotated, bounds) | search rotated, first/last position | 🔴 P0 |
| I | Matrices | rotate image, spiral, search 2D | 🟡 P1 |

> Sheet 1 covers **array fundamentals and the Java toolbox**. **Sliding window** has its own module and builds on these ideas.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Complement lookup** | Store seen values; look up §target - x§ | Turns O(n²) pair search into O(n) | HashMap/HashSet | Two Sum |
| 🔴 **Two pointers (opposite)** | §l§ at start, §r§ at end, move inward | O(n) on **sorted** data | each move discards candidates | pair sum, container |
| 🔴 **Two pointers (read/write)** | §r§ scans, §w§ writes kept items | In-place filtering | O(n), O(1) space | remove duplicates |
| 🔴 **Prefix sum** | §prefix[i]§ = sum of first i elements | O(1) range sums | §sum(l..r) = prefix[r+1] - prefix[l]§ | range queries |
| 🔴 **Prefix sum + map** | Count earlier prefixes equal to §cur - k§ | Subarray sum = K in O(n) | works with negatives | LeetCode 560 |
| 🔴 **Kadane's algorithm** | Best subarray ending here = max(x, x + prev) | Max subarray in O(n) | handles negatives | max subarray |
| 🔴 **Dutch national flag** | 3-way in-place partition | One-pass sort of 0/1/2 | pointers §lo, mid, hi§ | sort colors |
| 🟡 **Cyclic sort** | Put value v at index v-1 by swapping | O(n) time, O(1) space for 1..n | index as hash | first missing positive |
| 🟡 **Boyer-Moore voting** | Cancel pairs of different elements | Majority element, O(1) space | needs a majority to exist | majority element |
| 🟡 **Difference array** | Store changes at boundaries; prefix-sum later | O(1) range update | §diff[l]+=v; diff[r+1]-=v§ | booking ranges |
| 🟡 **Merge intervals** | Sort by start, extend or start a new interval | Overlap problems | sorting is O(n log n) | merge intervals |
| 🟡 **Monotonic stack** | Stack kept increasing/decreasing | Next greater, trapping water | O(n) amortised | daily temperatures |
| 🟢 **Quickselect** | Partition until pivot index = k | Kth element in O(n) average | in place | kth largest |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Pattern recognition table 🔴
| Signal | Pattern | Complexity |
|---|---|---|
| "two numbers that sum to target" (unsorted) | HashMap complement | O(n) / O(n) |
| same, array **sorted** (or sortable) | two pointers | O(n) / O(1) |
| duplicates / membership / frequency | HashSet / HashMap / counting array | O(n) |
| contiguous subarray with sum **= K** (negatives allowed) | prefix sum + HashMap | O(n) / O(n) |
| contiguous subarray with sum **≤ K**, all positives | sliding window (next module) | O(n) |
| maximum / minimum sum contiguous subarray | Kadane | O(n) / O(1) |
| range sum queries / range updates | prefix sums / difference array | O(n) build, O(1) |
| "except self", "left and right" aggregates | prefix + suffix arrays/pass | O(n) |
| in place: remove / move / partition | read/write pointers, swaps, Dutch flag | O(n) / O(1) |
| values in range 1..n, missing/duplicate | cyclic sort / index marking | O(n) / O(1) |
| overlapping ranges | sort by start, then merge / sweep | O(n log n) |
| top K / K-th | min-heap size K, quickselect, bucket | O(n log K) / O(n) avg |
| merge K sorted arrays | min-heap of heads | O(N log K) |
| sorted/rotated array search | binary search with half-sorted check | O(log n) |
| matrix transform | transpose + reverse, layer-by-layer | O(rows × cols) |

### Hashing patterns 🔴
- **Seen set:** detect duplicates (§set.add(x) == false§).
- **Complement map:** value → index for pair problems.
- **Frequency map / counting array:** anagram-like and "most frequent" problems.
- **Set for O(1) lookups:** longest consecutive sequence (only start from numbers with no predecessor).
- Cost: O(n) extra space; average O(1) operations.

### Two pointers 🔴
- **Opposite ends (sorted):** move the pointer that can improve the answer (sum too small → §l++§, too large → §r--§). Container with most water moves the **shorter** side.
- **Same direction (read/write):** compact in place; return the new length.
- **3Sum:** sort, fix §i§, two pointers on the rest; **skip duplicates** at all three positions.
- **Merge from the end:** fill the larger of the two tails to avoid overwriting.

### Prefix sums and difference arrays 🔴
- §prefix[i+1] = prefix[i] + a[i]§; range sum in O(1).
- **Subarray sum = K:** scanning with running sum §s§, answer += count of earlier prefix sums equal to §s - K§; initialise the map with §{0:1}§.
- **Product except self:** left-product pass then right-product pass (no division, handles zeros).
- **Difference array:** for range add on §[l, r]§ do §d[l] += v; d[r+1] -= v§; one prefix pass reconstructs the array.
- 2D prefix sums: §P[i][j] = a + P[i-1][j] + P[i][j-1] - P[i-1][j-1]§.

### Kadane and variants 🔴
- §cur = max(x, cur + x); best = max(best, cur)§. All-negative arrays: initialise from the first element (not 0).
- **Max product subarray:** track both max and min (negatives flip).
- **Stock profit:** track min price so far, best = max(best, price - min).
- **Circular max subarray:** max(normal Kadane, total - min subarray).

### In-place techniques 🔴
- **Reverse:** swap ends moving inward.
- **Rotate by k:** §k %= n§; reverse all, reverse first k, reverse rest.
- **Dutch flag:** invariant: §[0,lo)§ = 0s, §[lo,mid)§ = 1s, §(hi,n)§ = 2s.
- **Partition (quicksort/quickselect):** pivot, elements ≤ pivot left.
- **Next permutation:** find rightmost ascent, swap with next larger in suffix, reverse suffix.

### Cyclic sort / index as hash 🟡
- For values in §1..n§: while §a[i]§ is in range and not at its correct slot, swap it there. Afterwards the first §a[i] != i+1§ is the missing number; duplicates are the misplaced ones.
- **First missing positive:** same idea ignoring values ≤ 0 or > n; answer is in §1..n+1§.
- Alternative: mark visited indexes by negating (restore afterwards if input must be preserved).

### Sorting, intervals, heaps 🟡
- **Merge intervals:** sort by start; if current start ≤ last end, extend the end with max; else append.
- **Meeting rooms II:** sort starts and ends separately; sweep with two pointers (or a min-heap of ends).
- **Kth largest:** min-heap of size K (O(n log K)); quickselect (O(n) average, O(n²) worst); sort (O(n log n)).
- **Top K frequent:** frequency map + heap or bucket sort (O(n)).
- **Merge K sorted arrays/lists:** min-heap of the current heads: O(N log K).

### Binary search on arrays 🔴
- **Rotated sorted array:** at each step one half is sorted; check if the target lies in the sorted half.
- **Find minimum in rotated array:** compare §a[mid]§ with §a[hi]§.
- **First/last position:** lower bound / upper bound with a half-open interval.
- **Search on answer:** binary search a numeric range with a monotonic predicate.

### Matrix patterns 🟡
- **Rotate 90° clockwise:** transpose, then reverse each row.
- **Spiral order:** four boundaries (§top, bottom, left, right§) shrinking inward; guard the inner conditions.
- **Search in sorted matrix:** staircase from the top-right (O(m + n)) when rows and columns are sorted; binary search on the flattened index when fully sorted.
- **Neighbour traversal:** direction array + bounds checks; BFS/DFS (grids belong to graph problems).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Why two pointers on a sorted array is correct 🔴
~~~
 sorted: [1 2 4 7 11 15]   target = 15      l=0 (1)  r=5 (15)
 sum = 16 > 15  -> any pair using a[r]=15 with a[l..] is >= 16 (a[l] is the smallest left value) -> discard r  (r--)
 sum = 12 < 15  -> any pair using a[l]=4 with a[..r] is <= 12 (a[r] is the largest remaining)    -> discard l  (l++)
 each step eliminates one candidate permanently: n steps total -> O(n)
~~~

### Prefix sums + hash map (subarray sum = K) 🔴
~~~
 prefix[j] - prefix[i] = K   (subarray i..j-1)   <=>   prefix[i] = prefix[j] - K
 scan left to right keeping a map: prefixValue -> how many times seen
 at each j: answer += map[prefix[j] - K]   (all earlier starts that make sum K)
 map starts with {0:1} so subarrays starting at index 0 are counted
 works with negatives (unlike a sliding window) because we count by value, not by moving pointers
~~~

### Kadane's recurrence 🔴
~~~
 best subarray ENDING at i = max( a[i],  (best ending at i-1) + a[i] )
 if the running sum becomes negative it can only hurt -> restart at a[i]
 answer = max over all i       state = 1 number -> O(1) space
~~~

### Product except self without division 🔴
~~~
 a      = [1, 2, 3, 4]
 left   = [1, 1, 2, 6]       left[i]  = product of everything before i
 right  = [24,12,4, 1]       right[i] = product of everything after i
 result = left * right = [24,12, 8, 6]     (second pass keeps one running suffix, so extra space O(1) besides output)
~~~

### Rotate by reversal (k = 3, n = 7) 🔴
~~~
 [1 2 3 4 5 6 7]
 reverse all     -> [7 6 5 4 3 2 1]
 reverse first k -> [5 6 7 4 3 2 1]
 reverse rest    -> [5 6 7 1 2 3 4]      (rotated right by 3)
~~~

### Dutch national flag invariant 🔴
~~~
 | 0s : [0, lo) | 1s : [lo, mid) | unknown : [mid, hi] | 2s : (hi, n) |
 a[mid]==0 -> swap(lo,mid), lo++, mid++      a[mid]==1 -> mid++      a[mid]==2 -> swap(mid,hi), hi--  (don't advance mid)
~~~

### Cyclic sort idea 🟡
~~~
 value v belongs at index v-1.  for each i: while a[i] in [1..n] and a[a[i]-1] != a[i]: swap(a[i], a[a[i]-1])
 each swap puts at least one value in its final slot -> at most n swaps -> O(n)
 afterwards: first i with a[i] != i+1  =>  i+1 is the first missing positive
~~~

### Boyer-Moore voting 🟡
~~~
 candidate, count = null, 0
 for x: if count == 0: candidate = x ;  count += (x == candidate) ? 1 : -1
 pairing argument: each non-majority element cancels one majority element; a true majority survives
 (verify with a second pass if a majority isn't guaranteed)
~~~

### Trapping rain water: two-pointer form 🟡
~~~
 water above i = min(maxLeft(i), maxRight(i)) - height[i]
 two pointers track leftMax and rightMax; process the SMALLER side (its limiting wall is known)
 O(n) time, O(1) space (vs prefix/suffix max arrays: O(n) space; monotonic stack: O(n) space)
~~~

### Merge intervals sweep 🟡
~~~
 sort by start:  [1,3] [2,6] [8,10] [15,18]
 cur=[1,3]; next [2,6] overlaps (2 <= 3) -> cur=[1,6]; [8,10] starts after 6 -> push [1,6], cur=[8,10] ...
 sorting guarantees an interval can only overlap the LAST merged one
~~~

### Floyd's cycle trick for 'find the duplicate' 🟢
Treat §a[i]§ as a pointer from index i to index a[i]; with n+1 values in 1..n a cycle exists, its entrance is the duplicate. Phase 1: tortoise/hare meet; phase 2: restart one pointer at the start, move both one step until they meet. O(n) time, O(1) space, array unmodified.

### Quickselect partition 🟢
~~~
 partition around a pivot: after partition the pivot sits at its final sorted index p
 if p == k-th target -> done;  else recurse into ONE side  -> expected O(n) (n + n/2 + n/4 ...), worst O(n^2)
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Hash map vs sorting vs brute force (pair / duplicate problems) 🔴
| Approach | Time | Space | Modifies input | **Choose when** |
|---|---|---|---|---|
| Brute force | O(n²) | O(1) | no | tiny n |
| Sort + two pointers | O(n log n) | O(1) | yes (or copy) | need O(1) space / sorted already |
| HashMap / HashSet | O(n) avg | O(n) | no | default for unsorted input |
| Counting array | O(n) | O(k) | no | small bounded keys |

### Subarray techniques 🔴
| | Sliding window | Prefix sum + HashMap | Kadane |
|---|---|---|---|
| Handles negatives | ❌ (for sum bounds) | ✅ | ✅ |
| Typical question | longest/shortest with sum ≤ K (positives) | count subarrays with sum = K | max sum |
| Time / space | O(n) / O(1) | O(n) / O(n) | O(n) / O(1) |

### Two pointers variants 🔴
| | Opposite ends | Read/write (same direction) |
|---|---|---|
| Needs sorted | usually ✅ | no |
| Purpose | pair/triple search, container | in-place filter/compact |
| Examples | two-sum II, 3Sum, container | remove duplicates, move zeroes |

### K-th largest approaches 🔴
| Approach | Time | Space | Notes |
|---|---|---|---|
| Sort | O(n log n) | O(1)/O(n) | simplest |
| Min-heap of size K | O(n log K) | O(K) | streaming-friendly |
| Quickselect | O(n) avg, O(n²) worst | O(1) | modifies input |
| Counting/bucket (bounded values) | O(n + range) | O(range) | when range small |

### Product except self options 🟡
| | Division | Prefix + suffix arrays | Prefix pass + running suffix |
|---|---|---|---|
| Handles zeros | ❌ | ✅ | ✅ |
| Extra space | O(1) | O(n) | O(1) (besides output) |

### Missing / duplicate number methods 🟡
| Method | Time | Space | Modifies | Notes |
|---|---|---|---|---|
| HashSet | O(n) | O(n) | no | simplest |
| Sum/XOR formula | O(n) | O(1) | no | one missing number |
| Cyclic sort | O(n) | O(1) | yes | many missing/dups |
| Negation marking | O(n) | O(1) | temporarily | restore afterwards |
| Floyd cycle | O(n) | O(1) | no | exactly one duplicate, read-only |

### Trapping rain water methods 🟡
| | Prefix/suffix max | Monotonic stack | Two pointers |
|---|---|---|---|
| Time | O(n) | O(n) | O(n) |
| Space | O(n) | O(n) | **O(1)** |
| Intuition | easiest | layer by layer | most compact |

### Interval problems 🟡
| Problem | Approach | Time |
|---|---|---|
| Merge intervals | sort by start + sweep | O(n log n) |
| Insert interval | linear scan (already sorted) | O(n) |
| Meeting rooms I (any overlap?) | sort by start, compare adjacent | O(n log n) |
| Meeting rooms II (min rooms) | sorted starts/ends or min-heap | O(n log n) |
| Non-overlapping (min removals) | sort by end, greedy keep | O(n log n) |

### In-place vs extra space 🟡
| | In place | Extra array |
|---|---|---|
| Space | O(1) | O(n) |
| Input preserved | ❌ | ✅ |
| Complexity of code | higher (invariants) | lower |
| **Choose** | constraint says so / memory-critical | clarity, immutability`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Sorted + pair/triple ⇒ two pointers.** Unsorted ⇒ hash map (or sort first if O(1) space is required).
- **Subarray sum = K with negatives ⇒ prefix sum + HashMap initialised with {0:1}.** Sliding window only works for non-negative values.
- **Kadane:** initialise with §a[0]§ (not 0) for all-negative arrays.
- **Product except self: no division;** prefix pass then suffix pass.
- **Rotate by k:** §k %= n§; three reversals.
- **Dutch flag:** don't advance §mid§ after swapping with §hi§.
- **Merge intervals:** sort by start; compare with the **last merged** interval; use §Math.max§ for the end.
- **3Sum:** sort first; skip duplicate §i§, §l§, §r§.
- **Rotated array search:** one half is always sorted: test the target against it.
- **Cyclic sort/index-as-hash only for values in a known range (1..n)** and it mutates the array.
- **Merge sorted arrays from the back** to avoid overwriting.
- **Use §long§ for sums,** §Integer.compare§ for comparators, §lo + (hi - lo)/2§ for midpoints.
- **State the brute force first,** then the pattern.

### Important 🟡
- Two Sum: store the index/value **after** checking the complement (so an element isn't paired with itself).
- Longest consecutive sequence: only start counting from numbers whose predecessor is absent ⇒ O(n).
- Boyer-Moore needs a second verification pass when a majority isn't guaranteed.
- Top-K with a min-heap keeps the K **largest** (smallest at the root); use a max-heap for K smallest.
- Quickselect average O(n); shuffle/median-of-three to avoid O(n²).
- Difference arrays reconstruct values with one prefix-sum pass.
- Spiral traversal: after each side shrink a boundary and re-check §top <= bottom§ / §left <= right§ before the reverse sides.
- Rotating a matrix: transpose then reverse rows (clockwise) or reverse columns/rows variants (counter-clockwise).
- For 'next greater element' type problems use a monotonic stack.
- Meeting rooms II: sorting starts and ends independently is valid for counting overlaps.
- If constraints say values ≤ 10⁵ or chars only, use a counting array.

### Good to know 🟢
- Median of two sorted arrays: binary search on the partition, O(log(min(n,m))).
- Majority element II (⌊n/3⌋): Boyer-Moore with two candidates.
- Maximum product subarray tracks both max and min.
- Circular array problems: handle wrap-around by doubling or total-minus-min.
- Sparse updates: difference arrays; many queries with updates: Fenwick/segment tree (beyond this module).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Classic problems at a glance 🔴
| Problem | Brute force | Best known | Space | Pattern |
|---|---|---|---|---|
| Two Sum (unsorted) | O(n²) | **O(n)** | O(n) | hash map |
| Two Sum II (sorted) | O(n²) | **O(n)** | O(1) | two pointers |
| Contains duplicate | O(n²) | O(n) | O(n) | hash set |
| Best time to buy/sell stock | O(n²) | **O(n)** | O(1) | running min |
| Max subarray | O(n²) | **O(n)** | O(1) | Kadane |
| Product except self | O(n²) | **O(n)** | O(1) extra | prefix/suffix |
| 3Sum | O(n³) | **O(n²)** | O(1)/O(log n) | sort + two pointers |
| Container with most water | O(n²) | **O(n)** | O(1) | two pointers |
| Move zeroes / remove duplicates | O(n²) | **O(n)** | O(1) | read/write pointers |
| Rotate array | O(n·k) | **O(n)** | O(1) | reversal |
| Sort colors | O(n log n) | **O(n)** one pass | O(1) | Dutch flag |
| Subarray sum = K | O(n²) | **O(n)** | O(n) | prefix + map |
| Merge intervals | O(n²) | **O(n log n)** | O(n) | sort + sweep |
| Trapping rain water | O(n²) | **O(n)** | O(1) | two pointers |
| First missing positive | O(n log n) | **O(n)** | O(1) | cyclic sort |
| Search rotated array | O(n) | **O(log n)** | O(1) | binary search |
| Longest consecutive sequence | O(n log n) | **O(n)** | O(n) | hash set |
| Kth largest | O(n log n) | O(n) avg / O(n log K) | O(1)/O(K) | quickselect / heap |
| Majority element | O(n²) | **O(n)** | O(1) | Boyer-Moore |
| Find duplicate (read-only, 1..n) | O(n²) | **O(n)** | O(1) | Floyd cycle |

### Reasoning about cost 🟡
- Sorting dominates when present: O(n log n).
- Hash-based passes are O(n) **average**; hashing cost depends on key quality.
- Two-pointer loops look nested but each pointer moves at most n times ⇒ O(n).
- Prefix-sum solutions trade O(n) memory for O(1) queries.
- In-place algorithms avoid allocation: valuable for large arrays/hot paths.

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | passes over data, sorting, hashing, cache locality |
| **Memory** | auxiliary maps/arrays (O(n) vs O(1)), boxing in HashMap<Integer,…> |
| **Latency** | O(n²) scans on request paths, GC from temporary collections |
| **Scalability** | single-pass/streaming solutions work for huge inputs; sorting/hashing may not fit memory |

### Performance habits 🟡
- Prefer **single passes**; fuse loops.
- Replace maps with **counting arrays** when keys are bounded.
- Avoid boxing in hot loops (use primitive arrays or primitive-collections libraries).
- Sort once, reuse the order; pre-size maps (§new HashMap<>(n * 2)§).
- Know when approximate/streaming algorithms are acceptable (top-K, heavy hitters).`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Two Sum (hash map) 🔴
~~~java
int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> seen = new HashMap<>();
    for (int i = 0; i < a.length; i++) {
        Integer j = seen.get(target - a[i]);
        if (j != null) return new int[]{j, i};
        seen.put(a[i], i);                       // after the check: no self-pairing
    }
    return new int[0];
}
~~~

### 2. Two pointers: pair sum in a sorted array 🔴
~~~java
int[] pairSum(int[] a, int target) {             // a sorted ascending
    int l = 0, r = a.length - 1;
    while (l < r) {
        int s = a[l] + a[r];
        if (s == target) return new int[]{l, r};
        if (s < target) l++; else r--;
    }
    return new int[0];
}
~~~

### 3. Read/write pointers: remove duplicates, move zeroes 🔴
~~~java
int removeDuplicates(int[] a) {                  // sorted array, returns new length
    if (a.length == 0) return 0;
    int w = 1;
    for (int r = 1; r < a.length; r++) if (a[r] != a[w - 1]) a[w++] = a[r];
    return w;
}
void moveZeroes(int[] a) {
    int w = 0;
    for (int r = 0; r < a.length; r++) if (a[r] != 0) { int t = a[w]; a[w++] = a[r]; a[r] = t; }
}
~~~

### 4. Merge two sorted arrays in place (from the end) 🔴
~~~java
void merge(int[] nums1, int m, int[] nums2, int n) {
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0) nums1[k--] = (i >= 0 && nums1[i] > nums2[j]) ? nums1[i--] : nums2[j--];
}
~~~

### 5. Kadane and stock profit 🔴
~~~java
int maxSubArray(int[] a) {
    int best = a[0], cur = a[0];
    for (int i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); }
    return best;
}
int maxProfit(int[] prices) {
    int min = Integer.MAX_VALUE, best = 0;
    for (int p : prices) { min = Math.min(min, p); best = Math.max(best, p - min); }
    return best;
}
~~~

### 6. Subarray sum equals K (prefix + map) 🔴
~~~java
int subarraySum(int[] a, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    count.put(0, 1);                              // empty prefix
    int sum = 0, result = 0;
    for (int x : a) {
        sum += x;
        result += count.getOrDefault(sum - k, 0);
        count.merge(sum, 1, Integer::sum);
    }
    return result;
}
~~~

### 7. Product of array except self 🔴
~~~java
int[] productExceptSelf(int[] a) {
    int n = a.length;
    int[] res = new int[n];
    res[0] = 1;
    for (int i = 1; i < n; i++) res[i] = res[i - 1] * a[i - 1];     // product of everything left of i
    int suffix = 1;
    for (int i = n - 1; i >= 0; i--) { res[i] *= suffix; suffix *= a[i]; }   // multiply by everything right of i
    return res;
}
~~~

### 8. 3Sum (sort + two pointers + duplicate skipping) 🔴
~~~java
List<List<Integer>> threeSum(int[] a) {
    Arrays.sort(a);
    List<List<Integer>> res = new ArrayList<>();
    for (int i = 0; i < a.length - 2; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;
        int l = i + 1, r = a.length - 1;
        while (l < r) {
            int s = a[i] + a[l] + a[r];
            if (s == 0) {
                res.add(List.of(a[i], a[l], a[r]));
                l++; r--;
                while (l < r && a[l] == a[l - 1]) l++;
                while (l < r && a[r] == a[r + 1]) r--;
            } else if (s < 0) l++; else r--;
        }
    }
    return res;
}
~~~

### 9. Rotate right by k, sort colors (Dutch flag) 🔴
~~~java
void rotate(int[] a, int k) {
    int n = a.length; k %= n;
    reverse(a, 0, n - 1); reverse(a, 0, k - 1); reverse(a, k, n - 1);
}
void sortColors(int[] a) {
    int lo = 0, mid = 0, hi = a.length - 1;
    while (mid <= hi) {
        if (a[mid] == 0) swap(a, lo++, mid++);
        else if (a[mid] == 1) mid++;
        else swap(a, mid, hi--);
    }
}
~~~

### 10. Merge intervals 🔴
~~~java
int[][] mergeIntervals(int[][] iv) {
    Arrays.sort(iv, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] cur : iv) {
        if (out.isEmpty() || out.get(out.size() - 1)[1] < cur[0]) out.add(cur);
        else out.get(out.size() - 1)[1] = Math.max(out.get(out.size() - 1)[1], cur[1]);
    }
    return out.toArray(new int[0][]);
}
~~~

### 11. First missing positive (cyclic sort) 🟡
~~~java
int firstMissingPositive(int[] a) {
    int n = a.length;
    for (int i = 0; i < n; i++)
        while (a[i] > 0 && a[i] <= n && a[a[i] - 1] != a[i]) { int t = a[a[i] - 1]; a[a[i] - 1] = a[i]; a[i] = t; }
    for (int i = 0; i < n; i++) if (a[i] != i + 1) return i + 1;
    return n + 1;
}
~~~

### 12. Trapping rain water (two pointers) 🟡
~~~java
int trap(int[] h) {
    int l = 0, r = h.length - 1, lm = 0, rm = 0, water = 0;
    while (l < r) {
        if (h[l] < h[r]) { lm = Math.max(lm, h[l]); water += lm - h[l++]; }
        else             { rm = Math.max(rm, h[r]); water += rm - h[r--]; }
    }
    return water;
}
~~~

### 13. Search in a rotated sorted array 🔴
~~~java
int search(int[] a, int t) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == t) return mid;
        if (a[lo] <= a[mid]) {                                    // left half sorted
            if (a[lo] <= t && t < a[mid]) hi = mid - 1; else lo = mid + 1;
        } else {                                                  // right half sorted
            if (a[mid] < t && t <= a[hi]) lo = mid + 1; else hi = mid - 1;
        }
    }
    return -1;
}
~~~

### 14. Longest consecutive sequence (set) 🟡
~~~java
int longestConsecutive(int[] a) {
    Set<Integer> set = new HashSet<>();
    for (int x : a) set.add(x);
    int best = 0;
    for (int x : set) {
        if (set.contains(x - 1)) continue;                        // not a sequence start
        int y = x;
        while (set.contains(y + 1)) y++;
        best = Math.max(best, y - x + 1);
    }
    return best;
}
~~~

### 15. Next permutation 🟡
~~~java
void nextPermutation(int[] a) {
    int i = a.length - 2;
    while (i >= 0 && a[i] >= a[i + 1]) i--;                       // rightmost ascent
    if (i >= 0) { int j = a.length - 1; while (a[j] <= a[i]) j--; swap(a, i, j); }
    reverse(a, i + 1, a.length - 1);                              // smallest arrangement of the suffix
}
~~~

### 16. Majority element, kth largest, difference array 🟡
~~~java
int majority(int[] a) { int cand = 0, cnt = 0; for (int x : a) { if (cnt == 0) cand = x; cnt += (x == cand) ? 1 : -1; } return cand; }

int kthLargest(int[] a, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();          // min-heap of the K largest
    for (int x : a) { heap.offer(x); if (heap.size() > k) heap.poll(); }
    return heap.peek();
}

int[] applyRangeAdds(int n, int[][] updates) {                    // each update: {l, r, v}
    int[] d = new int[n + 1];
    for (int[] u : updates) { d[u[0]] += u[2]; d[u[1] + 1] -= u[2]; }
    for (int i = 1; i < n; i++) d[i] += d[i - 1];                 // prefix sums rebuild the values
    return Arrays.copyOf(d, n);
}
~~~

### 17. Matrix: rotate 90° clockwise and spiral order 🟡
~~~java
void rotateMatrix(int[][] m) {
    int n = m.length;
    for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) { int t = m[i][j]; m[i][j] = m[j][i]; m[j][i] = t; }   // transpose
    for (int[] row : m) reverse(row, 0, n - 1);                                                                       // reverse rows
}
List<Integer> spiral(int[][] m) {
    List<Integer> res = new ArrayList<>();
    int top = 0, bot = m.length - 1, left = 0, right = m[0].length - 1;
    while (top <= bot && left <= right) {
        for (int c = left; c <= right; c++) res.add(m[top][c]); top++;
        for (int r = top; r <= bot; r++) res.add(m[r][right]); right--;
        if (top <= bot)   { for (int c = right; c >= left; c--) res.add(m[bot][c]); bot--; }
        if (left <= right) { for (int r = bot; r >= top; r--) res.add(m[r][left]); left++; }
    }
    return res;
}
~~~

### 18. Container with most water, find the duplicate (Floyd) 🟡
~~~java
int maxArea(int[] h) {
    int l = 0, r = h.length - 1, best = 0;
    while (l < r) { best = Math.max(best, Math.min(h[l], h[r]) * (r - l)); if (h[l] < h[r]) l++; else r--; }
    return best;
}
int findDuplicate(int[] a) {                                      // n+1 values in 1..n, read-only
    int slow = a[0], fast = a[0];
    do { slow = a[slow]; fast = a[a[fast]]; } while (slow != fast);
    slow = a[0];
    while (slow != fast) { slow = a[slow]; fast = a[fast]; }
    return slow;
}
~~~

Helpers used above: §swap(a, i, j)§ and §reverse(a, l, r)§ (see sheet 1).`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Two Sum: indices of two numbers adding to target.", a: "**Brute force** O(n²). **Hash map** of value → index: for each §x§ look up §target - x§ before inserting §x§. **O(n) time, O(n) space.** If the array is sorted use two pointers (O(1) space). Edge cases: duplicates (e.g. §[3,3]§, target 6), no solution, negatives.", follow: ["What if the array is sorted?", "What if there are multiple answers?", "Return all pairs?"] },
                        { q: "Contains Duplicate.", a: "Insert into a §HashSet§; if §add§ returns false, return true. **O(n) time / O(n) space.** Alternative: sort and compare neighbours, **O(n log n) / O(1)** extra space. For values in a small range use a boolean array.", follow: ["What if duplicates must be within k indices?"] },
                        { q: "Best Time to Buy and Sell Stock.", a: "Track the minimum price so far and the best profit §price - min§. **O(n) / O(1).** Return 0 if prices only fall. (Brute force O(n²) checks every pair.)", follow: ["Unlimited transactions?", "With cooldown or fee?"] },
                        { q: "Move Zeroes in place.", a: "Read/write pointers: copy (swap) non-zeros to the write index preserving order, zeros end at the back. **O(n) / O(1)**, one pass, minimal writes with the swap variant.", follow: ["Minimise the number of writes?"] },
                        { q: "Merge Sorted Array into nums1 (extra space at the end).", a: "Merge **from the back**: pointers at the last real element of each array and at the last slot; place the larger. Avoids overwriting unread elements. **O(m + n) / O(1).**", follow: ["Why not from the front?"] },
                        { q: "Remove Duplicates from a sorted array in place.", a: "Write pointer starts at 1; for each read element different from the last kept one, write it. Return the new length. **O(n) / O(1).** Variation: allow at most 2 copies by comparing with §a[w-2]§.", follow: ["Allow k duplicates?"] }
                    ]
                },
                {
                    title: "Level 2: Core patterns",
                    items: [
                        { q: "Product of Array Except Self (no division).", a: "Left-to-right pass stores the product of everything before each index; right-to-left pass multiplies by a running suffix product. **O(n) time, O(1) extra space** (output excluded). Handles zeros, which a division approach cannot.", follow: ["Why can't you divide?", "Overflow concerns?"] },
                        { q: "3Sum: all unique triplets summing to zero.", a: "Sort; for each §i§ (skipping duplicates) run two pointers on the rest; after a hit move both pointers and skip duplicates. **O(n²) time, O(1)/O(log n) space.** Early exit if §a[i] > 0§. Brute force is O(n³).", follow: ["How do you handle duplicates?", "4Sum?", "Closest to target?"] },
                        { q: "Maximum Subarray.", a: "Kadane: §cur = max(x, cur + x)§, §best = max(best, cur)§, initialised with the first element so all-negative arrays work. **O(n) / O(1).** To return the subarray, track start/end when restarting.", follow: ["Return the indices?", "Maximum product subarray?", "Circular array?"] },
                        { q: "Rotate Array by k.", a: "§k %= n§; reverse the whole array, then the first k, then the rest. **O(n) / O(1).** Alternatives: extra array O(n) space; cyclic replacement with gcd cycles.", follow: ["Why does reversal work?", "Left rotation?"] },
                        { q: "Merge Intervals.", a: "Sort by start; keep a result list; if the current start ≤ last end, set last end = max(last end, current end), else append. **O(n log n) time, O(n) space** for the output. Touching intervals (end == start) merge when ≤ is used.", follow: ["Insert Interval in a sorted list?", "Meeting rooms?"] },
                        { q: "Subarray Sum Equals K.", a: "Prefix sums + HashMap of prefix → count (initialised {0:1}); at each step add the count of §prefix - K§. **O(n) / O(n).** Works with negatives and zeros; a sliding window fails when negatives exist.", follow: ["Why initialise with 0:1?", "Longest such subarray?"] },
                        { q: "Sort Colors (0,1,2) in one pass.", a: "Dutch national flag with §lo§, §mid§, §hi§: 0 → swap with §lo§ and advance both; 1 → advance §mid§; 2 → swap with §hi§ and shrink §hi§ (don't advance §mid§). **O(n) / O(1).**", follow: ["Why not advance mid on a 2?", "Generalise to k colours?"] }
                    ]
                },
                {
                    title: "Level 3: Harder",
                    items: [
                        { q: "Trapping Rain Water.", a: "Water above bar i = min(max left, max right) − height[i]. Two pointers keep §leftMax§ and §rightMax§ and process the smaller side, since its limiting wall is known: **O(n) / O(1).** Alternatives: prefix/suffix max arrays (O(n) space) or a monotonic stack.", follow: ["Prove why moving the smaller side is safe.", "2D version?"] },
                        { q: "First Missing Positive in O(n) time and O(1) space.", a: "The answer is in 1..n+1. Cyclic-sort values into their slots (§a[a[i]-1]§) ignoring values out of range, then scan for the first index where §a[i] != i+1§. Each swap fixes one value ⇒ O(n). Mutates the array (or use sign-marking).", follow: ["Handling duplicates in the swap loop?"] },
                        { q: "Search in a Rotated Sorted Array.", a: "Binary search: at each mid one half is sorted (compare §a[lo]§ with §a[mid]§); check whether the target lies in the sorted half and discard the other. **O(log n) / O(1).** With duplicates worst case degrades to O(n).", follow: ["Find the minimum?", "Duplicates allowed?"] },
                        { q: "Longest Consecutive Sequence in O(n).", a: "Put numbers in a HashSet; only start counting at numbers whose predecessor is absent, then extend while the next exists. Each number is visited a constant number of times ⇒ **O(n) / O(n)**. Sorting would be O(n log n).", follow: ["Why is it O(n) despite a nested loop?"] },
                        { q: "Next Permutation.", a: "Find the rightmost index i with §a[i] < a[i+1]§; swap with the smallest larger element to its right (rightmost j with §a[j] > a[i]§); reverse the suffix after i. If no i exists, reverse everything. **O(n) / O(1).**", follow: ["Why reverse the suffix?"] },
                        { q: "Kth Largest Element / Top K Frequent.", a: "Kth largest: min-heap of size K (O(n log K)), or quickselect (O(n) average). Top K frequent: frequency map then heap of size K (O(n log K)) or bucket sort by frequency (O(n)).", follow: ["Streaming data?", "Quickselect worst case?"] },
                        { q: "Majority Element (appears > n/2 times).", a: "Boyer-Moore: keep a candidate and counter; matching elements increment, others decrement; reset the candidate at zero. A majority survives because each non-majority cancels at most one. **O(n) / O(1)**, verify if existence isn't guaranteed.", follow: ["Elements appearing more than n/3?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Find the duplicate in an array of n+1 integers in 1..n without modifying it, O(1) space.", a: "Floyd's cycle detection: treat §a[i]§ as a next pointer; a cycle exists and its entrance is the duplicate. Phase 1: slow/fast meet; phase 2: reset one pointer to start and move both one step until they meet. **O(n) / O(1).** Alternatives: binary search on value range with counting (O(n log n)), HashSet (O(n) space).", follow: ["Why must a cycle exist?"] },
                        { q: "Merge K sorted log files (arrays) into one sorted stream.", a: "Min-heap holding the current head of each source with its source/index; poll the smallest, push the next from that source. **O(N log K) time, O(K) space,** streaming. Two sources reduce to a two-pointer merge.", follow: ["What if they don't fit in memory?", "How is this used in external sort?"] },
                        { q: "How would you find all duplicate user ids among 1 billion ids?", a: "Memory is the constraint. Options: hash-partition ids into buckets/files by hash (duplicates land in the same bucket) and dedupe each bucket in memory; external sort + adjacent compare; a Bloom filter to find candidates then verify; a bitset if ids are bounded. Aim for sequential I/O and bounded memory.", follow: ["How do you pick the bucket count?", "Approximate answers acceptable?"] },
                        { q: "Count how many events fell inside many time ranges quickly.", a: "Sort event timestamps and answer each range with two binary searches (upper bound − lower bound): O(log n) per query. For range updates (add 1 on [l, r]) use a difference array then prefix sums. For online updates and queries use a Fenwick/segment tree.", follow: ["How do you handle updates?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Deduplicating and matching records fast",
                    body: `**Problem:** an ETL step compares every record against every other to find duplicates or complementary pairs; it times out as data grows.

**Possible causes**
- Nested loops / repeated §contains§ on lists (O(n²)).

**Investigation**
- Time the step at n, 2n, 4n; profile hot frames in §indexOf§/§contains§.

**Solutions**
- Key records into a §HashMap§/§HashSet§ (seen-set/complement pattern); sort + two pointers when memory is tight; partition by hash when data exceeds memory.

**Trade-offs:** hashing costs O(n) memory; sorting costs O(n log n) but enables streaming merges.`
                },
                {
                    title: "Metrics over arbitrary time ranges are slow",
                    body: `**Problem:** dashboards sum counters for many ranges by scanning raw arrays each time.

**Possible causes**
- Recomputing range sums per request; no precomputation.

**Investigation**
- Count queries × range length; look at CPU in summing loops.

**Solutions**
- Prefix sums for O(1) range queries on static data; difference arrays for batch range updates; Fenwick/segment trees for interleaved updates and queries; pre-aggregate into time buckets.

**Trade-offs:** prefix arrays double memory and must be rebuilt on updates; trees add complexity but support both operations in O(log n).`
                },
                {
                    title: "Overlapping bookings / schedule conflicts",
                    body: `**Problem:** detect conflicts or compute capacity (rooms, drivers, servers) from thousands of time ranges.

**Possible causes**
- Pairwise overlap checks (O(n²)).

**Investigation**
- Measure checks per request; examine data shape (sorted? streaming?).

**Solutions**
- Sort by start and compare with the previous end (any overlap?); sorted starts/ends sweep or a min-heap of end times for minimum resources; a difference array/map for fixed time grids.

**Trade-offs:** sorting needs the whole batch; for streaming inserts use an ordered structure (TreeMap) for floor/ceiling checks.`
                },
                {
                    title: "Top-K / heavy hitters over a huge stream",
                    body: `**Problem:** find the K most frequent or K largest items without storing everything.

**Possible causes**
- Sorting all data; keeping a map with unbounded keys.

**Investigation**
- Check cardinality and memory; verify whether exact answers are required.

**Solutions**
- Min-heap of size K for largest values (O(n log K)); frequency map + heap/bucket when cardinality is bounded; approximate structures (Count-Min Sketch, Space-Saving) for unbounded cardinality; shard and merge top-K results.

**Trade-offs:** approximations trade accuracy for memory; sharding needs a global merge.`
                },
                {
                    title: "Off-by-one and overflow bugs in window/range code",
                    body: `**Problem:** production errors on rare inputs: empty arrays, last page, huge sums.

**Possible causes**
- Inclusive/exclusive end confusion; §(lo + hi)/2§ overflow; §int§ accumulators; missing empty-input guards.

**Investigation**
- Reproduce with boundary inputs (0, 1, 2 elements, max values); review index math.

**Solutions**
- Use half-open §[lo, hi)§ consistently; §long§ accumulators; guard clauses; boundary tests; property-based tests comparing against brute force.

**Trade-offs:** extra guards add a little code; tests are the durable fix.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Sliding window solves any subarray-sum problem." | Only with non-negative values for sum bounds; use prefix sum + map when negatives exist. |
| "Forgot the {0:1} seed in prefix+map." | Subarrays starting at index 0 are missed. |
| "Kadane initialised with 0." | Fails for all-negative arrays; start from §a[0]§. |
| "Two pointers works on unsorted input." | The elimination argument requires sorted (or monotonic) data. |
| "Insert into the map before checking in Two Sum." | An element can pair with itself. |
| "3Sum without duplicate skipping." | Produces repeated triplets. |
| "Advance mid after swapping with hi in Dutch flag." | The swapped-in value is unexamined. |
| "Merging intervals without sorting." | Overlaps can be non-adjacent. |
| "Merge sorted arrays from the front." | Overwrites unread elements in nums1. |
| "Division for product except self." | Breaks with zeros. |
| "Cyclic sort on arbitrary ranges." | Requires values in 1..n (or a known range). |
| "Quickselect is always O(n)." | Worst case O(n²) without good pivots. |
| "Sorting is free." | O(n log n) dominates; sometimes a hash/counting approach beats it. |
| "In-place means no extra variables." | O(1) extra space; the input is modified. |
| "Interview mistake: coding immediately." | State brute force, find the repeated work, name the pattern, then code and dry-run. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Restate → Examples/edge cases → Brute force → Bottleneck → Pattern → Code → Dry run → Complexity → Follow-ups**

### Example: "Given an array and K, count subarrays with sum K."
**⛔ Weak answer**
> "I'll use a sliding window." *(fails with negatives; no justification)*

**✅ Strong answer**
> "Brute force checks every subarray: O(n²) (or O(n³) naive). The repeated work is recomputing sums; with prefix sums, a subarray (i, j] sums to K when prefix[j] − prefix[i] = K, so at each j I need the number of earlier prefixes equal to prefix[j] − K. I keep a HashMap from prefix value to count, seeded with {0: 1} so subarrays starting at index 0 count, and accumulate answers in one pass: O(n) time, O(n) space. A sliding window wouldn't be correct here because negatives break the monotonic window logic. Edge cases: empty array, K = 0 with zeros, negative numbers, overflow of the running sum (use long)."

### Drills
- **Name the invariant** ("§[0, lo)§ are 0s…").
- **Dry-run** a 4-5 element example, including an edge case.
- **Give complexity and the trade-off** (extra space vs in-place).
- **Offer the next optimisation or the variant** the interviewer is likely to ask.
- If stuck: write the brute force, ask "what is repeated?", try sorting, hashing, prefix sums, two pointers in that order.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Deduplication and reconciliation:** hashing/seen sets to match records between systems.
- **Time-window metrics:** prefix sums and difference arrays for range aggregates and batch range updates.
- **Scheduling/availability:** interval merging and overlap detection for bookings, shifts, maintenance windows.
- **Rate/limit counters:** ring buffers (arrays) for sliding counts.

### Production use cases 🟡
- **Top-K dashboards:** heaps and bucketed counts for popular items/errors.
- **Log processing:** k-way merge of sorted shard logs; two-pointer joins of sorted streams.
- **Batch jobs:** in-place compaction (filtering) of large arrays to save memory.

### Architectural use cases 🟡
- Database internals use the same ideas: merge joins (two pointers), external sort (k-way merge), bitmaps, prefix-sum-based indexes.
- Analytics pipelines: columnar arrays, cumulative metrics, windowed aggregates.

### Performance use cases 🟡
- Turn O(n²) into O(n) with hashing/prefix sums; choose counting arrays for bounded keys; sort once and reuse order.

### Failure scenarios ⚠️
- Quadratic scans on growing data, wrong results from window logic with negatives, overflow in cumulative sums, off-by-one at range boundaries, memory blow-ups from maps over unbounded keys.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Pattern signals
Pair sum unsorted → hash map · sorted pair/triple → two pointers · duplicates/membership → set/counting array · subarray sum = K (negatives) → prefix sum + map · max subarray → Kadane · "except self" → prefix/suffix · in-place filter → read/write pointers · 0/1/2 → Dutch flag · values 1..n → cyclic sort · ranges → sort + merge · top K → heap · rotated array → binary search · matrix rotate → transpose + reverse.

### ⚡ Key complexities
Two Sum O(n) · 3Sum O(n²) · Kadane O(n) · product-except-self O(n) · merge intervals O(n log n) · subarray sum K O(n) · trapping water O(n)/O(1) · first missing positive O(n)/O(1) · rotated search O(log n) · kth largest O(n log K) or O(n) avg.

### ⚡ Invariants
Prefix: sum(l..r) = P[r+1] − P[l]; map seeded {0:1}. Kadane: cur = max(x, cur + x). Dutch flag: [0,lo)=0, [lo,mid)=1, (hi,n)=2; don't advance mid after swap with hi. Rotate: k%=n; reverse all, first k, rest. Merge from the back.

### ⚡ Traps
Sliding window with negatives · missing {0:1} · Kadane init 0 · unsorted two pointers · 3Sum duplicates · self-pairing in Two Sum · overflow (long) · unsorted intervals · division with zeros · empty/one-element inputs.

### ⚡ Process
Clarify → edge cases → brute force → repeated work → pattern → code → dry run → complexity → follow-ups.

### 🎯 Critical questions
1. Two Sum (hash vs sorted). 2. Max subarray (Kadane). 3. Subarray sum = K. 4. Product except self. 5. Merge intervals. 6. Trapping rain water. 7. Search in rotated array.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
ARRAY PATTERNS: ONE-PAGE SHEET (Java)
==============================================================================
SIGNAL -> PATTERN
  pair sum (unsorted) ............ HashMap value->index, check target-x BEFORE put       O(n)/O(n)
  pair/triple sum (sorted) ....... two pointers (3Sum: sort, skip dups)                   O(n) / O(n^2)
  duplicates / membership ........ HashSet.add()==false | counting array if keys bounded
  subarray sum == K (negatives) .. prefix sum + HashMap seeded {0:1}                      O(n)/O(n)
  max subarray ................... Kadane: cur=max(x,cur+x), init a[0]                    O(n)/O(1)
  "except self" .................. left pass * running right product (no division)        O(n)/O(1)
  in-place filter ................ read/write pointers (remove dups, move zeroes)         O(n)/O(1)
  0/1/2 partition ................ Dutch flag lo/mid/hi (no mid++ after swap with hi)
  rotate by k .................... k%=n ; reverse all, first k, rest
  values 1..n missing/dup ........ cyclic sort (swap to a[v-1]) | Floyd cycle (read-only)
  overlapping ranges ............. sort by start; compare with LAST merged (max end)
  top K / kth .................... min-heap size K O(n log K) | quickselect O(n) avg
  merge K sorted ................. min-heap of heads O(N log K) | two arrays: two pointers from the back
  rotated sorted search .......... binary search, one half is sorted
  trapping water ................. two pointers, process smaller side, track maxes        O(n)/O(1)
  matrix rotate .................. transpose + reverse rows | spiral: 4 shrinking boundaries
PROCESS      clarify -> edge cases (empty,1,equal,neg,overflow) -> brute force -> repeated work -> pattern
             -> invariant -> code -> dry run -> complexity -> variants
SAFE MATH    long sums | lo + (hi-lo)/2 | Integer.compare

CRITICAL MISTAKES
  - sliding window with negatives     - forgetting {0:1} in prefix+map
  - Kadane init 0                     - unsorted two pointers
  - 3Sum duplicates / self-pairing    - merging intervals unsorted / from the front
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Two Sum (hash and sorted two-pointer versions).
- Two pointers (opposite ends and read/write): 3Sum, dedupe, move zeroes, container.
- Prefix sums and prefix+HashMap (subarray sum = K); product except self.
- Kadane (max subarray) and stock profit.
- Rotate array, sort colors, merge sorted arrays.
- Binary search on arrays incl. rotated search.
- Merge intervals.

### 🟡 P1: Strongly recommended
- Trapping rain water; longest consecutive sequence.
- First missing positive / cyclic sort; next permutation.
- Top-K / kth largest (heap vs quickselect); merge K sorted.
- Difference arrays; Boyer-Moore voting.
- Matrix patterns: rotate, spiral, search 2D.

### 🟢 P2: Advanced differentiators
- Floyd cycle for the duplicate number; median of two sorted arrays.
- Max product subarray, circular Kadane, majority II.
- Monotonic stack problems; 2D prefix sums.
- Quickselect with pivot strategies and worst-case reasoning.

### ⚪ P3: Specialised
- Fenwick trees and segment trees for dynamic range queries.
- Sparse tables, sqrt decomposition, bit-manipulation tricks (XOR missing number).
- Streaming/approximate algorithms (Count-Min Sketch, reservoir sampling).`
        }
    ],

    flashcards: [
        { q: "Two Sum on an unsorted array: best approach?", a: "HashMap value to index; look up target - x before inserting x. O(n) time, O(n) space." },
        { q: "Two Sum on a sorted array?", a: "Two pointers from both ends: O(n) time, O(1) space." },
        { q: "Why does two pointers work on sorted input?", a: "Each move discards candidates that can't form the target (too small left / too large right), so n steps total." },
        { q: "Subarray sum equals K with negatives?", a: "Prefix sum + HashMap of prefix counts, seeded with {0:1}; add count of (prefix - K)." },
        { q: "Why does sliding window fail for sum = K with negatives?", a: "Shrinking/expanding isn't monotonic when values can be negative." },
        { q: "Kadane's recurrence?", a: "cur = max(x, cur + x); best = max(best, cur); initialise with the first element." },
        { q: "Product of array except self without division?", a: "Prefix product pass, then a running suffix product pass: O(n), O(1) extra space." },
        { q: "How do you rotate an array right by k in O(1) space?", a: "k %= n; reverse all, reverse first k, reverse the rest." },
        { q: "Dutch national flag pointers and invariant?", a: "lo, mid, hi: [0,lo)=0s, [lo,mid)=1s, (hi,n)=2s; after swapping with hi don't advance mid." },
        { q: "How do you merge two sorted arrays in place?", a: "From the back: place the larger of the two tails at the last free slot." },
        { q: "Remove duplicates from a sorted array in place?", a: "Write pointer starts at 1; copy a[r] when it differs from a[w-1]; return w." },
        { q: "3Sum duplicate handling?", a: "Sort; skip equal i values; after finding a triple skip equal l and r values." },
        { q: "Merge intervals algorithm?", a: "Sort by start; extend the last interval's end with max if overlapping, else append. O(n log n)." },
        { q: "Trapping rain water in O(1) space?", a: "Two pointers with leftMax/rightMax, processing the smaller side." },
        { q: "First missing positive in O(n)/O(1)?", a: "Cyclic sort values into index v-1 (ignoring out-of-range), then find first a[i] != i+1." },
        { q: "Search in a rotated sorted array?", a: "Binary search; one half is sorted; check if the target is inside it, else go to the other half." },
        { q: "Longest consecutive sequence in O(n)?", a: "HashSet; start only from numbers without a predecessor and extend." },
        { q: "Boyer-Moore voting idea?", a: "Pair off different elements; a majority element survives as the candidate. Verify if not guaranteed." },
        { q: "Kth largest options?", a: "Min-heap of size K (O(n log K)), quickselect (O(n) average), or sort (O(n log n))." },
        { q: "Merge K sorted arrays?", a: "Min-heap of current heads: O(N log K) time, O(K) space." },
        { q: "How does a difference array work?", a: "d[l] += v; d[r+1] -= v for range add; one prefix-sum pass reconstructs values." },
        { q: "Rotate a matrix 90 degrees clockwise?", a: "Transpose, then reverse each row." },
        { q: "Find the duplicate in 1..n read-only with O(1) space?", a: "Floyd's tortoise-and-hare on i -> a[i]; the cycle entrance is the duplicate." },
        { q: "Meeting rooms II approach?", a: "Sort starts and ends separately and sweep (or a min-heap of end times); track the maximum overlap." }
    ],

    checklist: {
        Beginner: [
            "I can solve Two Sum with a HashMap and explain its complexity.",
            "I can detect duplicates with a HashSet.",
            "I can write two-pointer loops without off-by-one errors.",
            "I can reverse and swap array elements in place."
        ],
        Intermediate: [
            "I can solve 3Sum, move zeroes, remove duplicates and merge sorted arrays.",
            "I can solve max subarray (Kadane) and stock profit.",
            "I can use prefix sums for range queries and subarray sum = K.",
            "I can implement rotate array and sort colors in place.",
            "I can merge intervals."
        ],
        "Interview-ready": [
            "I can recognise the pattern from a problem statement and justify it.",
            "I can solve trapping rain water, first missing positive and rotated-array search.",
            "I can explain why each pattern is correct (invariants) and its complexity.",
            "I can handle edge cases (empty, single, equal, negative, overflow) before being asked.",
            "I can discuss time vs space trade-offs and in-place alternatives."
        ],
        Strong: [
            "I can solve problems I haven't seen by reducing them to these patterns.",
            "I can design solutions for streaming or larger-than-memory arrays.",
            "I can choose between heaps, quickselect, sorting and approximate structures for top-K.",
            "I can write bug-free solutions with a systematic dry run under time pressure."
        ]
    }
});
