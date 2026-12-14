import { sheet } from "./util";

// Cheat sheet 2 of 2 for "DSA: Binary Search". Java solutions. § = backtick, ~~~ = code fence.
export const binarySearchOnAnswer = sheet({
    id: "binary-search-on-answer",
    module: "DSA: Binary Search (2 of 2)",
    title: "Binary Search on the Answer: Feasibility, k-th Element & Advanced Searches",
    blurb: "Turning optimisation into a yes/no question: capacity, speed and split problems, k-th element by value counting, median of two sorted arrays, floating-point search and time-based lookups.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** **binary search on the answer** searches not an array but the **range of possible answers**. Instead of "where is x?" you ask "**is x enough?**" with a **feasibility check**, and binary search finds the smallest (or largest) value for which the check passes.

**Why it exists:** many optimisation problems ("minimise the maximum", "find the smallest capacity/speed such that…") are hard to solve directly but easy to **verify** for a given candidate in O(n). If feasibility is **monotonic** (once feasible, always feasible as the value grows), binary search needs only O(log range) checks.

**Where it's used:** capacity planning (ship packages in D days), eating speed / throughput limits, splitting workloads fairly (painters, books, split array), placing items with a minimum distance, k-th smallest element in structured data, median of two sorted arrays, numeric root finding, time-based version lookups.

**Why interviewers care:** it's the most **non-obvious application** of binary search and separates candidates who memorised array search from those who understand the predicate view. It also maps directly to **capacity planning and SLO tuning**.

**What a 3-5 year developer must know:** how to **recognise** the pattern (min-max, "smallest value such that…"), how to **choose the search bounds**, how to write a **greedy feasibility check**, why monotonicity makes it valid, overflow with §long§, and the k-th element by counting trick.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Recognising the pattern; monotonic feasibility; bounds | 🔴 P0 |
| B | Min-max splitting: capacity, split array, shipping, painters | 🔴 P0 |
| C | Rate/threshold problems: eating speed, divisor threshold, bouquets | 🔴 P0 |
| D | Maximise the minimum: aggressive cows, magnetic force | 🔴 P0 |
| E | k-th smallest by counting (sorted matrix, multiplication table) | 🟡 P1 |
| F | Median of two sorted arrays; floating-point search; TimeMap | 🟡 P1 |

> Sheet 1 covers **array binary search, boundaries (lower/upper bound), rotated arrays, peaks, sqrt and Java library semantics**.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Search on answer** | Binary search over candidate answers, not indices | Solves optimisation via decision | needs monotonic feasibility | min capacity |
| 🔴 **Feasibility function** | §ok(x)§ returns true if §x§ satisfies the constraints | The heart of the solution | usually a greedy O(n) scan | can we ship in ≤ D days? |
| 🔴 **Monotonicity** | If §ok(x)§ then §ok(x')§ for all larger (or smaller) §x'§ | Makes the halving valid | prove it in one sentence | more capacity never hurts |
| 🔴 **Min-max** | Minimise the largest group/load | Classic form | search smallest feasible max | split array largest sum |
| 🔴 **Max-min** | Maximise the smallest gap | Mirror form | search largest feasible min (round up mid) | aggressive cows |
| 🔴 **Search bounds** | Smallest and largest plausible answers | Wrong bounds ⇒ wrong or infinite | lower bound: obvious minimum; upper: trivial feasible value | §max(a)§ to §sum(a)§ |
| 🔴 **Greedy check** | Simulate with the locally best choice | Gives O(n) feasibility | pack greedily, start a new group when full | |
| 🔴 **Value-space counting** | Count elements ≤ x without listing them | k-th smallest in structured data | binary search on x, count in O(n) | sorted matrix k-th |
| 🟡 **Partition search** | Binary search over a cut position | Median of two arrays | O(log min(m,n)) | |
| 🟡 **Floating-point search** | Real-valued candidates | sqrt, roots, optimal real parameter | fixed iterations, not equality | |
| 🟡 **Overflow** | Sums/products exceed int | Silent wrong answers | use §long§ | trips × time |
| 🟢 **Ternary search** | Search a unimodal function maximum | Different monotonic structure | two probes per step | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### The recipe 🔴
1. **Identify** the quantity being optimised (capacity, speed, distance, time).
2. **Define §ok(x)§:** "is it possible if the quantity is §x§?" and implement it as a greedy scan.
3. **Check monotonicity:** feasible at §x§ ⇒ feasible at every larger (for minimisation) value.
4. **Choose bounds §[lo, hi]§** where §hi§ is guaranteed feasible and §lo§ is a lower limit.
5. **Binary search for the first true** (minimisation) or the **last true** (maximisation, round the mid up).
6. **Use §long§** for sums/products inside the check and for bounds.

### Template: minimise (first true) 🔴
~~~java
long lo = LOW, hi = HIGH;                  // ok(HIGH) must be true
while (lo < hi) {
    long mid = lo + (hi - lo) / 2;
    if (ok(mid)) hi = mid; else lo = mid + 1;
}
return lo;
~~~

### Template: maximise (last true) 🔴
~~~java
long lo = LOW, hi = HIGH;                  // ok(LOW) must be true
while (lo < hi) {
    long mid = lo + (hi - lo + 1) / 2;     // round up
    if (ok(mid)) lo = mid; else hi = mid - 1;
}
return lo;
~~~

### Recognising the pattern 🔴
| Phrase in the problem | Pattern |
|---|---|
| "minimise the **maximum**" / "largest sum is minimised" | min-max: first true |
| "**maximise the minimum** distance" | max-min: last true |
| "**smallest** speed/capacity/days such that…" | first true |
| "k-th smallest" in structured data | first x with count(≤ x) ≥ k |
| "at most D days/workers/trips" | feasibility with a greedy simulation |

### Min-max splitting (capacity / split array) 🔴
- Bounds: §lo = max(a)§ (a group must fit the largest item), §hi = sum(a)§ (one group).
- §ok(cap)§: greedily fill groups; start a new one when adding the next item would exceed §cap§; feasible if groups ≤ allowed.
- Monotonic: larger capacity never needs more groups.

### Rate problems (eating speed, divisor) 🔴
- Koko: §ok(k)§ = §Σ ceil(pile / k) <= h§; bounds §[1, max(pile)]§. Use §(p + k - 1) / k§ for ceiling division and a §long§ total.
- Divisor threshold: §ok(d)§ = §Σ ceil(a_i / d) <= threshold§; bounds §[1, max(a)]§.

### Maximise the minimum (aggressive cows) 🔴
Sort positions. §ok(d)§: place the first item, then greedily place the next at the first position ≥ last + d; feasible if you place ≥ m items. Search the **largest** feasible §d§ in §[1, (max - min) / (m - 1)]§.

### k-th smallest by counting 🟡
When you can **count how many elements are ≤ x** faster than listing them, binary search the value space: the answer is the smallest §x§ with §count(≤ x) >= k§.
- **Sorted n×n matrix** (rows and columns sorted): count with a staircase walk in O(n) ⇒ O(n log(max − min)).
- **Multiplication table:** §count(x) = Σ min(n, x / i)§.
- **Kth smallest pair distance, kth element in union of ranges** use the same idea.
The result is always an actual element because §count§ jumps only at existing values.

### Median of two sorted arrays 🟡
Binary search a **cut** in the smaller array (§i§) with the other cut §j = (m + n + 1)/2 − i§ so that the left parts hold half of the elements. The partition is valid when §maxLeftA <= minRightB§ and §maxLeftB <= minRightA§; the median comes from the four border values. **O(log min(m, n))**, O(1) space. Use −∞/+∞ sentinels at the ends.

### k-th missing positive number 🟡
In a sorted array of distinct positives, §a[i] - (i + 1)§ = how many positives are missing before §a[i]§ and is non-decreasing. Find the first §i§ with missing ≥ k; the answer is §k + i§ (using the lower-bound index). O(log n).

### Floating-point search 🟡
Loop a **fixed number of iterations** (60-100) or until §hi - lo < eps§; don't compare doubles for equality. For sqrt: §lo = 0, hi = max(1, x)§.

### Time-based lookups (TimeMap) 🟡
Per key keep timestamps in **increasing order**; a query "value at time t" is the **last timestamp ≤ t** ⇒ upper bound − 1. O(log n) per get, O(1) amortised set when timestamps arrive in order.

### Mountain arrays 🟡
Find the peak with the slope search, then binary search the ascending part and (if needed) the descending part with reversed comparison.

### Common pitfalls 🔴
- **Non-monotonic feasibility** (binary search silently returns garbage): prove monotonicity.
- **Wrong bounds:** §lo§ too high skips the answer, §hi§ not feasible breaks the template.
- **Ceil division bugs** and **int overflow** in the check or in bounds (§hi = sum§ can exceed int).
- **Mixing min and max templates** (forgetting the round-up mid).
- **Greedy check wrong:** it must truly decide feasibility (e.g. starting a new group at the right moment).
- **Duplicates in k-th problems:** compare with §>= k§, not §== k§.
- **Floating loops** that never terminate by equality.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Ship packages within D days: trace 🔴
~~~
 weights = [1 2 3 4 5 6 7 8 9 10]   D = 5      lo = max = 10, hi = sum = 55
 mid=32: greedy days: [1..7]=28 | [8,9,10]... ->  days=2  <= 5 -> feasible -> hi=32
 mid=21: days = 3 (<=5) feasible -> hi=21
 mid=15: [1..5]=15 | [6,7]=13 | [8]... days = 5 -> feasible -> hi=15
 mid=12: days = 6 > 5 -> not feasible -> lo=13
 mid=14: days = 6 -> no -> lo=15  -> answer 15
 monotonic: a larger capacity can't need more days
~~~

### Why monotonicity makes it valid 🔴
~~~
 feasibility over x:   F F F F T T T T T       (min problem: smallest T)
 binary search compares ok(mid): T -> the answer is mid or left ; F -> the answer is strictly right
 if ok(x) were not monotone (F T F T), the "halve" step could discard the true region
~~~

### Greedy feasibility (split array) 🔴
~~~
 nums = [7 2 5 10 8]  k = 2 groups   cap = 18:
 group1: 7+2+5 = 14, +10 = 24 > 18 -> start group2: 10 + 8 = 18 -> 2 groups <= 2 -> feasible
 cap = 17: group1 = 14, group2: 10, +8 = 18 > 17 -> group3 -> 3 > 2 -> infeasible -> answer 18
~~~

### Maximise the minimum distance 🔴
~~~
 positions = [1 2 4 8 9]  m = 3 cows
 d = 3: place 1, next >= 4 -> 4, next >= 7 -> 8  -> 3 placed -> feasible
 d = 4: place 1, next >= 5 -> 8, next >= 12 -> none -> 2 placed -> infeasible
 answer d = 3 (last true).  Because we move lo = mid on success, the mid must round up.
~~~

### k-th smallest in a sorted matrix 🟡
~~~
 matrix = [ 1  5  9 ]
          [10 11 13 ]       k = 8
          [12 13 15 ]
 search value range [1, 15]
 mid = 8  -> count(<= 8) = 2  < 8  -> lo = 9
 mid = 12 -> count(<= 12) = 6  < 8  -> lo = 13
 mid = 14 -> count(<= 14) = 8 >= 8 -> hi = 14
 mid = 13 -> count(<= 13) = 8 >= 8 -> hi = 13 -> lo == hi -> answer 13 (an element of the matrix)
 counting uses the staircase: start bottom-left, move up/right: O(n)
~~~

### Median of two sorted arrays: the partition 🟡
~~~
 A = [1 3 8 9]   B = [7 11 18 19 21 25]    total 10 -> left half has 5 elements
 choose i elements from A in the left half, j = 5 - i from B
 valid when  A[i-1] <= B[j]  and  B[j-1] <= A[i]
 i=2, j=3: A[1]=3 <= B[3]=19 ok ; B[2]=18 <= A[2]=8 ? no -> too few from A -> move i right
 i=3, j=2: A[2]=8 <= B[2]=18 ok ; B[1]=11 <= A[3]=9 ? no -> i=4, j=1: A[3]=9 <= B[1]=11 ok ; B[0]=7 <= A[4]=inf ok
 median = (max(A[3], B[0]) + min(A[4]=inf, B[1])) / 2 = (9 + 11) / 2 = 10
~~~

### Floating-point sqrt 🟡
~~~
 lo = 0, hi = max(1, x)
 repeat 100 times: mid = (lo + hi) / 2 ; if mid*mid <= x lo = mid else hi = mid
 each iteration halves the interval; 100 iterations -> 2^-100 relative width: beyond double precision
~~~

### Time-based lookup 🟡
~~~
 key "price":  timestamps [1, 4, 9, 15]   values [10, 12, 11, 14]
 get(price, 10) -> last timestamp <= 10 -> index 2 (9) -> 11
 upper bound(10) = 3 (first timestamp > 10) -> answer index = 3 - 1 = 2
 get(price, 0)  -> upper bound = 0 -> index -1 -> "" (no value yet)
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Direct vs search-on-answer 🔴
| | Direct solution (DP/greedy) | Binary search on answer |
|---|---|---|
| Idea | construct the optimum | test candidates |
| Needs | optimal structure | monotonic feasibility + greedy check |
| Time | often O(n²) or complex | O(n log range) |
| Code | harder | short template + check |
| **Use** | when a direct method exists and is simple | min-max / "smallest value such that" |

### Min-max vs max-min templates 🔴
| | Minimise (first true) | Maximise (last true) |
|---|---|---|
| Feasible region | large values | small values |
| Update on true | §hi = mid§ | §lo = mid§ |
| Mid | round down | **round up** |
| Examples | capacity, speed, split array | aggressive cows, magnetic force |

### Typical problems and bounds 🔴
| Problem | §lo§ | §hi§ | Check |
|---|---|---|---|
| Ship in D days | max weight | sum of weights | greedy day count ≤ D |
| Split array largest sum | max element | total sum | groups ≤ k |
| Koko eating bananas | 1 | max pile | Σceil(p/k) ≤ h |
| Smallest divisor | 1 | max element | Σceil(a/d) ≤ threshold |
| Bouquets (m of k adjacent) | min day | max day | bouquets ≥ m |
| Aggressive cows | 1 | (max−min)/(m−1) | placed ≥ m |
| Minimum time for trips | 1 | min(time)·trips | Σ t/time_i ≥ trips |

### k-th element techniques 🟡
| Technique | Time | Space | Works when |
|---|---|---|---|
| Sort everything | O(N log N) | O(N) | small data |
| Heap of size k | O(N log k) | O(k) | streams |
| QuickSelect | O(N) average | O(1) | arrays, mutable |
| **Binary search on value + count** | **O(N log range)** | O(1) | structured data with fast counting |
| k-way merge | O(k log m) | O(m) | many sorted lists, small k |

### Median approaches 🟡
| Approach | Time | Space |
|---|---|---|
| Merge and pick | O(m+n) | O(m+n) or O(1) with pointers |
| Two pointers (count to the middle) | O(m+n) | O(1) |
| **Partition binary search** | **O(log min(m,n))** | O(1) |
| Two heaps (streaming) | O(log n) per insert | O(n) |

### Integer vs floating-point search 🟡
| | Integer | Floating-point |
|---|---|---|
| Termination | §lo < hi§ | fixed iterations or §hi - lo < eps§ |
| Mid | §lo + (hi - lo) / 2§ | §(lo + hi) / 2§ |
| Result | exact | approximate within eps |
| Pitfall | overflow | equality comparisons, precision |

### Binary search vs ternary search 🟢
| | Binary | Ternary |
|---|---|---|
| Structure | monotonic predicate | unimodal function (one peak/valley) |
| Probes per step | 1 | 2 |
| Typical | feasibility, boundaries | maximise a concave function |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Search on answer = binary search + a feasibility check;** it works only if feasibility is **monotonic**.
- **Min-max ⇒ first true (round down); max-min ⇒ last true (round up the mid).**
- **Bounds:** §lo§ = smallest conceivable answer, §hi§ = a value that is definitely feasible.
- **Capacity/split:** §lo = max(a)§, §hi = sum(a)§; **greedy fill** until the next item would exceed the cap.
- **Rate problems:** ceiling division §(p + k - 1) / k§ and **§long§ totals**.
- **k-th by counting:** answer = smallest §x§ with §count(≤ x) >= k§ (use §>=§, not §==§).
- **Sorted matrix count:** staircase from the bottom-left in O(n); total O(n log(max − min)).
- **Median of two arrays:** search the cut in the **smaller** array; use ±∞ sentinels; O(log min(m,n)).
- **Floating point:** iterate a fixed number of times (≈ 60-100).
- **Total complexity = O(cost of check × log(range)).**

### Important 🟡
- Prove monotonicity in one sentence before coding.
- The check must be a **complete** feasibility test, not an approximation.
- Binary search the **value** range, not the index range, when the answer is a number not tied to the array.
- For "at most k groups" the check counts groups; for "at least m items" it counts placements.
- Sort first when the check requires order (aggressive cows).
- TimeMap-style floor lookups = upper bound − 1 over increasing timestamps.
- k-th missing positive: §a[i] - (i + 1)§ is the number of missing values before §a[i]§.
- Mountain array search = peak + two directional binary searches.

### Good to know 🟢
- The same technique chooses **autoscaling thresholds**, **minimum viable instance sizes** and **timeouts** in capacity planning.
- Fractional answers (e.g. maximise average) use floating-point binary search with a feasibility check on transformed values.
- Parametric search generalises this idea in algorithms theory.
- Ternary search maximises unimodal functions (e.g. optimal batch size).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Problem | Time | Space |
|---|---|---|
| Ship within D days | **O(n log(sum − max))** | O(1) |
| Split array largest sum | O(n log(sum − max)) | O(1) |
| Koko eating bananas | O(n log(max pile)) | O(1) |
| Smallest divisor / bouquets | O(n log range) | O(1) |
| Aggressive cows | O(n log n) sort + O(n log(range)) | O(1) |
| k-th smallest in sorted n×n matrix | O(n log(max − min)) | O(1) |
| k-th in multiplication table | O(m log(m·n)) | O(1) |
| Median of two sorted arrays | **O(log min(m, n))** | O(1) |
| k-th missing positive | O(log n) | O(1) |
| Floating-point sqrt | O(iterations) ≈ O(100) | O(1) |
| TimeMap get | O(log n) | O(n) stored |

### Reasoning about cost 🟡
- **Iterations = log₂(range)**, typically 20-40 for int ranges and up to ~62 for long ranges.
- **Cost per iteration = cost of the check:** usually one O(n) pass.
- Large ranges are cheap: a range of 10¹⁸ needs only ~60 iterations.
- Make the check **allocation-free** and early-exit when it already fails/succeeds.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | ~log(range) passes over the data; early exits save work |
| **Memory** | O(1) extra beyond the data; no tables |
| **Capacity planning** | the same loop with a **load simulation** as the check answers "smallest instances that meet the SLO" |
| **Scalability** | the check can be run on aggregates/histograms instead of raw data |

### Performance habits 🟡
- Precompute prefix sums or sorted data once if the check repeats work.
- Use primitive arrays and §long§ accumulators; avoid boxing in the check.
- Stop the check as soon as the group count exceeds the limit.
- Tighten bounds (e.g. §lo = max(max item, ceil(sum / k))§) to save iterations.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Reusable "smallest feasible value" template 🔴
~~~java
long minFeasible(long lo, long hi, LongPredicate ok) {   // ok(hi) must be true; monotonic: F..F T..T
    while (lo < hi) {
        long mid = lo + (hi - lo) / 2;
        if (ok.test(mid)) hi = mid; else lo = mid + 1;
    }
    return lo;
}
~~~

### 2. Koko eating bananas 🔴
~~~java
int minEatingSpeed(int[] piles, int h) {
    int hi = 0;
    for (int p : piles) hi = Math.max(hi, p);
    return (int) minFeasible(1, hi, k -> {
        long hours = 0;
        for (int p : piles) hours += (p + k - 1) / k;           // ceiling division
        return hours <= h;
    });
}
~~~

### 3. Capacity to ship packages within D days 🔴
~~~java
int shipWithinDays(int[] w, int days) {
    long lo = 0, hi = 0;
    for (int x : w) { lo = Math.max(lo, x); hi += x; }
    return (int) minFeasible(lo, hi, cap -> {
        int used = 1;
        long load = 0;
        for (int x : w) {
            if (load + x > cap) { used++; load = 0; }             // start a new day
            load += x;
        }
        return used <= days;
    });
}
~~~

### 4. Split array largest sum (min of the max subarray sum) 🔴
~~~java
int splitArray(int[] nums, int k) {
    long lo = 0, hi = 0;
    for (int x : nums) { lo = Math.max(lo, x); hi += x; }
    return (int) minFeasible(lo, hi, cap -> {
        int groups = 1;
        long sum = 0;
        for (int x : nums) {
            if (sum + x > cap) { groups++; sum = 0; }
            sum += x;
        }
        return groups <= k;
    });
}
~~~

### 5. Aggressive cows / magnetic force (maximise the minimum distance) 🔴
~~~java
int maxMinDistance(int[] pos, int m) {                   // m >= 2
    int[] p = pos.clone();
    Arrays.sort(p);
    int lo = 1, hi = (p[p.length - 1] - p[0]) / (m - 1);  // lo is always feasible
    while (lo < hi) {
        int mid = lo + (hi - lo + 1) / 2;                 // round up: we set lo = mid
        int placed = 1, last = p[0];
        for (int i = 1; i < p.length && placed < m; i++)
            if (p[i] - last >= mid) { placed++; last = p[i]; }
        if (placed >= m) lo = mid; else hi = mid - 1;
    }
    return lo;
}
~~~

### 6. Smallest divisor given a threshold and minimum days for bouquets 🟡
~~~java
int smallestDivisor(int[] a, int threshold) {
    int hi = 0;
    for (int x : a) hi = Math.max(hi, x);
    return (int) minFeasible(1, hi, d -> {
        long sum = 0;
        for (int x : a) sum += (x + d - 1) / d;
        return sum <= threshold;
    });
}

int minDays(int[] bloom, int m, int k) {                 // m bouquets of k adjacent flowers
    if ((long) m * k > bloom.length) return -1;
    int lo = Integer.MAX_VALUE, hi = 0;
    for (int d : bloom) { lo = Math.min(lo, d); hi = Math.max(hi, d); }
    return (int) minFeasible(lo, hi, day -> {
        int bouquets = 0, run = 0;
        for (int d : bloom) {
            if (d <= day) { if (++run == k) { bouquets++; run = 0; } } else run = 0;
        }
        return bouquets >= m;
    });
}
~~~

### 7. Minimum time to complete trips (long overflow awareness) 🟡
~~~java
long minimumTime(int[] time, long totalTrips) {
    long fastest = Long.MAX_VALUE;
    for (int t : time) fastest = Math.min(fastest, t);
    return minFeasible(1, fastest * totalTrips, t -> {
        long trips = 0;
        for (int x : time) { trips += t / x; if (trips >= totalTrips) return true; }
        return trips >= totalTrips;
    });
}
~~~

### 8. k-th smallest in a row- and column-sorted matrix 🟡
~~~java
int kthSmallest(int[][] m, int k) {
    int n = m.length;
    long lo = m[0][0], hi = m[n - 1][n - 1];
    while (lo < hi) {
        long mid = lo + (hi - lo) / 2;
        if (countLessEqual(m, mid) >= k) hi = mid; else lo = mid + 1;
    }
    return (int) lo;
}
private int countLessEqual(int[][] m, long x) {
    int n = m.length, r = n - 1, c = 0, count = 0;
    while (r >= 0 && c < n) {
        if (m[r][c] <= x) { count += r + 1; c++; } else r--;   // whole column prefix is <= x
    }
    return count;
}
~~~

### 9. k-th number in a multiplication table 🟡
~~~java
int findKthNumber(int m, int n, int k) {
    int lo = 1, hi = m * n;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        int count = 0;
        for (int i = 1; i <= m; i++) count += Math.min(n, mid / i);
        if (count >= k) hi = mid; else lo = mid + 1;
    }
    return lo;
}
~~~

### 10. Median of two sorted arrays 🟡
~~~java
double findMedianSortedArrays(int[] a, int[] b) {
    if (a.length > b.length) return findMedianSortedArrays(b, a);   // binary search the shorter one
    int m = a.length, n = b.length, lo = 0, hi = m, half = (m + n + 1) / 2;
    while (lo <= hi) {
        int i = lo + (hi - lo) / 2, j = half - i;
        int aLeft  = i == 0 ? Integer.MIN_VALUE : a[i - 1];
        int aRight = i == m ? Integer.MAX_VALUE : a[i];
        int bLeft  = j == 0 ? Integer.MIN_VALUE : b[j - 1];
        int bRight = j == n ? Integer.MAX_VALUE : b[j];
        if (aLeft <= bRight && bLeft <= aRight) {
            if (((m + n) & 1) == 1) return Math.max(aLeft, bLeft);
            return (Math.max(aLeft, bLeft) + (double) Math.min(aRight, bRight)) / 2.0;
        }
        if (aLeft > bRight) hi = i - 1; else lo = i + 1;
    }
    throw new IllegalArgumentException("inputs must be sorted");
}
~~~

### 11. Floating-point square root 🟡
~~~java
double sqrt(double x) {                                   // x >= 0
    double lo = 0, hi = Math.max(1, x);
    for (int i = 0; i < 100; i++) {
        double mid = (lo + hi) / 2;
        if (mid * mid <= x) lo = mid; else hi = mid;
    }
    return lo;
}
~~~

### 12. k-th missing positive number 🟡
~~~java
int findKthPositive(int[] a, int k) {
    int lo = 0, hi = a.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] - (mid + 1) >= k) hi = mid; else lo = mid + 1;   // missing count before a[mid]
    }
    return lo + k;
}
~~~

