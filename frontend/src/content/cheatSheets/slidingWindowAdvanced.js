import { sheet } from "./util";

// Cheat sheet 2 of 2 for "DSA: Sliding Window". Java solutions. § = backtick, ~~~ = code fence.
export const slidingWindowAdvanced = sheet({
    id: "sliding-window-advanced",
    module: "DSA: Sliding Window (2 of 2)",
    title: "Sliding Window: Advanced Windows, Monotonic Deque & Rate Limiting",
    blurb: "Window maximum with a monotonic deque, minimum window substring, counting subarrays with atMost, windows with negatives, two-deque limits, and time-based windows for rate limiters and moving averages.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** the harder sliding-window family: windows whose summary is **not** a simple sum or count (maximum/minimum, "contains all of T"), problems that **count** subarrays, windows over **negative numbers** via prefix sums, and **time-based windows** used in rate limiters and metrics.

**Why it exists:** the basic templates (sheet 1) only maintain O(1)-updatable state. Real questions need the **extremum** of a window, **coverage** of a multiset, or windows defined by **time**, which need extra structures: a **monotonic deque**, a **missing counter**, or a **timestamp queue**.

**Where it's used:** sliding window maximum, minimum window substring, counting subarrays with exactly K distinct, shortest subarray with sum ≥ K (negatives), rate limiters (sliding window log/counter), moving averages, burst detection.

**Why interviewers care:** these are the "hard" window problems and the bridge to system design (rate limiting). They test whether you understand **why** the basic window works and how to extend it.

**What a 3-5 year developer must know:** monotonic deque for window max, the minimum-window "missing counter", atMost(K) − atMost(K−1), why negatives need prefix sums, and how to implement a thread-safe sliding window rate limiter.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Monotonic deque: window maximum/minimum | 🔴 P0 |
| B | Minimum window substring (coverage with a missing counter) | 🔴 P0 |
| C | Counting subarrays: atMost(K) trick, product < K | 🔴 P0 |
| D | Windows with negatives: prefix sums + map, deque on prefix sums | 🔴 P0 |
| E | Rate limiting: fixed window, sliding log, sliding counter | 🔴 P0 |
| F | Two deques (max − min ≤ limit), moving average ring buffer | 🟡 P1 |

> Sheet 1 covers the **core templates** (fixed, longest, shortest), state tracking and classic problems.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Monotonic deque** | Deque of indices whose values are kept in sorted order | Window max/min in O(1) amortised | pop back while worse, pop front when out of window | max of each window of size k |
| 🔴 **Missing counter** | Number of required items not yet satisfied | O(1) coverage check | decrement when a needed char is added | minimum window substring |
| 🔴 **atMost(K)** | Count subarrays with ≤ K of something | Turns "exactly" into subtraction | add §right - left + 1§ per step | exactly K distinct |
| 🔴 **Exactly K** | atMost(K) − atMost(K−1) | Standard trick | works for monotone-in-K counts | |
| 🔴 **Prefix sum** | §P[i]§ = sum of first i elements | Subarray sum = §P[j] - P[i]§ | handles negatives | sum = K |
| 🔴 **Prefix + HashMap** | Count of earlier prefixes equal to §P[j] - K§ | Exact sum with negatives | init map with {0: 1} | subarray sum equals K |
| 🔴 **Sliding window log** | Queue of event timestamps in the last W | Exact rate limiting | evict old, check size | N requests per minute |
| 🔴 **Fixed window counter** | Counter per aligned time bucket | Cheap, but allows boundary bursts | up to 2× limit at boundaries | |
| 🟡 **Sliding window counter** | Weighted previous + current bucket | Approximate, O(1) memory | estimate = prev × overlap + cur | |
| 🟡 **Ring buffer** | Fixed array used circularly | O(1) moving average | index = count % k | |
| 🟡 **Two-deque window** | One deque for max, one for min | Range = max − min constraint | both evict by index | |
| 🟢 **Tumbling vs sliding window** | Non-overlapping vs overlapping time windows | Streaming semantics | | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Sliding window maximum (monotonic deque) 🔴
Store **indices** in a deque such that their values are **decreasing** from front to back. The **front** is always the maximum of the current window.
For each §i§:
1. **Pop from the front** while the index is outside the window (§front <= i - k§).
2. **Pop from the back** while §a[back] <= a[i]§ (they can never be the max again, since §a[i]§ is newer and at least as large).
3. **Push §i§.**
4. If §i >= k - 1§ the answer for this window is §a[front]§.
Each index is pushed and popped once ⇒ **O(n)** total, not O(n log k).

### Minimum window substring 🔴
Goal: the shortest substring of §s§ containing all characters of §t§ (with multiplicity).
- §need[c]§ = required count; **§missing§** = number of characters still needed (§t.length()§ initially).
- Expand §right§: if §need[s[right]]-- > 0§ then §missing--§ (it was a genuinely needed character).
- While §missing == 0§: record the window, then shrink: §if (++need[s[left]] > 0) missing++§, §left++§.
Counts of non-needed characters go negative, which correctly marks them as "extra". **O(|s| + |t|).**

### Counting subarrays: atMost and exactly 🔴
- **At most K distinct:** for each §right§, after shrinking, every start in §[left, right]§ gives a valid subarray ⇒ §count += right - left + 1§.
- **Exactly K distinct = atMost(K) − atMost(K − 1).**
- **Product < K (positives):** same pattern with a running product; shrink while §prod >= K§; §count += right - left + 1§; handle §K <= 1§ (answer 0).
Why the counting works: if §[left, right]§ is valid, **all suffixes ending at right** (starting from left..right) are valid too, because shrinking only helps.

### Windows with negative numbers 🔴
| Goal | Technique |
|---|---|
| Count/exist subarray with sum **= K** | **Prefix sum + HashMap** (§count += map[P - K]§, seed §map[0] = 1§) |
| **Shortest** subarray with sum **≥ K** | **Monotonic deque over prefix sums** (increasing prefix values) |
| Longest subarray with sum = K | Prefix sum + HashMap storing the **first** index of each prefix |
| Sum ≤ K, longest, with negatives | Harder (prefix + sorted structure); not a plain window |

Shortest subarray with sum ≥ K (negatives): keep a deque of prefix indices with **increasing** prefix sums. For each §j§: while §P[j] - P[front] >= K§ record §j - front§ and pop front; while §P[j] <= P[back]§ pop back (a smaller, later start is always better); push §j§. Use §long§ prefix sums.

### Two monotonic deques 🟡
Longest subarray with §max - min <= limit§: maintain a **decreasing deque** (max) and an **increasing deque** (min) over the window. Shrink §left§ while §max - min > limit§, popping the front of a deque when its index equals §left§ (or is < new left). **O(n).**

### Time-based windows and rate limiting 🔴
| Algorithm | State | Accuracy | Memory | Notes |
|---|---|---|---|---|
| **Fixed window counter** | count per time bucket | boundary bursts: up to **2×** limit | O(1) per key | simplest, cheap |
| **Sliding window log** | deque of timestamps | exact | O(limit) per key | evict timestamps ≤ now − W |
| **Sliding window counter** | previous + current bucket counts | approximate (assumes uniform) | O(1) per key | §prev × (1 − elapsedFraction) + cur§ |
| **Token bucket** | tokens + last refill | allows bursts up to capacity | O(1) | not a window, but the common alternative |
| **Leaky bucket** | queue draining at fixed rate | smooth output | O(queue) | |

### Moving average with a ring buffer 🟡
Keep an array of size §k§, a running §sum§, a write index §i % k§ and a §count§. On each value: subtract the overwritten element (if full), add the new one, return §sum / min(count, k)§. **O(1) per update, O(k) memory.**

### Common pitfalls 🔴
- Storing **values** instead of **indices** in the deque (cannot tell when an element leaves the window).
- Popping the back with **§<§ instead of §<=§** (harmless for correctness of values, but changes duplicates handling; be consistent).
- Minimum window: forgetting that counts of **extra characters go negative** and that §missing§ counts only needed characters.
- Forgetting **§map.put(0, 1)§** in prefix-sum counting.
- Using **int** for prefix sums or products (overflow).
- Rate limiter without **synchronisation** or without evicting old timestamps (unbounded growth).
- Using **wall-clock** (§System.currentTimeMillis§) where monotonic time (§System.nanoTime§) is needed.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Monotonic deque trace 🔴
~~~
 a = [1 3 -1 -3 5 3 6 7]    k = 3        deque holds INDICES, values decreasing
 i=0 (1):  dq=[0]
 i=1 (3):  pop 0 (1<=3)   -> dq=[1]
 i=2 (-1): dq=[1,2]                         window full -> max a[1]=3
 i=3 (-3): dq=[1,2,3]                       max 3
 i=4 (5):  front 1 <= 4-3 -> out; pop 3,2 (<=5) -> dq=[4]      max 5
 i=5 (3):  dq=[4,5]                         max 5
 i=6 (6):  pop 5,4 -> dq=[6]                max 6
 i=7 (7):  pop 6 -> dq=[7]                  max 7
 result: [3 3 5 5 6 7]
~~~
**Why it's correct:** an older element that is **≤ a newer element** will expire sooner and is never larger, so it can never be the window maximum again ⇒ safe to discard.

### Minimum window substring trace 🔴
~~~
 s = "ADOBECODEBANC"  t = "ABC"      need[A]=need[B]=need[C]=1   missing=3
 expand until all of A,B,C are in:   "ADOBEC"  missing=0 -> record len 6
 shrink: drop 'A' -> need[A]=1>0 -> missing=1 -> stop shrinking, keep expanding
 ... later window "BANC" len 4 is the shortest
 need[c]-- on add:  value > 0 BEFORE the decrement means the character was still needed (missing--)
 ++need[c] on remove: value > 0 AFTER the increment means the window just lost a needed character (missing++)
~~~

### Why atMost(K) − atMost(K−1) = exactly K 🔴
~~~
 atMost(K)   counts subarrays with distinct <= K
 atMost(K-1) counts subarrays with distinct <= K-1
 difference  = subarrays with distinct == K
 atMost itself is a plain monotonic window: every subarray ending at right with start in [left,right] is valid
~~~

### Prefix sum + HashMap (negatives) 🔴
~~~
 P[0]=0, P[i]=a[0]+...+a[i-1]        subarray (i..j-1) sum = P[j] - P[i]
 want sum == K  =>  P[i] == P[j] - K
 scan j: ans += count of earlier prefixes equal to (P[j]-K); then record P[j]
 seed map {0:1}: handles subarrays that start at index 0
~~~

### Shortest subarray with sum >= K (deque over prefix sums) 🔴
~~~
 deque keeps indices with INCREASING prefix sums
 pop front while P[j]-P[front] >= K : the front can't give a shorter answer with later j (answer only longer)
 pop back  while P[j] <= P[back]    : a later start with a smaller-or-equal prefix dominates the earlier one
 each index pushed/popped once -> O(n)
~~~

### Fixed window counter: boundary burst 🔴
~~~
 limit 100 per minute, buckets aligned to :00
 100 requests at 12:00:59   -> allowed (bucket 12:00)
 100 requests at 12:01:00   -> allowed (bucket 12:01)  -> 200 requests within 1 second!
 sliding log / counter evaluate the LAST 60s from "now", so the second batch is rejected
~~~

### Sliding window counter estimate 🟡
~~~
 window W, now inside current bucket, fraction f = elapsed / W
 estimate = prevCount * (1 - f) + currCount
 allow if estimate + 1 <= limit       -> O(1) memory, assumes requests uniform inside the previous bucket
~~~

### Ring buffer moving average 🟡
~~~
 buf[k], sum, count
 idx = count % k
 if (count >= k) sum -= buf[idx]
 buf[idx] = v ; sum += v ; count++
 avg = sum / min(count, k)
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Window state structures 🔴
| Need | Structure | Update | Query | Use |
|---|---|---|---|---|
| Sum / count | variable | O(1) | O(1) | basic windows |
| Max or min of window | **monotonic deque** | amortised O(1) | O(1) | window maximum |
| Max and min | two deques | amortised O(1) | O(1) | range limit |
| Coverage of a multiset | counts + missing counter | O(1) | O(1) | minimum window |
| Median of window | two heaps / sorted multiset | O(log k) | O(1) | harder variant |
| Event times | deque of timestamps | amortised O(1) | O(1) | rate limiter |

### Window max: deque vs heap vs brute force 🔴
| | Brute force | Max-heap with lazy deletion | Monotonic deque |
|---|---|---|---|
| Time | O(n·k) | O(n log n) | **O(n)** |
| Space | O(1) | O(n) | O(k) |
| Complexity of code | trivial | medium | medium |
| **Use** | tiny k | when keys aren't index-ordered | **default** |

### Counting techniques 🔴
| Goal | Technique |
|---|---|
| Subarrays with sum = K, any values | prefix sum + HashMap |
| Subarrays with at most K distinct | window, add §right-left+1§ |
| Subarrays with exactly K distinct | atMost(K) − atMost(K−1) |
| Subarrays with product < K | window with product |
| Longest subarray with sum = K | prefix + first-seen index map |
| Shortest subarray sum ≥ K with negatives | deque over prefix sums |

### Rate limiting algorithms 🔴
| | Fixed window | Sliding log | Sliding counter | Token bucket |
|---|---|---|---|---|
| Accuracy | boundary bursts (2×) | exact | approximate | exact average rate, bursts to capacity |
| Memory per key | O(1) | O(limit) | O(1) | O(1) |
| CPU | O(1) | amortised O(1) | O(1) | O(1) |
| Burst behaviour | edge bursts | none beyond limit | smoothed | controlled burst |
| **Choose when** | cheap, coarse limits | strict limits, small N | high scale, tolerance for error | APIs allowing bursts |

### Time-window flavours (streaming) 🟡
| | Tumbling | Sliding (hopping) | Session |
|---|---|---|---|
| Overlap | none | yes | by inactivity gap |
| Typical | per-minute totals | rolling 5-min average every 1 min | user sessions |

### Single-node vs distributed limiting 🟡
| | In-memory | Redis-based |
|---|---|---|
| Consistency | per node | global per key |
| Latency | ~ns | network RTT |
| Atomicity | locks/atomics | Lua script or sorted set + atomic ops |
| Failure mode | uneven limits across nodes | Redis outage policy (fail open/closed) |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Deque stores indices, not values;** front = current window extremum.
- **Window max steps:** evict front if out of window → pop back while worse → push → read front when full.
- **Minimum window:** §if (need[c]-- > 0) missing--§ on add; §if (++need[c] > 0) missing++§ on remove; shrink while §missing == 0§.
- **Exactly K = atMost(K) − atMost(K−1).**
- **Counting subarrays: add §right - left + 1§** after restoring validity.
- **Negatives ⇒ prefix sums.** Exact sum: HashMap with §{0:1}§. Shortest with sum ≥ K: deque on prefix sums. Plain windows are **wrong** here.
- **Use §long§** for prefix sums and products.
- **Fixed window rate limiter allows up to 2× the limit** around a boundary.
- **Sliding log:** evict §ts <= now - window§, then check §size < limit§, then add. Make it atomic (§synchronized§/lock/Lua).
- **Use §System.nanoTime§** (monotonic) or an injected clock for window logic, not wall-clock arithmetic that can jump.

### Important 🟡
- Product window: guard §K <= 1§ (no positive-integer product < 1).
- Deque pop rule for duplicates: popping on §<=§ keeps the deque strictly decreasing.
- Two-deque window: evict a deque's front only if it equals the removed index.
- Longest subarray with sum = K stores the **first** index per prefix; counting stores **counts**.
- Sliding window counter is an **estimate**; document the approximation.
- Per-key limiter state needs **TTL/cleanup**, otherwise memory leaks per user/IP.
- Rate limiters should return remaining quota and reset time (HTTP 429 with §Retry-After§).
- Median of a window needs two heaps/multiset, not a deque.

### Good to know 🟢
- Window maximum with a heap is O(n log n); the deque is O(n).
- Redis limiters use a sorted set (ZADD/ZREMRANGEBYSCORE/ZCARD) in a Lua script for atomicity.
- Token bucket permits bursts, sliding window does not.
- Java: §ArrayDeque§ is faster than §LinkedList§ as a deque and disallows nulls.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Problem | Technique | Time | Space |
|---|---|---|---|
| Sliding window maximum | monotonic deque | **O(n)** | O(k) |
| Minimum window substring | counts + missing | **O(n + m)** | O(Σ) |
| Subarrays with exactly K distinct | atMost twice | **O(n)** | O(Σ)/O(K) |
| Subarray product < K | window | **O(n)** | O(1) |
| Subarray sum = K (negatives) | prefix + HashMap | **O(n)** | O(n) |
| Shortest subarray sum ≥ K (negatives) | deque on prefix | **O(n)** | O(n) |
| Longest with max − min ≤ limit | two deques | **O(n)** | O(n) |
| Moving average | ring buffer | O(1) per update | O(k) |
| Rate limiter log | timestamp deque | amortised O(1) | O(limit) per key |
| Rate limiter fixed/counter | counters | O(1) | O(1) per key |

(Σ = alphabet size.)

### Why the deque is amortised O(1) 🔴
Each index is **pushed once** and **popped at most once** (from either end) ⇒ total O(n) regardless of how many pops one step triggers.

### Backend view 🟡
| Dimension | Consideration |
|---|---|
| **CPU** | O(1) amortised per event; avoid boxing (use int arrays as deque in hot paths) |
| **Memory** | per-key state × number of keys: sliding log is O(limit) per key, the dominant cost under many keys |
| **Latency** | in-memory limiter ~ microseconds; Redis adds a network hop |
| **Contention** | a single lock per key; shard or use atomics/LongAdder-style counters for hot keys |
| **Scalability** | approximate counters scale best; logs scale worst |

### Performance habits 🟡
- Prefer primitive int arrays for deques in tight loops (§ArrayDeque<Integer>§ is fine for interviews).
- Reuse count arrays; avoid substring creation.
- Bound limiter memory (TTL, max keys, LRU of keys).
- Batch metric updates; use bucketed counters for coarse time windows.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Sliding window maximum 🔴
~~~java
int[] maxSlidingWindow(int[] a, int k) {              // precondition: 1 <= k <= a.length
    int n = a.length;
    int[] res = new int[n - k + 1];
    Deque<Integer> dq = new ArrayDeque<>();           // indices, values decreasing
    for (int i = 0; i < n; i++) {
        if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();          // out of window
        while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();       // dominated
        dq.offerLast(i);
        if (i >= k - 1) res[i - k + 1] = a[dq.peekFirst()];
    }
    return res;
}
~~~

### 2. Minimum window substring 🔴
~~~java
String minWindow(String s, String t) {
    if (t.isEmpty() || s.length() < t.length()) return "";
    int[] need = new int[128];
    for (char c : t.toCharArray()) need[c]++;
    int missing = t.length(), left = 0, bestLen = Integer.MAX_VALUE, bestStart = 0;
    for (int right = 0; right < s.length(); right++) {
        if (need[s.charAt(right)]-- > 0) missing--;
        while (missing == 0) {
            if (right - left + 1 < bestLen) { bestLen = right - left + 1; bestStart = left; }
            if (++need[s.charAt(left++)] > 0) missing++;
        }
    }
    return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
}
~~~

### 3. Subarrays with exactly K distinct 🔴
~~~java
int subarraysWithKDistinct(int[] a, int k) { return atMost(a, k) - atMost(a, k - 1); }

int atMost(int[] a, int k) {
    if (k < 0) return 0;
    Map<Integer, Integer> cnt = new HashMap<>();
    int left = 0, res = 0;
    for (int right = 0; right < a.length; right++) {
        cnt.merge(a[right], 1, Integer::sum);
        while (cnt.size() > k) {
            int x = a[left++];
            if (cnt.merge(x, -1, Integer::sum) == 0) cnt.remove(x);
        }
        res += right - left + 1;
    }
    return res;
}
~~~

### 4. Subarray product less than K (positives) 🟡
~~~java
int numSubarrayProductLessThanK(int[] a, int k) {
    if (k <= 1) return 0;
    long prod = 1;
    int left = 0, res = 0;
    for (int right = 0; right < a.length; right++) {
        prod *= a[right];
        while (prod >= k) prod /= a[left++];
        res += right - left + 1;
    }
    return res;
}
~~~

### 5. Subarray sum equals K (negatives allowed) 🔴
~~~java
int subarraySum(int[] a, int k) {
    Map<Long, Integer> seen = new HashMap<>();
    seen.put(0L, 1);                                  // empty prefix
    long prefix = 0;
    int count = 0;
    for (int x : a) {
        prefix += x;
        count += seen.getOrDefault(prefix - k, 0);
        seen.merge(prefix, 1, Integer::sum);
    }
    return count;
}
~~~

### 6. Shortest subarray with sum ≥ K (negatives allowed) 🔴
~~~java
int shortestSubarray(int[] a, int k) {
    int n = a.length;
    long[] p = new long[n + 1];
    for (int i = 0; i < n; i++) p[i + 1] = p[i] + a[i];
    Deque<Integer> dq = new ArrayDeque<>();           // indices with increasing prefix sums
    int best = Integer.MAX_VALUE;
    for (int j = 0; j <= n; j++) {
        while (!dq.isEmpty() && p[j] - p[dq.peekFirst()] >= k) best = Math.min(best, j - dq.pollFirst());
        while (!dq.isEmpty() && p[j] <= p[dq.peekLast()]) dq.pollLast();
        dq.offerLast(j);
    }
    return best == Integer.MAX_VALUE ? -1 : best;
}
~~~

### 7. Longest subarray with |max − min| ≤ limit (two deques) 🟡
~~~java
int longestSubarrayLimit(int[] a, int limit) {
    Deque<Integer> maxD = new ArrayDeque<>(), minD = new ArrayDeque<>();   // indices
    int left = 0, best = 0;
    for (int right = 0; right < a.length; right++) {
        while (!maxD.isEmpty() && a[maxD.peekLast()] <= a[right]) maxD.pollLast();
        maxD.offerLast(right);
        while (!minD.isEmpty() && a[minD.peekLast()] >= a[right]) minD.pollLast();
        minD.offerLast(right);
        while (a[maxD.peekFirst()] - a[minD.peekFirst()] > limit) {
            left++;
            if (maxD.peekFirst() < left) maxD.pollFirst();
            if (minD.peekFirst() < left) minD.pollFirst();
        }
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 8. Sliding window log rate limiter (thread-safe, injectable clock) 🔴
~~~java
class SlidingWindowLogLimiter {
    private final int limit;
    private final long windowNanos;
    private final Deque<Long> timestamps = new ArrayDeque<>();

    SlidingWindowLogLimiter(int limit, long windowMillis) {
        this.limit = limit;
        this.windowNanos = windowMillis * 1_000_000L;
    }

    synchronized boolean allow(long nowNanos) {       // pass System.nanoTime() (or a test clock)
        while (!timestamps.isEmpty() && nowNanos - timestamps.peekFirst() >= windowNanos) timestamps.pollFirst();
        if (timestamps.size() >= limit) return false;
        timestamps.offerLast(nowNanos);
        return true;
    }
}
~~~

### 9. Fixed window counter (shows the boundary burst) 🟡
~~~java
class FixedWindowLimiter {
    private final int limit;
    private final long windowMillis;
    private long windowStart = Long.MIN_VALUE;
    private int count;

    FixedWindowLimiter(int limit, long windowMillis) { this.limit = limit; this.windowMillis = windowMillis; }

    synchronized boolean allow(long nowMillis) {
        long bucket = Math.floorDiv(nowMillis, windowMillis) * windowMillis;
        if (bucket != windowStart) { windowStart = bucket; count = 0; }
        if (count >= limit) return false;
        count++;
        return true;
    }
}
~~~

### 10. Moving average (ring buffer) 🟡
~~~java
class MovingAverage {
    private final int[] buf;
    private long sum;
    private int count;

    MovingAverage(int size) { buf = new int[size]; }

    double next(int v) {
        int idx = count % buf.length;
        if (count >= buf.length) sum -= buf[idx];
        buf[idx] = v;
        sum += v;
        count++;
        return (double) sum / Math.min(count, buf.length);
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
                        { q: "Sliding window maximum: how do you do it in O(n)?", a: "Monotonic deque of indices with decreasing values. Per element: evict the front if it left the window, pop the back while its value ≤ the new value, push the new index, read the front as the maximum once the window is full. Each index is pushed and popped once ⇒ **O(n) time, O(k) space.**", follow: ["Why store indices?", "Why O(n) not O(nk)?"] },
                        { q: "Why does the monotonic deque keep only decreasing values?", a: "An older element that is ≤ a newer one expires earlier and is never larger, so it can never be the maximum of any future window. Discarding it loses nothing.", follow: ["What about equal values?"] },
                        { q: "Moving average from a data stream.", a: "Ring buffer of size k with a running sum: subtract the overwritten value if full, add the new one, divide by min(count, k). **O(1) per update, O(k) memory.** Use a §long§ sum.", follow: ["Time-based moving average?"] },
                        { q: "Fixed window vs sliding window rate limiter?", a: "A fixed window counts per aligned bucket: cheap, but allows up to 2× the limit around a boundary. A sliding window (log or counter) evaluates the last W seconds from now, so bursts across boundaries are limited.", follow: ["Memory cost of each?"] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Minimum Window Substring.", a: "Count array §need§ and a §missing§ counter. On add: §if (need[c]-- > 0) missing--§. While §missing == 0§: record and shrink with §if (++need[s[left]] > 0) missing++§. Extra characters drive counts negative, which is fine. **O(|s| + |t|) / O(Σ).**", follow: ["Why do counts go negative?", "Unicode?"] },
                        { q: "Subarrays with exactly K distinct integers.", a: "atMost(K) − atMost(K−1), where atMost uses a window with a distinct counter and adds §right − left + 1§ per step. **O(n).** Exactly-K itself isn't monotonic, which is why we subtract.", follow: ["Why add right-left+1?"] },
                        { q: "Subarray Product Less Than K (positives).", a: "Window with a running product; shrink while product ≥ K; add §right − left + 1§. Guard §K ≤ 1§. Use §long§ for the product. **O(n) / O(1).**", follow: ["What if zeros/negatives?"] },
                        { q: "Subarray Sum Equals K with negatives.", a: "A window fails; use prefix sums with a HashMap of counts seeded with {0:1}. For each prefix §P§, add §map[P − K]§ then record §P§. **O(n) / O(n).**", follow: ["Longest such subarray?"] },
                        { q: "Longest subarray with max − min ≤ limit.", a: "Two monotonic deques (decreasing for max, increasing for min). Shrink while front-max − front-min > limit, evicting deque fronts that fall out. **O(n).** Alternative: sorted multiset with O(n log n).", follow: ["Compare with TreeMap approach."] },
                        { q: "Implement a sliding window log rate limiter.", a: "Deque of timestamps. On each request: drop timestamps older than the window, reject if size ≥ limit, otherwise add the timestamp. Make it atomic (synchronized/lock) and use a monotonic clock. **Amortised O(1), O(limit) memory per key.**", follow: ["How would you test it?", "Memory under many keys?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Shortest Subarray with Sum at Least K (with negatives).", a: "Prefix sums + a deque of indices with increasing prefix values. For each j: while §P[j] − P[front] ≥ K§ record and pop front (later j only gives longer); while §P[j] ≤ P[back]§ pop back (a later, smaller prefix dominates); push j. Use §long§. **O(n).** A plain window fails because shrinking doesn't monotonically reduce the sum.", follow: ["Why pop the back?", "Why is popping the front safe?"] },
                        { q: "Why can't the plain shortest-subarray window handle negatives?", a: "When the sum drops below K after a negative element, it may recover later with a start we already discarded. The deque keeps all still-useful starts (those with strictly smaller prefix).", follow: ["Counter-example?"] },
                        { q: "Sliding window median.", a: "Needs order statistics: two heaps with lazy deletion, or a sorted structure (e.g. TreeMap with counts / indexed multiset). **O(n log k).** A monotonic deque can't give the median.", follow: ["How do you delete from a heap?"] },
                        { q: "How would you count subarrays with at least K distinct elements?", a: "Total subarrays − subarrays with at most K−1 distinct: n(n+1)/2 − atMost(K−1). The same atMost building block.", follow: ["Exactly K or at most K?"] },
                        { q: "Why does the minimum-window shrink condition use ++need[c] > 0?", a: "After incrementing, a positive count means the window now has fewer copies of c than required, so one requirement became unsatisfied: missing++. A count ≤ 0 means c was extra.", follow: ["Walk through t = \"AAB\"."] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Design a rate limiter for an API (100 req/min per user).", a: "Choose the algorithm: sliding window log (exact, O(limit) per user), sliding window counter (approximate, O(1)) or token bucket (burst-friendly). Per-user state in a concurrent map (or Redis), atomic updates, TTL for idle users, 429 + Retry-After. For multiple nodes use Redis with a Lua script (sorted set or counters) so the check-and-increment is atomic.", follow: ["Fail open or closed if Redis is down?", "Hot keys?"] },
                        { q: "How do you rate-limit across multiple application nodes?", a: "Centralised store (Redis) with atomic scripts; or per-node limits with the global limit divided across nodes (less accurate); or sticky routing by key. Trade accuracy against latency and availability.", follow: ["Clock skew?"] },
                        { q: "Compute p95 latency over the last 5 minutes continuously.", a: "Exact percentiles need all samples in the window (sorted structure or two heaps); at scale use histograms/sketches (HDR histogram, t-digest) per time bucket and merge buckets in the window.", follow: ["Why not average buckets' percentiles?"] },
                        { q: "Detect more than N failed logins per account in 10 minutes.", a: "Per-account deque of failure timestamps (sliding log) or a counter with expiry; on each failure evict old timestamps and compare size to N; lock or challenge the account. Bound memory with TTL.", follow: ["Distributed attackers across IPs?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Rate limiter lets traffic spikes through at minute boundaries",
                    body: `**Problem:** downstream sees 2× the allowed load right at :00 each minute.

**Possible causes**
- Fixed window counter resets at aligned boundaries.

**Investigation**
- Plot requests per second around boundaries; replay traffic through a sliding-window simulator.

**Solutions**
- Sliding window log or counter; or token bucket with a small burst capacity.

**Trade-offs:** log costs O(limit) memory per key; counters approximate.`
                },
                {
                    title: "Rate limiter memory grows without bound",
                    body: `**Problem:** heap grows over days; timestamp queues and per-key maps dominate.

**Possible causes**
- Per-key state never evicted; timestamps not trimmed when no traffic arrives; very large limits with the log algorithm.

**Investigation**
- Heap dump: count limiter entries and queue sizes; check key cardinality (IPs, user ids).

**Solutions**
- TTL or LRU eviction for idle keys (Caffeine), trim on every call, switch to counter-based algorithm for large limits, cap key count.

**Trade-offs:** evicting state resets a user's quota, which is usually acceptable.`
                },
                {
                    title: "Limiter is inaccurate or racy under concurrency",
                    body: `**Problem:** more requests pass than the limit, or counts go negative.

**Possible causes**
- Check-then-act without atomicity (read count, then increment), non-thread-safe deque, multiple nodes each keeping local state.

**Investigation**
- Stress test with many threads; compare allowed count with limit.

**Solutions**
- Synchronise per key or use atomic operations; for multi-node use Redis Lua scripts so check and update are one atomic step.

**Trade-offs:** locks add contention on hot keys; shard or use approximate counters for them.`
                },
                {
                    title: "Window logic breaks when the system clock changes",
                    body: `**Problem:** after an NTP adjustment limits stop working or requests are blocked for hours.

**Possible causes**
- Using wall-clock time for elapsed calculations; time moving backwards produces negative differences.

**Investigation**
- Correlate failures with clock adjustments; unit test with a controllable clock.

**Solutions**
- Use a monotonic clock (§System.nanoTime§) for elapsed time and inject a clock abstraction for tests; treat backwards time defensively.

**Trade-offs:** monotonic time isn't comparable across JVMs/nodes; shared stores need their own time source.`
                },
                {
                    title: "Sliding window max/avg over a huge stream is too slow or memory hungry",
                    body: `**Problem:** metrics service computing max/avg over 15-minute windows per series consumes too much CPU and heap.

**Possible causes**
- Storing all raw points, scanning the window per event, boxed collections.

**Investigation**
- Profile allocation and CPU; measure points per window and series cardinality.

**Solutions**
- Monotonic deque for max/min; running sums for averages; bucket the window (per-second or per-minute aggregates) and merge buckets; use primitive arrays.

**Trade-offs:** bucketing loses sub-bucket precision; deque needs per-point memory in the window.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "Store values in the monotonic deque." | Store **indices** so you can evict by window position. |
| "The deque makes it O(n log n)." | Each index enters/leaves once: **O(n)**. |
| "Minimum window: missing counts every character." | Only **needed** characters count: check §need[c]-- > 0§. |
| "Counts must never go negative." | Negative counts mark extra characters: expected. |
| "Exactly-K needs its own window." | atMost(K) − atMost(K−1). |
| "A window works for sum = K with negatives." | Use prefix sums + HashMap. |
| "Forgetting the seed {0:1}." | Subarrays starting at index 0 would be missed. |
| "int prefix sums are fine." | Use §long§; overflow is common. |
| "Product window with K = 1 is fine." | Guard §K ≤ 1§: shrinking would pass the left pointer. |
| "Fixed window limiter is exact." | Allows up to 2× the limit across a boundary. |
| "Rate limiter check then increment separately." | Race condition: make check-and-update atomic. |
| "Never evicting limiter state." | Memory leak: TTL for idle keys and trim old timestamps. |
| "Using wall-clock for window math." | Use a monotonic clock / injected clock. |
| "Sliding counter is exact." | It assumes uniform distribution in the previous bucket: approximate. |
| "A heap gives window max at the same cost." | Needs lazy deletion and costs O(log n). |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify (values sign? duplicates? stream or array?) → Brute force → Why a plain window fails or needs extra state → Data structure → Invariant → Code → Dry run → Complexity → Edge cases**

### Example: "Sliding window maximum."
**⛔ Weak answer**
> "I'll use a heap or just loop over each window."

Why weak: O(n log n) or O(nk), no insight into the monotonic invariant.

**✅ Strong answer**
> "Brute force is O(nk). A max-heap gives O(n log n) with lazy deletion. We can do O(n): keep a deque of indices whose values are decreasing, so the front is the maximum. For each new element I first drop the front if it has left the window, then pop from the back every element that is less than or equal to the new one, because the newer element is at least as large and will stay in the window longer, so those can never be a maximum again. After pushing the index, once the first k elements have been seen, the front is the answer. Every index is pushed and popped at most once, so it's O(n) time and O(k) space. Edge cases: k = 1, k = n, duplicates, and k larger than n which I'd validate up front."

### Example: rate limiter design
> "I'd start by clarifying the limit, granularity (per user/IP/key) and whether we need exactness. A fixed window is simplest but allows 2× bursts at boundaries. A sliding window log is exact with O(limit) memory per key, and a sliding window counter approximates with O(1) memory. For multi-node deployments I'd use Redis with an atomic Lua script. I'd also add TTLs for idle keys, return 429 with Retry-After, and use a monotonic or injected clock for testability."

### Drills
- **Dry-run** the deque on an array with duplicates and a decreasing run.
- **Explain** why §need[c]-- > 0§ is the right test in minimum window.
- **Contrast** at-most vs exactly and why the subtraction works.
- **State** the failure reason of plain windows with negatives, then name the fix.
- **Talk through** a rate limiter's concurrency and memory behaviour.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **API rate limiting** per user/IP/API key (log, counter, token bucket).
- **Login/fraud velocity checks:** N failures or transactions in a rolling window.
- **Real-time dashboards:** rolling max/min/avg over the last N minutes.
- **Throttling** of outbound calls to third-party APIs.

### Production use cases 🟡
- **Log analysis:** shortest log segment containing all required event types (minimum window).
- **Anomaly detection:** moving averages and standard deviations over windows.
- **Autoscaling:** decisions on sustained utilisation across a window.

### Architectural use cases 🟡
- Stream processing windows (tumbling, hopping/sliding, session) in Kafka Streams/Flink.
- Redis-backed distributed limiters (sorted sets, Lua scripts).
- API gateways (Kong, Envoy, Spring Cloud Gateway) with sliding window or token bucket plugins.
- Resilience4j rate limiter/bulkhead configuration for outbound calls.

### Performance use cases 🟡
- Constant-time maintenance of window extrema with deques; bucketed aggregates to reduce per-event cost; primitive-array deques for hot paths.

### Failure scenarios ⚠️
- Boundary bursts from fixed windows, memory growth from per-key state, races in check-and-increment, clock jumps, hot-key contention, Redis outage policy (fail open vs closed), approximate limiter surprises.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Monotonic deque (window max)
Indices, values **decreasing**. Per i: evict front if ≤ i−k · pop back while a[back] ≤ a[i] · push i · if i ≥ k−1 answer a[front]. **O(n).**

### ⚡ Minimum window substring
need[] + missing. add: §if (need[c]-- > 0) missing--§. while missing==0: record, remove: §if (++need[c] > 0) missing++§.

### ⚡ Counting
Add §right−left+1§ per step · **exactly K = atMost(K) − atMost(K−1)** · product < K needs guard K ≤ 1.

### ⚡ Negatives
Sum = K → **prefix + HashMap {0:1}** · shortest sum ≥ K → **deque on prefix sums** (pop front on success, pop back if prefix ≤) · use long.

### ⚡ Two deques
max − min ≤ limit: decreasing deque + increasing deque, shrink and evict fronts by index.

### ⚡ Rate limiting
Fixed window: cheap, **2× boundary burst** · sliding log: exact, O(limit)/key · sliding counter: prev×(1−f)+cur approx · token bucket: bursts. Atomic updates, TTL for keys, monotonic clock, 429 + Retry-After.

### ⚡ Traps
Values instead of indices · missing counter logic · no {0:1} seed · int overflow · racy limiter · unbounded state.

### 🎯 Critical questions
1. Why deque is O(n). 2. Minimum window counters. 3. Exactly K. 4. Why windows fail with negatives. 5. Fixed vs sliding limiter. 6. Distributed limiter.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SLIDING WINDOW (ADVANCED): ONE-PAGE SHEET (Java)
==============================================================================
WINDOW MAX   deque of INDICES, values decreasing
             i: if front<=i-k pollFirst ; while a[last]<=a[i] pollLast ; offer(i) ; if i>=k-1 res=a[front]
             O(n): each index in once, out once
MIN WINDOW   need[128], missing=|t|
             add:    if (need[c]-- > 0) missing--
             while missing==0: record; remove: if (++need[s[left++]] > 0) missing++
COUNTING     atMost(K): res += right-left+1 ; exactly K = atMost(K) - atMost(K-1)
             product<K: shrink while prod>=K ; guard K<=1 ; long prod
NEGATIVES    sum==K   : prefix + HashMap seeded {0:1}   count += map[P-K]
             sum>=K shortest : deque of prefix indices (increasing P) ; pop front while P[j]-P[f]>=K ; pop back while P[j]<=P[b]
             use long prefix sums
TWO DEQUES   max-min<=limit : decreasing + increasing deque ; evict fronts when index < left
RING BUFFER  idx=count%k ; if full sum-=buf[idx] ; buf[idx]=v ; sum+=v ; avg=sum/min(count,k)

RATE LIMITERS
  fixed window     O(1)       2x burst at boundary
  sliding log      exact      O(limit)/key  : evict ts<=now-W ; size<limit ; add   (atomic!)
  sliding counter  approx     prev*(1-f)+cur
  token bucket     bursts to capacity, steady refill rate
  rules: monotonic clock, per-key TTL, 429 + Retry-After, Redis Lua for multi-node

CRITICAL MISTAKES
  - deque of values not indices           - missing counter on non-needed chars
  - no {0:1} seed / int overflow          - non-atomic check-then-increment
  - unbounded limiter state               - wall-clock math
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Monotonic deque and sliding window maximum.
- Minimum window substring (need[] + missing).
- atMost(K) and exactly K; counting with §right − left + 1§.
- Why plain windows fail with negatives; prefix sum + HashMap for sum = K.
- Rate limiting algorithms and the fixed-window boundary burst.

### 🟡 P1: Strongly recommended
- Shortest subarray with sum ≥ K via deque on prefix sums.
- Two-deque windows (max − min ≤ limit).
- Thread-safe sliding window log limiter; moving average ring buffer.
- Product < K and other counting variants.
- Distributed limiting with Redis (Lua, sorted sets).

### 🟢 P2: Advanced differentiators
- Sliding window counter estimate and token bucket comparison.
- Window median (two heaps / ordered multiset).
- Percentile windows with histograms/sketches.
- Streaming window semantics (tumbling, hopping, session).

### ⚪ P3: Specialised
- Approximate sketches (count-min), exponentially decayed windows.
- Adaptive rate limiting/backpressure and fairness (weighted limits).
- Out-of-order events and watermarks in stream processors.`
        }
    ],

    flashcards: [
        { q: "What does the monotonic deque store for window max?", a: "Indices of elements with values in decreasing order; the front is the window maximum." },
        { q: "Window max: when do you pop from the back?", a: "While the back value is <= the new element; they can never be the max again." },
        { q: "Window max: when do you pop from the front?", a: "When the front index is <= i - k (outside the window)." },
        { q: "Why is window max with a deque O(n)?", a: "Each index is pushed once and popped at most once." },
        { q: "Minimum window: what is 'missing'?", a: "The number of required characters (with multiplicity) not yet covered by the window." },
        { q: "Minimum window: add rule?", a: "if (need[c]-- > 0) missing--." },
        { q: "Minimum window: remove rule?", a: "if (++need[c] > 0) missing++." },
        { q: "Why can need[] counts go negative?", a: "Extra characters beyond what is required; they don't affect missing." },
        { q: "How to count subarrays with exactly K distinct?", a: "atMost(K) - atMost(K - 1)." },
        { q: "What do you add per step when counting valid subarrays ending at right?", a: "right - left + 1." },
        { q: "Subarray product < K: guard condition?", a: "If K <= 1 return 0 (otherwise the left pointer passes right)." },
        { q: "Subarray sum = K with negatives: technique?", a: "Prefix sums with a HashMap of counts, seeded with {0:1}." },
        { q: "Why seed the map with {0:1}?", a: "To count subarrays that start at index 0." },
        { q: "Shortest subarray with sum >= K (negatives): structure?", a: "A deque of prefix-sum indices with increasing prefix values." },
        { q: "In that problem why pop the back when P[j] <= P[back]?", a: "A later start with a smaller or equal prefix gives a shorter or equal subarray, so the earlier one is dominated." },
        { q: "Why pop the front on success?", a: "Any later end would only produce a longer subarray from that start." },
        { q: "Two-deque window: what do the deques hold?", a: "A decreasing deque (max) and an increasing deque (min), both of indices." },
        { q: "Fixed window rate limiter flaw?", a: "Boundary bursts: up to 2x the limit across two adjacent windows." },
        { q: "Sliding window log: steps?", a: "Evict timestamps older than the window, reject if size >= limit, else add the timestamp." },
        { q: "Sliding window counter estimate?", a: "prevCount * (1 - elapsedFraction) + currCount." },
        { q: "Token bucket vs sliding window?", a: "Token bucket permits controlled bursts at a steady refill rate; sliding windows enforce a strict count over the last W." },
        { q: "Why use a monotonic clock for limiters?", a: "Wall-clock can jump (NTP), breaking elapsed-time arithmetic; use System.nanoTime or an injected clock." },
        { q: "How to make a multi-node rate limiter atomic?", a: "Centralised store (Redis) with a Lua script that checks and updates in one step." },
        { q: "How do you compute a window median?", a: "Two heaps with lazy deletion or an ordered multiset; a monotonic deque cannot." }
    ],

    checklist: {
        Beginner: [
            "I can explain why a plain sliding window needs non-negative numbers for sum constraints.",
            "I can implement a moving average with a running sum or ring buffer.",
            "I know the difference between fixed and sliding rate limiting windows.",
            "I understand what a deque is and why ArrayDeque is preferred in Java."
        ],
        Intermediate: [
            "I can implement sliding window maximum with a monotonic deque.",
            "I can implement minimum window substring with need[] and missing.",
            "I can count subarrays with exactly K distinct using atMost.",
            "I can solve subarray sum equals K with prefix sums and a HashMap."
        ],
        "Interview-ready": [
            "I can justify the deque invariant and the O(n) bound.",
            "I can solve shortest subarray with sum >= K with negatives.",
            "I can solve longest subarray with max-min <= limit using two deques.",
            "I can implement a thread-safe sliding window log limiter with an injectable clock.",
            "I can compare fixed window, sliding log, sliding counter and token bucket."
        ],
        Strong: [
            "I can design a distributed rate limiter with Redis and discuss failure modes.",
            "I can choose between exact windows, bucketed aggregates and sketches at scale.",
            "I can reason about clock issues, hot keys, and memory bounds in limiters.",
            "I can fuzz-test window algorithms against brute-force implementations."
        ]
    }
});
