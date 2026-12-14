import { sheet } from "./util";

// Cheat sheet 1 of 2 for "DSA: Arrays". Java examples; Java 8+ unless a version is named.
// § = backtick, ~~~ = code fence.
export const dsaArraysFundamentals = sheet({
    id: "dsa-arrays-fundamentals",
    module: "DSA: Arrays (1 of 2)",
    title: "Array Fundamentals & the Java Arrays Toolbox",
    blurb: "How arrays work in memory, what every operation costs, Java's Arrays/ArrayList/System.arraycopy APIs, 2D arrays, boxing and overflow pitfalls, and how to approach any array problem.",
    minutes: 40,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** an **array** is a fixed-size, contiguous block of elements of the same type, accessed by a zero-based index. It is the most basic data structure and the base of lists, strings, heaps, hash tables, matrices and dynamic programming tables.

**Why it exists:** contiguous memory gives **O(1) random access** and excellent **cache locality**, making arrays the fastest general-purpose structure for scanning and indexing.

**Where it's used:** everywhere: buffers, lookup tables, DP tables, counting arrays (frequency of characters/ids), matrices/grids, sorting inputs, batch processing in backends.

**Why interviewers care:** array problems are the most common entry point in coding rounds. They test careful indexing, complexity reasoning and whether you recognise a pattern (hashing, two pointers, prefix sums, sorting) instead of brute-forcing.

**What a 3-5 year developer must know:** how arrays and §ArrayList§ behave in memory, the cost of each operation, the §Arrays§ utility methods, 2D array layout, common Java traps (boxing, §Arrays.asList§, overflow, off-by-one), and a repeatable approach for any array problem.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Memory model, indexing, complexity of operations | 🔴 P0 |
| B | Java arrays: creation, defaults, §length§, covariance, §clone§ | 🔴 P0 |
| C | §java.util.Arrays§ and §System.arraycopy§ | 🔴 P0 |
| D | §ArrayList§ vs array, boxing, conversions | 🔴 P0 |
| E | 2D arrays and matrices (layout, traversal, cache) | 🟡 P1 |
| F | Sorting and binary search on arrays | 🔴 P0 |
| G | Pitfalls: overflow, off-by-one, empty input; problem-solving checklist | 🔴 P0 |

> Sheet 2 covers **array patterns and classic problems** (hashing, two pointers, prefix sums, Kadane, in-place tricks, intervals, matrices).`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Array** | Fixed-size contiguous sequence of same-typed elements | Fastest indexed access | size fixed at creation | §int[] a = new int[5]§ |
| 🔴 **Index** | Zero-based position | Off-by-one source | valid range §0..length-1§ | §a[a.length - 1]§ |
| 🔴 **Random access O(1)** | Address = base + index × element size | Why arrays are fast | needs contiguity | §a[1000]§ |
| 🔴 **Contiguity / cache locality** | Neighbours sit together in memory | Sequential scans are cache-friendly | big constant-factor win | row-by-row loops |
| 🔴 **Fixed size** | Can't grow in place | Resizing = allocate + copy | §ArrayList§ hides this | §Arrays.copyOf§ |
| 🔴 **In-place algorithm** | Uses O(1) extra space | Common interview constraint | modifies the input | reverse, partition |
| 🔴 **Subarray vs subsequence** | Contiguous vs order-preserving selection | Different problems/techniques | subarray ⇒ window/prefix sums | §[2,3]§ vs §[2,5]§ |
| 🟡 **Prefix sum** | Running totals array | O(1) range sums | §prefix[i] = sum(a[0..i-1])§ | |
| 🟡 **Jagged array** | Array of arrays with different row lengths | Memory-flexible 2D | rows are separate objects | §new int[3][]§ |
| 🟡 **Array covariance** | §String[]§ is an §Object[]§ | Runtime §ArrayStoreException§ | generics are invariant | |
| 🟡 **Boxing** | §int§ ↔ §Integer§ | Memory/CPU cost in collections | §int[]§ ≠ §Integer[]§ | |
| 🟢 **Amortised O(1)** | Average over many operations | §ArrayList.add§ | doubling/1.5× growth | |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Java array basics 🔴
- **Creation:** §new int[n]§ (zero-initialised: §0§, §false§, §null§, §0.0§), §new int[]{1,2,3}§, §int[] a = {1,2,3}§.
- **Length:** §a.length§ is a **field** (not a method). §String.length()§, §List.size()§ are methods.
- **Bounds:** invalid index ⇒ §ArrayIndexOutOfBoundsException§; negative size ⇒ §NegativeArraySizeException§.
- **Reference type:** an array is an object; §==§ compares references; use §Arrays.equals§ / §Arrays.deepEquals§. §a.toString()§ prints a hash, use §Arrays.toString§ / §deepToString§.
- **Assignment copies the reference, not the data.** §b = a§ makes an alias. §a.clone()§ / §Arrays.copyOf§ make a **shallow** copy.
- **Covariance:** §Object[] o = new String[1]; o[0] = 1;§ compiles but throws §ArrayStoreException§. Generic arrays (§new List<String>[10]§) are illegal.
- **Varargs** (§int... xs§) are arrays.
- **Max size** is about §Integer.MAX_VALUE - 8§ and limited by heap.

### Memory model 🔴
- 64-bit HotSpot (compressed oops): array header = **12 bytes + 4 bytes length = 16 bytes**, then elements, padded to 8 bytes. §new int[1000]§ ≈ 4,016 bytes.
- **§Integer[]§/§List<Integer>§:** each element is a **reference** (~4 bytes) to a separate §Integer§ object (~16 bytes) ⇒ roughly **5× the memory** of §int[]§ and pointer chasing (values -128..127 are cached).
- **2D arrays are arrays of arrays:** each row is a separate contiguous object; rows are **not** adjacent in memory.

### Operation costs 🔴
| Operation | Array | Notes |
|---|---|---|
| Access / update by index | **O(1)** | |
| Search unsorted | O(n) | linear scan |
| Search sorted | O(log n) | binary search |
| Insert/delete at end | O(1) (if space) | fixed-size arrays: no room |
| Insert/delete at start/middle | **O(n)** | shift elements |
| Copy | O(n) | §System.arraycopy§ is fast (intrinsic memmove) |
| Resize | O(n) | allocate + copy |

### java.util.Arrays toolbox 🔴
| Method | Use / note |
|---|---|
| §sort(a)§, §sort(a, from, to)§ | primitives: dual-pivot quicksort (O(n log n) avg, not stable); objects: **TimSort** (stable, O(n log n)) |
| §sort(T[], Comparator)§ | only for **object** arrays (§Integer[]§, §int[][]§) |
| §binarySearch(a, key)§ | array must be **sorted**; returns index or §-(insertionPoint) - 1§ |
| §fill(a, v)§ | set all (careful with 2D) |
| §copyOf(a, n)§, §copyOfRange(a, from, to)§ | new array (pad/truncate); end exclusive |
| §equals§, §deepEquals§, §hashCode§, §deepHashCode§ | content-based |
| §toString§, §deepToString§ | printing |
| §asList(T...)§ | **fixed-size view** backed by the array |
| §stream(a)§, §setAll§, §parallelSort§, §parallelPrefix§ | functional helpers |
| §mismatch§, §compare§ (Java 9+) | first differing index / lexicographic compare |
- **§System.arraycopy(src, srcPos, dest, destPos, len)§:** fastest way to copy/shift; handles overlapping ranges correctly.

### ArrayList vs array 🔴
- §ArrayList§ wraps an array: default capacity **10** (lazy), grows **×1.5** by allocating and copying ⇒ **amortised O(1)** append, O(n) middle insert/remove.
- Stores **objects**: §ArrayList<Integer>§ boxes every element. For performance-critical numeric work use **primitive arrays**.
- Conversions: §list.toArray(new String[0])§; §Arrays.stream(int[]).boxed().toList()§; §list.stream().mapToInt(Integer::intValue).toArray()§.
- §Arrays.asList(1,2,3)§: fixed-size (set ok; add/remove throw §UnsupportedOperationException§). §Arrays.asList(intArray)§ gives a §List<int[]>§ with one element.
- §List.of§ is immutable.

### 2D arrays and matrices 🟡
- §int[][] g = new int[r][c]§ creates r row arrays; **jagged:** §new int[r][]§ then allocate rows.
- §g.length§ = rows, §g[0].length§ = columns (check empty).
- **Traverse row by row** (inner loop over columns) for cache locality; column-first is much slower on large matrices.
- §g.clone()§ is **shallow** (rows shared). Copy each row to deep-copy.
- Directions idiom: §int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}}§ with bounds checks.
- Flattening: §idx = r * cols + c§; §r = idx / cols§, §c = idx % cols§.

### Sorting and searching arrays 🔴
- **Sorting** unlocks many solutions (two pointers, intervals, duplicates). Cost O(n log n).
- **Binary search** on sorted arrays: **O(log n)**. Overflow-safe midpoint: §mid = lo + (hi - lo) / 2§.
- Lower bound / upper bound variants find first/last occurrences or insertion points.
- **Counting arrays:** when keys are small and bounded (chars, 0..k), a §int[26]§/§int[k+1]§ frequency array is faster than a §HashMap§.

### Pitfalls checklist 🔴
- **Integer overflow:** sums/products of §int§ overflow silently: use §long§, §Math.addExact§.
- **Off-by-one:** inclusive vs exclusive ends (§copyOfRange§ end is exclusive).
- **Empty / single-element / all-equal / negative-number inputs.**
- **Modifying while iterating** (shifting elements in a loop).
- **Aliasing:** two variables pointing to the same array.
- **Sorting descending for primitives:** no comparator; sort then reverse, or box to §Integer[]§.
- **Comparator subtraction** (§a - b§) overflows: use §Integer.compare§.`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Why index access is O(1) 🔴
~~~
 address(a[i]) = base_address + 16 (header) + i * element_size        (one multiply + add, no searching)

 int[] a = {7, 3, 9, 4}
 +--------+--------+----+----+----+----+
 | header | length |  7 |  3 |  9 |  4 |      12B header + 4B length, then 4B per int
 +--------+--------+----+----+----+----+
~~~
The CPU also bounds-checks each access (JIT removes many checks in loops).

### Boxed vs primitive memory 🔴
~~~
 int[]       : [7][3][9][4]                              contiguous values: 16 B header + 4n
 Integer[]   : [ref][ref][ref][ref]                      16 B header + 4n refs
                  |    |    |    |
                  v    v    v    v
                [Int][Int][Int][Int]   each Integer object ~16 B, scattered on the heap
 => ~5x memory, extra GC pressure, cache misses; caching only for -128..127
~~~

### Cache locality in 2D traversal 🔴
~~~
 int[][] g = new int[N][N];     row i is its own contiguous array (rows live separately)
 for r: for c: sum += g[r][c];  // walks each row sequentially: cache-friendly (fast)
 for c: for r: sum += g[r][c];  // jumps to a different row object each step: cache misses (can be several x slower)
~~~

### ArrayList growth 🔴
~~~
 elementData: [a][b][c][d][e][f][g][h][i][j]   size == capacity (10)
 add(k):  newCapacity = old + (old >> 1) = 15  -> allocate new array, System.arraycopy, assign
 total copy work over n appends ~ n + n/1.5 + n/1.5^2 ... = O(n)  => amortised O(1) per add
~~~

### Insert/delete in the middle 🔴
~~~
 insert x at index 2 of [a b c d e]  ->  shift c,d,e right by one (System.arraycopy), then place x
 cost = number of elements after the index = O(n)
~~~

### In-place techniques share a template 🟡
~~~
 read pointer r scans every element
 write pointer w marks where the next kept element goes
 for (r...) if (keep(a[r])) a[w++] = a[r];     // remove element / remove duplicates / move zeroes
 w ends as the new logical length; everything past w is ignored
~~~

### Sorting algorithms behind Arrays.sort 🟡
~~~
 primitives (int[], long[], ...) : dual-pivot quicksort  -> O(n log n) average, in place, NOT stable
 objects (Integer[], int[][] ...)  : TimSort (merge-based) -> O(n log n) worst case, O(n) extra space, STABLE
~~~
Stability matters when sorting records by one key while preserving the earlier order of ties.

### Binary search loop invariants 🟡
~~~
 lo = 0, hi = n - 1
 while (lo <= hi) { mid = lo + (hi - lo) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) lo = mid + 1; else hi = mid - 1; }
 return -(lo) - 1   // Arrays.binarySearch convention: -(insertion point) - 1
~~~
Each step halves the range: at most ⌊log₂ n⌋ + 1 comparisons. (§(lo + hi) / 2§ can overflow for huge arrays.)

### Dynamic array vs linked list intuition 🟢
Arrays win on index access and scanning (locality); linked lists win only on O(1) splice **at a node you already hold**: rare in practice.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Array vs ArrayList vs LinkedList 🔴
| Feature | §int[]§ / §T[]§ | §ArrayList<T>§ | §LinkedList<T>§ |
|---|---|---|---|
| Size | fixed | grows (×1.5) | grows |
| Index access | O(1) | O(1) | O(n) |
| Append | n/a (fixed) | amortised O(1) | O(1) |
| Insert/remove middle | O(n) manual shift | O(n) | O(1) at node, O(n) to find |
| Primitives | ✅ no boxing | ❌ boxed | ❌ boxed |
| Memory | smallest | array of refs + objects | node per element |
| **Choose** | fixed size, numeric, hot loops | general lists | almost never |

### Primitive vs boxed arrays 🔴
| | §int[]§ | §Integer[]§ / §List<Integer>§ |
|---|---|---|
| Memory | ~4 B/elem | ~20 B/elem (ref + object) |
| Nulls | ❌ | ✅ |
| Custom comparator sort | ❌ | ✅ |
| Speed | fastest | slower (indirection, GC) |
| **Choose** | default for algorithms | need comparators/nulls/collections |

### Sorting 🔴
| | §Arrays.sort(int[])§ | §Arrays.sort(Integer[])§ / §List.sort§ |
|---|---|---|
| Algorithm | dual-pivot quicksort | TimSort |
| Stable | ❌ | ✅ |
| Comparator | ❌ | ✅ |
| Worst case | O(n log n) avg | O(n log n) |
| Space | O(log n) | O(n) |

### Searching an array 🔴
| Technique | Time | Needs | **When** |
|---|---|---|---|
| Linear scan | O(n) | nothing | small/unsorted, once |
| Binary search | O(log n) | sorted | repeated lookups on sorted data |
| HashSet/HashMap lookup | O(1) avg | O(n) extra space + build | many membership checks |
| Counting array | O(1) | small bounded keys | chars, digits, small ranges |

### System.arraycopy vs Arrays.copyOf vs clone vs loop 🟡
| | §System.arraycopy§ | §Arrays.copyOf(Range)§ | §clone()§ | manual loop |
|---|---|---|---|---|
| Allocates new array | ❌ (dest given) | ✅ | ✅ | ✅/❌ |
| Resize/truncate | into dest | ✅ | ❌ | ✅ |
| Overlapping safe | ✅ | n/a | n/a | careful |
| Speed | fastest | fast | fast | slowest |

### Shallow vs deep copy 🟡
| | Primitive 1D | Object / 2D array |
|---|---|---|
| §clone()§/§copyOf§ | independent copy | **shares element objects/rows** |
| Deep copy | same | copy each row/element |

### Arrays.asList vs List.of vs new ArrayList(...) 🟡
| | §Arrays.asList§ | §List.of§ | §new ArrayList<>(...)§ |
|---|---|---|---|
| Mutable | set only | ❌ | ✅ |
| Backed by original array | ✅ | ❌ | ❌ |
| Nulls | ✅ | ❌ | ✅ |

### Row-major vs column-major traversal 🟡
| | Row-by-row | Column-by-column |
|---|---|---|
| Cache behaviour | sequential, friendly | strided, cache-missing |
| **Use** | default | only when the algorithm needs it (use transposition tricks) |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- **Array access is O(1); search is O(n) unsorted, O(log n) sorted; middle insert/delete is O(n).**
- **§length§ (array field), §length()§ (String), §size()§ (collections).**
- **Default values:** numbers 0, boolean false, references null.
- **Arrays are objects:** assignment aliases; §==§ compares references; use §Arrays.equals/deepEquals§.
- **§Arrays.toString§ / §deepToString§ to print.**
- **§int[]§ is not an §Object[]§:** primitives need boxing for generic code and comparators.
- **§Arrays.sort(int[])§ unstable quicksort; object arrays TimSort stable.** Comparator sorts need object arrays.
- **§Arrays.binarySearch§ needs sorted input;** not-found returns §-(insertion point) - 1§.
- **Midpoint:** §lo + (hi - lo) / 2§.
- **Integer overflow is silent:** use §long§ for sums/products; subtraction-based comparators overflow.
- **§copyOfRange§ end index is exclusive.**
- **§clone§ / §copyOf§ are shallow** for object and 2D arrays.
- **§ArrayList§ growth ×1.5, amortised O(1) append; default capacity 10.**
- **§Arrays.asList§ is fixed-size; §Arrays.asList(int[])§ ⇒ §List<int[]>§.**

### Important 🟡
- §Arrays.fill(int[][], 0)§ fails (§ArrayStoreException§): fill each row.
- §ArrayStoreException§ arises from array covariance.
- Check §g.length == 0§ / §g[0].length§ before indexing a matrix.
- Prefer counting arrays over maps for bounded keys (§int[26]§, §int[128]§, §int[256]§).
- §System.arraycopy§ handles overlapping source/destination correctly.
- Sorting first often simplifies a problem (duplicates, pairs, intervals) at O(n log n) cost.
- Recursion on arrays: pass indices (§lo§, §hi§), not copies (§copyOfRange§ is O(n)).
- In-place means O(1) **extra** space (the input array is modified).
- §Arrays.parallelPrefix§ computes prefix operations in parallel.
- Typical constraints: **n ≤ 10⁵** ⇒ aim O(n log n) or better; **n ≤ 10³-10⁴** ⇒ O(n²) may pass; **n ≤ 20** ⇒ exponential.

### Good to know 🟢
- JIT often eliminates bounds checks in simple loops.
- Large primitive arrays are allocated contiguous; huge arrays can fail with §OutOfMemoryError: Requested array size exceeds VM limit§.
- §Arrays.hashCode(a)§ vs §a.hashCode()§ (identity): never use arrays as map keys directly.
- §Collections.reverse§ works on lists; for §int[]§ write a swap loop.
- §List.toArray()§ returns §Object[]§; pass a typed array/generator for typed results.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Complexity cheat sheet 🔴
| Operation | Time | Space | Notes |
|---|---|---|---|
| Access §a[i]§ | O(1) | | |
| Linear search | O(n) | O(1) | |
| Binary search (sorted) | O(log n) | O(1) | iterative |
| Insert/delete middle | O(n) | O(1) | shifting |
| Append to full array | O(n) | O(n) | allocate + copy |
| §ArrayList.add§ | amortised O(1) | | |
| §Arrays.sort§ | O(n log n) | O(log n) prim / O(n) objects | |
| Reverse / rotate in place | O(n) | O(1) | three reversals |
| Copy | O(n) | O(n) | |
| Prefix sum build | O(n) | O(n) | then O(1) range query |
| Frequency count (bounded keys) | O(n) | O(k) | counting array |
| HashMap-based pass | O(n) avg | O(n) | |
| Merge two sorted arrays | O(n + m) | O(n + m) or O(1) from the end | |
| Matrix traversal | O(rows × cols) | O(1) | |

### Complexity targets from constraints 🔴
| n (input size) | Typical acceptable complexity |
|---|---|
| ≤ 10 | O(n!) / O(2ⁿ) |
| ≤ 20-25 | O(2ⁿ) |
| ≤ 500 | O(n³) |
| ≤ 5,000 | O(n²) |
| ≤ 10⁵-10⁶ | O(n log n) or O(n) |
| ≥ 10⁷-10⁸ | O(n) / O(log n) |
Rough rule: about 10⁸ simple operations per second in Java.

### Backend view 🟡
| Dimension | What drives it |
|---|---|
| **CPU** | loop count, cache misses (strided access), boxing/unboxing |
| **Memory** | element size (primitive vs boxed), copies made by resizing/slicing |
| **Latency** | O(n²) scans on request paths; large allocations causing GC pauses |
| **Throughput** | cache-friendly sequential processing, batching |
| **Scalability** | single-array limits (2³¹ elements, heap size): partition/stream large data |

### Performance habits 🟡
- Use **primitive arrays** in hot loops; avoid boxing.
- **Pre-size** arrays/lists when the size is known.
- Prefer **one pass** over many; fuse loops.
- Avoid repeated **substring-style copying** (§copyOfRange§) in recursion: use indices.
- **Sequential access** beats random access for large arrays.
- When data doesn't fit in memory: **stream**, **chunk**, or use **external sort/merge**.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Creating and printing 🔴
~~~java
int[] a = new int[5];                       // [0,0,0,0,0]
int[] b = {3, 1, 4, 1, 5};
int[][] grid = new int[3][4];               // 3 rows, 4 columns
int[][] jagged = new int[3][];              // rows allocated later
System.out.println(Arrays.toString(b));     // [3, 1, 4, 1, 5]
System.out.println(Arrays.deepToString(grid));
~~~

### 2. Copy, resize, compare 🔴
~~~java
int[] copy  = Arrays.copyOf(b, b.length);          // independent copy (shallow for objects)
int[] bigger = Arrays.copyOf(b, b.length * 2);     // resize: padded with zeros
int[] part  = Arrays.copyOfRange(b, 1, 4);         // indices 1..3 (end EXCLUSIVE)
boolean same = Arrays.equals(b, copy);             // content comparison
System.arraycopy(b, 0, bigger, 0, b.length);       // fast manual copy
int[][] deep = new int[grid.length][];
for (int i = 0; i < grid.length; i++) deep[i] = grid[i].clone();   // deep copy of 2D
~~~

### 3. Sorting, including descending and by key 🔴
~~~java
Arrays.sort(b);                                              // primitives: ascending
Integer[] boxed = Arrays.stream(b).boxed().toArray(Integer[]::new);
Arrays.sort(boxed, Collections.reverseOrder());              // descending needs boxed
int[][] pairs = {{3, 1}, {1, 2}, {2, 9}};
Arrays.sort(pairs, (x, y) -> Integer.compare(x[0], y[0]));   // sort 2D by first column (never x[0] - y[0])
Arrays.sort(b, 1, 4);                                        // sort only indices 1..3
~~~

### 4. Binary search (and the library version) 🔴
~~~java
int idx = Arrays.binarySearch(sorted, key);     // >= 0: found; else -(insertionPoint) - 1
int insertionPoint = idx >= 0 ? idx : -idx - 1;

int lowerBound(int[] a, int target) {           // first index with a[i] >= target
    int lo = 0, hi = a.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;           // overflow-safe
        if (a[mid] < target) lo = mid + 1; else hi = mid;
    }
    return lo;
}
~~~

