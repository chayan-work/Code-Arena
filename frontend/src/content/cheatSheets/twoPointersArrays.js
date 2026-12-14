import { sheet } from "./util";

// Cheat sheet 1 of 2 for "DSA: Two Pointers". Java solutions; the "interview questions" are the classic problems.
// § = backtick, ~~~ = code fence.
export const twoPointersArrays = sheet({
    id: "two-pointers-arrays-strings",
    module: "DSA: Two Pointers (1 of 2)",
    title: "Two Pointers: Opposite-End, Same-Direction & Partitioning",
    blurb: "Why moving two indexes beats nested loops: sorted pair search, 3Sum, container and rain water, palindromes, in-place read/write compaction, Dutch flag partition and merging from the back.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** two pointers uses **two indexes** that move through an array or string according to a rule, so that every step **discards candidates** and the whole scan is **O(n)** instead of O(n²).

**Why it exists:** a nested loop checks every pair. If the data has **order or structure** (sorted, symmetric, partitionable), you can prove that moving one pointer never skips a valid answer, so you never need to examine most pairs.

**Where it's used:** pair/triple search in sorted arrays, palindromes, in-place compaction (remove duplicates, move zeroes), partitioning (Dutch national flag, quicksort partition), merging sorted sequences, container/water problems.

**Why interviewers care:** it's the cheapest way to turn O(n²) into O(n) and is often the **expected** optimisation for sorted input. It also tests whether you can **justify** a pointer move (why discarding is safe), not just recite a pattern.

**What a 3-5 year developer must know:** the three pointer shapes (opposite ends, read/write same direction, fast/slow), the discard argument for each, in-place array editing, 3Sum with duplicate skipping, Dutch flag, and when sorting first is worth O(n log n).

### Pointer shapes (sheet 1 covers the first two + partition; sheet 2 covers fast/slow and merging)

| Shape | Start | Move | Typical problems |
|---|---|---|---|
| **Opposite ends** | §left = 0§, §right = n-1§ | towards each other | pair sum, palindrome, container, rain water |
| **Read / write (same direction)** | §write = 0§, §read = 0§ | both forward, read ≥ write | remove duplicates, move zeroes, compaction |
| **Partition** | §lo§, §mid§, §hi§ | three regions | Dutch flag, even/odd, quicksort |
| **Fast / slow** | both at start | different speeds | cycle, middle (sheet 2) |
| **Two sequences** | one pointer per array | advance the smaller | merge, intersection (sheet 2) |

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Opposite-end pointers on sorted data: two sum, 3Sum | 🔴 P0 |
| B | The discard argument (why a pointer move is safe) | 🔴 P0 |
| C | Read/write pointers for in-place edits | 🔴 P0 |
| D | Palindromes and symmetric checks | 🔴 P0 |
| E | Container with most water, trapping rain water | 🔴 P0 |
| F | Dutch flag and partitioning; merging from the back | 🟡 P1 |

> Sheet 2 covers **fast/slow pointers on linked lists and arrays, merging/intersecting sorted sequences, k-sum, and backend merge patterns**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Pointer** | An index (or node reference) into the data | The only state besides O(1) variables | not a Java pointer, just an §int§ | §left§, §right§ |
| 🔴 **Opposite-end pair** | One pointer at each end, moving inward | Pair search on sorted data | stop when §left >= right§ | two sum II |
| 🔴 **Read/write pair** | §read§ scans, §write§ marks the next slot | In-place filtering without extra array | invariant: §a[0..write)§ is the answer so far | remove duplicates |
| 🔴 **Discard argument** | Proof that a pointer move cannot skip an answer | Correctness of the technique | e.g. sum too big ⇒ the larger element is useless with everything smaller | |
| 🔴 **Sorted precondition** | Order makes comparisons informative | Many patterns need it | if unsorted: sort first (O(n log n)) or use a HashMap | |
| 🔴 **In-place** | Modify the input using O(1) extra space | Interview requirement | order of untouched elements may or may not need preserving | |
| 🔴 **Stable vs unstable** | Whether equal elements keep relative order | Matters for partitions | move zeroes is stable, Dutch flag is not | |
| 🟡 **Invariant** | Property true after every step | How to reason and debug | write it down in the interview | "everything left of §write§ is kept" |
| 🟡 **Duplicate skipping** | Advance past equal values | Needed for unique triplets | skip after finding a match and at the loop head | 3Sum |
| 🟡 **Three-way partition** | Regions <, =, > pivot | Dutch flag | §lo§, §mid§, §hi§ | sort colors |
| 🟢 **Monotone two-pointer** | Both pointers only move forward ⇒ O(n) | Same argument as sliding window | amortised analysis | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### 1. Opposite ends on sorted data 🔴
~~~java
int l = 0, r = a.length - 1;
while (l < r) {
    int sum = a[l] + a[r];
    if (sum == target) { /* found */ l++; r--; }
    else if (sum < target) l++;     // need a bigger sum: only moving l right can help
    else r--;                       // need a smaller sum: only moving r left can help
}
~~~
**Discard argument:** if §a[l] + a[r] < target§ then §a[l]§ paired with **any** element ≤ §a[r]§ is also too small, so §a[l]§ cannot be part of an answer with anything left in the range ⇒ discard §l§. Symmetrical for §r§.

### 2. 3Sum / k-sum 🔴
Sort, fix the first element §i§, run an opposite-end two sum on the rest. **Skip duplicates** for §i§ and for the pair after a match. **O(n²)** (the sort is O(n log n), dominated). k-sum = recursion down to 2-sum: O(n^(k−1)).

### 3. Read / write pointers (in-place compaction) 🔴
~~~java
int write = 0;
for (int read = 0; read < a.length; read++) {
    if (keep(a[read])) a[write++] = a[read];
}
// a[0..write) holds the kept elements, in original order
~~~
- **Remove duplicates from a sorted array:** keep §a[read]§ if it differs from §a[write-1]§.
- **Remove element / move zeroes:** keep non-matching elements, then fill the tail (or swap).
- **Invariant:** §write ≤ read§, so you never overwrite something you haven't read.

### 4. Palindromes 🔴
Compare §s[l]§ and §s[r]§ moving inward; skip non-alphanumeric characters if required. **Valid palindrome II (delete at most one):** on the first mismatch try skipping §l§ or §r§ and check the rest is a palindrome (**one retry only** ⇒ O(n)). **Expand around centre** (longest palindromic substring) is the outward version: O(n²).

### 5. Container with most water 🔴
Area = §min(h[l], h[r]) × (r − l)§. Start at the widest pair and **move the shorter side inward**. **Why safe:** the area is limited by the shorter line; keeping it and shrinking the width can only reduce the area, so the shorter line can't be part of a better pair with any narrower partner.

### 6. Trapping rain water (two pointers) 🔴
Water above bar §i§ = §min(maxLeft, maxRight) − h[i]§. Two pointers keep §leftMax§ and §rightMax§ and process the side with the **smaller current height**, because that side's water level is bounded by its own max (the other side is at least as tall). **O(n) time / O(1) space** vs O(n) extra arrays for prefix/suffix maxima.

### 7. Dutch national flag (three-way partition) 🔴
Regions: §[0, lo)§ = 0s, §[lo, mid)§ = 1s, §(hi, n)§ = 2s, §[mid, hi]§ = unknown.
- §a[mid] == 0§: swap with §lo§, §lo++, mid++§.
- §a[mid] == 1§: §mid++§.
- §a[mid] == 2§: swap with §hi§, §hi--§ (**do not** advance §mid§: the swapped-in value is unchecked).
One pass, O(n), O(1).

### 8. Merge from the back (in-place merge) 🔴
Merging §nums2§ into §nums1§ (with trailing space): fill from the **end** with the larger of the two tails so nothing is overwritten before it's read. O(m + n), O(1).

### 9. Squares of a sorted array 🟡
Largest absolute values are at the **ends**: compare §|a[l]|§ and §|a[r]|§, write the larger square at the back of the result and move that pointer.

### 10. Other classic uses 🟡
- **Is subsequence:** one pointer per string, advance the pattern pointer on match.
- **Backspace string compare:** scan both strings **from the end** skipping deleted characters: O(1) space.
- **Reverse in place:** swap and move inward (strings → §char[]§).
- **Two sum on unsorted data:** HashMap, not pointers (unless indices aren't needed: sort then pointers).

### When to use which 🔴
| Signal | Pattern |
|---|---|
| Sorted + pair/triple with a target | opposite ends |
| "Remove/keep in place", "O(1) extra space" | read/write |
| Symmetry/palindrome | opposite ends |
| Width × height trade-off | opposite ends, move the limiting side |
| Sort three/few categories in one pass | Dutch flag |
| Merge two sorted arrays | pointer per array (back-to-front if in place) |
| Contiguous range with a constraint | **sliding window** (related, see that module) |

### Common pitfalls 🔴
- **Using opposite ends on unsorted data** (the discard argument fails).
- **Not skipping duplicates** in 3Sum (duplicate triplets) or skipping too early (missing valid ones).
- **Advancing §mid§ after swapping with §hi§** in Dutch flag.
- **Overwriting unread data** in in-place merges (merge from the front).
- Off-by-one on §l < r§ vs §l <= r§; empty/one-element arrays.
- **Integer overflow** in sums of §int§ (use §long§ for large values).
- Returning **indices** after sorting (original indexes are lost; keep pairs or use a map).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Two sum II on a sorted array 🔴
~~~
 a = [1 2 4 7 11 15]     target = 15
 l=0 r=5: 1+15=16 > 15  -> r--          (15 is too big for ANY remaining partner >= 1)
 l=0 r=4: 1+11=12 < 15  -> l++          (1 is too small for ANY remaining partner <= 11)
 l=1 r=4: 2+11=13 < 15  -> l++
 l=2 r=4: 4+11=15       -> found
 each step removes one candidate from consideration -> at most n-1 steps -> O(n)
~~~

### 3Sum with duplicate skipping 🔴
~~~
 sorted: [-4 -1 -1 0 1 2]
 i=0 (-4): two-sum target 4 over the rest ... no pairs
 i=1 (-1): l=2 r=5: -1+0+... pairs (-1,2) -> [-1,-1,2]  then skip equal l and r
           l=3 r=4: 0+1 = 1 -> [-1,0,1]
 i=2 (-1): same value as i=1 -> skip   (otherwise duplicate triplets)
 skip rules: at the loop head (a[i]==a[i-1]) and after each match (advance l/r past equals)
~~~

### Container with most water: why move the shorter side 🔴
~~~
 h = [1 8 6 2 5 4 8 3 7]
 l=0 (1), r=8 (7): area 1*8 = 8.  The shorter bar is 1. Any container using bar 0 has height <= 1 and width <= 8
                                   -> area <= 8 -> bar 0 is useless from now on -> l++
 moving the TALLER side can only reduce width and keep the same height cap -> never better
~~~

### Trapping rain water with two pointers 🔴
~~~
 h = [0 1 0 2 1 0 1 3 2 1 2 1]
 if h[l] < h[r]:  the water at l is limited by leftMax (rightMax >= h[r] > h[l]) -> water += leftMax - h[l]; l++
 else symmetric on the right
 never needs the exact far-side max, only that it is large enough
~~~

### Read/write compaction 🔴
~~~
 remove duplicates from [0 0 1 1 1 2 2 3]
 write=1
 read=1 (0): equals a[write-1] -> skip
 read=2 (1): differs -> a[1]=1, write=2
 read=3,4 (1): equal -> skip
 read=5 (2): differs -> a[2]=2, write=3
 ... result prefix [0 1 2 3], length 4
 invariant: a[0..write) is deduplicated and write <= read (never clobbers unread data)
~~~

### Dutch flag trace 🔴
~~~
 [2 0 2 1 1 0]   lo=0 mid=0 hi=5
 mid=0 (2): swap with hi -> [0 0 2 1 1 2] hi=4          (mid stays: new a[mid] unchecked)
 mid=0 (0): swap with lo (itself), lo=1 mid=1
 mid=1 (0): swap with lo (itself), lo=2 mid=2
 mid=2 (2): swap with hi -> [0 0 1 1 2 2] hi=3
 mid=2 (1): mid=3
 mid=3 (1): mid=4 > hi -> done
~~~

### Merge from the back 🔴
~~~
 nums1 = [1 3 5 0 0 0] (m=3)   nums2 = [2 4 6] (n=3)
 k=5: compare 5 vs 6 -> 6 ; k=4: 5 vs 4 -> 5 ; k=3: 3 vs 4 -> 4 ; ...
 writing at the back never overwrites unread elements of nums1, because the write index k >= read index i
~~~

### Backspace string compare in O(1) space 🟡
~~~
 scan both from the end; a counter of pending backspaces skips characters
 "ab#c" vs "ad#c": from the end c==c, then '#' skips b / '#' skips d, then a==a -> equal
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Pair search strategies 🔴
| Approach | Time | Space | Needs sorted | Returns original indices |
|---|---|---|---|---|
| Brute force | O(n²) | O(1) | ❌ | ✅ |
| **Two pointers** | **O(n)** (after sort) | O(1) | ✅ | ❌ (unless you keep pairs) |
| HashMap (complement) | O(n) | O(n) | ❌ | ✅ |
| Sort + pointers | O(n log n) | O(1)-O(n) | sorts | ❌ |
| **Use** | sorted input, O(1) space, values only | | | HashMap for unsorted with indices |

### Two pointers vs sliding window vs binary search 🔴
| | Opposite-end pointers | Sliding window | Binary search |
|---|---|---|---|
| Data | sorted / symmetric | contiguous range | sorted |
| Pointers move | towards each other | both forward | halves the range |
| Typical goal | pair/triple, palindrome | longest/shortest/count subarray | find value/boundary |
| Time | O(n) | O(n) | O(log n) per query |
| Key requirement | discard argument | monotonic condition | sortedness |

### Pointer shapes 🔴
| Shape | Pointers start | Needs sorted | Space | Examples |
|---|---|---|---|---|
| Opposite ends | 0 and n−1 | usually | O(1) | two sum, palindrome, container |
| Read/write | 0 and 0 | sometimes | O(1) | dedupe, remove, move zeroes |
| Partition | lo, mid, hi | ❌ | O(1) | Dutch flag |
| Fast/slow | same start | ❌ | O(1) | cycle, middle (sheet 2) |
| Pointer per sequence | start of each | each sorted | O(1) to O(n) output | merge, intersect (sheet 2) |

### In-place techniques 🔴
| Task | Technique | Stable | Time |
|---|---|---|---|
| Remove duplicates (sorted) | read/write | ✅ | O(n) |
| Remove value | read/write | ✅ | O(n) |
| Move zeroes | read/write + fill (or swap) | ✅ | O(n) |
| Sort colours | Dutch flag | ❌ | O(n) |
| Merge into array with buffer | back-to-front | ✅ | O(m+n) |
| Reverse | swap inward | n/a | O(n) |

### Rain water approaches 🟡
| Approach | Time | Space | Idea |
|---|---|---|---|
| Brute force per bar | O(n²) | O(1) | scan both sides |
| Prefix/suffix max arrays | O(n) | O(n) | precompute maxima |
| **Two pointers** | **O(n)** | **O(1)** | process the lower side |
| Monotonic stack | O(n) | O(n) | layer by layer |

### 3Sum approaches 🟡
| | Brute force | Sort + two pointers | HashSet per i |
|---|---|---|---|
| Time | O(n³) | **O(n²)** | O(n²) |
| Space | O(1) | O(1) (+ output) | O(n) |
| Duplicates | hard | easy (skip equals) | needs set of triplets |

### Sorting first: worth it? 🟡
| Situation | Decision |
|---|---|
| Output needs values only | ✅ sort + pointers (O(n log n)) |
| Need original indices | HashMap (O(n)) |
| Input already sorted | pointers directly |
| Many queries on the same data | sort once, reuse |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Opposite-end pointers need an order** (sorted or symmetric structure): that is what makes the discard argument valid.
- **Sum too small ⇒ move left up; sum too big ⇒ move right down.**
- **Container with most water: always move the shorter line.**
- **Rain water: process the side with the smaller height; maintain its running max.**
- **Read/write: §write ≤ read§; the kept prefix is §a[0..write)§.**
- **Remove duplicates (sorted): compare §a[read]§ with §a[write-1]§.**
- **3Sum: sort, skip duplicates for §i§, and after a match skip equal §l§/§r§.** O(n²).
- **Dutch flag: after swapping with §hi§ do not advance §mid§.**
- **In-place merge: fill from the back.**
- **Valid palindrome II: allow one skip, then verify the remainder as a plain palindrome.**
- **Use §long§** if sums can overflow §int§.

### Important 🟡
- Loop condition: §l < r§ for pairs of distinct elements; §l <= r§ only when a single middle element still needs processing.
- After sorting you lose original indices: use a HashMap or sort index pairs when indices are required.
- Squares of sorted array: biggest squares are at the **ends** (negatives!).
- Is-subsequence: advance the pattern pointer only on match; the text pointer always advances.
- Backspace compare: iterate from the **end** to get O(1) space.
- Two pointers on **strings**: convert to §char[]§ for in-place edits (Java strings are immutable).
- A pointer move must be justified; if you can't state why, the technique probably doesn't apply.
- Closest-sum variants (3Sum Closest) track the best difference and move pointers by comparison with the target.

### Good to know 🟢
- Quicksort's Hoare partition is an opposite-end two-pointer scheme; Lomuto is read/write.
- Sliding window is a same-direction two-pointer technique with a constraint (see that module).
- Stable partitions in O(1) space are harder; Dutch flag is unstable.
- Many "two pointer" solutions are really greedy proofs; practise stating the proof.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Problem | Brute force | Two pointers | Extra space |
|---|---|---|---|
| Two sum (sorted) | O(n²) | **O(n)** | O(1) |
| Two sum (unsorted, values) | O(n²) | O(n log n) sort + O(n) | O(1)-O(n) |
| 3Sum | O(n³) | **O(n²)** | O(1) (+ output) |
| k-sum | O(n^k) | **O(n^(k−1))** | O(k) recursion |
| Valid palindrome | O(n) | O(n) | O(1) |
| Palindrome with one deletion | O(n²) | **O(n)** | O(1) |
| Container with most water | O(n²) | **O(n)** | O(1) |
| Trapping rain water | O(n²) | **O(n)** | O(1) |
| Remove duplicates / element / move zeroes | O(n²) with shifting | **O(n)** | O(1) |
| Sort colours | O(n log n) | **O(n)** one pass | O(1) |
| Merge into array with buffer | O(n log n) re-sort | **O(m+n)** | O(1) |
| Squares of sorted array | O(n log n) | **O(n)** | O(n) output |
| Backspace compare | O(n) with stacks | O(n) | **O(1)** |

### Reasoning about cost 🟡
- Each step moves at least one pointer and pointers never go back ⇒ at most **n** (or 2n) steps.
- The **sort dominates** whenever you sort first: O(n log n).
- 3Sum is O(n²) even though each inner scan is O(n): outer loop × linear scan.
- Compaction avoids the O(n²) of shifting elements one by one after every removal.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | single pass, sequential memory access: very cache friendly |
| **Memory** | O(1) extra: ideal for large arrays and tight memory budgets |
| **Latency** | predictable linear time, no hashing or allocation |
| **Scalability** | partition/merge steps are the building blocks of external sort and merge joins |

### Performance habits 🟡
- Prefer primitive arrays over boxed lists in hot paths.
- Avoid creating substrings/lists inside the loop; use indices.
- Sort primitives with §Arrays.sort(int[])§ (dual-pivot quicksort), objects with §Arrays.sort(T[])§ (TimSort, stable).
- Avoid repeated element shifting (§list.remove(i)§ is O(n)): use read/write compaction.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Two sum II (sorted array, return 0-based indices) 🔴
~~~java
int[] twoSumSorted(int[] a, int target) {
    int l = 0, r = a.length - 1;
    while (l < r) {
        long sum = (long) a[l] + a[r];
        if (sum == target) return new int[]{l, r};
        if (sum < target) l++; else r--;
    }
    return new int[]{-1, -1};
}
~~~

### 2. Valid palindrome (alphanumeric only, ignore case) 🔴
~~~java
boolean isPalindrome(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;
        while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;
        if (Character.toLowerCase(s.charAt(l++)) != Character.toLowerCase(s.charAt(r--))) return false;
    }
    return true;
}
~~~

### 3. Valid palindrome II (delete at most one character) 🟡
~~~java
boolean validPalindromeII(String s) {
    int l = 0, r = s.length() - 1;
    while (l < r) {
        if (s.charAt(l) != s.charAt(r)) return isPal(s, l + 1, r) || isPal(s, l, r - 1);
        l++; r--;
    }
    return true;
}
private boolean isPal(String s, int l, int r) {
    while (l < r) if (s.charAt(l++) != s.charAt(r--)) return false;
    return true;
}
~~~

### 4. 3Sum (unique triplets) 🔴
~~~java
List<List<Integer>> threeSum(int[] a) {
    Arrays.sort(a);
    List<List<Integer>> res = new ArrayList<>();
    for (int i = 0; i < a.length - 2; i++) {
        if (a[i] > 0) break;                                // sorted: no way to reach 0
        if (i > 0 && a[i] == a[i - 1]) continue;            // skip duplicate first element
        int l = i + 1, r = a.length - 1;
        while (l < r) {
            int sum = a[i] + a[l] + a[r];
            if (sum == 0) {
                res.add(List.of(a[i], a[l], a[r]));
                l++; r--;
                while (l < r && a[l] == a[l - 1]) l++;      // skip duplicates after a match
                while (l < r && a[r] == a[r + 1]) r--;
            } else if (sum < 0) l++;
            else r--;
        }
    }
    return res;
}
~~~

### 5. Container with most water 🔴
~~~java
int maxArea(int[] h) {
    int l = 0, r = h.length - 1, best = 0;
    while (l < r) {
        best = Math.max(best, Math.min(h[l], h[r]) * (r - l));
        if (h[l] < h[r]) l++; else r--;                     // move the shorter side
    }
    return best;
}
~~~

### 6. Trapping rain water 🔴
~~~java
int trap(int[] h) {
    int l = 0, r = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
    while (l < r) {
        if (h[l] < h[r]) { leftMax = Math.max(leftMax, h[l]); water += leftMax - h[l]; l++; }
        else             { rightMax = Math.max(rightMax, h[r]); water += rightMax - h[r]; r--; }
    }
    return water;
}
~~~

### 7. Remove duplicates from a sorted array (in place) 🔴
~~~java
int removeDuplicates(int[] a) {
    if (a.length == 0) return 0;
    int write = 1;
    for (int read = 1; read < a.length; read++)
        if (a[read] != a[write - 1]) a[write++] = a[read];
    return write;                                           // new length
}
~~~

### 8. Move zeroes (stable, in place) 🔴
~~~java
void moveZeroes(int[] a) {
    int write = 0;
    for (int read = 0; read < a.length; read++)
        if (a[read] != 0) { int t = a[write]; a[write++] = a[read]; a[read] = t; }
}
~~~

### 9. Sort colours (Dutch national flag) 🔴
~~~java
void sortColors(int[] a) {
    int lo = 0, mid = 0, hi = a.length - 1;
    while (mid <= hi) {
        if (a[mid] == 0) { swap(a, lo++, mid++); }
        else if (a[mid] == 1) mid++;
        else swap(a, mid, hi--);                            // do NOT advance mid
    }
}
private void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
~~~

### 10. Merge sorted arrays in place (from the back) 🔴
~~~java
void merge(int[] nums1, int m, int[] nums2, int n) {
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0) nums1[k--] = (i >= 0 && nums1[i] > nums2[j]) ? nums1[i--] : nums2[j--];
}
~~~

### 11. Squares of a sorted array 🟡
~~~java
int[] sortedSquares(int[] a) {
    int n = a.length, l = 0, r = n - 1;
    int[] res = new int[n];
    for (int k = n - 1; k >= 0; k--) {
        if (Math.abs(a[l]) > Math.abs(a[r])) { res[k] = a[l] * a[l]; l++; }
        else                                  { res[k] = a[r] * a[r]; r--; }
    }
    return res;
}
~~~

### 12. Is subsequence 🟡
~~~java
boolean isSubsequence(String s, String t) {
    int i = 0;
    for (int j = 0; j < t.length() && i < s.length(); j++)
        if (s.charAt(i) == t.charAt(j)) i++;
    return i == s.length();
}
~~~

### 13. Backspace string compare (O(1) space) 🟡
~~~java
boolean backspaceCompare(String s, String t) {
    int i = s.length() - 1, j = t.length() - 1;
    while (i >= 0 || j >= 0) {
        i = nextValid(s, i);
        j = nextValid(t, j);
        if (i < 0 || j < 0) return i < 0 && j < 0;
        if (s.charAt(i--) != t.charAt(j--)) return false;
    }
    return true;
}
private int nextValid(String s, int i) {
    int skip = 0;
    while (i >= 0) {
        if (s.charAt(i) == '#') { skip++; i--; }
        else if (skip > 0)      { skip--; i--; }
        else break;
    }
    return i;
}
~~~

### 14. 3Sum closest 🟡
~~~java
int threeSumClosest(int[] a, int target) {
    Arrays.sort(a);
    long best = (long) a[0] + a[1] + a[2];
    for (int i = 0; i < a.length - 2; i++) {
        int l = i + 1, r = a.length - 1;
        while (l < r) {
            long sum = (long) a[i] + a[l] + a[r];
            if (Math.abs(sum - target) < Math.abs(best - target)) best = sum;
            if (sum == target) return target;
            if (sum < target) l++; else r--;
        }
    }
    return (int) best;
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Two Sum II: find two numbers in a sorted array that add to a target.", a: "Opposite-end pointers: if the sum is too small move §l§ up, too big move §r§ down. Each move discards an element that cannot pair with anything left. **O(n) time, O(1) space.** For unsorted data with indices use a HashMap.", follow: ["Why is moving l safe?", "What if the array is unsorted?"] },
                        { q: "Valid Palindrome.", a: "Pointers at both ends moving inward, skipping non-alphanumeric characters and comparing case-insensitively. **O(n) / O(1).** Don't build a cleaned copy unless asked.", follow: ["Unicode handling?"] },
                        { q: "Remove duplicates from a sorted array in place.", a: "Read/write pointers: keep §a[read]§ when it differs from §a[write-1]§. Returns the new length; elements beyond it are irrelevant. **O(n) / O(1).** Preserves order.", follow: ["Allow at most two copies?"] },
                        { q: "Move Zeroes.", a: "Read/write: copy (or swap) each non-zero forward to §write§, then fill the tail with zeros (or swap so zeros end up behind). Stable, **O(n) / O(1)**, minimal writes with the swap variant only when read ≠ write.", follow: ["Minimise writes?"] },
                        { q: "Merge two sorted arrays where the first has trailing space.", a: "Fill from the **back** with the larger tail element. The write index is never behind the unread part of §nums1§, so nothing is overwritten prematurely. **O(m+n) / O(1).**", follow: ["Why not from the front?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "3Sum: all unique triplets summing to zero.", a: "Sort. For each §i§ (skipping equal values) run an opposite-end two sum on §(i, n)§ for target −a[i]. After a match skip equal §l§ and §r§ values. **O(n²) time**, O(1) extra space besides output. Early exit when §a[i] > 0§.", follow: ["How do you avoid duplicates?", "Generalise to 4Sum?"] },
                        { q: "Container With Most Water.", a: "Start with the widest pair and always move the **shorter** line: the area is capped by it, and with narrower width it can't improve, so it can be discarded. **O(n) / O(1).**", follow: ["Prove moving the taller side is useless."] },
                        { q: "Sort Colors (Dutch national flag).", a: "Three pointers lo/mid/hi. 0 → swap with lo, advance both; 1 → advance mid; 2 → swap with hi, decrement hi **without** advancing mid. One pass, O(1) space, unstable.", follow: ["Why not advance mid after the hi swap?", "k colours?"] },
                        { q: "Valid Palindrome II (delete at most one character).", a: "On the first mismatch check whether §s[l+1..r]§ or §s[l..r-1]§ is a palindrome; otherwise false. Only one retry exists, so **O(n)**.", follow: ["Delete at most k characters?"] },
                        { q: "Squares of a Sorted Array.", a: "The largest squares are at the ends (negatives are large in magnitude). Compare §|a[l]|§ and §|a[r]|§ and fill the result from the back. **O(n)** vs O(n log n) re-sort.", follow: ["In place?"] },
                        { q: "Is Subsequence.", a: "One pointer on each string; advance the pattern pointer on a match. **O(|t|).** For many queries against a huge t, preprocess character → sorted positions and binary search each character.", follow: ["Many queries?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Trapping Rain Water.", a: "Two pointers with §leftMax§/§rightMax§. Process the side with the smaller height: its water level is bounded by its own max because the opposite side is at least as tall. Add §max − h[i]§. **O(n) / O(1).** Alternatives: prefix/suffix arrays (O(n) space), monotonic stack.", follow: ["Why is the smaller side safe?", "Compare with the stack approach."] },
                        { q: "3Sum Closest / 4Sum.", a: "3Sum closest: sort, fix §i§, two pointers tracking the best sum by absolute difference. 4Sum: sort, two nested loops with duplicate skipping + two pointers, **O(n³)**; general k-sum recurses to 2-sum. Use §long§ to avoid overflow.", follow: ["Overflow cases?"] },
                        { q: "Backspace String Compare in O(1) space.", a: "Scan both strings from the end keeping a skip counter for '#'; compare the next valid characters. Avoids building stacks/strings.", follow: ["Why from the end?"] },
                        { q: "Why does opposite-end two sum need a sorted array?", a: "The discard argument relies on order: knowing §a[l] + a[r] < target§ must imply all pairs with §a[l]§ and anything ≤ §a[r]§ are too small. Without order that implication doesn't hold, so you could skip valid pairs.", follow: ["How would you handle unsorted?"] },
                        { q: "Partition array around a pivot (quicksort style).", a: "Hoare: pointers from both ends swapping out-of-place elements until they cross; Lomuto: read/write pointer building the 'less than' prefix. Both O(n), O(1). Three-way partition (Dutch flag) handles many duplicates.", follow: ["Why is three-way better with duplicates?"] },
                        { q: "Find the pair with the smallest absolute difference / closest to a target in two sorted arrays.", a: "One pointer per array; compute the difference, update the best, advance the pointer whose element is smaller (to move the sums/diffs closer). **O(m+n).**", follow: ["Why advance the smaller?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Remove expired/invalid records from a large in-memory array without extra allocation.", a: "Read/write compaction: iterate once, copy surviving records forward, truncate at §write§. Avoid per-element §ArrayList.remove§ (O(n) each ⇒ O(n²)); for lists use §removeIf§, which compacts in one pass.", follow: ["Preserving order?", "Concurrent readers?"] },
                        { q: "Find two transactions in a sorted ledger that sum to a given amount.", a: "Opposite-end pointers over amounts (sorted). O(n) / O(1). If ledger entries need ids, keep pairs (amount, id) or use a HashMap on the unsorted stream.", follow: ["Streaming data?"] },
                        { q: "Reorder a batch so high/medium/low priority items are grouped in one pass.", a: "Dutch national flag partition on the priority field: O(n) in place, no sort needed for a few categories. Not stable; use counting sort or a stable partition if relative order must be preserved.", follow: ["Need stability?"] },
                        { q: "Combine two sorted result sets (e.g. from two shards) into the first buffer.", a: "Merge from the back into the larger buffer, or write to a new array in a forward merge. For many shards use a k-way merge with a heap (sheet 2).", follow: ["k shards?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Bulk removal from a list is O(n²) and slows a batch job",
                    body: `**Problem:** a cleanup job removing millions of expired items from an §ArrayList§ with §remove(index)§ takes minutes.

**Possible causes**
- Each removal shifts the tail (O(n)); n removals ⇒ O(n²).

**Investigation**
- Profile: time concentrated in §System.arraycopy§; vary list size and measure growth.

**Solutions**
- Use §removeIf§ (single-pass compaction), or build a new list, or do read/write compaction on an array.

**Trade-offs:** a new list allocates; in-place compaction keeps memory flat but mutates data.`
                },
                {
                    title: "Pair-matching service is slow on large sorted data",
                    body: `**Problem:** matching complementary amounts uses nested loops; latency grows quadratically with data size.

**Possible causes**
- No exploitation of sorted order; brute-force pair search.

**Investigation**
- Check input ordering, complexity growth, and whether results need original ids.

**Solutions**
- Two pointers on sorted data (O(n)); HashMap complement lookup when unsorted or ids needed; sort once if many queries.

**Trade-offs:** hashing costs O(n) memory; sorting costs O(n log n) but enables O(1)-space scans.`
                },
                {
                    title: "3Sum-style output contains duplicates or misses results",
                    body: `**Problem:** reconciliation returns duplicate triples, or valid combinations are missing.

**Possible causes**
- Duplicate skipping done at the wrong place (before the match, skipping valid values) or not done at all; unsorted input.

**Investigation**
- Minimal inputs like §[0,0,0,0]§, §[-1,-1,2]§, many repeated values; compare with brute force + set.

**Solutions**
- Sort, skip duplicates at the loop head and **after** each match; add randomized tests against brute force.

**Trade-offs:** brute force + set is simple but O(n³)/memory heavy; use it only as a test oracle.`
                },
                {
                    title: "In-place algorithms corrupt data (overwrites before reads)",
                    body: `**Problem:** an in-place merge/compaction returns garbage or loses elements.

**Possible causes**
- Writing before reading (merging from the front), §write > read§ bug, off-by-one at array ends.

**Investigation**
- Trace with tiny arrays; assert the invariant §write <= read§ (or the merge write index ≥ read index).

**Solutions**
- Merge from the back; keep the invariant explicit; write unit tests with empty/one-element/all-equal inputs.

**Trade-offs:** an out-of-place version is simpler and safe if memory allows.`
                },
                {
                    title: "Integer overflow in pair/triple sums",
                    body: `**Problem:** sums near §Integer.MAX_VALUE§ wrap negative and pointers move the wrong way.

**Possible causes**
- §int§ arithmetic in §a[l] + a[r]§ or in three-element sums.

**Investigation**
- Test with extreme values (§Integer.MAX_VALUE§, §MIN_VALUE§).

**Solutions**
- Compute sums in §long§; for targets use §long§ comparisons; document value ranges.

**Trade-offs:** negligible cost; avoids silent wrong answers.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Two pointers works on any array." | Opposite-end pair search needs sorted (or symmetric) data. |
| "Sort then return indices." | Sorting loses original indices: use a HashMap or keep pairs. |
| "Skip duplicates before checking a match." | Skip after recording a match (and at the loop head for §i§), or you drop valid triples. |
| "Advance mid after swapping with hi." | The swapped-in element is unchecked: keep §mid§. |
| "Merge in place from the front." | You overwrite unread data: merge from the back. |
| "Move the taller side in Container." | Move the **shorter** one; the taller can't improve anything. |
| "Rain water: compute max for each bar." | Two pointers need only the running max of the lower side: O(1) space. |
| "§l <= r§ always." | Use §l < r§ for pairs; §<=§ only when a single middle element matters. |
| "Palindrome needs a cleaned string copy." | Skip characters with pointers: O(1) space. |
| "§list.remove(i)§ in a loop is fine." | O(n²): use §removeIf§ or compaction. |
| "Dutch flag is stable." | It is not; it reorders equal elements. |
| "Valid palindrome II: try all deletions." | Only on the first mismatch, two checks: O(n). |
| "int sums are safe." | Use §long§ near the int range. |
| "Two pointers and sliding window are unrelated." | Sliding window is the same-direction variant with a window constraint. |
| "Interview mistake: coding before stating why a pointer moves." | State the discard argument first. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (sorted? duplicates? indices? in place?) → Brute force → What structure lets me discard? → Pointer shape → Invariant/discard proof → Code → Dry run → Complexity → Edge cases**

### Example: "Two sum in a sorted array."
**⛔ Weak answer**
> "I'll put two pointers at the start and end and move them until I find it."

Why weak: no reasoning for the moves, no complexity, no edge cases.

**✅ Strong answer**
> "Brute force checks all pairs in O(n²). Because the array is sorted, I can use two pointers: l at the start and r at the end. If a[l] + a[r] is less than the target, then a[l] can't work with any element at or before r (they're all ≤ a[r]), so I discard it by moving l up. If it's greater, a[r] is too large for every remaining partner, so I move r down. Each step discards one element, so it's O(n) time and O(1) space. If the array weren't sorted and I needed indices, I'd use a HashMap of complements for O(n) time and O(n) space. Edge cases: fewer than two elements, no valid pair, duplicates, and I'd sum in long to avoid overflow."

### Drills
- **State the invariant** for read/write ("a[0..write) is the answer so far").
- **Prove one move** (container, rain water, two sum).
- **Dry-run** 3Sum on §[-1,0,1,2,-1,-4]§ including duplicate handling.
- **Contrast** with a HashMap solution and with sliding window.
- **List edge cases** aloud: empty, one element, all equal, extremes.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **In-place filtering/compaction** of large buffers or arrays (expired records, null removal).
- **Reconciliation:** matching amounts, finding complementary entries in sorted ledgers.
- **Data cleaning:** dedupe sorted keys, normalise strings, symmetric/palindromic checks on ids or codes.
- **Priority bucketing** with a one-pass three-way partition.

### Production use cases 🟡
- **Sorting algorithms:** partition steps in quicksort/quickselect (top-k, percentiles).
- **Text processing:** two-ended scans for trimming, reversing, comparing with edits (backspace, diff prefix/suffix).
- **Merging shards/pages** of sorted results into one buffer.

### Architectural use cases 🟡
- Building blocks of external merge sort and merge joins (sheet 2).
- Memory-constrained services: O(1)-space algorithms over big arrays or memory-mapped files.
- Columnar/vectorised engines using branch-light partition and compaction loops.

### Performance use cases 🟡
- Replace nested loops with a linear scan; avoid per-element list removal; use primitive arrays; improve cache behaviour with sequential access.

### Failure scenarios ⚠️
- Quadratic removals under load, wrong pointer moves on unsorted data, duplicate/missing results, overflow in sums, in-place overwrite bugs, unstable partitions breaking ordering guarantees.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Shapes
**Opposite ends** (sorted/symmetric): l=0, r=n−1, move inward · **Read/write** (in place): §a[write++] = a[read]§ · **Partition** (Dutch flag) · fast/slow & merge → sheet 2.

### ⚡ Opposite ends
sum < target → l++ · sum > target → r-- · found → record, l++, r--. Discard argument: the moved pointer's element can't pair with anything left. **Needs order.**

### ⚡ Classics
**3Sum:** sort, skip dup i, skip dups after match, O(n²) · **Container:** move the shorter side · **Rain water:** process smaller side with running max · **Palindrome II:** one retry on first mismatch.

### ⚡ In place
Read/write invariant write ≤ read · dedupe sorted: compare with a[write−1] · move zeroes: stable · **merge from the back** · Dutch flag: swap with hi → don't advance mid.

### ⚡ Complexity
Pointer walks O(n) · 3Sum O(n²) · sort-first O(n log n) · space O(1).

### ⚡ Traps
Unsorted input · duplicates handling · indices lost after sort · overflow (use long) · l<r vs l<=r · overwriting unread data.

### 🎯 Critical questions
1. Why is moving a pointer safe? 2. 3Sum duplicates. 3. Container move rule. 4. Rain water with O(1) space. 5. Dutch flag details. 6. Merge from the back.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
TWO POINTERS (ARRAYS / STRINGS): ONE-PAGE SHEET (Java)
==============================================================================
SHAPES      opposite ends | read/write | partition (lo,mid,hi) | fast/slow | pointer per array (sheet 2)
OPPOSITE    while (l < r): sum<t -> l++ ; sum>t -> r-- ; match -> record, l++, r--
            needs SORTED/symmetric data (discard argument) ; else HashMap or sort first
2SUM/3SUM   sort ; i: skip a[i]==a[i-1] ; l=i+1 r=n-1 ; after match skip equal l and r ; O(n^2) ; sums in long
CONTAINER   area=min(h[l],h[r])*(r-l) ; move the SHORTER side
RAIN WATER  if h[l]<h[r]: leftMax=max(leftMax,h[l]); water+=leftMax-h[l]; l++  else symmetric ; O(n)/O(1)
READ/WRITE  for read: if keep(a[read]) a[write++]=a[read]   (write<=read ; prefix [0,write) is the answer)
            dedupe sorted: a[read] != a[write-1] ; move zeroes: stable ; use removeIf for lists
DUTCH FLAG  0: swap(lo++,mid++) | 1: mid++ | 2: swap(mid,hi--) (do NOT advance mid)  ; unstable
MERGE       fill from the BACK: nums1[k--] = larger of tails ; O(m+n)/O(1)
PALINDROME  skip non-alnum ; palindrome II: on mismatch try (l+1,r) or (l,r-1)
SQUARES     biggest at ends: compare |a[l]|,|a[r]|, fill result from the back

COMPLEXITY  pointer scan O(n) ; 3Sum O(n^2) ; sort O(n log n) ; extra space O(1)

CRITICAL MISTAKES
  - pointers on unsorted data           - skipping duplicates wrongly (3Sum)
  - mid++ after hi swap                 - merging from the front
  - indices after sorting               - int overflow in sums
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Opposite-end pointers on sorted data, with the discard argument.
- Two sum II, 3Sum (duplicate skipping), container with most water.
- Read/write pointers: remove duplicates, move zeroes, remove element.
- Valid palindrome (and the one-deletion variant).
- Complexity reasoning: O(n) scan, O(n²) for 3Sum.

### 🟡 P1: Strongly recommended
- Trapping rain water with two pointers.
- Dutch national flag; merge sorted arrays from the back.
- Squares of sorted array, is-subsequence, 3Sum closest.
- Knowing when to use a HashMap or sorting instead.
- Overflow and edge-case handling.

### 🟢 P2: Advanced differentiators
- Backspace compare in O(1) space; 4Sum / k-sum recursion.
- Hoare vs Lomuto partition and quickselect.
- Proofs for each pointer move; stable partition discussion.

### ⚪ P3: Specialised
- Vectorised/branchless partition and compaction.
- Rotated-array and bitonic two-pointer variants.
- Two-pointer techniques over memory-mapped or streamed data.`
        }
    ],

    flashcards: [
        { q: "When can opposite-end two pointers be used for pair sums?", a: "When the array is sorted, so the sum comparison tells which pointer to move." },
        { q: "Two sum II: sum < target means?", a: "Move the left pointer right (need a larger sum)." },
        { q: "Why is the move safe (discard argument)?", a: "The moved pointer's element cannot pair with any remaining element to reach the target." },
        { q: "Complexity of two pointers on a sorted pair search?", a: "O(n) time, O(1) space." },
        { q: "How does 3Sum avoid duplicate triplets?", a: "Sort; skip equal values for i; after a match skip equal l and r values." },
        { q: "3Sum complexity?", a: "O(n^2) time (sort O(n log n) is dominated), O(1) extra space besides output." },
        { q: "Container with most water: which side moves?", a: "The shorter line, because it limits the area and can't improve with less width." },
        { q: "Trapping rain water: which side do you process?", a: "The side whose current height is smaller, using its running max." },
        { q: "Read/write pointer invariant?", a: "a[0..write) holds the answer so far and write <= read." },
        { q: "Remove duplicates from sorted array: comparison?", a: "Keep a[read] if it differs from a[write-1]." },
        { q: "Move zeroes: stable?", a: "Yes: copy/swap non-zeros forward in order." },
        { q: "Why does ArrayList.remove(i) in a loop cost O(n²)?", a: "Each removal shifts the tail; use removeIf or compaction." },
        { q: "Dutch flag: action on 0, 1, 2?", a: "0: swap with lo, lo++, mid++; 1: mid++; 2: swap with hi, hi-- (mid stays)." },
        { q: "Why not advance mid after swapping with hi?", a: "The swapped-in element hasn't been examined yet." },
        { q: "Is Dutch flag stable?", a: "No." },
        { q: "How to merge into nums1 with trailing space?", a: "Fill from the back with the larger tail element." },
        { q: "Why fill from the back?", a: "The write index never overtakes unread elements, so nothing is overwritten early." },
        { q: "Valid palindrome II strategy?", a: "On the first mismatch check the remaining range with l+1 or with r-1; only one retry." },
        { q: "Squares of sorted array: where are the largest squares?", a: "At the two ends (large negatives or large positives)." },
        { q: "Is-subsequence with pointers?", a: "Advance the pattern pointer only on match; text pointer always advances." },
        { q: "Backspace compare in O(1) space?", a: "Scan both strings from the end with a skip counter for '#'." },
        { q: "Two sum on unsorted data with indices?", a: "HashMap of value to index (complement lookup): O(n) time and space." },
        { q: "Overflow risk in pair sums?", a: "int addition can wrap; compute sums in long." },
        { q: "How are two pointers related to sliding window?", a: "Sliding window is the same-direction variant maintaining a constrained contiguous range." }
    ],

    checklist: {
        Beginner: [
            "I can solve two sum on a sorted array with opposite-end pointers.",
            "I can check a palindrome with two pointers.",
            "I can remove duplicates from a sorted array in place with read/write pointers.",
            "I can explain why the nested-loop version is O(n²)."
        ],
        Intermediate: [
            "I can solve 3Sum with correct duplicate skipping.",
            "I can solve container with most water and explain why the shorter side moves.",
            "I can solve move zeroes and remove element stably.",
            "I can merge sorted arrays in place from the back.",
            "I can implement the Dutch national flag partition."
        ],
        "Interview-ready": [
            "I can prove each pointer move (two sum, container, rain water).",
            "I can solve trapping rain water in O(1) space.",
            "I can handle edge cases: empty, one element, duplicates, extremes, overflow.",
            "I can decide between pointers, HashMap and sorting for a pair problem.",
            "I can solve palindrome II and backspace compare."
        ],
        Strong: [
            "I can generalise to k-sum and discuss the complexity.",
            "I can relate partition steps to quicksort/quickselect.",
            "I can design O(1)-space in-place routines safely with invariants.",
            "I can fuzz-test pointer solutions against brute force."
        ]
    }
});