### 13. TimeMap (value at the last timestamp ≤ t) 🔴
~~~java
class TimeMap {
    private final Map<String, List<Integer>> times = new HashMap<>();
    private final Map<String, List<String>> values = new HashMap<>();

    void set(String key, String value, int timestamp) {           // timestamps strictly increasing per key
        times.computeIfAbsent(key, k -> new ArrayList<>()).add(timestamp);
        values.computeIfAbsent(key, k -> new ArrayList<>()).add(value);
    }

    String get(String key, int timestamp) {
        List<Integer> ts = times.get(key);
        if (ts == null) return "";
        int lo = 0, hi = ts.size();                               // upper bound: first timestamp > t
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (ts.get(mid) > timestamp) hi = mid; else lo = mid + 1;
        }
        return lo == 0 ? "" : values.get(key).get(lo - 1);
    }
}
~~~

### 14. Search in a mountain array 🟡
~~~java
int searchMountain(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo < hi) { int mid = lo + (hi - lo) / 2; if (a[mid] < a[mid + 1]) lo = mid + 1; else hi = mid; }
    int peak = lo;
    int i = asc(a, 0, peak, target);
    return i != -1 ? i : desc(a, peak + 1, a.length - 1, target);
}
private int asc(int[] a, int lo, int hi, int t) {
    while (lo <= hi) { int mid = lo + (hi - lo) / 2; if (a[mid] == t) return mid; if (a[mid] < t) lo = mid + 1; else hi = mid - 1; }
    return -1;
}
private int desc(int[] a, int lo, int hi, int t) {
    while (lo <= hi) { int mid = lo + (hi - lo) / 2; if (a[mid] == t) return mid; if (a[mid] > t) lo = mid + 1; else hi = mid - 1; }
    return -1;
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Koko Eating Bananas.", a: "Binary search the speed §k§ in §[1, max pile]§. §ok(k)§: total hours §Σ ceil(p/k) <= h§. Hours never increase with a larger speed ⇒ monotonic ⇒ first true. **O(n log max).** Use ceiling division and a §long§ hour count.", follow: ["Why is the upper bound max pile?", "What if h < number of piles?"] },
                        { q: "How do you recognise 'binary search on the answer'?", a: "The problem asks for the smallest/largest value of some quantity such that a condition holds (min-max, max-min, 'at most D days'), the condition is easy to **check** for a given value in O(n), and it is **monotonic** in that value.", follow: ["Give a counterexample that is not monotonic."] },
                        { q: "k-th missing positive number in a sorted array.", a: "§a[i] - (i + 1)§ counts missing values before §a[i]§ and is non-decreasing. Find the first §i§ with missing ≥ k; the answer is §i + k§. **O(log n).**", follow: ["Why i + k?"] },
                        { q: "Floating-point square root.", a: "Binary search §[0, max(1, x)]§ for a fixed number of iterations (e.g. 100), comparing §mid * mid <= x§. Don't test equality on doubles. **O(1)** iterations.", follow: ["Why max(1, x)?", "Compare with Newton's method."] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Capacity To Ship Packages Within D Days.", a: "Bounds §[max weight, total weight]§. §ok(cap)§: greedily fill days, start a new day when the next package doesn't fit; feasible if days ≤ D. Larger capacity never needs more days ⇒ monotonic. **O(n log(sum − max)).** The lower bound is max weight, otherwise a package never fits.", follow: ["Why can't you reorder packages?"] },
                        { q: "Split Array Largest Sum (painters/books allocation).", a: "Identical structure to shipping: minimise the maximum subarray sum with at most k groups. Greedy check, bounds §[max, sum]§. **O(n log(sum))** versus an O(k·n²) DP.", follow: ["Compare with the DP solution."] },
                        { q: "Aggressive Cows / Magnetic Force Between Two Balls.", a: "Maximise the minimum distance: sort positions; §ok(d)§ places greedily at gaps ≥ d. Feasibility is monotonic **decreasing** in d, so search the **last true** and **round the mid up**. **O(n log n + n log range).**", follow: ["Why does greedy placement work?"] },
                        { q: "Find the Smallest Divisor Given a Threshold.", a: "§ok(d)§: §Σ ceil(a_i / d) <= threshold§; bounds §[1, max]§; the sum decreases as d grows. **O(n log max).**", follow: ["What if threshold < n?"] },
                        { q: "Minimum Number of Days to Make m Bouquets.", a: "Search the day. §ok(day)§: scan counting runs of §k§ adjacent bloomed flowers, reset the run on an unbloomed one. Return −1 if §m·k > n§ (use §long§ for the product). **O(n log(max − min)).**", follow: ["Why can the answer be -1?"] },
                        { q: "Kth Smallest Element in a Sorted Matrix.", a: "Binary search the value range; count elements ≤ mid with a staircase walk (O(n)); first value with count ≥ k is the answer. **O(n log(max − min)).** Alternative: min-heap O(k log n).", follow: ["Why is the answer guaranteed to be in the matrix?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Median of Two Sorted Arrays in O(log(m+n)).", a: "Binary search a cut §i§ in the shorter array with §j = (m+n+1)/2 − i§ in the other. A cut is valid when §maxLeftA ≤ minRightB§ and §maxLeftB ≤ minRightA§; then the median is derived from those four values (max of lefts, or average with min of rights). Use ±∞ sentinels for empty sides. **O(log min(m,n)).**", follow: ["Why search the shorter array?", "Handle even/odd totals."] },
                        { q: "Why must feasibility be monotonic, and how do you verify it?", a: "Binary search discards half of the range based on a single probe; this is only sound if the true/false regions are contiguous. Verify by arguing that relaxing the parameter (more capacity, higher speed) can only keep feasibility true; test with random brute-force comparisons.", follow: ["What if it's only 'mostly' monotonic?"] },
                        { q: "Minimum Time to Complete Trips.", a: "§ok(t)§: §Σ floor(t / time_i) >= totalTrips§; bounds §[1, min(time)·totalTrips]§. The upper bound can reach ~10¹⁴, so use §long§ everywhere. **O(n log(range)).** Early exit once the count reaches the goal.", follow: ["Where can overflow still happen?"] },
                        { q: "Kth Number in a Multiplication Table.", a: "Value-space search; §count(≤ x) = Σ_i min(n, x / i)§ in O(m). First x with count ≥ k. **O(m log(mn)).** Same pattern as the sorted matrix problem.", follow: ["Why is the result always a table entry?"] },
                        { q: "Design TimeMap: get the value at the latest timestamp ≤ t.", a: "Per key, append (timestamp, value) in increasing order; get = upper bound over timestamps minus one, or empty if none. **O(log n) get**, O(1) set. If writes arrive out of order use a §TreeMap§ with §floorEntry§.", follow: ["Out-of-order timestamps?", "Memory growth?"] },
                        { q: "Search in a Mountain Array with limited API calls.", a: "Find the peak with the slope search (§a[mid] < a[mid+1]§), then binary search the ascending side and, if needed, the descending side with a reversed comparison. **O(log n)** calls.", follow: ["Why search the ascending side first?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "How many worker instances do we need so a job queue drains within its SLA?", a: "Search the instance count: §ok(w)§ simulates (or computes) the drain time with §w§ workers and checks it against the SLA; drain time is non-increasing in §w§, so it is monotonic. ~log(max workers) simulations instead of trying each size. The check should use realistic service-time distributions.", follow: ["How do you handle randomness in the simulation?"] },
                        { q: "Find the largest batch size / smallest timeout that meets latency and memory limits.", a: "Treat the parameter as the search variable and a load test or model as the check. Requires a roughly monotonic relationship; confirm with a quick sweep first and re-test the result around the boundary because real systems are noisy.", follow: ["What if the metric is noisy?"] },
                        { q: "Which release introduced a performance regression?", a: "Binary search releases/commits with a benchmark predicate (like git bisect), using repeated runs and a threshold to avoid noise. About log₂(N) benchmark runs.", follow: ["What if the regression is intermittent?"] },
                        { q: "Distribute N tasks across K workers to minimise the finish time of the slowest.", a: "If tasks are contiguous and ordered, this is split-array: binary search the max load with a greedy check. For arbitrary assignment it is partitioning/scheduling (NP-hard); use LPT heuristics or heaps.", follow: ["Contiguous vs arbitrary assignment?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Capacity planning guesses are wasteful or SLA-breaking",
                    body: `**Problem:** teams size clusters by intuition and either overspend or miss targets.

**Possible causes**
- No systematic way to find the minimum resources meeting the SLO; load models not used.

**Investigation**
- Define a metric (p99 latency, drain time) and a monotonic relation to the resource (workers, memory, partitions).

**Solutions**
- Binary search the smallest resource value whose test/simulation passes; add headroom; re-run when traffic changes.

**Trade-offs:** tests cost time and real systems are noisy: use repeated runs and tolerance bands.`
                },
                {
                    title: "Search on the answer returns a wrong value only for some inputs",
                    body: `**Problem:** the result is off by one or too low/high on edge cases.

**Possible causes**
- Wrong bounds (§lo§ too high, §hi§ infeasible), non-monotonic check, min/max template confusion (missing round-up).

**Investigation**
- Compare with a brute force over small random inputs; assert §ok(hi)§ and the monotonicity property.

**Solutions**
- Prove monotonicity, widen bounds, use the correct template, add randomized tests.

**Trade-offs:** none; tests are cheap.`
                },
                {
                    title: "Integer overflow in the feasibility check or bounds",
                    body: `**Problem:** huge inputs produce negative sums or never-ending loops.

**Possible causes**
- §int§ accumulators for sums/trips, §hi = sum§ overflow, §mid * x§ overflow.

**Investigation**
- Test with maximum values (e.g. 5·10⁴ items of 5·10⁵; trips × time up to 10¹⁴).

**Solutions**
- Use §long§ for bounds, sums and products; early-exit when the goal is reached.

**Trade-offs:** negligible.`
                },
                {
                    title: "Per-version/time lookups are slow as history grows",
                    body: `**Problem:** "value as of time t" queries scan a growing list linearly.

**Possible causes**
- Linear search over history; unsorted storage.

**Investigation**
- Profile get latency vs history length; check append order.

**Solutions**
- Keep per-key sorted timestamps and use upper-bound binary search; use §TreeMap.floorEntry§ when out-of-order writes are possible; compact old history.

**Trade-offs:** sorted storage constrains write order; trees cost more memory.`
                },
                {
                    title: "Percentile or k-th element computed by sorting everything is too slow",
                    body: `**Problem:** computing a median/percentile across large or sharded data sorts all values.

**Possible causes**
- O(N log N) sort and full data movement; ignoring the structure of the data.

**Investigation**
- Check whether shards are already sorted or whether counts per value range can be obtained cheaply.

**Solutions**
- Median/k-th of sorted shards via partition/value-space binary search with counts; histograms or sketches for approximate percentiles; QuickSelect for in-memory arrays.

**Trade-offs:** approximate sketches trade accuracy for scalability.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Binary search only works on arrays." | It works on any monotonic predicate over an ordered answer space. |
| "I don't need to prove monotonicity." | The whole technique depends on it. |
| "§lo§ = 0 is a safe lower bound." | Wrong bounds can make §ok(lo)§ true or the loop miss the answer; use the real minimum (e.g. max item). |
| "§hi§ can be any big number." | It must be feasible (or the template breaks), and must not overflow. |
| "Same template for min and max." | Max-min needs the **round-up** mid and §lo = mid§. |
| "Int is enough for sums." | Use §long§ in checks and bounds. |
| "Ceiling division is §p / k§." | Use §(p + k - 1) / k§ (or §Math.ceilDiv§ in Java 18+). |
| "Greedy check can be approximate." | It must decide feasibility exactly. |
| "k-th by counting: stop when count == k." | Use §count >= k§; duplicates make §== k§ impossible. |
| "Median needs merging." | A partition search is O(log min(m, n)). |
| "Floating loop until lo == hi." | Use a fixed iteration count or an epsilon. |
| "Forgot to sort before the greedy check (cows)." | Order is required for the placement greedy. |
| "Binary search on index when the answer is a value." | Search the value range. |
| "Noise doesn't matter in load-test searches." | Non-monotonic noisy checks need repeats and tolerance. |
| "Interview mistake: jumping to DP." | If the question says 'minimise the maximum', test for search-on-answer first. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify → Brute force (try every value) → Decision version ("is x enough?") → Monotonic? → Bounds → Greedy check → Template (min/max) → Code → Dry run → Complexity**

### Example: "Capacity to ship packages within D days (in order)."
**⛔ Weak answer**
> "I'll use dynamic programming or try capacities one by one."

Why weak: slow or complex; misses the simple feasibility structure.

**✅ Strong answer**
> "Brute force tries each capacity and simulates, which is O(n · sum). The decision version is easy: given a capacity, scan the packages in order and start a new day whenever the next package doesn't fit; that's O(n) and tells me whether D days suffice. Feasibility is monotonic: a larger capacity can never need more days. So I binary search the capacity. The lower bound is the heaviest package, since every package must fit, and the upper bound is the total weight, which always works in one day. I look for the first capacity where the check passes: lo = max, hi = sum, mid = lo + (hi - lo) / 2, hi = mid when feasible, lo = mid + 1 otherwise. The total is O(n log(sum − max)) time and O(1) space. I'd use long for the sums, and test D = 1, D = n, and a single heavy package."

### Drills
- **Convert** three optimisation statements into decision questions.
- **Prove monotonicity** in one sentence for each.
- **Pick bounds** and justify both ends.
- **Explain** when to round the mid up.
- **Estimate** the number of iterations for a 10¹⁸ range (~60).`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Capacity planning:** minimum workers/instances/partitions to meet a throughput or latency target.
- **Rate and batch tuning:** the largest batch size under a memory/latency cap; smallest timeout that avoids spurious failures.
- **Time-travel lookups:** "state as of timestamp" (TimeMap, audit history, price history).
- **Fair partitioning** of ordered workloads (split file/batch ranges so the largest chunk is minimal).

### Production use cases 🟡
- **Performance regression hunts:** binary search releases/commits with a benchmark.
- **Threshold tuning:** circuit-breaker or autoscaling thresholds via simulated load.
- **Percentile/median across sorted shards** via partition or value-space search.

### Architectural use cases 🟡
- Query planners estimating cardinalities with sorted histograms.
- Search engines combining sorted posting lists (galloping/exponential search).
- Sharded stores locating the shard owning a key range.

### Performance use cases 🟡
- Replace O(n²) DP or brute-force parameter sweeps with O(n log range) checks; early exits; precomputed prefix sums for fast checks.

### Failure scenarios ⚠️
- Non-monotonic checks giving wrong answers, noisy benchmarks producing misleading bisects, overflow in bounds, wrong template (min vs max), infeasible upper bounds causing returning invalid values, unsorted time series breaking lookups.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Recipe
Decision question "is x enough?" → greedy O(n) check → **monotonic?** → bounds → first true (min) / last true (max, round mid up).

### ⚡ Min-max (first true)
**Ship/split:** lo = max(a), hi = sum(a); new group when load + x > cap; feasible if groups ≤ limit.
**Rates:** Σ ceil(p/k) ≤ h (ceil = (p+k−1)/k); lo = 1, hi = max.

### ⚡ Max-min (last true)
Cows/balls: sort; place greedily at gap ≥ d; **mid round up**, lo = mid on success.

### ⚡ k-th by counting
Smallest x with count(≤ x) ≥ k (use ≥). Sorted matrix: staircase count O(n). Mult. table: Σ min(n, x/i).

### ⚡ Median of two arrays
Cut the **shorter** array: i, j = (m+n+1)/2 − i; valid when aLeft ≤ bRight and bLeft ≤ aRight; ±∞ sentinels; O(log min).

### ⚡ Others
k-th missing: a[i] − (i+1) ≥ k → answer lo + k · sqrt: 100 iterations, no equality · TimeMap: upper bound − 1 · mountain: peak + two searches.

### ⚡ Complexity
O(check × log(range)); ranges up to 10¹⁸ need only ~60 iterations; use long.

### ⚡ Traps
Non-monotonic check · bad bounds · min vs max template · overflow · ceil division · == k in counting.

### 🎯 Critical questions
1. Recognising the pattern. 2. Ship in D days. 3. Aggressive cows. 4. k-th in sorted matrix. 5. Median of two arrays. 6. Why monotonicity?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
BINARY SEARCH ON THE ANSWER: ONE-PAGE SHEET (Java)
==============================================================================
PATTERN     "minimise the max" / "smallest x such that" / "maximise the min" / k-th by counting
RECIPE      1) ok(x) = "is x enough?" via greedy O(n)   2) prove MONOTONIC   3) bounds   4) search value range
MIN         while(lo<hi){ mid=lo+(hi-lo)/2 ; ok(mid) ? hi=mid : lo=mid+1 }      ok(hi) must be true
MAX         while(lo<hi){ mid=lo+(hi-lo+1)/2 ; ok(mid) ? lo=mid : hi=mid-1 }    ok(lo) must be true

SHIP / SPLIT  lo=max(a) hi=sum(a) ; load+x>cap -> new group ; groups<=limit
KOKO / DIV    lo=1 hi=max ; sum ceil(p/k) = (p+k-1)/k ; <= limit ; long total
BOUQUETS      run of k adjacent bloomed ; -1 if m*k > n (long)
COWS          sort ; place at gap>=d ; max feasible d ; mid ROUND UP
TRIPS         sum t/time_i >= trips ; hi = min(time)*trips (long)
K-TH          smallest x with count(<=x) >= k   (>= not ==)
              sorted matrix: staircase count from bottom-left O(n) ; mult table: sum min(n, x/i)
MEDIAN 2 ARR  cut shorter array: i, j=(m+n+1)/2-i ; aLeft<=bRight && bLeft<=aRight ; +-INF sentinels ; O(log min)
K-TH MISSING  first i with a[i]-(i+1) >= k ; answer = lo + k
SQRT (double) 100 iterations ; mid*mid <= x ? lo=mid : hi=mid
TIMEMAP       upper bound on timestamps, minus 1

COMPLEXITY  O(cost of check x log(range)) ; 10^18 range ~ 60 iterations

CRITICAL MISTAKES
  - non-monotonic check            - wrong bounds / infeasible hi
  - min vs max template mix-up     - int overflow in sums / trips
  - ceil division                   - == k instead of >= k
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Recognising search-on-answer, the decision version and monotonic feasibility.
- Min-max templates: ship within D days, split array largest sum, Koko.
- Max-min with round-up mid: aggressive cows / magnetic force.
- Choosing bounds, §long§ overflow, ceiling division.
- Complexity: O(check × log range).

### 🟡 P1: Strongly recommended
- Smallest divisor, bouquets, minimum time for trips.
- k-th smallest by value counting (sorted matrix, multiplication table).
- Median of two sorted arrays (partition search).
- TimeMap and k-th missing positive; floating-point search.
- Applied capacity-planning and bisect scenarios.

### 🟢 P2: Advanced differentiators
- Handling noisy checks in load-test searches.
- Ternary search for unimodal functions.
- Histogram/sketch-based percentile queries on sharded data.

### ⚪ P3: Specialised
- Parametric search in algorithm design.
- Fractional programming via binary search on the ratio.
- Binary search over distributed sorted partitions.`
        }
    ],

    flashcards: [
        { q: "What is binary search on the answer?", a: "Binary searching the range of possible answers using a feasibility check instead of searching array indices." },
        { q: "What property must the feasibility check have?", a: "Monotonicity: once feasible (or infeasible) as the value grows it stays so." },
        { q: "Min-max template?", a: "First true: if ok(mid) hi = mid else lo = mid + 1; mid rounds down." },
        { q: "Max-min template?", a: "Last true: if ok(mid) lo = mid else hi = mid - 1; mid rounds up." },
        { q: "Bounds for ship-in-D-days?", a: "lo = max weight, hi = total weight." },
        { q: "Why is lo = max weight?", a: "Every package must fit in the capacity." },
        { q: "Greedy check for capacity?", a: "Fill the current day; start a new one when the next item would exceed capacity; compare the count to the limit." },
        { q: "Koko feasibility?", a: "Sum of ceil(pile / k) over piles is <= h." },
        { q: "Ceiling division in Java?", a: "(a + b - 1) / b for positives (or Math.ceilDiv in Java 18+)." },
        { q: "Aggressive cows: what do you sort and search?", a: "Sort positions; search the largest minimum distance with a greedy placement check." },
        { q: "Why round the mid up in max-min?", a: "Because the update lo = mid would otherwise loop forever when hi = lo + 1." },
        { q: "How do you find the k-th smallest by counting?", a: "Binary search the value range for the smallest x with count(<= x) >= k." },
        { q: "Why compare count >= k and not == k?", a: "Duplicates make the count jump past k." },
        { q: "How to count elements <= x in a row/column-sorted matrix?", a: "Staircase from the bottom-left: O(n)." },
        { q: "Median of two sorted arrays: what is searched?", a: "A cut position in the shorter array." },
        { q: "Median partition validity condition?", a: "aLeft <= bRight and bLeft <= aRight." },
        { q: "Complexity of the median partition search?", a: "O(log min(m, n))." },
        { q: "k-th missing positive formula?", a: "a[i] - (i + 1) counts missing numbers before a[i]; answer = lo + k after the lower-bound search." },
        { q: "Floating-point binary search stopping rule?", a: "A fixed number of iterations (about 100) or hi - lo < eps; never equality." },
        { q: "TimeMap get implementation?", a: "Upper bound on timestamps minus one gives the latest value at or before t." },
        { q: "Total complexity of search on the answer?", a: "O(cost of the check x log(range))." },
        { q: "How many iterations for a range of 10^18?", a: "About 60." },
        { q: "Why use long in these problems?", a: "Sums, products and bounds like trips x time overflow int." },
        { q: "How does git bisect relate?", a: "It binary searches commits with a good/bad predicate: the same first-true template." }
    ],

    checklist: {
        Beginner: [
            "I can explain the idea of turning 'find the minimum' into 'is x enough?'.",
            "I can solve Koko eating bananas with a feasibility check.",
            "I know ceiling division and why to use long in the check.",
            "I understand why the feasibility check must be monotonic."
        ],
        Intermediate: [
            "I can solve ship within D days and split array largest sum.",
            "I can choose correct lower and upper bounds for each problem.",
            "I can solve smallest divisor and minimum days for bouquets.",
            "I can solve aggressive cows with the round-up midpoint.",
            "I can find the k-th missing positive number."
        ],
        "Interview-ready": [
            "I can prove monotonicity and pick the right template (min vs max).",
            "I can solve k-th smallest in a sorted matrix by value counting.",
            "I can solve median of two sorted arrays with a partition search.",
            "I can implement TimeMap with upper-bound lookup.",
            "I can estimate iteration counts and total complexity."
        ],
        Strong: [
            "I can apply the technique to capacity planning, SLO tuning and bisecting regressions.",
            "I can handle noisy or approximately monotonic checks with repeats and tolerance.",
            "I can discuss percentile/median computation on sharded or sorted data.",
            "I can fuzz-test feasibility-based solutions against brute force."
        ]
    }
});