### 5. Conversions 🔴
~~~java
List<Integer> list = Arrays.stream(b).boxed().toList();                 // int[] -> List<Integer> (Java 16+)
int[] back = list.stream().mapToInt(Integer::intValue).toArray();       // List<Integer> -> int[]
String[] arr = namesList.toArray(new String[0]);
List<String> view = Arrays.asList(arr);                                 // fixed-size view backed by arr
int sum = Arrays.stream(b).sum();  int max = Arrays.stream(b).max().getAsInt();
~~~

### 6. Frequency counting with a counting array 🔴
~~~java
int[] freq = new int[26];
for (char c : word.toCharArray()) freq[c - 'a']++;          // lowercase letters only
boolean anagram = Arrays.equals(freqA, freqB);
~~~

### 7. Reverse and swap in place 🔴
~~~java
static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
static void reverse(int[] a, int l, int r) { while (l < r) swap(a, l++, r--); }
~~~

### 8. Insert and delete at an index (what ArrayList does) 🟡
~~~java
int[] insertAt(int[] a, int idx, int v) {
    int[] res = new int[a.length + 1];
    System.arraycopy(a, 0, res, 0, idx);
    res[idx] = v;
    System.arraycopy(a, idx, res, idx + 1, a.length - idx);
    return res;                                              // O(n)
}
~~~

