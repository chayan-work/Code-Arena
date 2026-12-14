import { sheet } from "./util";

// Cheat sheet 1 of 2 for "DSA: Sliding Window". Java solutions; the "interview questions" are the classic problems.
// § = backtick, ~~~ = code fence.
export const slidingWindowTemplates = sheet({
    id: "sliding-window-templates",
    module: "DSA: Sliding Window (1 of 2)",
    title: "Sliding Window: Fixed & Variable Window Templates",
    blurb: "When a window applies (and when it silently fails), the fixed, longest-valid and shortest-valid templates, state tracking with sums/counters/frequency arrays, and the classic substring and subarray problems.",
    minutes: 50,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** the sliding window technique maintains a **contiguous range** §[left, right]§ of an array or string and **moves** it across the data, updating a running summary (sum, counts, distinct elements) incrementally instead of recomputing it from scratch.

**Why it exists:** brute force checks every subarray/substring: O(n²) (or O(n³) when each check is O(n)). A window reuses work: **each element enters the window once and leaves once**, so the whole scan is **O(n)**.

**Where it's used:** subarray/substring optimisation problems; and in real systems: moving averages, rate limiting (sliding window counters), burst detection, streaming metrics, network flow control.

**Why interviewers care:** it's one of the most frequent patterns in coding rounds for strings and arrays. The hard part is **recognising it, choosing the right template, and knowing when it doesn't apply** (negative numbers, non-contiguous selections).

**What a 3-5 year developer must know:** the three templates (fixed, longest valid, shortest valid), how to maintain state in O(1) per move, the "why is it O(n)?" argument, the conditions for correctness, and the standard problems: max sum of size k, longest substring without repeats, at most K distinct, character replacement, permutation/anagram windows, flip-k-zeros.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Recognising window problems and the monotonic condition | 🔴 P0 |
| B | Fixed-size window template | 🔴 P0 |
| C | Variable window: longest valid and shortest valid templates | 🔴 P0 |
| D | State tracking: sums, counters, frequency arrays, distinct counts | 🔴 P0 |
| E | When windows fail (negatives, non-contiguous, exact sum) | 🔴 P0 |
| F | Complexity argument and common bugs | 🟡 P1 |

> Sheet 2 covers **advanced windows**: monotonic deque, counting subarrays (atMost), minimum window substring, windows with negatives, and streaming/rate-limit windows.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Window** | Contiguous range §[left, right]§ | The unit being optimised | length = §right - left + 1§ | substring "abc" |
| 🔴 **Fixed-size window** | Window of exactly §k§ elements | Simplest template | add new, remove old | max sum of size k |
| 🔴 **Variable-size window** | Size changes to keep a condition true | Most interview problems | expand right, shrink left | longest unique substring |
| 🔴 **Expand / shrink** | Move §right§ forward / §left§ forward | The two moves | neither pointer goes backwards | |
| 🔴 **Window state** | Summary of the window (sum, counts, distinct) | Updated in O(1) | add on expand, subtract on shrink | running sum |
| 🔴 **Validity condition** | What makes the window "good" | Drives shrinking/expanding | must be **monotonic** | sum ≤ K, ≤ K distinct |
| 🔴 **Monotonic condition** | Shrinking only helps / expanding only hurts | Correctness of the technique | breaks with negatives | positive numbers |
| 🔴 **Amortised O(n)** | Each element added once, removed once | Why nested loops are linear | ≤ 2n pointer moves | |
| 🟡 **Frequency array/map** | Counts of characters/values in the window | Distinct/anagram checks | §int[26]§, §int[128]§ or HashMap | |
| 🟡 **Longest vs shortest** | Maximise vs minimise window length | Different answer placement | update after vs inside the shrink loop | |
| 🟡 **Non-shrinking window** | Window length never decreases | Compact trick for "longest" | shift by one instead of shrinking loop | char replacement |
| 🟢 **Subarray vs subsequence** | Contiguous vs order-preserving | Windows only handle contiguous | | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Recognising a window problem 🔴
Signals in the statement:
- **Contiguous** subarray/substring ("subarray", "substring", "consecutive").
- Optimise **longest / shortest / maximum sum / count** under a constraint.
- Constraints like **"at most K distinct"**, **"sum ≤ K"**, **"at most k replacements"**, **"window of size k"**.
- Brute force is "check every start and end".

### When it works (and when it doesn't) 🔴
The window moves forward only, so the condition must be **monotonic**: if a window is invalid, making it **smaller** moves toward valid; if valid, adding elements can only keep or break it in one known direction.
- ✅ Positive numbers with a **sum ≤ K / ≥ K** constraint; counts of distinct elements; character counts; at most k flips.
- ❌ **Negative numbers** with a sum constraint: adding an element can decrease the sum, so shrinking/expanding logic isn't monotonic. Use **prefix sums + HashMap** (exact sum = K) or **monotonic deque on prefix sums** (sheet 2).
- ❌ **Subsequences** (non-contiguous): DP/greedy instead.
- ❌ **Exact sum = K with possible negatives/zeros:** prefix sum + HashMap.

### Template 1: fixed-size window 🔴
~~~java
long sum = 0;
for (int i = 0; i < n; i++) {
    sum += a[i];                          // add the entering element
    if (i >= k - 1) {                     // window [i-k+1, i] is full
        // use the window (update answer)
        sum -= a[i - k + 1];              // remove the element that leaves next
    }
}
~~~

### Template 2: variable window, **longest** valid 🔴
~~~java
int left = 0, best = 0;
for (int right = 0; right < n; right++) {
    add(a[right]);                        // expand
    while (!valid()) remove(a[left++]);   // shrink until valid again
    best = Math.max(best, right - left + 1);   // answer AFTER restoring validity
}
~~~

### Template 3: variable window, **shortest** valid 🔴
~~~java
int left = 0, best = Integer.MAX_VALUE;
for (int right = 0; right < n; right++) {
    add(a[right]);
    while (valid()) {                     // shrink while still valid
        best = Math.min(best, right - left + 1);   // answer INSIDE the loop
        remove(a[left++]);
    }
}
~~~
**Rule of thumb:** *longest* ⇒ record **after** the shrink loop; *shortest* ⇒ record **inside** it.

### Maintaining the window state in O(1) 🔴
| State | Update on add | Update on remove | Used for |
|---|---|---|---|
| Sum | §sum += x§ | §sum -= x§ | sum ≤ K, ≥ target |
| Count of a condition | §if (x == 0) zeros++§ | symmetrical | flip at most k zeros |
| Frequency array/map | §cnt[x]++§ | §cnt[x]--§ | anagrams, permutations |
| Distinct count | §if (cnt[x]++ == 0) distinct++§ | §if (--cnt[x] == 0) distinct--§ | at most K distinct |
| Last-seen index | §left = max(left, last[x] + 1)§ | (jump) | no repeats |
| Max frequency | §maxFreq = max(maxFreq, ++cnt[x])§ | (often not decreased) | character replacement |

### Why it's O(n) 🔴
Both §right§ and §left§ only move **forward** and each moves at most **n** times ⇒ at most **2n** moves in total, even though the loop is nested. The per-move work is O(1) with the right state.

### Strings and character sets 🟡
- Lowercase letters: §int[26]§ (§c - 'a'§); uppercase: §c - 'A'§; ASCII: §int[128]§.
- Unicode/arbitrary values: §HashMap<Character,Integer>§ (remove entries when the count hits 0 if you use §map.size()§ as the distinct count).
- Compare two count arrays with §Arrays.equals§ (O(26)) or maintain a **matches/missing counter** for O(1) checks.

### Variants 🟡
- **Count windows:** number of subarrays with at most K ⇒ add §right - left + 1§ per step; **exactly K = atMost(K) − atMost(K−1)** (sheet 2).
- **Minimum window containing all of T:** shrink while all required counts are satisfied (sheet 2).
- **Window extremum:** max/min of each window needs a monotonic deque (sheet 2).

### Common pitfalls 🔴
- **Off-by-one in length** (§right - left + 1§) and in the fixed-window removal index (§i - k + 1§).
- **Wrong place to update the answer** (before/after shrinking).
- Using **§if§ instead of §while§** when shrinking (one removal may not restore validity), except in deliberate non-shrinking tricks.
- **Leaving zero-count keys** in a map when you rely on §map.size()§.
- **§k > n§**, empty input, §k == 0§, **sum overflow** (use §long§).
- Applying the technique when the condition is **not monotonic** (negatives).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### The window moving over an array 🔴
~~~
 index:   0  1  2  3  4  5  6  7
 a:       2  1  5  2  3  2  7  1         fixed k = 3
 step 1:  [2  1  5]                      sum = 8
 step 2:     [1  5  2]                   sum = 8 - 2 + 2 = 8        (subtract leaving, add entering)
 step 3:        [5  2  3]                sum = 8 - 1 + 3 = 10       <- best so far
 each step costs O(1) instead of re-summing k elements
~~~

### Variable window: longest sum <= 8 (positives) 🔴
~~~
 a = [3 1 2 7 4 2 1 1 5]       K = 8
 r=0: [3]            sum 3     len 1
 r=1: [3 1]          sum 4     len 2
 r=2: [3 1 2]        sum 6     len 3
 r=3: [3 1 2 7]      sum 13 > 8 -> shrink: drop 3 -> 10 -> drop 1 -> 9 -> drop 2 -> 7  =>  [7] len 1
 r=4: [7 4]          sum 11 > 8 -> drop 7 -> [4] sum 4
 r=5: [4 2] 6   r=6: [4 2 1] 7   r=7: [4 2 1 1] 8  len 4   <- best
 r=8: [4 2 1 1 5] 13 -> shrink -> ...
 left never moves back; total pointer moves <= 2n
~~~

### Why shrinking is safe (monotonicity) 🔴
~~~
 positives: if window [l..r] is invalid (sum > K), every window [l'..r'] with l' <= l (larger, still ending at >= r) is also invalid.
 so no smaller left index can ever be useful again for ANY later right -> we can discard left forever
 negatives break this: a later negative could bring sum back down, so discarding left loses valid windows
~~~

### Distinct-count bookkeeping (at most K distinct) 🔴
~~~
 add c:     if (cnt[c]++ == 0)  distinct++          // first occurrence in window
 remove c:  if (--cnt[c] == 0)  distinct--          // last occurrence left the window
 shrink while distinct > K
 with a HashMap: remove the key when its count reaches 0, otherwise size() overstates distinct
~~~

### Last-seen jump (longest substring without repeats) 🔴
~~~
 s = "abcabcbb"     last[c] = last index of c
 right=3 ('a'): last['a']=0 -> left = max(left, 0+1) = 1      window [1..3] = "bca"
 instead of shrinking one by one, jump left straight past the previous occurrence
 max(...) keeps left from moving backwards when the old occurrence is already outside the window
~~~

### Character replacement and the non-shrinking window 🟡
~~~
 window valid if (len - maxFreq) <= k    // chars to replace = everything except the most frequent
 maxFreq only needs to be INCREASED: a stale larger maxFreq can't create a longer false answer,
   because the window only grows when a new maxFreq is achieved
 so: when invalid, slide the window by one (left++) instead of shrinking with a loop
~~~

### Fixed window with anagram checks 🔴
~~~
 need[] = counts of p ; have[] = counts in the current window of size |p|
 add s[i]; if i >= |p|: remove s[i-|p|]
 window is an anagram when have[] equals need[]   (O(26) compare, or track 'matches' in O(1))
~~~

### Choosing between technique families 🟡
~~~
 contiguous + monotonic constraint (positives / counts)  -> sliding window            O(n)
 contiguous + exact sum, negatives allowed               -> prefix sums + HashMap     O(n)
 contiguous + window max/min                             -> sliding window + deque    O(n)
 non-contiguous                                          -> DP / greedy / backtracking
~~~`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Fixed vs variable windows 🔴
| Feature | Fixed-size | Variable (longest) | Variable (shortest) |
|---|---|---|---|
| Window length | exactly §k§ | maximised | minimised |
| Shrink rule | drop one when full | while **invalid** | while **valid** |
| Answer recorded | when full | **after** shrink | **inside** shrink loop |
| Typical problems | max sum size k, anagram windows | longest unique, ≤K distinct | smallest subarray ≥ S |

### Sliding window vs prefix sum vs two pointers vs DP 🔴
| | Sliding window | Prefix sum (+ map) | Opposite-end two pointers | DP |
|---|---|---|---|---|
| Data | contiguous range | contiguous range | sorted pair/triple | overlapping subproblems |
| Negatives allowed | ❌ (sum bounds) | ✅ | n/a | ✅ |
| Exact sum = K | ❌ | ✅ | pair only | possible |
| Time / space | O(n) / O(1)-O(k) | O(n) / O(n) | O(n) / O(1) | varies |
| **Use** | longest/shortest/at most | count/exist exact sums | sorted pair search | subsequences, optimisation |

### State tracking choices 🔴
| State | Best for | Cost |
|---|---|---|
| Running sum | numeric sum constraints | O(1) |
| §int[26]§/§int[128]§ counts | lowercase/ASCII strings | O(1), tiny |
| §HashMap<T,Integer>§ | arbitrary values/Unicode | O(1) avg, remove zero keys |
| Last-seen index array/map | no repeats | O(1) |
| Matches counter | exact anagram/permutation | O(1) per move |
| Two deques | window max and min | O(1) amortised (sheet 2) |

### if vs while when shrinking 🟡
| | §while§ shrink | §if§ shrink (non-shrinking window) |
|---|---|---|
| Window size | can drop a lot | never decreases |
| Correctness argument | restore validity fully | stale max trick |
| Used in | most problems | character replacement, max consecutive ones variants |

### Window answer vs count of windows 🟡
| Goal | What to accumulate |
|---|---|
| Longest/shortest length | best length |
| Number of valid subarrays (at most K) | §+= right - left + 1§ each step |
| Number of subarrays exactly K | atMost(K) − atMost(K−1) |
| Positions of all matches | record §left§ when the window matches |

### Brute force vs window 🔴
| | Brute force | Sliding window |
|---|---|---|
| Time | O(n²) or O(n·k) | O(n) |
| Space | O(1) | O(1) to O(k) |
| Needs monotonic condition | ❌ | ✅ |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Window = contiguous.** Subsequence problems are not window problems.
- **The condition must be monotonic.** With **negative numbers** and a sum constraint, a plain window is **wrong**: use prefix sums + HashMap (exact) or a monotonic deque on prefix sums.
- **Each element enters once and leaves once ⇒ O(n)** even with a nested §while§.
- **Longest ⇒ update the answer after shrinking; shortest ⇒ update inside the shrink loop.**
- **Window length = §right - left + 1§;** fixed window leaving index = §i - k + 1§.
- **Distinct-count bookkeeping:** increment when a count goes 0→1, decrement when 1→0; remove zero keys from maps.
- **Use §long§** for sums; guard §k > n§, §k == 0§, empty input.
- **Frequency arrays** (§int[26]§, §int[128]§) beat HashMaps for characters.
- **Last-seen index jump:** §left = Math.max(left, last[c] + 1)§.
- **Character replacement:** valid if §len - maxFreq <= k§; §maxFreq§ never needs to be decreased.

### Important 🟡
- §while§ (not §if§) when shrinking, except the deliberate non-shrinking trick.
- Windows work for **at most K** counts; for **exactly K** use atMost(K) − atMost(K−1).
- Anagram/permutation windows have **fixed size = |pattern|**.
- Initialise answers correctly: §0§ for longest, §Integer.MAX_VALUE§ (then map to 0/−1) for shortest.
- For "sum ≥ target" the window shrinks while sum ≥ target; for "sum ≤ K" it shrinks while sum > K.
- Strings: use §charAt§ and avoid creating substrings inside the loop (O(n) each).
- The window state must be reversible: every update on add has an inverse on remove.
- If the problem asks for the **subarray itself**, track start index (§left§ at the best moment).
- Circular arrays: double the array (or index modulo n) and use a fixed window of size n.

### Good to know 🟢
- Flip-k-zeros, at-most-k-distinct and "replace k characters" are the same template with different state.
- Fixed windows of anagram problems can use a **matches counter** to avoid O(26) comparisons.
- Rate limiters use the same idea over **time** instead of indexes (sheet 2).
- 2D window problems (fixed submatrix sums) use 2D prefix sums.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Problem | Brute force | Sliding window | Extra space |
|---|---|---|---|
| Max sum subarray of size k | O(n·k) | **O(n)** | O(1) |
| Longest substring without repeats | O(n²) | **O(n)** | O(min(n, Σ)) |
| Longest substring with ≤ K distinct | O(n²) | **O(n)** | O(K) / O(Σ) |
| Smallest subarray with sum ≥ S (positives) | O(n²) | **O(n)** | O(1) |
| Longest subarray with sum ≤ K (non-negative) | O(n²) | **O(n)** | O(1) |
| Longest repeating char replacement | O(n²) | **O(n)** | O(26) |
| Longest ones with ≤ k flips | O(n²) | **O(n)** | O(1) |
| Find all anagrams / permutation in string | O(n·m log m) | **O(n)** (O(26n) with array compare) | O(26) |
| Fruit into baskets (≤ 2 distinct) | O(n²) | **O(n)** | O(1) |

(Σ = alphabet size.)

### Reasoning about cost 🟡
- The nested loop is **amortised linear**: total shrink steps ≤ total expand steps ≤ n.
- Per-move work is O(1) only if the state update is O(1): avoid recomputing sums or building substrings.
- Array-compare for anagrams is O(Σ) per step; a matches counter makes it O(1).
- HashMap state has O(1) average moves but boxing overhead; arrays are faster for bounded alphabets.

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | one pass over data; O(1) updates; avoid per-step allocations |
| **Memory** | window state only (O(1)/O(k)), not the whole input: ideal for **streams** |
| **Latency** | constant work per event: suits real-time metrics |
| **Scalability** | works on unbounded streams with bounded memory |

### Performance habits 🟡
- Prefer **count arrays** for characters.
- Keep one pass; don't re-scan the window.
- Use §char[]§/§charAt§, not substring slicing, inside loops.
- Use §long§ accumulators to avoid overflow without extra cost.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Max sum of a subarray of size k (fixed window) 🔴
~~~java
long maxSumOfSizeK(int[] a, int k) {              // precondition: 1 <= k <= a.length
    long sum = 0, best = Long.MIN_VALUE;
    for (int i = 0; i < a.length; i++) {
        sum += a[i];
        if (i >= k - 1) { best = Math.max(best, sum); sum -= a[i - k + 1]; }
    }
    return best;
}
~~~

### 2. Longest substring without repeating characters 🔴
~~~java
int lengthOfLongestSubstring(String s) {
    int[] last = new int[128];
    Arrays.fill(last, -1);
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char c = s.charAt(right);
        left = Math.max(left, last[c] + 1);         // jump past the previous occurrence
        last[c] = right;
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 3. Smallest subarray with sum ≥ target (positives) 🔴
~~~java
int minSubArrayLen(int target, int[] a) {
    int left = 0, best = Integer.MAX_VALUE;
    long sum = 0;
    for (int right = 0; right < a.length; right++) {
        sum += a[right];
        while (sum >= target) {                      // shortest: record INSIDE the loop
            best = Math.min(best, right - left + 1);
            sum -= a[left++];
        }
    }
    return best == Integer.MAX_VALUE ? 0 : best;
}
~~~

### 4. Longest substring with at most K distinct characters 🔴
~~~java
int longestKDistinct(String s, int k) {
    if (k == 0) return 0;
    int[] cnt = new int[128];
    int left = 0, distinct = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        if (cnt[s.charAt(right)]++ == 0) distinct++;
        while (distinct > k) { if (--cnt[s.charAt(left++)] == 0) distinct--; }
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 5. Fruit into baskets (at most 2 distinct values, HashMap state) 🟡
~~~java
int totalFruit(int[] fruits) {
    Map<Integer, Integer> cnt = new HashMap<>();
    int left = 0, best = 0;
    for (int right = 0; right < fruits.length; right++) {
        cnt.merge(fruits[right], 1, Integer::sum);
        while (cnt.size() > 2) {
            int f = fruits[left++];
            if (cnt.merge(f, -1, Integer::sum) == 0) cnt.remove(f);     // remove zero keys!
        }
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 6. Longest repeating character replacement (non-shrinking window) 🟡
~~~java
int characterReplacement(String s, int k) {         // uppercase letters
    int[] cnt = new int[26];
    int left = 0, maxFreq = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        maxFreq = Math.max(maxFreq, ++cnt[s.charAt(right) - 'A']);
        if (right - left + 1 - maxFreq > k) cnt[s.charAt(left++) - 'A']--;   // slide, don't shrink
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 7. Max consecutive ones with at most k flips 🔴
~~~java
int longestOnes(int[] a, int k) {
    int left = 0, zeros = 0, best = 0;
    for (int right = 0; right < a.length; right++) {
        if (a[right] == 0) zeros++;
        while (zeros > k) { if (a[left++] == 0) zeros--; }
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 8. Find all anagrams of p in s (fixed window with counts) 🔴
~~~java
List<Integer> findAnagrams(String s, String p) {
    List<Integer> res = new ArrayList<>();
    if (p.length() > s.length()) return res;
    int[] need = new int[26], have = new int[26];
    for (char c : p.toCharArray()) need[c - 'a']++;
    for (int i = 0; i < s.length(); i++) {
        have[s.charAt(i) - 'a']++;
        if (i >= p.length()) have[s.charAt(i - p.length()) - 'a']--;
        if (Arrays.equals(have, need)) res.add(i - p.length() + 1);
    }
    return res;
}
~~~
Permutation in string: same loop, return §true§ at the first match.

### 9. Longest subarray with sum ≤ K (non-negative values) 🟡
~~~java
int longestSubarraySumAtMost(int[] a, int k) {
    int left = 0, best = 0;
    long sum = 0;
    for (int right = 0; right < a.length; right++) {
        sum += a[right];
        while (sum > k) sum -= a[left++];
        best = Math.max(best, right - left + 1);
    }
    return best;
}
~~~

### 10. Generic skeleton to adapt 🔴
~~~java
int left = 0, best = 0;                  // or Integer.MAX_VALUE for shortest
for (int right = 0; right < n; right++) {
    // 1) ADD a[right] to the window state
    // 2) while (window invalid [longest] / still valid [shortest]) { (shortest: record answer here) REMOVE a[left]; left++; }
    // 3) (longest: record answer here)
}
~~~`
        },
        {
            no: 9, id: "questions", title: "Classic interview problems (approach + complexity)", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Warm-ups",
                    items: [
                        { q: "Maximum sum subarray of size k.", a: "Fixed window: add the entering element, once the window has k elements record the sum, then subtract the element that will leave (§a[i-k+1]§). **O(n) time / O(1) space**, versus O(n·k) brute force. Use a §long§ sum; handle §k > n§.", follow: ["Average of all windows?", "Maximum average subarray?"] },
                        { q: "Longest substring without repeating characters.", a: "Variable window with a last-seen index per character: when §s[right]§ was seen at or after §left§, jump §left§ to §last + 1§ (use §max§ so it never moves back). Update §best§ each step. **O(n) / O(Σ)**. A set-based version shrinks one character at a time.", follow: ["Return the substring itself?", "Unicode input?"] },
                        { q: "Smallest subarray with sum ≥ target (positive numbers).", a: "Expand right adding to the sum; while sum ≥ target record the length and shrink from the left. **Shortest ⇒ record inside the shrink loop.** O(n) / O(1). Returns 0 if none. This fails with negative numbers.", follow: ["What if there are negatives?"] },
                        { q: "Why is a sliding window O(n) even though it has a nested loop?", a: "Each element is added once (right moves n times) and removed at most once (left moves at most n times). Total pointer moves ≤ 2n, so the inner §while§ is amortised O(1) per element.", follow: ["When would it become O(n²)?"] },
                        { q: "How do you recognise a sliding-window problem?", a: "Contiguous subarray/substring, optimise longest/shortest/count/max under a constraint that is monotonic as the window grows or shrinks (sum ≤ K with positives, ≤ K distinct, ≤ k flips), or a fixed window of size k.", follow: ["Give a counterexample."] }
                    ]
                },
                {
                    title: "Level 2: Core problems",
                    items: [
                        { q: "Longest substring with at most K distinct characters.", a: "Count array + a distinct counter: increment distinct when a count goes 0→1, shrink while distinct > K, decrement when a count goes 1→0. Update the answer after shrinking. **O(n) / O(Σ).** Edge: K = 0.", follow: ["Exactly K distinct?"] },
                        { q: "Fruit Into Baskets.", a: "The same as 'longest subarray with at most 2 distinct values'. With a HashMap, remove a key when its count reaches 0, otherwise §map.size()§ overstates distinct. **O(n) / O(1)** (≤ 3 keys).", follow: ["Generalise to K baskets?"] },
                        { q: "Max Consecutive Ones III (flip at most k zeros).", a: "Window that contains at most k zeros: count zeros, shrink while zeros > k, record length. **O(n) / O(1).** Equivalent to 'longest subarray with at most k zeros'.", follow: ["Return indices of flipped zeros?"] },
                        { q: "Find All Anagrams in a String / Permutation in String.", a: "Fixed window of size |p|. Maintain a count array of the window; add the new character, remove the one that leaves; when the window's counts equal p's counts record the start (or return true). O(26) compare per step ⇒ **O(26n)**, or a matches counter for O(n).", follow: ["How do you avoid the O(26) compare?"] },
                        { q: "Longest subarray with sum ≤ K (non-negative values).", a: "Expand adding to sum; while sum > K shrink from the left. Record length after shrinking. **O(n) / O(1).** Zeros are fine; negatives are not (monotonic condition breaks).", follow: ["Handle negatives?"] },
                        { q: "Count / list all windows meeting a fixed-size condition (e.g. average ≥ threshold).", a: "Fixed window with a running sum: compare §sum >= threshold * k§ (avoid division and floating point) when the window is full. **O(n).**", follow: ["Why avoid division?"] }
                    ]
                },
                {
                    title: "Level 3: Harder / trickier",
                    items: [
                        { q: "Longest Repeating Character Replacement.", a: "A window is valid when §length - maxFreq ≤ k§ (replace everything but the most frequent character). Track §maxFreq§ as the maximum count seen; you never need to decrease it, because a stale larger value can only matter if a truly larger frequency occurs. When invalid, slide the window by one. **O(n) / O(26).**", follow: ["Why can maxFreq be stale?"] },
                        { q: "Why does sliding window fail with negative numbers for 'sum ≤ K'?", a: "The window logic discards §left§ permanently assuming shrinking reduces the sum and expanding increases it. With negatives, adding an element can decrease the sum and removing one can increase it, so a smaller left index may become valid again later. Use prefix sums with a HashMap (exact sums) or a monotonic deque over prefix sums (shortest subarray with sum ≥ K).", follow: ["Which technique handles sum = K?"] },
                        { q: "What's the difference between the longest and shortest templates?", a: "Longest: shrink while **invalid**, then record the length. Shortest: shrink while **valid**, recording the length inside the loop before each removal. Getting this backwards is the most common bug.", follow: ["Initial values of best?"] },
                        { q: "How do you count subarrays instead of finding a length?", a: "For 'at most K' conditions, after fixing §right§ every start in §[left, right]§ is valid ⇒ add §right - left + 1§. 'Exactly K' = atMost(K) − atMost(K−1).", follow: ["Sheet 2 covers this"] },
                        { q: "Longest substring with at least k repeating characters (every character ≥ k)?", a: "Not directly monotonic. A common solution iterates the target number of unique characters (1..26) and runs a window for each (O(26n)), or uses divide and conquer on characters with frequency < k.", follow: ["Why does a simple window fail?"] },
                        { q: "How do you return the actual subarray/substring?", a: "Track §bestStart§ (and length) whenever you improve the answer, e.g. §bestStart = left§, then slice once at the end. Avoid creating substrings inside the loop.", follow: ["What about multiple optimal windows?"] }
                    ]
                },
                {
                    title: "Level 4: Applied / scenario questions",
                    items: [
                        { q: "Compute a moving average / sum for a stream of metrics.", a: "Fixed window with a ring buffer: keep the last k values and a running sum; on each event subtract the value leaving, add the new one: O(1) per event, O(k) memory. For time-based windows evict expired timestamps.", follow: ["Out-of-order events?", "Many windows (1m, 5m, 1h)?"] },
                        { q: "Detect a burst: more than N errors in any 60-second period.", a: "Keep a deque of error timestamps; on each error pop timestamps older than §now - 60s§; alert when the deque size > N. O(1) amortised per event, O(N) memory. This is a sliding-window log.", follow: ["How does this relate to rate limiting?"] },
                        { q: "Longest streak of consecutive successful requests with at most 2 failures.", a: "Longest subarray with at most k zeros (flip-k-zeros) over the success/failure sequence: window with a failure counter shrinking when failures > 2. O(n), streaming-friendly.", follow: ["How would you do it online?"] },
                        { q: "Find the shortest log segment containing all required event types.", a: "Variable window with a count map of required types and a 'missing' counter (minimum-window pattern, sheet 2): expand until all types are present, then shrink while still valid and record the shortest.", follow: ["How do you scale it across shards?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Real-time metrics over the last N events or minutes",
                    body: `**Problem:** a dashboard recomputes averages/sums over the last 5 minutes by re-reading raw events; CPU and latency grow with traffic.

**Possible causes**
- Recomputing the whole window per update (O(window)).

**Investigation**
- Profile the aggregation; measure events per second × window size.

**Solutions**
- Incremental window: add new value, subtract expired ones; ring buffer or bucketed counters (per-second buckets) for time windows.

**Trade-offs:** buckets reduce precision to bucket width; exact windows need per-event storage.`
                },
                {
                    title: "Burst detection and alerting (N errors in M seconds)",
                    body: `**Problem:** alerts fire too late or too often because errors are counted in fixed calendar minutes.

**Possible causes**
- Fixed windows split a burst across boundaries and miss it.

**Investigation**
- Replay logs with both window types and compare detections.

**Solutions**
- Sliding window log (deque of timestamps) or a sliding window counter (weighted previous + current bucket) evaluated per event.

**Trade-offs:** log is exact but memory O(N); weighted counters are approximate and cheap.`
                },
                {
                    title: "Sliding-window solution returns wrong answers on some inputs",
                    body: `**Problem:** correct on samples, wrong on tests with negative numbers or zeros.

**Possible causes**
- The sum constraint isn't monotonic with negatives; window logic assumes it is.

**Investigation**
- Find a minimal counterexample (e.g. §[1, -1, 1]§ with sum ≥ 1); compare with a brute-force checker on random inputs.

**Solutions**
- Use prefix sums + HashMap (exact sum) or a monotonic deque over prefix sums; keep the window only for positive/non-negative data.

**Trade-offs:** prefix+map uses O(n) memory; the deque approach is more complex.`
                },
                {
                    title: "Substring search windows allocate heavily and run slowly",
                    body: `**Problem:** a text-processing service builds substrings and new count maps for each window; GC dominates.

**Possible causes**
- §substring()§ per step (O(n) copy), new maps/arrays per window, boxed characters.

**Investigation**
- Allocation profile; count objects per processed character.

**Solutions**
- Maintain one count array and two indexes; compare via a matches counter; operate on §char[]§ or byte arrays.

**Trade-offs:** index-based code is a bit harder to read but allocation-free.`
                },
                {
                    title: "Off-by-one and boundary bugs in window code",
                    body: `**Problem:** wrong lengths by one, missing the last window, crash when §k > n§ or the input is empty.

**Possible causes**
- Length computed as §right - left§, the leaving index off by one, answer recorded before shrinking, no guard clauses.

**Investigation**
- Dry-run with tiny inputs (n = 0, 1, 2; k = 1, n, n+1) and compare against brute force.

**Solutions**
- Use §[left, right]§ inclusive consistently; assert invariants; add boundary and randomized tests against brute force.

**Trade-offs:** none; tests are cheap insurance.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "A sliding window works for any subarray-sum problem." | Only for monotonic conditions (positives); negatives need prefix sums. |
| "The nested loop makes it O(n²)." | Each pointer moves at most n times: O(n) amortised. |
| "Update the answer before shrinking for 'longest'." | Update **after** restoring validity; for 'shortest' update **inside** the loop. |
| "Use §if§ to shrink." | Use §while§ (except the deliberate non-shrinking trick). |
| "Length is §right - left§." | It is §right - left + 1§ for an inclusive window. |
| "A HashMap's size is the distinct count." | Only if zero-count keys are removed. |
| "Decrease §maxFreq§ when shrinking." | Not needed in character replacement; a stale max is safe. |
| "Fixed window leaves at §i - k§." | The leaving index is §i - k + 1§ (after recording). |
| "Windows solve subsequence problems." | Windows are contiguous only. |
| "Exactly K distinct needs a new technique." | atMost(K) − atMost(K−1). |
| "Compare anagram windows by sorting." | Use count arrays/matches counter: O(1)–O(26) per step. |
| "Substring each window for convenience." | Allocation/copy per step: use indices. |
| "§int§ sum is fine." | Use §long§ for large inputs. |
| "Initial best = 0 for shortest." | Start at a sentinel (MAX_VALUE) and map to 0/−1 at the end. |
| "Interview mistake: coding without checking the monotonic condition." | State why shrinking/expanding is valid before writing code. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure (say it out loud)
**Clarify → Brute force → Spot the window → Validity condition (monotonic?) → State → Template → Code → Dry run → Complexity**

### Example: "Longest substring with at most 2 distinct characters."
**⛔ Weak answer**
> "I'll use a sliding window with two pointers."

Why weak: no condition, no state, no justification.

**✅ Strong answer**
> "Brute force checks every substring, O(n²) or worse. Since the requirement is on a contiguous range and adding characters can only increase the number of distinct characters (shrinking can only reduce it), the condition is monotonic, so a variable window works. I keep a count array and a distinct counter: when a count goes from 0 to 1 distinct++, and when it goes from 1 to 0 distinct--. For each right, I add s[right]; while distinct > 2 I remove s[left] and advance left; then I record right − left + 1. This is the 'longest' template, so the answer is recorded after shrinking. Each pointer moves at most n times, so O(n) time and O(1) space for a fixed alphabet. Edge cases: empty string and K = 0."

### Drills
- **Say the monotonic argument** (why shrinking is safe).
- **Name the state** and its O(1) update.
- **Pick the template** (fixed / longest / shortest) and where the answer is recorded.
- **Dry-run** a 6-8 character example, including a case that forces a big shrink.
- **Mention what breaks** (negatives) to show understanding of limits.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Moving averages and rolling sums** for metrics (latency, throughput, error rate).
- **Rate limiting:** sliding window log/counter per user/IP/API key.
- **Burst/anomaly detection:** N events within M seconds.
- **Session/streak logic:** longest consecutive successful requests, login attempts in a window.

### Production use cases 🟡
- **Log analysis:** shortest log segment containing all error types; repeated patterns in sliding text windows.
- **Network protocols:** TCP's sliding window for flow control (conceptual cousin).
- **Streaming pipelines:** tumbling/sliding/session windows in Kafka Streams/Flink for aggregations.

### Architectural use cases 🟡
- Time-series databases and monitoring stacks (rolling aggregates, downsampling).
- Fraud detection: velocity checks over recent transactions.
- Autoscaling decisions based on windows of utilisation metrics.

### Performance use cases 🟡
- Replace O(window) recomputation with incremental updates; bucketed counters for approximate windows; bounded memory over unbounded streams.

### Failure scenarios ⚠️
- Fixed-window boundary bursts bypassing rate limits, unbounded timestamp deques under attack, wrong results with negative deltas, per-event allocations causing GC pauses, clock skew with time windows.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Idea
Contiguous range [left, right] moved forward; update state in O(1) on add/remove; each element in/out once ⇒ **O(n)**.

### ⚡ When
Contiguous + longest/shortest/count + **monotonic** constraint (positives, counts, distinct, ≤ k flips). **Not** negatives with sum bounds (→ prefix sum + HashMap / deque), not subsequences.

### ⚡ Templates
**Fixed k:** add a[i]; when i ≥ k−1 use window then subtract a[i−k+1].
**Longest:** add; while invalid remove left++; record AFTER.
**Shortest:** add; while valid record then remove left++ (record INSIDE).

### ⚡ State
Sum · counters (zeros) · count array + distinct (0→1 / 1→0) · last-seen jump (§left = max(left, last+1)§) · maxFreq (char replacement: valid if len − maxFreq ≤ k, never decrease maxFreq).

### ⚡ Classics
Max sum size k · longest unique substring · ≤K distinct · fruit baskets · flip k zeros · anagrams/permutation (fixed |p|) · min subarray ≥ S (positives) · longest sum ≤ K (non-negative).

### ⚡ Traps
Negatives · answer placement · §if§ vs §while§ · length off-by-one · map zero keys · §long§ sums · k > n / empty · substring allocation.

### 🎯 Critical questions
1. Why O(n)? 2. When does a window fail? 3. Longest vs shortest template. 4. At most K distinct. 5. Character replacement trick. 6. Anagram window. 7. Sum constraint with negatives.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
SLIDING WINDOW (TEMPLATES): ONE-PAGE SHEET (Java)
==============================================================================
IDEA        window [left,right] over contiguous data; incremental state; each element in once, out once -> O(n)
USE WHEN    "subarray/substring" + longest/shortest/count + MONOTONIC constraint
            positives & sum<=K/>=S | at most K distinct | at most k flips/replacements | window of size k
NOT WHEN    negatives with sum bounds -> prefix sums + HashMap (exact) / deque on prefix sums
            subsequences -> DP | exact sum with zeros/negatives -> prefix+map

FIXED k     for i: sum += a[i]; if (i >= k-1) { use(sum); sum -= a[i-k+1]; }
LONGEST     for right: add; while(!valid) { remove(left++); } best = max(best, right-left+1)   <- record AFTER
SHORTEST    for right: add; while(valid)  { best = min(best, right-left+1); remove(left++); }  <- record INSIDE

STATE       sum | zero counter | cnt[] + distinct (0->1 ++, 1->0 --) | last[] jump: left = max(left, last[c]+1)
            char replacement: valid if len - maxFreq <= k ; maxFreq never decreased ; slide with if
            anagram window: fixed |p|, compare cnt[] (O(26)) or matches counter (O(1))
LENGTH      right - left + 1 | fixed leaving index = i - k + 1
INIT        longest best=0 | shortest best=MAX -> map to 0/-1 | sums in long

COMPLEXITY  O(n) time ; O(1) / O(k) / O(alphabet) space

CRITICAL MISTAKES
  - using a window with negatives          - recording answer in the wrong place
  - if instead of while                     - map size with zero-count keys
  - length off by one / k > n / empty       - substring() inside the loop
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Recognising window problems; the monotonic condition and its limits (negatives).
- Fixed-size, longest-valid and shortest-valid templates and where to record the answer.
- State tracking: sums, counts, frequency arrays, distinct counters, last-seen jump.
- Classics: max sum size k, longest unique substring, ≤ K distinct, flip k zeros, min subarray ≥ S.
- The O(n) amortised argument.

### 🟡 P1: Strongly recommended
- Anagram/permutation windows (fixed size with counts).
- Character replacement and the non-shrinking window.
- Fruit baskets, longest sum ≤ K for non-negatives.
- Returning the window itself; handling edge cases (k > n, empty, k = 0).
- Real-world metrics windows and rate-limit intuition.

### 🟢 P2: Advanced differentiators
- Counting windows: atMost(K) − atMost(K−1) (sheet 2).
- Matches counter for O(1) anagram checks.
- Windows with negatives via prefix sums/deque (sheet 2).
- Longest substring with every character ≥ k (iterate unique counts).

### ⚪ P3: Specialised
- 2D windows with prefix sums, circular windows.
- Streaming window semantics (tumbling, sliding, session) in Flink/Kafka Streams.
- Approximate windows with bucketed counters and sketches.`
        }
    ],

    flashcards: [
        { q: "What is a sliding window?", a: "A contiguous range [left, right] moved forward over data with incrementally updated state instead of recomputing." },
        { q: "Why is sliding window O(n)?", a: "Each element enters once and leaves at most once; both pointers only move forward (≤ 2n moves)." },
        { q: "When can you use a variable window for a sum constraint?", a: "When values are non-negative so the condition is monotonic." },
        { q: "Why does it fail with negative numbers?", a: "Shrinking/expanding no longer monotonically changes the sum, so discarding left can lose valid windows." },
        { q: "Fixed window update rule?", a: "Add a[i]; once i >= k-1 use the window then subtract a[i-k+1]." },
        { q: "Where do you record the answer for the longest window?", a: "After the shrink loop (window valid again)." },
        { q: "Where do you record it for the shortest window?", a: "Inside the shrink loop, while the window is still valid." },
        { q: "Window length formula?", a: "right - left + 1 for an inclusive window." },
        { q: "How do you track distinct characters?", a: "distinct++ when a count goes 0 to 1; distinct-- when it goes 1 to 0." },
        { q: "HashMap pitfall for distinct count?", a: "Remove keys whose count hits 0, otherwise map.size() overstates distinct." },
        { q: "Longest substring without repeats: key trick?", a: "last[c] index and left = max(left, last[c] + 1)." },
        { q: "Character replacement validity rule?", a: "(window length - maxFreq) <= k." },
        { q: "Why can maxFreq be left stale?", a: "The window only grows when a genuinely larger frequency appears, so stale values never create a longer wrong answer." },
        { q: "Anagram/permutation window size?", a: "Fixed at the pattern length; compare count arrays or track matches." },
        { q: "Max consecutive ones III is equivalent to?", a: "Longest subarray with at most k zeros." },
        { q: "Smallest subarray sum >= S requires?", a: "Positive numbers; shrink while sum >= S and record inside the loop." },
        { q: "Fruit into baskets is which problem?", a: "Longest subarray with at most 2 distinct values." },
        { q: "How do you count subarrays with at most K distinct?", a: "For each right add right - left + 1 after shrinking." },
        { q: "How do you count subarrays with exactly K distinct?", a: "atMost(K) - atMost(K - 1)." },
        { q: "What replaces a window for sum = K with negatives?", a: "Prefix sums with a HashMap of prefix counts." },
        { q: "Why prefer int[26]/int[128] over HashMap for characters?", a: "Faster, no boxing, constant tiny space." },
        { q: "Common off-by-one in fixed windows?", a: "The leaving index is i - k + 1, not i - k." },
        { q: "Initial best value for shortest window?", a: "A sentinel like Integer.MAX_VALUE, converted to 0/-1 if never updated." },
        { q: "Why avoid substring() inside the loop?", a: "It copies O(length) per step and allocates; use indices." }
    ],

    checklist: {
        Beginner: [
            "I can solve max sum of a subarray of size k with a fixed window.",
            "I can explain why a sliding window is faster than brute force.",
            "I know window length is right - left + 1.",
            "I can recognise contiguous subarray/substring problems."
        ],
        Intermediate: [
            "I can write the longest-valid and shortest-valid templates from memory.",
            "I can solve longest substring without repeats and at most K distinct.",
            "I can solve flip-k-zeros and fruit baskets.",
            "I can solve anagram/permutation windows with count arrays.",
            "I know where to record the answer in each template."
        ],
        "Interview-ready": [
            "I can justify the monotonic condition and explain why negatives break it.",
            "I can explain the amortised O(n) argument.",
            "I can solve character replacement and explain the maxFreq trick.",
            "I can handle edge cases (k > n, empty, k = 0, overflow).",
            "I can choose between window, prefix sums and DP for a given statement."
        ],
        Strong: [
            "I can adapt the template to unfamiliar constraints by defining state and validity.",
            "I can write allocation-free window code for hot paths.",
            "I can connect windows to rate limiting, metrics and streaming systems.",
            "I can test window solutions against brute force with randomized checks."
        ]
    }
});
