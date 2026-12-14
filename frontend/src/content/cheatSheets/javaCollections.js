import { sheet } from "./util";

// Cheat sheet 2 of 2 for "Core Java: HashMap & Collections".
// § = backtick, ~~~ = code fence. Facts are for Java 8+ unless a version is named.
export const javaCollections = sheet({
    id: "java-collections-framework",
    module: "Core Java · HashMap & Collections (2 of 2)",
    title: "Java Collections Framework",
    blurb: "Choosing and using List, Set, Queue/Deque and sorted structures correctly: internals, complexity, ordering, fail-fast behaviour, immutability and concurrent collections.",
    minutes: 45,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** the Collections Framework is the standard set of interfaces (§List§, §Set§, §Queue§, §Deque§, §Map§) and implementations for holding groups of objects, plus utilities (§Collections§, §Arrays§) and the sorting contracts (§Comparable§, §Comparator§).

**Why it exists:** one consistent API (iteration, sorting, streams) over data structures with different performance trade-offs, so you pick the structure by **access pattern**, not by habit.

**Where it shows up:** every Java service: request payloads, DB results, batching, caches, work queues, schedulers, ranking, de-duplication.

**Why it matters for interviews:** it tests whether you can *choose* a structure and justify it with complexity and behaviour (ordering, nulls, thread-safety, fail-fast), and spot bugs (§ConcurrentModificationException§, §UnsupportedOperationException§, wrong §Comparator§).

**What a 3-5 year developer must know:** ArrayList vs LinkedList vs ArrayDeque, Set variants, PriorityQueue, Comparable vs Comparator, fail-fast iterators, immutable vs unmodifiable, concurrent collections, and the complexity of common operations.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Hierarchy and which interface to program against | 🔴 P0 |
| B | List: ArrayList, LinkedList, Vector, wrappers | 🔴 P0 |
| C | Set: HashSet, LinkedHashSet, TreeSet | 🔴 P0 |
| D | Queue/Deque: ArrayDeque, PriorityQueue, BlockingQueue | 🔴 P0 |
| E | Sorting: Comparable, Comparator, TimSort | 🔴 P0 |
| F | Iteration, fail-fast, immutability, utilities | 🟡 P1 |
| G | Concurrent collections | 🟡 P1 |

> The first sheet, **HashMap & Hashing Internals**, covers the Map family in depth.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **Collection vs Map** | §Map§ is **not** a §Collection§ | Different APIs and generics | §Map§ stores pairs; §Collection§ stores elements | §Map<K,V>§ vs §List<E>§ |
| 🔴 **List** | Ordered, indexed, duplicates allowed | Positional access | §get(i)§, §add(i,e)§ | §List<Order>§ |
| 🔴 **Set** | No duplicates | Uniqueness by §equals/hashCode§ (or §compareTo§) | Order depends on impl | §Set<String> seen§ |
| 🔴 **Queue / Deque** | Hold elements for processing; Deque works at both ends | Work queues, BFS, stacks | §offer/poll/peek§ | §ArrayDeque§ |
| 🔴 **Comparable** | Natural order inside the class | Needed by TreeSet, sort, PriorityQueue | §compareTo§ | §String§, §Integer§ |
| 🔴 **Comparator** | External, pluggable order | Multiple orderings without touching the class | §Comparator.comparing(...)§ | sort by price then name |
| 🔴 **Fail-fast iterator** | Throws if collection changes during iteration | Detects bugs | §modCount§; best effort | §ConcurrentModificationException§ |
| 🟡 **Unmodifiable vs immutable** | View that blocks writes vs truly unchangeable | Defensive copying | §unmodifiableList§ is a **view** | §List.copyOf§ |
| 🟡 **RandomAccess** | Marker: indexed access is O(1) | Algorithms choose loops | §ArrayList§ yes, §LinkedList§ no | |
| 🟡 **Amortised O(1)** | Average cost over a sequence | ArrayList append | Occasional O(n) copy | §add(e)§ |
| 🟢 **SequencedCollection** | Collections with defined first/last (Java 21) | Uniform §getFirst/reversed§ | List, Deque, LinkedHashSet, SortedSet | §list.reversed()§ |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Hierarchy 🔴
~~~
Iterable
  └─ Collection
       ├─ List        ArrayList, LinkedList, Vector(Stack), CopyOnWriteArrayList
       ├─ Set         HashSet, LinkedHashSet
       │    └─ SortedSet → NavigableSet   TreeSet, ConcurrentSkipListSet
       └─ Queue       PriorityQueue, ConcurrentLinkedQueue, BlockingQueue...
            └─ Deque  ArrayDeque, LinkedList

Map (separate)  HashMap, LinkedHashMap, TreeMap (SortedMap → NavigableMap), ConcurrentHashMap...
~~~
Program to the **interface** (§List<String> x = new ArrayList<>()§) so the implementation can change.

### List 🔴
- **ArrayList:** resizable array. §new ArrayList<>()§ allocates lazily; first add gives capacity **10**; growth **×1.5**. Random access O(1); insert/remove in the middle O(n) (shifts via §System.arraycopy§). Not thread-safe. Allows nulls.
- **LinkedList:** doubly linked list; implements §List§ **and** §Deque§. O(1) at the ends, §get(i)§ O(n), ~24 bytes of node overhead per element. **Rarely the right choice**: cache-unfriendly and slower in practice.
- **Vector / Stack:** legacy, every method synchronised. Prefer §ArrayList§ / §ArrayDeque§.
- **CopyOnWriteArrayList:** every write copies the array; iterators see a **snapshot**. Good for read-mostly lists (listeners).
- **Arrays.asList(arr):** fixed-size list **backed by the array**: §set§ works (and writes through), §add/remove§ throw §UnsupportedOperationException§.
- **List.of(...)** (Java 9): immutable, **no nulls**. **§Stream.toList()§** (16): unmodifiable, nulls allowed. **§Collectors.toList()§**: a mutable list (no guarantee of type).

### Set 🔴
- **HashSet:** backed by §HashMap§, O(1), no order, one null.
- **LinkedHashSet:** insertion order, O(1).
- **TreeSet:** sorted (red-black tree), O(log n), navigation methods (§floor§, §ceiling§, §higher§, §lower§, §headSet§, §tailSet§, §subSet§). Uses **§compareTo§ for equality**, not §equals§.
- **EnumSet:** bit-vector, fastest for enums.
- **Set.of(...)**: immutable, rejects nulls, throws §IllegalArgumentException§ on duplicates, randomised iteration order.

### Queue / Deque 🔴
| Operation | Throws on failure | Returns special value |
|---|---|---|
| Insert | §add(e)§ | §offer(e)§ |
| Remove head | §remove()§ | §poll()§ |
| Examine head | §element()§ | §peek()§ |

- **ArrayDeque:** resizable circular array; the default **stack and queue**; no nulls; not thread-safe. §push/pop/peek§ operate on the **head**.
- **PriorityQueue:** binary **min-heap** (natural order or §Comparator§); §offer/poll§ O(log n), §peek§ O(1), §remove(Object)§ O(n), building from a collection O(n); **iteration order is NOT sorted**; no nulls; not thread-safe.
- **BlockingQueue** (producer-consumer): §ArrayBlockingQueue§ (bounded), §LinkedBlockingQueue§ (optionally bounded; **unbounded by default**), §PriorityBlockingQueue§, §SynchronousQueue§ (hand-off, no capacity), §DelayQueue§.

### Sorting and ordering 🔴
- **Comparable** (§compareTo§) = natural order; **Comparator** (§compare§) = custom order.
- Contract: antisymmetric, transitive, and *should be consistent with §equals§* (else sorted sets/maps behave oddly).
- §Collections.sort§ / §List.sort§ / §Arrays.sort(Object[])§ → **TimSort**: stable, O(n log n), O(n) extra space. §Arrays.sort(primitive[])§ → dual-pivot quicksort (not stable).

### Iteration and modification 🔴
- For-each uses an §Iterator§. Structural change during iteration (other than §iterator.remove()§) → §ConcurrentModificationException§ (best effort).
- §removeIf§, §replaceAll§, §forEach§ are the safe, concise alternatives.
- §ListIterator§ iterates both ways and can §add§/§set§.

### Unmodifiable vs immutable 🟡
- §Collections.unmodifiableList(l)§ is a **read-only view**; if someone edits §l§, the view changes.
- §List.copyOf(l)§ / §List.of§ make an **independent immutable snapshot** (shallow: elements themselves can still be mutable).

### Concurrent collections 🟡
§ConcurrentHashMap§, §CopyOnWriteArrayList/Set§, §ConcurrentLinkedQueue/Deque§ (lock-free), §ConcurrentSkipListMap/Set§ (sorted, concurrent), blocking queues. Their iterators are **weakly consistent** (never throw CME).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### ArrayList 🔴
~~~
elementData: [a][b][c][d][ ][ ][ ][ ][ ][ ]      size = 4, capacity = 10
add(e)       -> ensure capacity (grow to old + old/2 via Arrays.copyOf) -> elementData[size++] = e
add(i, e)    -> arraycopy shifts [i..size) right by one   (O(n))
remove(i)    -> arraycopy shifts left, null the tail slot (so GC can collect)
~~~
- Amortised O(1) append because growth is geometric (total copying over n appends ≈ O(n)).
- Pre-size with §new ArrayList<>(n)§ or §ensureCapacity§ when you know the size.
- §subList(a,b)§ is a **view**; structurally modifying the parent invalidates it.

### LinkedList 🟡
~~~
first -> [prev|item|next] <-> [prev|item|next] <-> ... <- last
get(i): walk from the nearer end (O(n/2)) | add/remove at ends: relink 2 pointers (O(1))
~~~
Each element costs a node object (header + 3 references), so memory and cache misses make it slower than §ArrayList§ for almost every real workload, even inserts in the middle (finding the position is O(n) anyway).

### ArrayDeque 🔴
~~~
circular buffer with head/tail indices: [ x ][ y ][   ][   ][ a ][ b ]
addFirst: head moves back one slot (wrapping to the end)    addLast: tail moves forward one slot (wrapping to 0)
~~~
Head and tail indices wrap around a plain array, so both ends are O(1) with no shifting; when the array fills it is replaced by a larger copy (older JDKs forced a power-of-two length and used bit-masks; JDK 9+ does not). No node objects, so it's faster and smaller than §LinkedList§, and it replaces §Stack§.

### PriorityQueue (binary heap) 🔴
~~~
array index i:   parent = (i-1)/2   left = 2i+1   right = 2i+2
offer: append at the end, sift UP while smaller than parent         O(log n)
poll : take root, move last to root, sift DOWN                       O(log n)
heapify (new PriorityQueue<>(collection)) builds in O(n)
~~~
Only the **heap property** holds (parent ≤ children), so iterating or printing shows an arbitrary order; only §poll§ order is sorted.

### TreeSet / TreeMap 🟡
Red-black tree (self-balancing BST): height ≤ 2·log₂(n+1) → O(log n) for add/remove/lookup and for navigation (§floor/ceiling§). Equality is decided by the **comparator**: two elements comparing as 0 are the same element.

### HashSet / LinkedHashSet 🟡
§HashSet§ = §HashMap§ with dummy values (see sheet 1). §LinkedHashSet§ = §LinkedHashMap§ (hash table + doubly linked list).

### Sorting (TimSort) 🟡
Finds natural **runs**, extends short runs with binary insertion sort, then merges runs with galloping. **Stable**, O(n log n) worst case, **O(n)** memory, near-O(n) on partially sorted data. A comparator that violates the contract can trigger §IllegalArgumentException: Comparison method violates its general contract!§.

### Fail-fast mechanism 🔴
~~~
collection.modCount++ on structural change (add/remove/clear)
iterator remembers expectedModCount at creation
every next(): if (modCount != expectedModCount) throw ConcurrentModificationException
iterator.remove() updates BOTH, so it is the only safe removal during iteration
~~~

### CopyOnWriteArrayList 🟢
Writes take a lock, copy the whole array, swap the reference. Readers never block and iterate an immutable snapshot. Cost: O(n) per write, memory churn.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### List implementations 🔴
| Feature | ArrayList | LinkedList | Vector | CopyOnWriteArrayList | Arrays.asList |
|---|---|---|---|---|---|
| Backing | array | doubly linked | array (synchronised) | array (copy on write) | the original array |
| get(i) | O(1) | O(n) | O(1) | O(1) | O(1) |
| add at end | amortised O(1) | O(1) | amortised O(1) | O(n) | ❌ fixed size |
| insert/remove middle | O(n) | O(1) after finding node (find is O(n)) | O(n) | O(n) | ❌ |
| Thread-safe | ❌ | ❌ | ✅ (coarse) | ✅ | ❌ |
| **When to choose** | **default** | almost never | legacy | read-heavy listeners | adapt an array |

### Queue-like structures 🔴
| Feature | ArrayDeque | LinkedList | PriorityQueue | Stack |
|---|---|---|---|---|
| Order | FIFO/LIFO | FIFO/LIFO | by priority | LIFO |
| Ends O(1) | ✅ | ✅ | ❌ (log n) | ✅ |
| Nulls | ❌ | ✅ | ❌ | ✅ |
| Thread-safe | ❌ | ❌ | ❌ | ✅ (legacy) |
| **When to choose** | **stack/queue/sliding window** | needs List + Deque and nulls | top-K, scheduling, Dijkstra | **never** (use ArrayDeque) |

### Set implementations 🔴
| Feature | HashSet | LinkedHashSet | TreeSet | EnumSet |
|---|---|---|---|---|
| Order | none | insertion | sorted | enum order |
| add/contains | O(1) | O(1) | O(log n) | O(1) |
| Null | 1 | 1 | ❌ | ❌ |
| Equality via | equals/hashCode | equals/hashCode | **compareTo** | identity |
| **When to choose** | default | de-dupe keeping order | sorted / range queries | enum flags |

### Comparable vs Comparator 🔴
| Feature | Comparable | Comparator |
|---|---|---|
| Defined | inside the class | outside, separate object/lambda |
| Method | §compareTo(T o)§ | §compare(T a, T b)§ |
| Orders per type | one natural | many |
| Can sort classes you don't own | ❌ | ✅ |
| **When to choose** | one obvious natural order | multiple/custom orders |

### Unmodifiable vs immutable vs synchronised 🟡
| | §Collections.unmodifiableList§ | §List.of / List.copyOf§ | §Collections.synchronizedList§ |
|---|---|---|---|
| Independent of source | ❌ view | ✅ | ❌ wrapper |
| Nulls | allowed | **rejected** | allowed |
| Changes if source changes | ✅ yes | no | n/a |
| Purpose | read-only API exposure | true immutability | basic thread-safety (manual lock to iterate) |

### Fail-fast vs weakly consistent 🟡
| | Fail-fast (ArrayList, HashMap) | Snapshot (CopyOnWrite) | Weakly consistent (ConcurrentHashMap) |
|---|---|---|---|
| On concurrent change | throws CME | iterates old copy | may or may not see changes |
| Guaranteed? | no (best effort) | yes | yes (no exception) |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- §ArrayList§: capacity **10** on first add, grows **1.5×**; get O(1), append amortised O(1), middle insert/remove O(n), §contains§ O(n).
- §LinkedList§ §get(i)§ is **O(n)**; looping §for (i<size) list.get(i)§ over it is **O(n²)**.
- **Use §ArrayDeque§ instead of §Stack§ and §LinkedList§** for stacks and queues; it rejects nulls.
- §PriorityQueue§ is a **min-heap**: iteration/§toString§ is **not sorted**; §poll§ is. For a max-heap pass §Collections.reverseOrder()§ or a comparator.
- §TreeSet§/§TreeMap§ use **§compareTo§/comparator for equality**, so an inconsistent comparator silently drops elements.
- **Never compare with §a - b§** in a comparator (overflow). Use §Integer.compare(a, b)§ or §Comparator.comparingInt§.
- Removing inside a for-each throws CME: use §removeIf§ or §Iterator.remove()§.
- §Arrays.asList§ is **fixed-size**; §List.of§ is **immutable and null-hostile**.
- §List<Integer>.remove(int)§ removes by **index**; §remove(Object)§ by **value**: §list.remove(Integer.valueOf(3))§.

### Important 🟡
- §HashSet.add§ returns §false§ for a duplicate and keeps the **existing** element.
- Sorting objects is **stable** (TimSort); sorting primitives is not (and stability is irrelevant for them).
- §Collections.binarySearch§ requires a **sorted** list; on a §LinkedList§ it's slow.
- §subList§ is a view; §new ArrayList<>(list.subList(a, b))§ makes a copy.
- §toArray(new String[0])§ or §toArray(String[]::new)§ (Java 11) is the idiom.
- §Collections.emptyList()§/§List.of()§ are immutable singletons.
- §equals§ on lists is element-wise **and ordered**; on sets it ignores order. **Arrays don't override §equals§**: use §Arrays.equals§ / §Arrays.deepEquals§, and never use an array as a map key.
- §Arrays.asList(int[])§ gives a §List<int[]>§ with **one** element (primitives aren't boxed).
- BlockingQueue: §LinkedBlockingQueue§ is **unbounded unless you pass a capacity**; §Executors.newFixedThreadPool§ uses one, so tasks can pile up until OOM.

### Good to know 🟢
- §EnumSet§/§EnumMap§ beat §HashSet§/§HashMap§ for enums.
- §Stream.toList()§ (Java 16) is unmodifiable; §Collectors.toList()§ is not guaranteed to be anything specific.
- Java 21 adds §getFirst()§, §getLast()§, §reversed()§ on lists/deques and **SequencedSet/SequencedMap**.
- §Collections.synchronizedList§ still requires you to synchronise manually while iterating.
- §ConcurrentSkipListMap§ is the concurrent sorted map (skip list, O(log n)).`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Time complexity 🔴
| Structure | add (end) | insert/remove middle | get by index | contains / search | remove(Object) | Notes |
|---|---|---|---|---|---|---|
| ArrayList | O(1) amortised | O(n) | **O(1)** | O(n) | O(n) | cache-friendly |
| LinkedList | O(1) | O(1) at node, O(n) to find | O(n) | O(n) | O(n) | high memory |
| ArrayDeque | O(1) both ends | n/a | n/a | O(n) | O(n) | best stack/queue |
| PriorityQueue | O(log n) | n/a | n/a | O(n) | O(n) | peek O(1), poll O(log n) |
| HashSet | O(1) | n/a | n/a | **O(1)** | O(1) | unordered |
| LinkedHashSet | O(1) | n/a | n/a | O(1) | O(1) | insertion order |
| TreeSet | O(log n) | n/a | n/a | O(log n) | O(log n) | sorted, floor/ceiling |
| CopyOnWriteArrayList | O(n) | O(n) | O(1) | O(n) | O(n) | read-heavy only |

### Sorting 🔴
| Operation | Time | Space | Stable |
|---|---|---|---|
| §Collections.sort§ / §Arrays.sort(Object[])§ | O(n log n) | O(n) | ✅ TimSort |
| §Arrays.sort(int[])§ | O(n log n) avg | O(log n) | ❌ dual-pivot quicksort |
| §Arrays.parallelSort§ | O(n log n) / cores | O(n) | depends |
| Build heap from n items | O(n) | O(n) | n/a |
| Top-K via min-heap of size K | O(n log K) | O(K) | n/a |

### Backend cost view 🟡
| Cost | What drives it |
|---|---|
| **Memory** | §ArrayList§ ≈ 4 B/ref (+ slack up to 33%); §LinkedList§ ≈ 24 B node + ref; boxed Integers ≈ 16 B each |
| **CPU / cache** | arrays scan far faster than linked nodes (locality); sorting dominates pipelines |
| **GC** | big temporary lists, §toArray§ copies, copy-on-write churn |
| **Latency** | ArrayList growth copies (spike on one add); §CopyOnWriteArrayList§ write cost |
| **Throughput** | §synchronizedList§ is one lock; use concurrent collections/partitioning |

### Tuning 🟡
- Pre-size lists/sets when the size is known.
- Choose the structure by the **dominant operation**: random access → ArrayList; membership → HashSet; sorted/range → TreeSet; head/tail → ArrayDeque; best-K → PriorityQueue.
- Avoid repeated §contains§ on a list (O(n) each): convert to a §Set§ first.
- Process large collections with streams/batches; avoid materialising everything when you can stream.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Choosing and declaring 🔴
~~~java
List<String> names = new ArrayList<>();            // default list
Set<String> unique = new HashSet<>();               // membership
Set<String> ordered = new LinkedHashSet<>();        // unique + insertion order
NavigableSet<Integer> sorted = new TreeSet<>();     // sorted + floor/ceiling
Deque<Integer> stack = new ArrayDeque<>();          // stack AND queue
PriorityQueue<Integer> minHeap = new PriorityQueue<>();
~~~

### 2. ArrayDeque as stack, queue, sliding window 🔴
~~~java
Deque<Integer> stack = new ArrayDeque<>();
stack.push(1); stack.push(2); int top = stack.pop();       // LIFO: push/pop/peek work on the head

Queue<Integer> q = new ArrayDeque<>();
q.offer(1); q.offer(2); int head = q.poll();                // FIFO

// monotonic deque (sliding window maximum idiom)
while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();
dq.offerLast(i);
~~~
Use §offer/poll/peek§ (no exceptions) and remember §ArrayDeque§ rejects nulls.

### 3. PriorityQueue: top-K and custom order 🔴
~~~java
PriorityQueue<Integer> topK = new PriorityQueue<>();        // min-heap of the K largest
for (int x : stream) {
    topK.offer(x);
    if (topK.size() > K) topK.poll();                       // drop the smallest
}                                                           // O(n log K), O(K) memory

PriorityQueue<int[]> byDist = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
PriorityQueue<Integer> maxHeap = new PriorityQueue<>(Collections.reverseOrder());
~~~
⚠️ Don't iterate a §PriorityQueue§ expecting sorted output; §poll§ it.

### 4. Comparator chains 🔴
~~~java
employees.sort(Comparator.comparing(Employee::department)
        .thenComparing(Employee::salary, Comparator.reverseOrder())
        .thenComparing(Employee::name));
list.sort(Comparator.comparing(Person::name, Comparator.nullsFirst(String::compareTo)));
// WRONG: (a, b) -> a.salary - b.salary   (int overflow)   RIGHT: Integer.compare(a.salary, b.salary)
~~~
Comparator must be a consistent total order: otherwise TimSort may throw.

### 5. Comparable on your own class 🟡
~~~java
record Version(int major, int minor) implements Comparable<Version> {
    public int compareTo(Version o) {
        return Comparator.comparingInt(Version::major).thenComparingInt(Version::minor).compare(this, o);
    }
}
~~~
Keep §compareTo§ consistent with §equals§ (records give you §equals§ over all fields).

### 6. Navigation with TreeSet / TreeMap 🟡
~~~java
TreeSet<Integer> t = new TreeSet<>(List.of(10, 20, 30));
t.floor(25);    // 20  greatest <= 25
t.ceiling(25);  // 30  smallest >= 25
t.higher(30);   // null  strictly greater
t.headSet(20, true);   // view of [..20]
~~~

### 7. Safe removal and de-duplication 🔴
~~~java
list.removeIf(x -> x < 0);                                   // preferred
List<String> noDupes = new ArrayList<>(new LinkedHashSet<>(list));   // keep first occurrence order
List<Integer> copy = List.copyOf(list);                       // immutable snapshot
~~~

### 8. Immutability and defensive copies 🟡
~~~java
class Order {
    private final List<Item> items;
    Order(List<Item> items) { this.items = List.copyOf(items); }       // snapshot, rejects nulls
    List<Item> items() { return items; }                                // already immutable
}
~~~
⚠️ §Collections.unmodifiableList(items)§ would still change if the caller edits their original list.

### 9. Arrays and lists 🟡
~~~java
String[] arr = list.toArray(new String[0]);                  // or toArray(String[]::new)
List<Integer> boxed = Arrays.stream(ints).boxed().toList();  // int[] -> List<Integer>
int[] primitives = list.stream().mapToInt(Integer::intValue).toArray();
Arrays.sort(arr, Comparator.reverseOrder());                 // for object arrays only
~~~

### 10. Producer-consumer with a bounded queue 🟡
~~~java
BlockingQueue<Task> queue = new ArrayBlockingQueue<>(1_000);   // bounded = back-pressure
// producer: queue.put(task);   // blocks when full
// consumer: Task t = queue.take();   // blocks when empty
~~~
Always bound production queues, otherwise memory is your only limit.`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "ArrayList vs LinkedList: when would you use each?", a: "§ArrayList§ for almost everything: O(1) indexed access, compact, cache-friendly, amortised O(1) append. §LinkedList§ only when you truly need a list **and** deque semantics with constant-time ends and no indexed access; even then §ArrayDeque§ is usually better. Mid-list insertion is O(1) only *after* you've found the node, which is O(n).", follow: ["Why is LinkedList often slower than ArrayList for inserts?", "Memory per element?"] },
                        { q: "HashSet vs TreeSet vs LinkedHashSet?", a: "§HashSet§: O(1), unordered. §LinkedHashSet§: O(1), insertion order. §TreeSet§: O(log n), sorted, with navigation (floor/ceiling); equality by §compareTo§. Choose by whether you need order or range queries.", follow: ["How does each decide equality?", "Null handling?"] },
                        { q: "Comparable vs Comparator?", a: "§Comparable§ defines the class's single natural order via §compareTo§; §Comparator§ is an external, swappable ordering (multiple orders, classes you don't own). Use Comparable for the obvious natural order, Comparator for everything else.", follow: ["How do you sort by two fields?", "What breaks a comparator?"] },
                        { q: "What is a fail-fast iterator?", a: "An iterator that detects structural modification of the collection after it was created (via §modCount§) and throws §ConcurrentModificationException§. It's a best-effort bug detector, not a thread-safety guarantee.", follow: ["How do you remove safely?", "Which iterators never throw?"] },
                        { q: "Difference between Collection and Collections? List and Set?", a: "§Collection§ is the root interface; §Collections§ is a utility class (§sort§, §unmodifiableList§…). §List§ is ordered with duplicates and index access; §Set§ has no duplicates.", follow: ["Is Map a Collection?"] },
                        { q: "How do you make a collection read-only?", a: "§Collections.unmodifiableX§ gives a read-only **view**; §List.of/copyOf§ gives a truly immutable snapshot (no nulls). Prefer the latter for defensive copies.", follow: ["Does unmodifiableList protect against changes to the source?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "How does ArrayList grow?", a: "Initial capacity 10 on first add (empty shared array until then). When full it allocates a new array of ~1.5× (§old + old>>1§) and copies. Appends are amortised O(1) because capacity grows geometrically. Pre-size with a constructor arg or §ensureCapacity§ if you know the size.", follow: ["Why 1.5x and not 2x?", "What's trimToSize for?"] },
                        { q: "Why prefer ArrayDeque over Stack and LinkedList?", a: "§Stack§ extends §Vector§: every method is synchronised, and it exposes index operations that break the LIFO abstraction. §ArrayDeque§ is a circular array: no node allocation, faster, and a clean Deque API. It does not allow nulls and isn't thread-safe.", follow: ["Which end do push/pop use?"] },
                        { q: "How does PriorityQueue work and is its iteration sorted?", a: "A binary min-heap in an array: offer sifts up and poll sifts down (O(log n)); peek is O(1); building from a collection is O(n). Only the heap property holds, so iteration order is arbitrary; call §poll§ repeatedly to get sorted order.", follow: ["How do you make a max-heap?", "Cost of remove(Object)?"] },
                        { q: "Why does removing inside a for-each throw ConcurrentModificationException?", a: "The for-each uses an iterator that compares §modCount§ with the value captured at creation. §list.remove§ bumps §modCount§ without telling the iterator, so the next §next()§ throws. Use §removeIf§ or §Iterator.remove()§ (which resyncs the count).", follow: ["Can it still throw in a single thread?", "Why might it NOT throw when removing the second-to-last element?"] },
                        { q: "Arrays.asList vs List.of vs new ArrayList<>(...)?", a: "§Arrays.asList§: fixed-size, writes through to the array. §List.of§: immutable, no nulls. §new ArrayList<>(collection)§: independent mutable shallow copy. Pick by whether you need to add/remove and whether the source may change.", follow: ["What does Arrays.asList(intArray) return?"] },
                        { q: "What's the danger of a comparator using subtraction?", a: "§a - b§ overflows for large/negative ints and returns the wrong sign, giving an inconsistent order (and possible TimSort 'contract' exceptions). Use §Integer.compare§ or §Comparator.comparingInt§.", follow: ["What about doubles?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "How does TimSort work and why is it stable?", a: "It detects existing ascending/descending runs, extends short runs with binary insertion sort to a minimum length, and merges runs with a stack of run lengths and galloping mode. Merging never swaps equal elements across runs, so it's stable. O(n log n) worst case, O(n) extra space, nearly O(n) on partially sorted data. Java uses it for objects; primitives use dual-pivot quicksort.", follow: ["Why does stability matter?", "What triggers 'Comparison method violates its general contract'?"] },
                        { q: "Why can a TreeSet 'lose' elements?", a: "It treats two elements as duplicates when the comparator returns 0, not when §equals§ is true. A comparator that sorts strings by length will silently drop a second string of the same length. Make comparators consistent with equals (add tie-breakers).", follow: ["How does HashSet decide equality?"] },
                        { q: "How would you get the top K elements of a large stream?", a: "Keep a min-heap of size K: offer each element and poll when size exceeds K. O(n log K) time, O(K) memory, works on unbounded streams and can be merged across partitions. Sorting everything is O(n log n) and needs O(n) memory.", follow: ["Max-heap vs min-heap choice?", "How to distribute it?"] },
                        { q: "Compare CopyOnWriteArrayList, synchronizedList and Vector.", a: "§Vector§/§synchronizedList§: one lock for every operation; iteration needs manual locking. §CopyOnWriteArrayList§: lock-free reads over snapshot arrays, O(n) writes; excellent for read-mostly data like listener lists; iterators never throw CME but may be stale.", follow: ["When is COW a bad idea?"] },
                        { q: "BlockingQueue implementations and when to pick each?", a: "§ArrayBlockingQueue§: bounded, single lock, optional fairness. §LinkedBlockingQueue§: two locks (better throughput), unbounded unless capped. §PriorityBlockingQueue§: unbounded priority order. §SynchronousQueue§: direct hand-off. §DelayQueue§: elements available after a delay. Always bound production queues for back-pressure.", follow: ["Which queue does newFixedThreadPool use?", "And newCachedThreadPool?"] },
                        { q: "Why is LinkedList.get(i) in a loop an anti-pattern?", a: "Each §get(i)§ walks from the nearer end: O(n), so the loop is O(n²). Iterate with an iterator/for-each (O(n)), or use an §ArrayList§.", follow: ["What is the RandomAccess marker?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "Your batch job is slow when it checks list.contains(id) for each of 1M records.", a: "§ArrayList.contains§ is O(n), so 1M × n is quadratic. Build a §HashSet§ of ids once (O(n)) and test membership in O(1). If memory matters, use a bitset/Bloom filter; if ordering matters keep the list too.", follow: ["Cost of building the set?", "What if the ids are ints in a small range?"] },
                        { q: "Production logs show UnsupportedOperationException when adding to a list.", a: "The list came from §List.of§, §Arrays.asList§, §Collections.unmodifiableList§, §Stream.toList()§ or a DAO/Collectors that returns an immutable list. Copy first (§new ArrayList<>(source)§) when you need mutability, and don't rely on §Collectors.toList()§ returning a mutable type.", follow: ["How would you prevent this in an API contract?"] },
                        { q: "A thread pool's memory keeps growing during a traffic spike.", a: "A fixed pool with the default unbounded §LinkedBlockingQueue§ accepts unlimited tasks. Use a bounded queue with a rejection policy (caller-runs, abort) and back-pressure upstream; monitor queue depth.", follow: ["What happens with SynchronousQueue?"] },
                        { q: "A sorted set 'randomly' drops entries after you added a comparator.", a: "The comparator returns 0 for distinct elements (e.g. compares only one field). TreeSet treats them as equal and refuses the second. Add tie-breakers on all identifying fields or use a list + sort.", follow: ["How would you test the comparator?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "An endpoint takes seconds when you merge two large lists",
                    body: `**Problem:** merging/filtering two lists of ~100k items is O(n²) slow.

**Possible causes**
- §list.contains§ / §indexOf§ inside a loop.
- §LinkedList§ with §get(i)§ in a loop.
- Repeated §list.remove(0)§ (O(n) shift each time).

**Investigation**
- Profile: hot frames in §ArrayList.indexOf§, §LinkedList.node§, §System.arraycopy§.
- Count loop depth and data sizes.

**Solutions**
- Index one side in a §HashMap§/§HashSet§ (O(n)).
- Use an §ArrayDeque§ for queue-like removal at the head.
- Sort once and use two pointers or §binarySearch§.

**Trade-offs:** extra memory for the index; sorting costs O(n log n) but pays off for repeated queries.`
                },
                {
                    title: "OutOfMemoryError from collections in a long-running service",
                    body: `**Problem:** heap grows until OOM; the dominator tree shows a huge §ArrayList§/§HashMap§/queue.

**Possible causes**
- Unbounded caches and queues (§LinkedBlockingQueue§ default capacity).
- Lists accumulated per request but never cleared (static field).
- Loading a whole result set into a list instead of streaming.
- ArrayList slack after huge growth (capacity ≫ size).

**Investigation**
- Heap dump in MAT, check retained size and the GC root path; compare dumps over time.

**Solutions**
- Bound queues/caches; paginate or stream (cursors, §Stream§).
- §trimToSize§ or rebuild collections that shrank.
- Use primitive/specialised collections if boxing dominates.

**Trade-offs:** back-pressure rejects or delays work; streaming complicates code but caps memory.`
                },
                {
                    title: "ConcurrentModificationException under load",
                    body: `**Problem:** sporadic CME from a shared §ArrayList§/§HashMap§ iteration.

**Possible causes**
- Two threads (one iterating, one adding/removing) on a non-thread-safe collection.
- Same-thread modification inside a loop.

**Investigation**
- Stack trace shows the iterator's §checkForComodification§; find the writer (thread dump / code search); check whether the collection is a shared field.

**Solutions**
- Single-thread case: §removeIf§ / iterator removal.
- Concurrent case: §CopyOnWriteArrayList§ (read-mostly), §ConcurrentHashMap§/§ConcurrentLinkedQueue§, or confine and publish immutable snapshots.
- Iterate over a defensive copy.

**Trade-offs:** copy-on-write costs O(n) per write; snapshots may be slightly stale.`
                },
                {
                    title: "Ranking job: sorted output is wrong or sort throws 'Comparison method violates its general contract'",
                    body: `**Problem:** results out of order intermittently; sometimes §IllegalArgumentException§ in §TimSort§.

**Possible causes**
- Comparator not transitive/consistent (compares doubles with an epsilon, uses subtraction, ignores nulls, mutable fields changing during the sort).
- Sorting while other threads update the same objects.

**Investigation**
- Unit-test the comparator with edge values (min/max, NaN, equal, null); check §compare(a,b) == -compare(b,a)§ and transitivity; look for concurrent mutation.

**Solutions**
- §Comparator.comparing(...)§ chains, §Double.compare§, §nullsFirst§; snapshot immutable sort keys before sorting.

**Trade-offs:** copying keys costs memory but makes ordering deterministic.`
                },
                {
                    title: "Top-N leaderboard over a stream of millions of events",
                    body: `**Problem:** keeping every score and sorting on each request is too slow and memory-hungry.

**Possible causes**
- Re-sorting the full list per query (O(n log n)).

**Investigation**
- Measure request latency vs data size; check query frequency and freshness requirements.

**Solutions**
- Min-heap of size K (§PriorityQueue§) updated per event: O(log K).
- Per-player map plus a §TreeSet§/skip list for rank queries (or Redis sorted sets across instances).
- Periodic batch rebuild for approximate leaderboards.

**Trade-offs:** heaps give top-K only (not arbitrary rank); sorted sets support rank/range but cost O(log n) per update and more memory; Redis adds a network hop but scales across servers.`
                },
                {
                    title: "Subtle bug: list.remove(1) did not remove the value 1",
                    body: `**Problem:** a §List<Integer>§ still contains the element after §remove(1)§; an unexpected element disappeared.

**Possible causes**
- Overload resolution: §remove(int index)§ is chosen over §remove(Object)§ for an int literal, so it removed **index 1**.

**Investigation**
- Reproduce in a unit test; check the argument's static type.

**Solutions**
- §list.remove(Integer.valueOf(1))§ or §list.removeIf(x -> x == 1)§; consider using a §Set§ if you remove by value a lot.

**Trade-offs:** none, but add a test: overload-driven bugs are easy to reintroduce.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "LinkedList is faster for insertions." | Only at the ends or via an existing iterator position; finding the spot is O(n) and cache misses make it slower than ArrayList in practice. |
| "Use Stack for a stack." | §Stack§ is a synchronised legacy class; use §ArrayDeque§ (§push/pop/peek§). |
| "PriorityQueue iterates in sorted order." | Only §poll§ order is sorted; iteration shows heap order. |
| "§Arrays.asList§ returns a normal ArrayList." | It's a fixed-size, array-backed view; §add/remove§ throw. |
| "§Collections.unmodifiableList§ makes the list immutable." | It's a view; changes to the backing list show through. |
| "§List.of§ accepts nulls." | It throws §NullPointerException§ (also §Set.of§, §Map.of§). |
| "§Set.of§ keeps insertion order." | Iteration order is unspecified and randomised per JVM run; duplicates throw §IllegalArgumentException§. |
| "TreeSet uses equals." | It uses the comparator/§compareTo§: a bad comparator drops elements. |
| "Fail-fast = thread-safe." | It's a best-effort bug detector; it does not make a collection safe. |
| "Removing in for-each is fine if I stop right after." | Often works by accident (second-to-last element) but is still wrong; use §removeIf§. |
| "§list.remove(3)§ removes the value 3." | On §List<Integer>§ it removes **index** 3. |
| "§synchronizedList§ is fully thread-safe." | Single operations only; iteration and compound actions need external locking. |
| "Sorting a list of 1M ints needs a custom algorithm." | Use §Arrays.sort§/§List.sort§; know the complexity and stability. |
| "Collections are thread-safe if I only read." | Only if the data was safely published and nobody writes; otherwise use immutable snapshots. |
| "Interview mistake: just reciting complexities." | Tie each choice to the workload ("membership checks dominate, so a Set"). |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Pick by workload → complexity → internals → trade-off → alternative**

For "which collection would you use?" questions, first state the **dominant operation** and constraints (order, duplicates, nulls, concurrency, size), then name the structure, its complexity and one trade-off.

### Example: "ArrayList vs LinkedList?"
**⛔ Weak answer**
> "ArrayList uses an array and LinkedList uses linked list. LinkedList is faster for insert and delete, ArrayList is faster for get."

Why weak: repeats the textbook line that is misleading, no complexity detail, no real-world guidance.

**✅ Strong answer**
> "ArrayList is a resizable array: O(1) indexed access, amortised O(1) append, compact and cache-friendly. LinkedList is a doubly linked list: O(1) at the ends but O(n) to find any position, plus about 24 bytes of node overhead per element, so even 'insert in the middle' is O(n) overall. In practice I default to ArrayList, and for queue or stack use cases I use ArrayDeque, which beats LinkedList. I'd only reach for LinkedList if I specifically needed List and Deque behaviour together with nulls."

Why strong: complexity, memory, cache behaviour, a clear recommendation and the exception case.

### Scenario drill
*Symptom → likely structure/complexity problem → how I'd measure → fix → trade-off.* Example: "slow membership checks" → list.contains is O(n) → profile → HashSet → extra memory.

### Avoid rambling
- Answer the question asked first, in one or two sentences.
- Give one concrete example (e.g. top-K with a heap).
- Stop and offer depth ("happy to go into TimSort / the heap sift if useful").`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Request/response lists:** §List<T>§ for DTOs, pagination; §Set<Long>§ for id de-duplication.
- **Ordering and ranking:** §Comparator§ chains for sorting API results; §TreeMap§/§TreeSet§ for time windows and nearest-key lookups.
- **Work queues:** §ArrayBlockingQueue§/§LinkedBlockingQueue§ between threads; thread pool queues.
- **Graph/tree traversal:** §ArrayDeque§ for BFS queue / DFS stack.
- **Top-K / scheduling:** §PriorityQueue§ (job scheduler by next-run time, Dijkstra, merging sorted streams).

### Production use cases 🟡
- **Listener lists** in frameworks: §CopyOnWriteArrayList§ (rare writes, many reads).
- **Bounded buffers** for logging/async appenders: bounded blocking queues with an overflow policy.
- **Defensive copies** at API boundaries: §List.copyOf§ for immutable domain objects.
- **Batching:** collect into a list until size/time threshold, then flush.

### Architectural use cases 🟡
- Collections are the in-memory analogue of larger patterns: queue ↔ message broker, sorted set ↔ Redis ZSET, hash set ↔ distinct counts/Bloom filters, priority queue ↔ delayed job schedulers.

### Performance use cases 🟡
- Replace nested loops with hash lookups; pre-size collections; avoid boxing in hot loops; stream instead of materialising.

### Failure scenarios ⚠️
- Unbounded queues → OOM; shared non-thread-safe lists → CME/lost updates; mutable elements in sets/maps; comparator bugs → wrong results or sort exceptions; accidental immutability errors (§UnsupportedOperationException§) at runtime.`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Defaults to remember
- **List → ArrayList** · **Set → HashSet** · **Stack/Queue → ArrayDeque** · **Top-K → PriorityQueue** · **Sorted → TreeSet** · **Order + unique → LinkedHashSet** · **Concurrent → java.util.concurrent**.

### ⚡ ArrayList / LinkedList
- ArrayList: cap 10, ×1.5, O(1) get, amortised O(1) append, O(n) middle; **LinkedList** get O(n), ~24 B/node, rarely best.

### ⚡ Queue/Deque
- §offer/poll/peek§ = safe; §add/remove/element§ = throw. ArrayDeque: no nulls, §push/pop§ at head.
- PriorityQueue: min-heap, O(log n) offer/poll, **iteration not sorted**, §remove(Object)§ O(n).

### ⚡ Sorting
- Comparable (natural) vs Comparator (external). TimSort: stable, O(n log n), O(n) space. **No §a-b§ comparators.**
- TreeSet/TreeMap equality = §compareTo§ → inconsistent comparator drops elements.

### ⚡ Iteration & immutability
- Fail-fast via §modCount§; remove with §removeIf§ / §Iterator.remove()§.
- §Arrays.asList§ fixed-size; §List.of§ immutable, no nulls; §unmodifiableList§ = view; §copyOf§ = snapshot.

### ⚡ Concurrency
- §CopyOnWriteArrayList§ (read-mostly), §ConcurrentLinkedQueue§, §ConcurrentSkipListMap§, §BlockingQueue§ (bound it!), §LinkedBlockingQueue§ default **unbounded**.

### ⚡ Traps
§list.remove(int)§ vs §remove(Object)§ · Arrays.asList(int[]) · for-each removal · unbounded queues · TreeSet dropping elements · LinkedList.get in loops · array as map key · PriorityQueue iteration order.

### 🎯 Critical questions
1. ArrayList vs LinkedList vs ArrayDeque. 2. How does PriorityQueue work? 3. Comparable vs Comparator. 4. Why CME and how to avoid? 5. Top-K from a stream. 6. Unmodifiable vs immutable. 7. How does TimSort work?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
JAVA COLLECTIONS: ONE-PAGE SHEET
==============================================================================
CHOOSE BY ACCESS PATTERN
  index access ........ ArrayList            membership .......... HashSet
  unique + order ...... LinkedHashSet        sorted / range ...... TreeSet (floor/ceiling)
  stack / queue ....... ArrayDeque           top-K / scheduling .. PriorityQueue (min-heap)
  concurrent .......... CopyOnWriteArrayList | ConcurrentLinkedQueue | BlockingQueue

COMPLEXITY
  ArrayList   get O(1)  append O(1)*  mid-insert O(n)  contains O(n)        (*amortised)
  LinkedList  get O(n)  ends O(1)     ~24 B/node       -> prefer ArrayDeque
  HashSet     O(1) avg                 TreeSet O(log n)
  PriorityQueue offer/poll O(log n)  peek O(1)  remove(Object) O(n)  heapify O(n)
  Sort objects TimSort O(n log n) stable, O(n) space | primitives dual-pivot quicksort

INTERNALS
  ArrayList cap 10 -> x1.5 (arraycopy)       ArrayDeque circular array, no nulls
  Heap: parent (i-1)/2, kids 2i+1, 2i+2      TreeSet/TreeMap red-black tree, equality = compareTo
  Fail-fast: modCount vs expectedModCount -> ConcurrentModificationException

QUEUE API     throws: add remove element      returns: offer poll peek
IMMUTABILITY  Arrays.asList fixed-size | List.of immutable+no nulls | unmodifiableX = VIEW | copyOf = snapshot
ORDERING      Comparable (natural) | Comparator.comparing().thenComparing() | never a - b

CRITICAL MISTAKES
  - remove inside for-each (use removeIf)      - list.remove(int) vs remove(Object)
  - Stack / LinkedList as queue                - Arrays.asList(int[]) -> List<int[]>
  - TreeSet comparator returning 0 for distinct items
  - unbounded LinkedBlockingQueue              - iterating a PriorityQueue expecting order
  - shared ArrayList across threads

TOP QUESTIONS  ArrayList vs LinkedList | PriorityQueue internals | Comparable vs Comparator
               fail-fast | top-K stream | TimSort | immutable vs unmodifiable
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- Hierarchy; ArrayList vs LinkedList vs ArrayDeque; HashSet/LinkedHashSet/TreeSet.
- Complexity of common operations.
- Comparable vs Comparator, writing comparator chains correctly.
- Fail-fast iterators and safe removal.
- Immutable vs unmodifiable vs fixed-size (§List.of§, §Arrays.asList§).
- PriorityQueue basics and top-K.

### 🟡 P1: Strongly recommended
- ArrayList growth, pre-sizing, memory overhead.
- PriorityQueue/heap internals; TreeSet navigation methods.
- Thread-safe options: §CopyOnWriteArrayList§, concurrent queues, §BlockingQueue§ types and bounding.
- TimSort properties (stable, O(n log n), O(n)).
- Pitfalls: §remove(int)§ vs §remove(Object)§, comparator consistency with equals.

### 🟢 P2: Advanced differentiators
- TimSort mechanics (runs, galloping) and the "contract violated" exception.
- Skip lists (§ConcurrentSkipListMap§), lock-free queues (Michael-Scott), §LinkedTransferQueue§.
- Spliterators and parallel streams over collections.
- Java 21 sequenced collections.

### ⚪ P3: Specialised
- Primitive collections (fastutil, Eclipse Collections, Trove) for memory-critical code.
- Persistent/immutable collections (Vavr, Guava Immutable*).
- Off-heap queues (Chronicle Queue), LMAX Disruptor ring buffers.`
        }
    ],

    flashcards: [
        { q: "ArrayList default capacity and growth?", a: "10 on first add (lazy); grows ×1.5 (old + old>>1) by copying to a new array." },
        { q: "Why is ArrayList.add amortised O(1)?", a: "Capacity grows geometrically, so total copy work over n appends is O(n)." },
        { q: "get(i) complexity: ArrayList vs LinkedList?", a: "O(1) vs O(n). LinkedList walks from the nearer end." },
        { q: "What should you use instead of Stack?", a: "ArrayDeque (push/pop/peek on the head). Stack is synchronised legacy Vector." },
        { q: "Queue methods that throw vs return null?", a: "Throw: add/remove/element. Return special value: offer/poll/peek." },
        { q: "Is PriorityQueue iteration sorted?", a: "No. Only the heap property holds; poll() gives sorted order." },
        { q: "PriorityQueue complexities?", a: "offer/poll O(log n), peek O(1), remove(Object)/contains O(n), build from collection O(n)." },
        { q: "How do you make a max-heap?", a: "new PriorityQueue<>(Collections.reverseOrder()) or a reversed comparator." },
        { q: "How does TreeSet decide two elements are equal?", a: "compareTo/comparator returning 0, not equals()." },
        { q: "Comparable vs Comparator?", a: "Comparable: natural order in the class (compareTo). Comparator: external, multiple orders (compare)." },
        { q: "Why not write a comparator as a - b?", a: "Integer overflow gives the wrong sign. Use Integer.compare or Comparator.comparingInt." },
        { q: "Which algorithm does Collections.sort use?", a: "TimSort: stable, O(n log n), O(n) extra space, fast on partially sorted data." },
        { q: "Is Arrays.sort(int[]) stable?", a: "No: dual-pivot quicksort for primitives (stability is meaningless there)." },
        { q: "What is a fail-fast iterator?", a: "It compares modCount with its expected value and throws ConcurrentModificationException on structural change. Best effort only." },
        { q: "Safe ways to remove while iterating?", a: "removeIf(), Iterator.remove(), or iterate a copy. For shared data use concurrent collections." },
        { q: "Arrays.asList vs List.of?", a: "asList: fixed-size, array-backed (set allowed, nulls allowed). List.of: immutable, no nulls, Java 9+." },
        { q: "Unmodifiable vs immutable?", a: "unmodifiableList is a read-only view of a list that may still change; List.copyOf/List.of are independent immutable snapshots." },
        { q: "What does list.remove(1) do on List<Integer>?", a: "Removes index 1 (remove(int) overload). Use remove(Integer.valueOf(1)) to remove the value." },
        { q: "What does Arrays.asList(new int[]{1,2,3}) return?", a: "A List<int[]> with a single element: primitives aren't auto-boxed in varargs." },
        { q: "Why is LinkedList rarely the right choice?", a: "O(n) positional access, ~24 B per node overhead and poor cache locality; ArrayList or ArrayDeque win in practice." },
        { q: "How do you get the top K of a stream?", a: "Min-heap of size K: offer each element, poll when size > K. O(n log K), O(K) memory." },
        { q: "When is CopyOnWriteArrayList appropriate?", a: "Read-mostly lists (listeners): lock-free snapshot reads, O(n) writes." },
        { q: "Which queue does Executors.newFixedThreadPool use?", a: "An unbounded LinkedBlockingQueue: tasks can pile up until OOM. Use a bounded queue for back-pressure." },
        { q: "What is SynchronousQueue?", a: "A hand-off queue with no capacity; each put waits for a take. Used by newCachedThreadPool." },
        { q: "Name TreeSet navigation methods.", a: "floor, ceiling, lower, higher, headSet, tailSet, subSet, first, last, pollFirst." },
        { q: "How do you remove duplicates but keep order?", a: "new ArrayList<>(new LinkedHashSet<>(list))." },
        { q: "Can ArrayDeque hold nulls?", a: "No: null is the sentinel returned by poll/peek. LinkedList allows nulls." }
    ],

    checklist: {
        Beginner: [
            "I can name the main interfaces (List, Set, Queue, Map) and say whether Map is a Collection.",
            "I know ArrayList, LinkedList, HashSet, TreeSet and their basic differences.",
            "I can sort a list with a Comparator.",
            "I know why removing inside a for-each throws an exception."
        ],
        Intermediate: [
            "I can state the time complexity of common operations for each main structure.",
            "I use ArrayDeque for stacks and queues, and understand offer/poll/peek.",
            "I can explain Comparable vs Comparator and write a multi-field comparator.",
            "I understand Arrays.asList, List.of, unmodifiableList and copyOf differences.",
            "I can explain fail-fast vs concurrent iterators."
        ],
        "Interview-ready": [
            "I can explain ArrayList growth, heap sift operations and red-black tree guarantees.",
            "I can solve a top-K problem with a PriorityQueue and justify its complexity.",
            "I can explain TimSort at a high level and why comparator contracts matter.",
            "I can choose between concurrent collections and justify bounded queues.",
            "I can handle follow-ups on TreeSet equality, immutability and thread-safety."
        ],
        Strong: [
            "I can diagnose OOM/CPU issues caused by collection choice using heap dumps and profilers.",
            "I can discuss memory overhead (boxing, node size, slack) with realistic numbers.",
            "I can design a bounded, back-pressured producer-consumer pipeline.",
            "I can evaluate primitive or persistent collection libraries for a hot path."
        ]
    }
});