### 9. Matrix traversal essentials 🟡
~~~java
int rows = g.length, cols = g[0].length;
for (int r = 0; r < rows; r++)
    for (int c = 0; c < cols; c++) { /* row-major: cache friendly */ }

int[][] dirs = {{1,0},{-1,0},{0,1},{0,-1}};
for (int[] d : dirs) {
    int nr = r + d[0], nc = c + d[1];
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) { /* neighbour */ }
}
for (int[] row : g) Arrays.fill(row, -1);                   // NOT Arrays.fill(g, -1)
~~~

### 10. Overflow-safe arithmetic 🔴
~~~java
long sum = 0;
for (int x : a) sum += x;                                    // accumulate in long
int safe = Math.addExact(x, y);                              // throws ArithmeticException on overflow
int mid = lo + (hi - lo) / 2;                                // not (lo + hi) / 2
~~~

### 11. Prefix sums for O(1) range queries 🔴
~~~java
long[] prefix = new long[a.length + 1];
for (int i = 0; i < a.length; i++) prefix[i + 1] = prefix[i] + a[i];
long rangeSum = prefix[r + 1] - prefix[l];                   // sum of a[l..r], inclusive
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "Why is array access O(1)?", a: "Elements are contiguous and the same size, so the address is §base + index × elementSize§: one multiplication and addition, independent of n. No traversal is needed.", follow: ["Why can't a linked list do this?", "What about bounds checking?"] },
                        { q: "Array vs ArrayList?", a: "An array is fixed-size and can hold primitives (no boxing), the fastest and smallest. §ArrayList§ wraps an array, grows by ×1.5 (amortised O(1) append) but stores boxed objects and has overhead. Use arrays for fixed-size numeric/hot-loop data, ArrayList for general dynamic lists.", follow: ["How does ArrayList resize?", "Memory per Integer?"] },
                        { q: "What is the complexity of insert, delete, search in an array?", a: "Access O(1). Search O(n) unsorted, O(log n) sorted (binary search). Insert/delete at the end O(1) if space exists; in the middle or start O(n) because elements shift. Resizing is O(n).", follow: ["Why is middle insertion O(n)?"] },
                        { q: "How do you compare two arrays and print one?", a: "§Arrays.equals(a, b)§ for 1D content (§deepEquals§ for nested); §==§ compares references. §Arrays.toString(a)§ / §deepToString§ to print, because §a.toString()§ returns type and hash.", follow: ["What does arr1.equals(arr2) do?"] },
                        { q: "What happens when you assign one array variable to another?", a: "You copy the reference: both variables alias the same array, so changes through one are visible through the other. Use §clone()§ / §Arrays.copyOf§ for an independent (shallow) copy.", follow: ["Is clone deep for 2D arrays?"] },
                        { q: "What are the default values of array elements?", a: "Numeric types 0 (0.0), boolean false, char '\\u0000', references null.", follow: ["What about Integer[]?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "How is a 2D array stored in Java and how should you traverse it?", a: "As an array of row arrays: each row is a separate contiguous object, rows aren't adjacent. Traverse row by row (inner loop over columns) for cache locality; column-first access jumps between row objects and can be several times slower on big matrices.", follow: ["Can rows have different lengths?", "How do you deep-copy it?"] },
                        { q: "Explain array covariance and ArrayStoreException.", a: "Arrays are covariant: §String[]§ is assignable to §Object[]§. Writing a non-String into it through the §Object[]§ reference compiles but fails at runtime with ArrayStoreException because the array knows its element type. Generics are invariant so such errors are caught at compile time; generic array creation is disallowed.", follow: ["Why can't you create a generic array?"] },
                        { q: "Why does Arrays.asList(intArray) behave oddly?", a: "§asList(T...)§ with a primitive array treats the whole §int[]§ as a single element, giving §List<int[]>§ of size 1. Box first (§Arrays.stream(a).boxed().toList()§) or use §Integer[]§. Also the list is fixed-size and backed by the array.", follow: ["What does set() on it do to the array?"] },
                        { q: "How do you sort an int[] in descending order?", a: "Primitives can't take a comparator: sort ascending then reverse, or box to §Integer[]§ and use §Collections.reverseOrder()§, or use a stream (§boxed().sorted(reverseOrder())§). For 2D arrays use a comparator with §Integer.compare§, never subtraction.", follow: ["Why not a - b?"] },
                        { q: "How do you avoid overflow in binary search and sums?", a: "Use §mid = lo + (hi - lo) / 2§ instead of §(lo + hi) / 2§; accumulate sums/products in §long§ (or §Math.addExact§) and consider the value ranges before choosing int. Comparators should use §Integer.compare§ rather than subtraction.", follow: ["What is Integer.MAX_VALUE + 1?"] },
                        { q: "What is amortised O(1) for ArrayList.add?", a: "Most adds write into spare capacity (O(1)). When full, it allocates ~1.5× and copies (O(n)). Because capacity grows geometrically, total copy work over n adds is O(n), so the average per add is O(1), though an individual add can be O(n).", follow: ["How do you avoid the resize cost?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How does Arrays.sort choose its algorithm and why does it matter?", a: "Primitives use dual-pivot quicksort (fast, in place, not stable); object arrays use TimSort (stable, O(n log n) worst case, O(n) extra space). It matters for stability (ordering of equal keys), comparator use (objects only), and memory/boxing costs.", follow: ["When do you need a stable sort?"] },
                        { q: "How do you rotate an array by k in O(n) time and O(1) space?", a: "Normalise §k %= n§, then reverse the whole array, reverse the first k elements, reverse the remaining n-k. Each element is touched a constant number of times; no extra array. (The cyclic-replacement method also works but is trickier.)", follow: ["What if k > n or negative?"] },
                        { q: "Binary search variants: how would you find the first and last occurrence?", a: "Use lower bound (first index with a[i] ≥ target) and upper bound (first index with a[i] > target, minus one for the last). Keep a half-open interval invariant §[lo, hi)§ to avoid off-by-one and infinite loops; each is O(log n).", follow: ["How does Arrays.binarySearch handle duplicates?"] },
                        { q: "How would you handle an array too large for memory?", a: "Don't materialise it: stream/chunk and aggregate (counts, sums, top-K heap), use external sorting with k-way merge, memory-mapped files, or partition by key. Pick algorithms with sequential access and bounded memory.", follow: ["How do you find the median of a huge file?"] },
                        { q: "Why prefer int[] over List<Integer> in performance-sensitive code?", a: "A primitive array stores values contiguously (4 bytes each), has no boxing, and is cache-friendly. A List<Integer> holds references to separate Integer objects (~20 bytes per element including the reference), causing pointer chasing, GC pressure and slower iteration.", follow: ["Are there primitive collections libraries?"] },
                        { q: "How would you design an array-backed structure that supports insertion in the middle efficiently?", a: "Plain arrays need O(n) shifts. Options: a gap buffer (editor), chunked arrays/rope for large sequences, a linked structure when you hold the node, a balanced tree or skip list if you need ordered inserts and indexing. Choose by the access pattern.", follow: ["What does ArrayList.add(index, x) cost?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "A nested loop over a matrix is 10x slower when you swap the loop order.", a: "Cache locality: Java rows are contiguous but rows are separate objects, so iterating columns in the outer loop jumps across rows and misses the CPU cache. Keep rows in the outer loop; if the algorithm needs column access, transpose or restructure.", follow: ["How would you benchmark it?"] },
                        { q: "Your service converts millions of ints into List<Integer> and memory spikes.", a: "Each element becomes a boxed object plus reference (~5× memory) and GC load. Keep data in int[] (or a primitive collection library), stream and aggregate without materialising lists, and only box at API boundaries.", follow: ["How would you measure it?"] },
                        { q: "A sum over a large dataset returns a negative number.", a: "Integer overflow in an int accumulator. Use a long accumulator (or BigInteger/exact math for very large totals), and check intermediate products too.", follow: ["How do you test for it?"] },
                        { q: "A loop that deletes elements from an array/list skips items.", a: "Shifting while iterating with a fixed index skips the element that moved into position i. Use a read/write pointer to compact in one pass, iterate backwards, or use removeIf on lists.", follow: ["What is the time complexity of the naive approach?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "Batch job slows dramatically with data size: an O(n²) hidden in array/list code",
                    body: `**Problem:** processing 10× more records takes ~100× longer.

**Possible causes**
- §contains§/§indexOf§ on a list or array inside a loop.
- Repeated middle inserts/removes (§list.remove(0)§, shifting arrays).
- Nested loops comparing every pair.

**Investigation**
- Profile: hot frames in §indexOf§, §arraycopy§; test with sizes n, 2n, 4n to see the growth curve.

**Solutions**
- Replace membership scans with a §HashSet§/§HashMap§ or a counting array; sort once and use two pointers/binary search; use a read/write pointer or a deque for removals.

**Trade-offs:** hash structures cost O(n) extra memory; sorting costs O(n log n) but pays off for repeated queries.`
                },
                {
                    title: "OutOfMemoryError when loading a large dataset into arrays/lists",
                    body: `**Problem:** the service dies loading or transforming millions of numbers.

**Possible causes**
- Boxed collections (§List<Integer>§) multiplying memory; repeated copies (§copyOf§, streams) alive at once; a single huge array exceeding heap.

**Investigation**
- Heap dump: dominator tree of §Integer§/§Object[]§; GC logs; estimate bytes per element.

**Solutions**
- Use primitive arrays or primitive collections; process in chunks/streams; avoid intermediate copies; increase heap only after reducing waste; use external sort/merge for very large data.

**Trade-offs:** chunked processing complicates algorithms (global statistics need merging); primitive libraries add dependencies.`
                },
                {
                    title: "Wrong totals/negative values from sums and averages",
                    body: `**Problem:** reports show negative totals or incorrect averages for large inputs.

**Possible causes**
- §int§ overflow in sums or products; integer division in averages; casting after the operation.

**Investigation**
- Reproduce with large values; check types of accumulators and intermediate expressions.

**Solutions**
- Accumulate in §long§ (or §BigDecimal§ for money); cast before arithmetic (§(double) sum / n§); use §Math.addExact§ where overflow must fail loudly.

**Trade-offs:** §long§ doubles memory for large arrays of sums; exact math adds checks.`
                },
                {
                    title: "Off-by-one or empty-input bugs in production",
                    body: `**Problem:** exceptions like §ArrayIndexOutOfBoundsException§ on rare inputs (empty list, single element, last page).

**Possible causes**
- Loops assuming at least one element, inclusive/exclusive end confusion (§copyOfRange§), windows that overrun the end.

**Investigation**
- Stack trace and the input that triggered it; add boundary tests (empty, one, two, max size).

**Solutions**
- Guard clauses for empty input; consistent half-open intervals §[lo, hi)§; property-based/boundary unit tests.

**Trade-offs:** extra guards add noise but prevent crashes; tests are the lasting fix.`
                },
                {
                    title: "Merging sorted data from many sources efficiently",
                    body: `**Problem:** combine K sorted arrays/log streams into one sorted output without sorting everything again.

**Possible causes**
- Concatenate-then-sort (O(N log N)) ignores existing order; naive repeated merging is O(K·N).

**Investigation**
- Measure N, K and memory; check whether sources fit in memory.

**Solutions**
- k-way merge with a min-heap of (value, source, index): O(N log K), streaming and low memory; for two arrays, a two-pointer merge O(n + m).

**Trade-offs:** heap adds log K per element; two-pointer merge is simplest for K=2.`
                },
                {
                    title: "Hot loop is slow despite 'optimal' complexity",
                    body: `**Problem:** an O(n) scan over a big matrix/array is slower than expected.

**Possible causes**
- Poor cache locality (column-major traversal), boxing, repeated allocation inside the loop, bounds checks in complicated indexing.

**Investigation**
- Profile with JFR/async-profiler; test with row-major order; check for §Integer§ objects in the loop.

**Solutions**
- Traverse row by row; use primitive arrays; hoist allocations; flatten 2D into 1D when appropriate.

**Trade-offs:** flattening complicates indexing but improves locality and reduces object overhead.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "§arr.length()§" | §length§ is a field for arrays; §length()§ is for Strings. |
| "§arr1 == arr2§ compares contents." | It compares references; use §Arrays.equals§. |
| "Printing an array prints its elements." | It prints type@hash; use §Arrays.toString§. |
| "§b = a§ copies the array." | It copies the reference (alias). |
| "§clone()§ makes a deep copy of §int[][]§." | Shallow: rows are shared. |
| "§Arrays.asList(intArray)§ gives a list of ints." | It gives a §List<int[]>§ of size 1. |
| "§Arrays.fill(matrix, 0)§ zeroes a matrix." | ArrayStoreException; fill each row. |
| "Sorting an int[] descending needs a comparator." | Primitives have none: sort + reverse or box. |
| "§a - b§ is a fine comparator." | Overflows; use §Integer.compare§. |
| "§(lo + hi) / 2§ is fine." | Can overflow; use §lo + (hi - lo) / 2§. |
| "§copyOfRange(a, 1, 3)§ includes index 3." | End is exclusive. |
| "ArrayList add is O(1)." | Amortised O(1); a single add can be O(n). |
| "Sum in an int is fine." | Overflow is silent; use long. |
| "Arrays can be resized." | Size is fixed; resizing allocates a new array. |
| "Interview mistake: coding before clarifying." | Ask about size, ranges, duplicates, sortedness, negatives, in-place requirement first. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### The array-problem routine
**Clarify → Examples & edge cases → Brute force (+ complexity) → Find the waste → Pattern → Code → Dry run → Complexity**

1. **Clarify:** size, value ranges (negatives? overflow?), duplicates, sorted?, in-place?, expected output on empty/no-answer.
2. **Examples:** a normal case, **empty**, **one element**, **all equal**, **negatives**, **max size**.
3. **Brute force:** state it and its complexity: it is your correctness baseline.
4. **Find the repeated work:** what is recomputed? (searching → hash/sort; subarray sums → prefix sums; pair scan → two pointers).
5. **Code carefully** with clear invariants (what do §lo§, §hi§, §w§ mean?).
6. **Dry-run** the example by hand; test edge cases.
7. **State time and space** and mention alternatives.

### Pattern signals
| Signal in the problem | Try |
|---|---|
| "pair/target sum", "have I seen this" | hash map / set |
| sorted array, pair/triplet | two pointers (+ binary search) |
| contiguous subarray sum/range | prefix sums (+ hash map), sliding window (next module) |
| maximum subarray | Kadane |
| in place, remove/move/partition | read/write pointers, swaps, Dutch flag |
| values in 1..n, find missing/duplicate | cyclic sort / index as hash |
| overlapping ranges | sort by start, sweep/merge |
| "k-th", "top k" | heap / quickselect / bucket |
| matrix | traversal order, transpose + reverse, binary search on rows |

### Example: "Explain array vs ArrayList."
**⛔ Weak answer**
> "Array is fixed and ArrayList is dynamic."

**✅ Strong answer**
> "An array is a fixed-size contiguous block, so access is O(1) and it's compact and cache-friendly, and it can hold primitives with no boxing. ArrayList wraps an array and grows by about 1.5× when full, copying elements, so appends are amortised O(1) and middle inserts O(n); but it stores boxed objects, so an ArrayList<Integer> uses several times more memory and has pointer-chasing. I use int[] for fixed-size numeric or hot-loop work and ArrayList when I need a growing collection or collection APIs."

### Avoid rambling
Name the pattern, give the invariant, state complexity, mention one edge case. Then stop.`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Counting/aggregation:** frequency arrays for bounded keys (status codes, hour-of-day buckets).
- **Batching:** collecting items into fixed-size arrays/lists before DB writes.
- **Lookup tables:** precomputed arrays indexed by id/enum ordinal.
- **Pagination and windows:** index arithmetic over sorted arrays.

### Production use cases 🟡
- **Buffers:** byte arrays for I/O, serialisation, hashing, network packets.
- **Time-series bucketing:** arrays of counters per time slice (ring buffers for sliding windows).
- **Metrics:** histograms as arrays of bucket counts.

### Architectural use cases 🟡
- Arrays underlie hash tables, heaps, ring buffers, B-tree pages, columnar storage, bitsets and Bloom filters.
- Columnar analytics: contiguous primitive arrays for vectorised processing.

### Performance use cases 🟡
- Contiguous primitive arrays for cache-friendly numeric work; avoiding boxing; pre-sizing; sequential scans over large datasets.

### Failure scenarios ⚠️
- O(n²) scans on request paths, OOM from boxed collections, silent integer overflow, off-by-one/empty-input crashes, aliasing bugs from shared arrays, cache-unfriendly traversal slowing hot paths.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Basics
Contiguous, same type, fixed size. Access O(1); search O(n) / O(log n) sorted; middle insert/delete O(n); resize O(n). §length§ field, defaults 0/false/null.

### ⚡ Java facts
Arrays are objects: alias on assignment, §==§ is reference equality, §Arrays.equals/toString/deepToString§. §clone§/§copyOf§ shallow. Covariant ⇒ ArrayStoreException. §copyOfRange§ end exclusive.

### ⚡ Memory
Header 16 B; §int[n]§ ≈ 16 + 4n. §Integer[]§/§List<Integer>§ ≈ 5× (refs + objects). 2D = array of row arrays: traverse **row-major**.

### ⚡ Utilities
§Arrays.sort§ (prims: dual-pivot quicksort unstable; objects: TimSort stable), §binarySearch§ (sorted; returns §-(ins)-1§), §fill§, §asList§ (fixed-size; int[] trap), §System.arraycopy§ fast. Descending int[]: sort+reverse or box.

### ⚡ ArrayList
Cap 10, ×1.5, amortised O(1) append, boxed.

### ⚡ Pitfalls
Overflow (use long, §lo + (hi-lo)/2§, §Integer.compare§) · off-by-one · empty/one/all-equal inputs · modifying while iterating · aliasing · §Arrays.fill(2D)§.

### ⚡ Constraints → complexity
n ≤ 10⁵ ⇒ O(n log n); ≤ 5,000 ⇒ O(n²); ≤ 20 ⇒ 2ⁿ. ~10⁸ ops/s.

### ⚡ Approach
Clarify → edge cases → brute force → find repeated work → pattern → code → dry run → complexity.

### 🎯 Critical questions
1. Why is array access O(1)? 2. Array vs ArrayList. 3. 2D layout and traversal order. 4. asList(int[]) trap. 5. Overflow in binary search. 6. Sort descending int[]. 7. Boxing memory cost.`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
ARRAY FUNDAMENTALS: ONE-PAGE SHEET (Java)
==============================================================================
COSTS        access O(1) | search O(n) (O(log n) if sorted) | insert/delete middle O(n) | resize O(n)
             ArrayList.add amortised O(1) (x1.5 growth, cap 10) | System.arraycopy fastest copy
JAVA         int[] a = new int[n] (zeros) | a.length (field) | alias on assignment | == reference
             Arrays.equals/deepEquals/toString/deepToString | clone/copyOf = SHALLOW | copyOfRange end EXCLUSIVE
             covariance -> ArrayStoreException | no generic arrays | Arrays.asList(int[]) -> List<int[]>
MEMORY       header 16B; int[n] ~ 16+4n | Integer[]/List<Integer> ~ 5x (ref + 16B object)
             2D = array of rows (rows separate objects) -> traverse ROW-MAJOR
UTIL         Arrays.sort: prims dual-pivot quicksort (unstable), objects TimSort (stable, comparator ok)
             binarySearch needs sorted; not found = -(insertion point) - 1
             descending int[]: sort + reverse | box + reverseOrder | comparator: Integer.compare (never a-b)
             fill 2D: for (int[] row : g) Arrays.fill(row, v)
SAFE MATH    mid = lo + (hi-lo)/2 | sums in long | Math.addExact | cast before dividing
CONSTRAINTS  n<=1e5 -> n log n | n<=5000 -> n^2 | n<=20 -> 2^n | ~1e8 ops/sec
APPROACH     clarify -> edge cases (empty/1/equal/neg) -> brute force -> repeated work -> pattern -> code -> dry run

CRITICAL MISTAKES
  - == instead of Arrays.equals          - printing array directly
  - shallow clone of 2D                  - (lo+hi)/2 and int sums overflow
  - removing while iterating / index shift - column-major traversal
  - comparator a - b                     - boxing millions of ints
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Array memory model and operation complexities.
- Java array semantics: defaults, §length§, aliasing, equality, shallow copy.
- §Arrays§ utilities (sort, binarySearch, fill, copyOf, equals, toString).
- Array vs ArrayList and boxing cost.
- Overflow, off-by-one and edge-case handling.
- Sorting/binary search basics with overflow-safe midpoint.

### 🟡 P1: Strongly recommended
- 2D arrays: layout, traversal order, directions idiom.
- Counting arrays vs HashMap.
- Prefix sums, in-place read/write pointer template.
- §System.arraycopy§, resizing, conversions between arrays/lists/streams.
- Constraint-driven complexity targets.

### 🟢 P2: Advanced differentiators
- Cache locality reasoning; flattening 2D arrays.
- TimSort vs dual-pivot quicksort properties.
- Handling data larger than memory (external sort, k-way merge).
- Primitive collections libraries.

### ⚪ P3: Specialised
- Bit manipulation arrays (BitSet), off-heap/direct buffers, memory-mapped files.
- SIMD/vectorisation and false sharing.
- Persistent/immutable array structures.`
        }
    ],

    flashcards: [
        { q: "Why is array access O(1)?", a: "Address = base + index × element size: constant work, no traversal." },
        { q: "Cost of inserting/deleting in the middle of an array?", a: "O(n): elements after the index must shift." },
        { q: "Array vs ArrayList in one line?", a: "Array: fixed size, primitives, fastest. ArrayList: growable (×1.5), boxed objects, amortised O(1) append." },
        { q: "Is §length§ a field or method for arrays?", a: "A field: arr.length. String has length(), collections have size()." },
        { q: "Default value of int[] elements? Integer[]?", a: "0 for int[]; null for Integer[]." },
        { q: "What does b = a do for arrays?", a: "Copies the reference: both variables alias the same array." },
        { q: "How do you compare array contents?", a: "Arrays.equals (1D) or Arrays.deepEquals (nested); == compares references." },
        { q: "How do you print an array?", a: "Arrays.toString(a) or Arrays.deepToString(a)." },
        { q: "Is clone() deep for 2D arrays?", a: "No: it's shallow; rows are shared. Clone each row." },
        { q: "What does Arrays.copyOfRange(a, 1, 4) return?", a: "Elements at indices 1, 2, 3 (end is exclusive)." },
        { q: "What does Arrays.binarySearch return when not found?", a: "-(insertion point) - 1." },
        { q: "How do you compute a safe binary search midpoint?", a: "mid = lo + (hi - lo) / 2." },
        { q: "How do you sort an int[] descending?", a: "Sort ascending then reverse, or box to Integer[] and use Collections.reverseOrder()." },
        { q: "Why not use a - b in comparators?", a: "It can overflow and return the wrong sign; use Integer.compare." },
        { q: "Which algorithm does Arrays.sort(int[]) use?", a: "Dual-pivot quicksort (not stable). Object arrays use TimSort (stable)." },
        { q: "What does Arrays.asList(new int[]{1,2,3}) return?", a: "A List<int[]> containing one element (the array)." },
        { q: "Why does Arrays.fill(matrix, 0) fail?", a: "Rows are int[] objects: it tries to store an Integer (ArrayStoreException). Fill each row." },
        { q: "What is array covariance?", a: "String[] is assignable to Object[]; storing a wrong type throws ArrayStoreException at runtime." },
        { q: "Memory of int[1000] vs List<Integer> of 1000?", a: "~4 KB vs ~20 KB (references plus Integer objects)." },
        { q: "Best traversal order for a 2D array?", a: "Row-major: outer loop rows, inner loop columns (cache friendly)." },
        { q: "How does ArrayList grow?", a: "New capacity = old + old/2; allocate and copy; amortised O(1) append." },
        { q: "What complexity should you target for n ≤ 10^5?", a: "O(n log n) or better (about 10^8 simple ops per second)." },
        { q: "When use a counting array instead of a HashMap?", a: "When keys are small and bounded (chars, digits, 0..k): faster and lighter." },
        { q: "How do you copy overlapping ranges efficiently?", a: "System.arraycopy handles overlap correctly and is intrinsic-fast." }
    ],

    checklist: {
        Beginner: [
            "I can create, index, iterate and print arrays in Java.",
            "I know array operation complexities.",
            "I know arrays alias on assignment and need Arrays.equals.",
            "I can use Arrays.sort and Arrays.copyOf."
        ],
        Intermediate: [
            "I can explain array vs ArrayList including boxing and growth.",
            "I can traverse 2D arrays and explain their layout.",
            "I can avoid common pitfalls: asList(int[]), fill on 2D, shallow clone.",
            "I can implement binary search with an overflow-safe midpoint.",
            "I choose counting arrays over maps for bounded keys."
        ],
        "Interview-ready": [
            "I can estimate memory for primitive vs boxed arrays.",
            "I can choose algorithms from input constraints.",
            "I can handle edge cases systematically (empty, single, equal, negative, overflow).",
            "I can explain sort algorithm behaviour (stability, comparators).",
            "I can follow a structured problem-solving routine out loud."
        ],
        Strong: [
            "I can reason about cache locality and optimise hot loops.",
            "I can design solutions for data larger than memory.",
            "I can choose between arrays, lists and primitive collections for a service.",
            "I can write clean, overflow-safe array code with boundary tests."
        ]
    }
});
