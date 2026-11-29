import { A, V, P } from "./helpers";

export const searching = [
A({
 slug: "binary-search", title: "Binary Search", category: "Searching & Sorting", level: "Core",
 summary: "Halve the search space each step: on sorted data, rotated data, or on the answer itself.",
 cx: ["O(1)", "O(log n)", "O(log n)", "O(1)"],
 overview: "Binary search repeatedly examines the middle of a search range and discards the half that cannot contain the answer. It works whenever a monotonic predicate exists: 'is index i at or beyond the answer?'. That includes sorted arrays, rotated arrays, and 'binary search on the answer' where you test whether a candidate value is feasible.",
 why: "It turns O(n) scans into O(log n), and, more importantly, turns many optimization problems into feasibility checks.",
 realWorld: "Database index lookups, git bisect, version-compatibility search, and capacity planning ('smallest server count that handles load').",
 intuition: "Guess the middle. The answer is on exactly one side; throw the other side away.",
 invariant: "The answer always lies within [lo, hi]; with a half-open template, lo is always a 'not yet' index and hi a 'yes' index.",
 brute: ["Linear scan.", "O(n)"],
 opt: ["Maintain lo/hi and a monotonic predicate; compute mid = lo + (hi - lo) / 2 to avoid overflow.", "O(log n) steps × cost of the predicate", "Each step halves the range, and the monotonic predicate guarantees the discarded half has no answer."],
 patterns: ["Search in a sorted structure", "First/last position satisfying a condition", "Minimize the maximum / maximize the minimum", "Search in rotated or unknown-size arrays"],
 variants: [
  V("Exact match", "Standard lo <= hi loop with three-way comparison.", "Find a value in a sorted array.", "O(log n)", [P("Binary Search", "Easy", "The base template."), P("Search Insert Position", "Easy", "Return lo when absent.")]),
  V("Lower / upper bound (first and last position)", "Find the first index with a[i] >= x (or > x) using a half-open range.", "Boundaries, ranges of duplicates.", "O(log n)", [P("Find First and Last Position of Element in Sorted Array", "Medium", "Two bound searches."), P("First Bad Version", "Easy", "First true of a monotonic predicate."), P("Sqrt(x)", "Easy", "Largest x with x² <= n.", "sqrtx")]),
  V("Rotated / modified sorted arrays", "Decide which half is sorted, then check whether the target lies inside it.", "Rotated arrays, mountains.", "O(log n)", [P("Search in Rotated Sorted Array", "Medium", "One half is always sorted."), P("Find Minimum in Rotated Sorted Array", "Medium", "Compare mid with right."), P("Find Peak Element", "Medium", "Follow the rising slope.")]),
  V("Binary search on the answer (min–max)", "Define feasible(x) monotonic in x, then search the smallest feasible x.", "Capacity, speed, allocation problems.", "O(n log range)", [P("Koko Eating Bananas", "Medium", "Smallest speed that finishes in h hours."), P("Capacity To Ship Packages Within D Days", "Medium", "Smallest feasible capacity."), P("Split Array Largest Sum", "Hard", "Minimize the maximum subarray sum.")]),
  V("2D / matrix search", "Treat a sorted matrix as a flattened array, or walk from a corner.", "Sorted matrices.", "O(log(mn)) or O(m + n)", [P("Search a 2D Matrix", "Medium", "Flatten indices."), P("Search a 2D Matrix II", "Medium", "Staircase search from the top-right.")]),
  V("Binary search on real numbers / structures", "Loop a fixed number of iterations on doubles, or search over a monotone function.", "Precision problems, median of two arrays.", "O(log precision)", [P("Median of Two Sorted Arrays", "Hard", "Binary search the partition."), P("Time Based Key-Value Store", "Medium", "Binary search timestamps per key.")]),
 ],
 mistakes: ["Infinite loops from lo = mid with floor division.", "Integer overflow in (lo + hi) / 2.", "Inconsistent closed vs half-open invariants.", "Non-monotonic predicate."],
 revision: ["Pick one template and stick to it.", "mid = lo + (hi - lo) / 2.", "Binary search on answer: feasibility must be monotonic.", "Rotated array: one half is always sorted."],
 java: `int lowerBound(int[] a, int x) {                // first index with a[i] >= x
    int lo = 0, hi = a.length;                  // half-open [lo, hi)
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < x) lo = mid + 1;           // answer is to the right
        else hi = mid;                          // mid could be the answer
    }
    return lo;
}`,
 python: `def lower_bound(a, x):                           # first index with a[i] >= x
    lo, hi = 0, len(a)                          # half-open [lo, hi)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x:
            lo = mid + 1                        # answer is to the right
        else:
            hi = mid                            # mid could be the answer
    return lo`,
}),
A({
 slug: "sorting", title: "Sorting Algorithms", category: "Searching & Sorting", level: "Core",
 summary: "Comparison sorts (merge, quick, heap), linear-time sorts (counting, radix, bucket), and how to apply them.",
 cx: ["O(n log n)", "O(n log n)", "O(n²)", "O(n)"],
 overview: "Sorting arranges elements in order. Merge sort divides, sorts, and merges (stable, O(n log n)). Quick sort partitions around a pivot (in-place, average O(n log n), worst O(n²)). Heap sort uses a heap (in-place, O(n log n)). Counting, radix, and bucket sorts beat the comparison lower bound when keys are small integers or uniformly distributed.",
 why: "Sorting unlocks two pointers, binary search, greedy, and interval problems. Knowing the trade-offs (stability, memory, worst case) is a standard interview topic.",
 realWorld: "Database ORDER BY, search ranking, external sorting of huge files, and rendering order in graphics.",
 intuition: "Merge sort: sorting halves is easier, and merging two sorted lists is linear. Quick sort: put one element in its final place and sort each side independently.",
 invariant: "Merge: each half is sorted before merging. Quick: after partition, everything left of the pivot is <= pivot and everything right is >=.",
 brute: ["Repeated selection/bubble/insertion passes.", "O(n²)"],
 opt: ["Divide and conquer (merge/quick) or heap-based selection.", "O(n log n)", "Any comparison sort needs Ω(n log n) comparisons (decision-tree argument)."],
 patterns: ["Sort then two pointers/greedy", "Custom comparator sorts", "Counting/bucket for small ranges", "Quickselect for k-th element"],
 variants: [
  V("Merge sort", "Split, recurse, merge; stable and great for linked lists and external sorts.", "Stable O(n log n); counting inversions.", "O(n log n) time, O(n) space", [P("Sort an Array", "Medium", "Implement merge sort."), P("Count of Smaller Numbers After Self", "Hard", "Merge sort with index tracking."), P("Reverse Pairs", "Hard", "Count during the merge step.")]),
  V("Quick sort / quickselect", "Partition around a pivot; randomize to avoid worst cases; recurse on one side for selection.", "In-place sorting; k-th element.", "O(n log n) avg, O(n) avg for select", [P("Kth Largest Element in an Array", "Medium", "Quickselect."), P("Sort Colors", "Medium", "Three-way partition."), P("Wiggle Sort II", "Medium", "Median partition then interleave.")]),
  V("Heap sort / top-k", "Build a heap in O(n) and extract repeatedly; or keep a bounded heap.", "In-place guaranteed O(n log n); streaming top-k.", "O(n log n) / O(n log k)", [P("Top K Frequent Elements", "Medium", "Bounded heap or bucket sort."), P("K Closest Points to Origin", "Medium", "Partial sort by distance.")]),
  V("Counting / radix / bucket sort", "Distribute into buckets by key, no comparisons.", "Small integer range or fixed-width keys.", "O(n + k)", [P("Maximum Gap", "Medium", "Bucket sort for O(n)."), P("Sort Characters By Frequency", "Medium", "Count then bucket by frequency."), P("H-Index", "Medium", "Counting sort over citations.")]),
  V("Custom comparator sorts", "Define ordering by a rule instead of natural order.", "Ordering by composite keys or concatenation.", "O(n log n)", [P("Largest Number", "Medium", "Compare a+b vs b+a."), P("Merge Intervals", "Medium", "Sort by start."), P("Sort the People", "Easy", "Sort one array by another.", "sort-the-people")]),
  V("Insertion / simple sorts (nearly sorted data)", "Insertion sort is O(n) on nearly sorted input and is used for small subarrays in hybrid sorts.", "Small or almost-sorted data; understanding stability.", "O(n²) worst, O(n) best", [P("Insertion Sort List", "Medium", "Insertion sort on a linked list."), P("Sort List", "Medium", "Merge sort on a linked list.")]),
 ],
 mistakes: ["Assuming quicksort is O(n log n) in the worst case.", "Using subtraction in comparators (overflow).", "Forgetting stability when sorting by multiple keys."],
 revision: ["Merge sort: stable, O(n) space.", "Quick sort: randomize the pivot.", "Counting sort when the key range is small.", "Comparison sort lower bound: Ω(n log n)."],
 java: `void mergeSort(int[] a, int lo, int hi, int[] tmp) {     // sorts [lo, hi)
    if (hi - lo < 2) return;
    int mid = (lo + hi) >>> 1;
    mergeSort(a, lo, mid, tmp);
    mergeSort(a, mid, hi, tmp);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];   // stable
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    System.arraycopy(tmp, lo, a, lo, hi - lo);
}`,
 python: `def merge_sort(a):
    if len(a) < 2:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:                         # stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]`,
}),
A({
 slug: "hash-map-patterns", title: "Hash Map & Hash Set Patterns", category: "Hashing", level: "Core",
 summary: "Trade O(n) memory for O(1) lookups: complements, frequency counts, grouping, and prefix tricks.",
 cx: ["O(1)", "O(1)", "O(n)", "O(n)"],
 overview: "A hash table stores key→value pairs with expected O(1) insert, lookup, and delete. Most hash-based interview patterns fall into a few shapes: look up a complement, count frequencies, group by a canonical key, remember the first index of a state, and detect duplicates.",
 why: "Replacing an inner loop with a constant-time lookup is the most common optimization in interviews (O(n²) → O(n)).",
 realWorld: "Caches, deduplication, indexes in databases, session stores, and word-frequency analytics.",
 intuition: "Instead of searching for the partner of each item, remember what you've seen and ask 'have I already seen what I need?'.",
 invariant: "At step i the map contains exactly the information about elements before i (or the whole array for a counting pass).",
 brute: ["Nested loops comparing every pair.", "O(n²)"],
 opt: ["Single pass with a map/set: check, then insert.", "O(n) time, O(n) space", "Each lookup replaces a scan over all earlier elements."],
 patterns: ["Complement lookup (two sum)", "Frequency counting and anagram grouping", "First-seen index for prefix/balance problems", "Set membership for duplicates and sequences"],
 variants: [
  V("Complement lookup", "For each x, check whether target - x was seen before.", "Pair with a given sum/difference.", "O(n)", [P("Two Sum", "Easy", "The canonical hash map problem."), P("Pairs of Songs With Total Durations Divisible by 60", "Medium", "Complement by remainder."), P("4Sum II", "Medium", "Hash pair sums from two arrays.")]),
  V("Frequency counting", "Count occurrences, then compare or select by count.", "Anagrams, majority, uniqueness.", "O(n)", [P("Valid Anagram", "Easy", "Compare count arrays."), P("Top K Frequent Elements", "Medium", "Counts then selection."), P("Ransom Note", "Easy", "Count availability.")]),
  V("Grouping by canonical key", "Map a normalized key (sorted string, count signature) to a list.", "Group anagrams, isomorphic patterns.", "O(n·k)", [P("Group Anagrams", "Medium", "Sorted string or count tuple key."), P("Isomorphic Strings", "Easy", "Two-way mapping."), P("Group Shifted Strings", "Medium", "Normalize by shifting.", "group-shifted-strings")]),
  V("Prefix state with first occurrence", "Store the first index of each prefix state; equal states bound a valid segment.", "Longest subarray with a balance/sum.", "O(n)", [P("Contiguous Array", "Medium", "Balance of 0s and 1s."), P("Longest Consecutive Sequence", "Medium", "Set + start-of-sequence check."), P("Subarray Sum Equals K", "Medium", "Prefix counts.")]),
  V("Set for duplicates / visited tracking", "Insert into a set and detect repeats early.", "Contains duplicate, cycle detection.", "O(n)", [P("Contains Duplicate", "Easy", "Set membership."), P("Contains Duplicate II", "Easy", "Last-seen index within k."), P("Happy Number", "Easy", "Detect repeated states.")]),
  V("Design with hash maps (LRU / O(1) structures)", "Combine a map with a linked list or array for O(1) operations.", "Caches and randomized sets.", "O(1) per op", [P("LRU Cache", "Medium", "Hash map + doubly linked list."), P("Insert Delete GetRandom O(1)", "Medium", "Map + array with swap-delete."), P("LFU Cache", "Hard", "Frequency buckets + maps.")]),
 ],
 mistakes: ["Inserting before checking for the complement (self-match).", "Using mutable/array keys in languages where they aren't hashable correctly.", "Assuming O(1) in the worst case with adversarial collisions."],
 revision: ["Check first, then insert.", "Canonical key for grouping.", "Store first index for longest-segment problems.", "Hash map + linked list = LRU."],
 java: `int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();        // value -> index
    for (int i = 0; i < nums.length; i++) {
        Integer j = seen.get(target - nums[i]);
        if (j != null) return new int[]{j, i};           // complement already seen
        seen.put(nums[i], i);
    }
    return new int[]{-1, -1};
}`,
 python: `def two_sum(nums, target):
    seen = {}                                            # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]                 # complement already seen
        seen[x] = i
    return [-1, -1]`,
}),
A({
 slug: "number-theory", title: "Math & Number Theory", category: "Math", level: "Core",
 summary: "GCD, primes and sieves, modular arithmetic, fast exponentiation and combinatorics for interviews.",
 cx: ["O(log n)", "O(log n)", "O(√n)", "O(1)"],
 overview: "A small set of number-theory tools covers most interview math: Euclid's gcd (gcd(a, b) = gcd(b, a mod b)), primality by trial division up to √n, the Sieve of Eratosthenes for all primes up to N, fast modular exponentiation, modular inverses (via Fermat for prime moduli), and basic combinatorics (nCr, Catalan).",
 why: "Overflow-safe modular arithmetic and prime logic appear in hashing, counting, cryptography, and 'return the answer modulo 10⁹+7' problems.",
 realWorld: "Cryptography (RSA modular exponentiation), hashing, random number generation, and scheduling with periods (LCM).",
 intuition: "Euclid: any common divisor of a and b also divides a mod b, so shrink the pair until one is zero. Sieve: cross off multiples of each prime starting at p² — whatever is left is prime.",
 invariant: "gcd(a, b) is unchanged by (a, b) -> (b, a mod b); in the sieve, every unmarked number up to i is prime.",
 brute: ["Test every divisor up to n; multiply n times for powers.", "O(n)"],
 opt: ["Euclid O(log n); trial division to √n; sieve O(n log log n); binary exponentiation O(log e).", "O(log n) to O(n log log n)", "Number-theoretic identities shrink the problem size geometrically."],
 patterns: ["GCD / LCM", "Primes and factorization", "Fast power and modulo arithmetic", "Counting with combinatorics (nCr mod p)"],
 variants: [
  V("GCD and LCM", "Euclid's algorithm; lcm(a, b) = a / gcd(a, b) * b.", "Common divisors / multiples.", "O(log n)", [P("Greatest Common Divisor of Strings", "Easy", "String gcd mirrors numeric gcd."), P("Water and Jug Problem", "Medium", "Reachable iff target % gcd == 0."), P("Find Greatest Common Divisor of Array", "Easy", "gcd of min and max.")]),
  V("Primes: trial division and sieve", "Check up to √n; sieve marks multiples starting from p².", "Count/test primes.", "O(√n) / O(n log log n)", [P("Count Primes", "Medium", "Sieve of Eratosthenes."), P("Ugly Number", "Easy", "Divide out factors 2, 3, 5."), P("Prime Arrangements", "Easy", "Permutation counts of primes and non-primes.", "prime-arrangements")]),
  V("Fast exponentiation / modular arithmetic", "Square-and-multiply, reducing mod m at each step.", "Large powers under a modulus.", "O(log e)", [P("Pow(x, n)", "Medium", "Binary exponentiation.", "powx-n"), P("Super Pow", "Medium", "Exponent as digit array."), P("Count Good Numbers", "Medium", "Modular power of 5s and 4s.")]),
  V("Factorization and divisors", "Trial divide by primes up to √n; use smallest-prime-factor sieve for many queries.", "Prime factors, divisor counts.", "O(√n)", [P("Largest Component Size by Common Factor", "Hard", "Union numbers by prime factors."), P("Four Divisors", "Medium", "Divisor enumeration up to √n.")]),
  V("Combinatorics (nCr, Catalan, counting paths)", "Build factorials and inverse factorials mod p; use Pascal's triangle for small n.", "Counting arrangements.", "O(n) precompute, O(1) query", [P("Unique Paths", "Medium", "C(m + n - 2, m - 1)."), P("Pascal's Triangle", "Easy", "Row-by-row binomials."), P("Unique Binary Search Trees", "Medium", "Catalan numbers.")]),
  V("Digit and base arithmetic", "Convert bases and process digits with %, /.", "Base conversion, digit properties.", "O(log n)", [P("Excel Sheet Column Title", "Easy", "Base-26 without zero."), P("Palindrome Number", "Easy", "Reverse half the digits."), P("Multiply Strings", "Medium", "Schoolbook multiplication.")]),
 ],
 mistakes: ["Overflow when multiplying before taking the modulus (use long).", "Forgetting 1 is not prime.", "Using floating-point sqrt for exact checks without verification."],
 revision: ["gcd(a, b) = gcd(b, a % b).", "Sieve from p² with step p.", "(a * b) % m with long arithmetic.", "Inverse via a^(m-2) mod m for prime m."],
 java: `int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }

long modPow(long base, long exp, long mod) {
    long result = 1;
    base %= mod;
    while (exp > 0) {
        if ((exp & 1) == 1) result = result * base % mod;
        base = base * base % mod;
        exp >>= 1;
    }
    return result;
}

int countPrimes(int n) {                         // primes < n
    boolean[] composite = new boolean[Math.max(n, 2)];
    int count = 0;
    for (int i = 2; i < n; i++) {
        if (composite[i]) continue;
        count++;
        for (long j = (long) i * i; j < n; j += i) composite[(int) j] = true;
    }
    return count;
}`,
 python: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def mod_pow(base, exp, mod):
    result, base = 1, base % mod
    while exp > 0:
        if exp & 1:
            result = result * base % mod
        base = base * base % mod
        exp >>= 1
    return result

def count_primes(n):                            # primes < n
    if n < 3:
        return 0
    sieve = [True] * n
    sieve[0] = sieve[1] = False
    for i in range(2, int(n ** 0.5) + 1):
        if sieve[i]:
            sieve[i * i::i] = [False] * len(range(i * i, n, i))
    return sum(sieve)`,
}),
];
