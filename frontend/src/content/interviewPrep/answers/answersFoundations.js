import { a } from "../util";

// Model answers for the Phase 1 foundation materials. Arrays line up by index
// with the questions in ../materialsFoundations.js. § = backtick, ~~~ = code fence.
export const answers = {
    complexity: a({
        basic: [
            `**O(log n).** Binary search works on a *sorted* array. Each comparison with the middle element throws away half of the remaining range, so the range shrinks n → n/2 → n/4 → … → 1. The number of halvings needed is log₂ n.

- 1,000,000 elements need at most about 20 comparisons.
- Iterative version: **O(1)** extra space. Recursive version: O(log n) stack.
- The precondition matters: if the data is unsorted you must sort first (O(n log n)), so binary search only pays off when you search many times.`,
            `**Time complexity** is how the *number of operations* grows with input size. **Space complexity** is how the *extra memory* grows with input size.

- Count the memory you allocate yourself **and** the recursion stack. Input that was handed to you is usually not counted (it is "auxiliary space").
- They trade against each other: the HashMap version of Two Sum is O(n) time but O(n) space; the brute force is O(n²) time but O(1) space.
- In an interview always say both, and say which one you are optimising and why.`,
        ],
        intermediate: [
            `Java strings are immutable, so §s += x§ never appends in place. It allocates a **new** string of length (old + new) and copies every character of the old one.

- Iteration i copies about i characters, so n iterations copy 1 + 2 + … + n = n(n+1)/2 characters, which is **O(n²)**.
- The compiler optimises a *single* expression like §a + b + c§ but it cannot remove the copy across loop iterations.
- Fix: §StringBuilder§ keeps a growable char buffer and appends in amortised O(1), so the loop is O(n).

~~~java
StringBuilder sb = new StringBuilder(n * 8); // pre-size if you can estimate
for (String part : parts) sb.append(part).append(',');
String result = sb.toString();
~~~`,
            `**Amortised** means the cost is averaged over a whole *sequence* of operations, not paid by each one.

§ArrayList.add§ is usually O(1) (write into a spare slot). When the array is full it allocates a bigger one (about 1.5×) and copies everything, which is O(n). But that expensive step happens rarely: the copy cost over n appends is about n + n/1.5 + n/1.5² … = O(n) total, so the **average** cost per append is O(1).

Caveats an interviewer likes to hear: a *single* append can still be O(n) (so amortised is not a latency guarantee), and if you know the size, §new ArrayList<>(capacity)§ avoids the copies entirely.`,
        ],
        advanced: [
            `Merge sort recurrence: **T(n) = 2·T(n/2) + O(n)**: two half-size sub-problems plus a linear merge.

Recursion tree:
- Level 0: one problem of size n, merge cost n.
- Level 1: two problems of size n/2, total merge cost 2·(n/2) = n.
- Level k: 2ᵏ problems of size n/2ᵏ, total merge cost n.
- The tree stops when size is 1, i.e. after **log₂ n** levels.

Total = n work × log n levels = **O(n log n)** in best, average and worst case. (Master theorem, case 2, gives the same result.) Space is **O(n)** for the merge buffer, and the sort is stable, which is why Java uses a merge-sort variant (TimSort) for objects.`,
            `Acceptable when **n is small and bounded**, or the code runs once or rarely:

- n ≤ ~5,000 (n² = 25M operations, a few ms). Examples: validating a config with 200 entries, comparing two small lists.
- One-off scripts, data migrations, or when the simple solution is clearer and the constant is tiny.
- When n² beats a cleverer algorithm's constant factors on small inputs (insertion sort is used inside TimSort for tiny runs).

Not acceptable when n can reach 10⁵ or more (10¹⁰ operations), on a request path with a latency SLO, or when n is user-controlled (a denial-of-service risk). A good habit is to ask the interviewer for the maximum n and work back from roughly 10⁸ simple operations per second.`,
        ],
        scenario: [
            `The input grew **10×** but the time grew **100×** (40 ms → 4 s). That is the signature of **quadratic** behaviour, O(n²). (Linear growth would give ~400 ms; n log n ~ 530 ms.) I would first confirm with a third data point (say 5,000 rows) to check the curve, then look for:

1. **Nested loops** over the result set, or §list.contains()§ / §list.remove()§ inside a loop.
2. **N+1 queries**: one extra query per row. Check the SQL log for query count.
3. **String concatenation** in a loop, or sorting inside a loop.
4. **Database**: a missing index causing a full scan per row, or a join that multiplies rows. Run §EXPLAIN§.
5. Memory pressure: a GC-heavy O(n) path can look super-linear.

I would profile (flame graph or a sampling profiler) rather than guess, fix the hot spot (HashMap lookup instead of nested loop, a batched query, an index), then re-run the same three sizes to prove the curve is now linear.`,
        ],
    }),

    "java-oop-solid": a({
        basic: [
            `**Interface** = a contract (what). **Abstract class** = partial implementation with shared state (what + some how).

| | Interface | Abstract class |
|---|---|---|
| Inheritance | A class can implement many | A class can extend only one |
| State | Only constants (§static final§) | Instance fields allowed |
| Constructors | None | Yes (called by subclasses) |
| Methods | Abstract, §default§, §static§ (Java 8+) | Abstract and concrete, any access level |

Rule of thumb: use an **interface** to describe a capability that unrelated classes can have (§Comparable§, §PaymentGateway§). Use an **abstract class** when closely related classes share fields and template logic. Prefer interfaces for public APIs because they keep callers decoupled and are easy to mock.`,
            `**Overloading** = same method name, *different parameter list*, in the same class (or hierarchy). Resolved at **compile time** from the static argument types. Return type alone cannot distinguish overloads.

**Overriding** = a subclass provides its own body for an inherited method with the **same signature**. Resolved at **run time** by the object's actual class (dynamic dispatch), which is what makes polymorphism work.

~~~java
class Animal { String sound() { return "..."; } }
class Dog extends Animal { @Override String sound() { return "Woof"; } }

Animal a = new Dog();
a.sound();            // "Woof": runtime type decides (overriding)
print(1); print("x"); // compile-time choice (overloading)
~~~

Always use §@Override§ so the compiler catches a signature typo. Overriding cannot reduce visibility or throw broader checked exceptions.`,
        ],
        intermediate: [
            `Inheritance ("is-a") couples the child to the parent's *implementation*. Composition ("has-a") couples it only to the parent's *interface*.

Problems with inheritance:
- **Fragile base class**: changing the parent can silently break children.
- It exposes the whole parent API, even methods that make no sense for the child.
- It is fixed at compile time and Java has single inheritance.

Composition fixes this: hold a collaborator, delegate to it, and swap it at runtime (or inject a mock in tests).

~~~java
// Instead of: class EmailOrder extends Order
class OrderService {
    private final Notifier notifier;               // composed, injectable
    OrderService(Notifier notifier) { this.notifier = notifier; }
    void place(Order o) { /* ... */ notifier.send(o); }
}
~~~

Use inheritance only for a true, stable is-a relationship where the subclass honours the parent contract.`,
            `**Liskov Substitution Principle:** anywhere a parent type is used, you must be able to substitute a subtype *without breaking correctness*. The subtype may not strengthen preconditions, weaken postconditions, or throw unexpected exceptions.

**Classic violation:** §Square extends Rectangle§. A caller does §r.setWidth(4); r.setHeight(5);§ and expects area 20. A Square that keeps both sides equal returns 25. The subclass broke the contract.

**Backend example:** §ReadOnlyList extends List§ whose §add()§ throws §UnsupportedOperationException§. Code written for §List§ now crashes.

Fix: do not model it as inheritance. Use a smaller interface (§ReadableList§), or composition, so the type hierarchy only promises what every subtype can really do.`,
        ],
        advanced: [
            `**Dependency Inversion Principle (DIP):** high-level modules should not depend on low-level modules; both should depend on **abstractions**. Abstractions should not depend on details.

**Spring's IoC container is DIP in practice:**
- §OrderService§ depends on the interface §PaymentGateway§, not on §StripeGateway§.
- The container (not your code) decides which implementation to create and **injects** it through the constructor.
- Swapping the implementation (a stub in tests, a different provider per profile) needs no change in §OrderService§.

Distinguish the three terms: DIP is the *principle*, dependency injection is the *technique* that supplies the dependency, and IoC is the broader idea that the framework controls object creation and wiring instead of your code calling §new§.`,
            `**The contract:** if two objects are equal by §equals()§, they **must** return the same §hashCode()§. (Unequal objects may share a hash, but fewer collisions are better.)

**Why it matters:** hash-based collections (§HashMap§, §HashSet§) first use the hash to choose a bucket and only then call §equals()§ inside it. If you override §equals§ only:

~~~java
Map<Point, String> m = new HashMap<>();
m.put(new Point(1, 2), "A");
m.get(new Point(1, 2)); // null! different identity hash, so a different bucket
~~~

The two logically equal keys land in different buckets, so lookups fail and sets contain "duplicates".

Rules: use the same fields in both methods (§Objects.equals§ / §Objects.hash§), never use mutable fields in a key's hash, and prefer records or Lombok §@EqualsAndHashCode§ to avoid hand-written bugs.`,
        ],
        scenario: [
            `A growing §if/else§ chain on customer type violates **Open/Closed** (every new type edits old, tested code) and usually Single Responsibility. Redesign with the **Strategy** pattern:

~~~java
interface DiscountPolicy { BigDecimal apply(BigDecimal total); }

@Component class GoldPolicy    implements DiscountPolicy { /* ... */ }
@Component class StudentPolicy implements DiscountPolicy { /* ... */ }

class PricingService {
    private final Map<CustomerType, DiscountPolicy> policies;
    PricingService(Map<CustomerType, DiscountPolicy> policies) { this.policies = policies; }

    BigDecimal price(Customer c, BigDecimal total) {
        return policies.getOrDefault(c.type(), DEFAULT).apply(total);
    }
}
~~~

The 13th type is a **new class**, not an edit to existing code. Each policy is unit-tested in isolation, and Spring can inject all implementations in a map keyed by type. Mention the trade-off: more small classes, so only do this once the branches are real and recurring (here: one new branch per sprint, which clearly qualifies).`,
        ],
    }),

    "hashmap-internals": a({
        basic: [
            `The map **replaces the old value** with the new one and **returns the old value** (or §null§ if there was none). The existing *key object* stays in the node; only the value changes.

- Size does not change, and it is not a structural modification, so it does not cause a §ConcurrentModificationException§ for running iterators.
- Use §putIfAbsent§ to keep the old value, §merge§ / §compute§ to combine old and new atomically-in-intent (atomic only in ConcurrentHashMap).
- "Already exists" is decided by §hashCode()§ plus §equals()§, so a bad §equals§ can make you silently create duplicates.`,
            `**Yes.** §HashMap§ allows **one** null key and any number of null values. The null key always hashes to **0** and lives in bucket 0.

Be careful: §get(key) == null§ cannot tell "key absent" from "key mapped to null". Use §containsKey§ (or §getOrDefault§ with care).

Other maps differ, which is a common follow-up: §Hashtable§ and §ConcurrentHashMap§ reject null keys *and* values (null would be ambiguous under concurrent access), §TreeMap§ rejects null keys (it must compare them), and §LinkedHashMap§ behaves like §HashMap§.`,
        ],
        intermediate: [
            `Steps in §put(k, v)§ (Java 8+):

1. **Hash:** §h = k.hashCode()§, then spread the bits: §h ^ (h >>> 16)§ so high bits also influence the low bits used for the index.
2. **Index:** §i = (table.length - 1) & hash§.
3. If the table is empty, allocate it (default capacity 16).
4. If bucket §i§ is empty, place a new node there.
5. Otherwise walk the bucket: if a node has the same hash **and** an equal key (§==§ or §equals§), **replace its value**; else append a new node (linked list) or insert into the red-black tree if the bin is a tree.
6. If the list length reaches 8 (and the table has at least 64 slots) convert the bin to a tree.
7. Increment size. If size > threshold (capacity × 0.75), **resize** (double the table and redistribute).`,
            `Because it turns the modulo into a **bitmask**: §index = hash & (n - 1)§ is much cheaper than §hash % n§, and it only works correctly when n is a power of two (then n-1 is all ones in binary, so every bucket is reachable).

It also makes **resizing cheap**. When the table doubles from n to 2n, each node either stays at index i or moves to i + n, decided by a single extra bit of its hash. No re-hashing, and the relative order of nodes in a bucket is preserved.

That is why §new HashMap<>(20)§ rounds up to 32, and why you should size with expected / 0.75 to avoid resizes.`,
        ],
        advanced: [
            `**Problem:** a bucket is a linked list, so many keys with colliding hashes degrade lookups to **O(n)**. That is slow in practice and is exploitable (hash-flooding denial-of-service attacks using crafted keys).

**Fix:** Java 8 converts a long bin into a **red-black tree**, making worst-case lookup **O(log n)**.

- **Treeify** when a bin reaches 8 nodes (§TREEIFY_THRESHOLD§) *and* the table capacity is at least 64. If the table is smaller, it resizes instead, since a bigger table usually spreads the keys.
- **Untreeify** back to a list when a bin shrinks to 6 or fewer (the gap of 8 vs 6 avoids flip-flopping).
- Tree ordering uses §Comparable§ if the keys have it, otherwise falls back to identity hash tie-breaking, so keys that are §Comparable§ perform better.

With a good hash function bins stay at 0-2 entries, so treeification is rare; it is a safety net, not the normal path.`,
            `Java 8+ §ConcurrentHashMap§ uses **fine-grained, per-bucket** synchronisation instead of one global lock (Java 7 used 16 lock "segments").

- **Reads** (§get§) take **no lock**: nodes use §volatile§ fields, so readers always see a consistent value.
- **Insert into an empty bucket:** a lock-free **CAS** (compare-and-swap) on the table slot.
- **Insert into a non-empty bucket:** §synchronized§ on the **first node** of that bucket only. Writers to different buckets never block each other.
- **Resize** is cooperative: several threads help transfer bins.
- **size()** is tracked with striped counters (§LongAdder§-style) rather than one contended variable.

Caveats: compound actions like "check then put" are still not atomic; use §putIfAbsent§, §computeIfAbsent§, §merge§. Null keys and values are not allowed.`,
        ],
        scenario: [
            `Suspect **hash collisions** caused by the new key class. My checklist, in order:

1. **§hashCode()§ quality:** is it constant, based on one low-variance field, or missing entirely (identity hash while §equals§ is overridden)? Sample a few thousand real keys and count distinct hashes and bucket distribution.
2. **§equals()§/§hashCode()§ consistency** and whether they use the same fields.
3. **Mutable key:** a field used in the hash was changed *after* insertion, so the entry is in the wrong bucket (lookups miss, then code retries or scans).
4. **Cost of §hashCode()§/§equals()§** itself (computing a hash over a big object on every call, DB access in §equals§).
5. **Collection size/load factor:** a huge map that keeps resizing, or one created with a tiny initial capacity.
6. **Keys not §Comparable§**: heavy collisions then cannot use the tree's ordered fast path.

Confirm with a profiler (time in §HashMap.getNode§ / §equals§), fix the hash (§Objects.hash§ over the identifying fields, or a record), and add a unit test for the equals/hashCode contract.`,
        ],
    }),

    "collections-tour": a({
        basic: [
            `**ArrayList** is a resizable array; **LinkedList** is a doubly linked list.

| Operation | ArrayList | LinkedList |
|---|---|---|
| get(i) | **O(1)** | O(n) |
| add at end | amortised O(1) | O(1) |
| add/remove in the middle | O(n) shift | O(1) *once you hold the node*, but finding it is O(n) |
| Memory | compact, cache-friendly | extra object + 2 pointers per element |

In practice **use ArrayList by default**. LinkedList's theoretical advantages almost never materialise because of pointer chasing and cache misses. Use §ArrayDeque§ for queue/stack use. LinkedList only makes sense when you constantly insert/remove via an iterator at a position you already hold.`,
            `**HashSet** is backed by a HashMap: **O(1)** average add/contains/remove, no ordering, allows one null.

**TreeSet** is backed by a red-black tree (TreeMap): **O(log n)** operations, elements kept **sorted** (natural order or a §Comparator§), no null, and it offers navigation (§floor§, §ceiling§, §first§, §subSet§).

- Need fast membership only? HashSet.
- Need sorted iteration, ranges or nearest-neighbour queries? TreeSet.
- Need insertion order? §LinkedHashSet§.
- For TreeSet, equality is decided by **compareTo/compare**, not §equals§, so an inconsistent comparator makes elements "disappear".`,
        ],
        intermediate: [
            `§PriorityQueue§ is a **binary min-heap** stored in an array. The head is the smallest element according to natural ordering or the supplied §Comparator§.

- §peek§ O(1); §offer§ / §poll§ O(log n); §remove(Object)§ O(n); building from a collection O(n) (heapify).
- **Iteration is not sorted.** The array only satisfies the heap property (a parent ≤ its children), so §for-each§ or §toString§ gives an arbitrary-looking order. To get sorted output, call §poll§ repeatedly.
- Not thread-safe (use §PriorityBlockingQueue§). No nulls. Equal-priority elements have no guaranteed order.
- For a max-heap use §Collections.reverseOrder()§ or a custom comparator (avoid subtracting ints, which can overflow).`,
            `**Fail-fast** iterators detect that the collection was **structurally modified** (add/remove) after the iterator was created, other than through the iterator itself, and throw §ConcurrentModificationException§ on the next §next()§.

It works with an internal §modCount§ that the iterator compares to the value it recorded at creation.

~~~java
for (String s : list) if (s.isEmpty()) list.remove(s); // throws CME

list.removeIf(String::isEmpty);                        // correct
Iterator<String> it = list.iterator();                 // also correct
while (it.hasNext()) if (it.next().isEmpty()) it.remove();
~~~

It is **best-effort**, not a guarantee, so never use it for correctness. For concurrent use choose §CopyOnWriteArrayList§ or §ConcurrentHashMap§, whose iterators are **weakly consistent** (never throw CME).`,
        ],
        advanced: [
            `The backing array starts empty and gets a default capacity of **10** on the first add. When full, it grows by about **1.5×** (§newCap = old + (old >> 1)§) by allocating a new array and copying (§Arrays.copyOf§).

- A single growth is **O(n)**, but because capacity grows geometrically the total copy cost over n appends is O(n), so appends are **amortised O(1)**.
- Costs: temporary double memory during the copy, GC churn, and latency spikes on the append that triggers it.
- If you know the size, use §new ArrayList<>(expectedSize)§, or call §ensureCapacity§ before a bulk add, to skip all intermediate copies.
- §trimToSize()§ releases unused slack for long-lived lists.`,
            `§Stack§ is a legacy class that **extends Vector**:

- Every method is **synchronized**, which is pointless overhead for single-threaded use.
- It inherits index-based methods (§add(i, x)§, §get(i)§), so you can break stack discipline.
- Its iteration order is bottom-to-top, which surprises people.

§ArrayDeque§ (a resizable circular array implementing §Deque§) is faster, uses less memory than §LinkedList§, and gives a clean API: §push§/§pop§/§peek§ for a stack, §offer§/§poll§ for a queue. It does not allow nulls. Even the Javadoc of §Stack§ recommends §Deque§. If you need a thread-safe version use §ConcurrentLinkedDeque§ or a blocking deque.`,
        ],
        scenario: [
            `Use a **size-10 min-heap** (§PriorityQueue§), the classic "top-K from a stream" pattern:

~~~java
PriorityQueue<Integer> heap = new PriorityQueue<>(10); // min-heap
for (int score : stream) {
    if (heap.size() < 10) heap.offer(score);
    else if (score > heap.peek()) { heap.poll(); heap.offer(score); }
}
// heap now holds the 10 largest; poll() repeatedly for sorted order
~~~

- Time: **O(n log k)** with k = 10, effectively O(n). Memory: **O(k)**.
- Sorting all 10M values would be O(n log n) time and O(n) memory, and keeping them all may not even fit in RAM.
- The min-heap's root is the *smallest of the top 10*, so one comparison tells you whether a new score qualifies.
- It works on an unbounded stream and parallelises well: each worker keeps its own top-10, then merge the heaps.`,
        ],
    }),

    "strings-java": a({
        basic: [
            `Immutability is a deliberate design choice with four main benefits:

1. **String pool sharing:** identical literals can safely share one object, saving memory. That would be dangerous if one holder could mutate it.
2. **Security:** strings carry class names, file paths, URLs and credentials. A validated value cannot be changed afterwards (no check-then-use race).
3. **Thread safety:** immutable objects can be shared across threads with no synchronisation.
4. **Hash caching:** the hash is computed once and cached, so Strings are fast, reliable HashMap keys.

The cost is that each "modification" creates a new object, which is why loops should use §StringBuilder§.`,
            `§==§ compares **references** (are these the same object?). §equals()§ compares **contents** (do these have the same characters?).

~~~java
String a = "hi";
String b = "hi";
String c = new String("hi");
a == b;        // true: both literals come from the pool
a == c;        // false: §new§ creates a separate heap object
a.equals(c);   // true
~~~

Always compare strings with §equals()§. Put the literal first (§"yes".equals(input)§) to avoid a NullPointerException, or use §Objects.equals(a, b)§. Use §equalsIgnoreCase§ for case-insensitive comparison.`,
        ],
        intermediate: [
            `§intern()§ looks up the string in the JVM **string pool**. If an equal string is already there it returns that pooled instance; otherwise it adds this string and returns it. So two equal strings after §intern()§ satisfy §==§.

~~~java
String s = new String("hello").intern();
s == "hello"; // true
~~~

Use cases are narrow: deduplicating a huge number of repeated strings read from files to save memory. Downsides: the pool is a hash table with a fixed bucket count (tune with §-XX:StringTableSize§), interning is slower than a plain allocation, and you should still compare with §equals()§. A plain §HashMap§-based canonicalising cache is often more controllable.`,
            `Both are mutable character sequences with the same API. The difference is **synchronisation**:

- **StringBuilder:** not thread-safe, faster. Use it in almost all cases, because a builder is normally a local variable used by one thread.
- **StringBuffer:** every method is §synchronized§ (thread-safe), slower. Legacy; seldom needed even in multi-threaded code since you rarely share one builder between threads.

Both append in amortised O(1) by growing an internal buffer (capacity roughly doubles). Pre-size with §new StringBuilder(capacity)§ when the length is predictable. Use §String.join§ or §Collectors.joining§ when concatenating collections.`,
        ],
        advanced: [
            `§HashMap§ needs a **stable, cheap, well-distributed** hash for each key.

- A String's content cannot change, so its §hashCode§ never changes while it is in the map. A mutable key whose hash changes would strand the entry in the wrong bucket.
- The result is **cached** in a private §hash§ field after the first computation, so repeated lookups (e.g. the same key used for every request) cost O(1) instead of O(length) each time.
- §String.hashCode§ is a good polynomial hash (§s[0]*31^(n-1) + …§), and Java 8's HashMap spreads the high bits and treeifies heavy buckets as a fallback.
- Immutability also lets the JVM safely share the same key object in many maps.`,
            `- **Before Java 7:** the pool lived in **PermGen**, a fixed-size region, so interning heavily could cause §OutOfMemoryError: PermGen space§ and pooled strings were hard to collect.
- **Java 7+:** the pool moved to the **heap**, so unreferenced pooled strings are garbage-collected normally.
- **Java 8+:** PermGen itself was removed and replaced by **Metaspace** (native memory for class metadata). The string pool is still on the heap, not in Metaspace.

Note that string *literals* are interned automatically at class load, while §new String("x")§ always creates a separate heap object. The pool size is tunable with §-XX:StringTableSize§.`,
        ],
        scenario: [
            `**Diagnosis:** building a large string with §+=§ in a loop copies the whole accumulated string on each iteration, so building 5 MB is **O(n²)** in copied characters. It also creates a lot of short-lived garbage that triggers GC pauses. A profiler would show time in §String.concat§ / array copy and high allocation rate.

**Fixes (in order of preference):**
1. Use **StringBuilder** (pre-sized) or §String.join§ / §Collectors.joining§: O(n).
2. Better: **do not build it at all**. Stream rows straight to the response (§Writer§ / §StreamingResponseBody§ / CSV streamed from a DB cursor) so memory stays flat.
3. Page or limit the report if the client cannot consume 5 MB anyway.

Verify by measuring before and after (JMH or simple timing) and by checking allocation rate and p99 latency for that endpoint.`,
        ],
    }),

    "sql-basics": a({
        basic: [
            `- **INNER JOIN** returns only rows that have a match in **both** tables.
- **LEFT JOIN** returns **every row from the left table**; where there is no match on the right, the right-side columns are NULL.

~~~sql
-- customers with their orders; customers with no orders appear once with NULLs
SELECT c.name, o.id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id;
~~~

LEFT JOIN is how you find "missing" relationships (§WHERE o.id IS NULL§). A frequent mistake: putting a filter on the right table in the **WHERE** clause turns a LEFT JOIN into an INNER JOIN, because NULL rows are filtered out. Put that filter in the **ON** clause instead.`,
            `Both filter rows, but at different stages:

- **WHERE** filters **individual rows before grouping**; it cannot use aggregate functions.
- **HAVING** filters **groups after §GROUP BY§**; it can use aggregates.

~~~sql
SELECT department, AVG(salary) AS avg_sal
FROM employees
WHERE active = true            -- removes rows first (cheaper)
GROUP BY department
HAVING AVG(salary) > 80000;    -- then removes groups
~~~

Put every condition that does not need an aggregate in WHERE: it reduces the rows being grouped and can use indexes.`,
        ],
        intermediate: [
            `Several valid answers; mention ties and the "no second salary" case.

~~~sql
-- 1. Subquery (works everywhere, handles ties)
SELECT MAX(salary) FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- 2. DISTINCT + OFFSET (returns no row if there is none)
SELECT DISTINCT salary FROM employees
ORDER BY salary DESC LIMIT 1 OFFSET 1;

-- 3. Window function: generalises to the Nth highest
SELECT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM employees
) t WHERE rnk = 2;
~~~

Use **DENSE_RANK** (not ROW_NUMBER) so two people tied at the top do not push the real second-highest value out. Option 1 returns NULL when there is no second value, option 2 returns no rows: say which one you want.`,
            `Keep the row with the smallest id for each duplicate group.

~~~sql
-- Portable: delete everything that is not the MIN(id) of its group
DELETE FROM users
WHERE id NOT IN (
  SELECT min_id FROM (
    SELECT MIN(id) AS min_id FROM users GROUP BY email
  ) keep
);

-- With a window function (PostgreSQL / SQL Server style)
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
  FROM users
)
DELETE FROM users WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
~~~

The extra derived table in the first query is needed because MySQL does not let you select from the same table you delete from in a subquery. Always run the matching §SELECT§ first, do it inside a transaction, and then add a **unique constraint** so duplicates cannot return.`,
        ],
        advanced: [
            `SQL is *written* SELECT-first but *evaluated* in a different logical order:

1. **FROM** / **JOIN** (build the row set)
2. **WHERE** (filter rows)
3. **GROUP BY** (form groups)
4. **HAVING** (filter groups)
5. **SELECT** (compute expressions, aliases, window functions)
6. **DISTINCT**
7. **ORDER BY**
8. **LIMIT / OFFSET**

Consequences interviewers test: you cannot use a **SELECT alias in WHERE** (it does not exist yet) but you can in ORDER BY; window functions are evaluated after WHERE/GROUP BY so you cannot filter on them directly (wrap in a subquery or CTE); and filtering early in WHERE shrinks the data before expensive grouping. (The physical plan chosen by the optimiser may reorder work, but the *result* must match this logical order.)`,
            `**NOT IN breaks with NULLs.** §x NOT IN (1, 2, NULL)§ expands to §x <> 1 AND x <> 2 AND x <> NULL§. The last comparison is UNKNOWN, so the whole predicate is never TRUE and the query returns **no rows**. One NULL in the subquery silently empties your result.

**NOT EXISTS** tests whether a row exists and is not affected by NULLs:

~~~sql
-- safe
SELECT c.* FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
~~~

Also correct: §LEFT JOIN ... WHERE o.id IS NULL§. Prefer NOT EXISTS (or an explicit §IS NOT NULL§ filter inside the NOT IN subquery); it also optimises well as an anti-join.`,
        ],
        scenario: [
            `Too many rows after a join almost always means **row multiplication** or a join that stopped being "left". Steps:

1. Compare §COUNT(*)§ against §COUNT(DISTINCT o.id)§ to prove duplicates exist.
2. Check the **cardinality** of the join: a shipment table with several rows per order (partial shipments, retries) multiplies each order.
3. Look for a **missing join condition** or a join on a non-unique column (accidental cross join).
4. Check whether a filter on the shipment table is in **WHERE** (turning LEFT into INNER) rather than in **ON**.
5. Check NULL handling: "no shipment" must be tested with §s.id IS NULL§, not §= NULL§.

Cleanest fix for "orders with no shipment" is an anti-join, which cannot multiply rows:

~~~sql
SELECT o.* FROM orders o
WHERE NOT EXISTS (SELECT 1 FROM shipments s WHERE s.order_id = o.id);
~~~`,
        ],
    }),

    "git-workflow": a({
        basic: [
            `Both integrate changes from one branch into another.

- **merge** creates a *merge commit* with two parents. History is **non-destructive** and shows the true parallel timeline, but can get noisy.
- **rebase** *replays* your commits on top of the target branch, creating **new commits** (new hashes) and a **linear** history.

~~~bash
git switch feature && git rebase main     # replay feature commits on main
git switch main && git merge feature      # or: merge instead
~~~

**Golden rule:** never rebase commits that others have already pulled (it rewrites shared history). Rebase your *local, unpublished* branch to keep it tidy; merge when integrating shared or published work. Use §--force-with-lease§ if you must push a rebased feature branch.`,
            `**Detached HEAD** means HEAD points directly at a **commit** instead of a branch name. It happens when you check out a tag, a commit hash or a remote branch (§git checkout abc123§).

New commits made there are **not on any branch**, so they become unreachable (and eventually garbage-collected) once you switch away.

If you want to keep the work:

~~~bash
git switch -c rescue-branch        # create a branch at the current commit
# or, after leaving: find it via the reflog
git reflog && git branch rescue <hash>
~~~

Detached HEAD is perfectly fine for browsing history or testing an old version.`,
        ],
        intermediate: [
            `Use **§git revert§**, which adds a *new* commit that applies the inverse of the bad one. History is preserved, so it is safe for shared branches.

~~~bash
git revert <bad-sha>            # normal commit
git revert -m 1 <merge-sha>     # a merge commit: choose the mainline parent
git push
~~~

Avoid §git reset --hard§ + §git push --force§ on shared branches: it rewrites history and breaks everyone who has pulled. If you absolutely must (for example you leaked a secret), coordinate with the team and use §--force-with-lease§. Note that reverting a merge means you cannot simply re-merge the same branch later without "reverting the revert".`,
            `**§git reflog§** is a *local* journal of where HEAD and branch tips have pointed (commits, checkouts, resets, rebases, merges).

It is the **safety net** that lets you recover "lost" work: after a bad §reset --hard§ or a botched rebase, the old commits are still in the object store and listed in the reflog.

~~~bash
git reflog                       # find the sha before the mistake
git reset --hard HEAD@{3}        # or: git branch recovered <sha>
~~~

Limits: it is local only (not pushed), and entries expire (about 90 days for reachable, 30 for unreachable commits by default) before §git gc§ prunes them.`,
        ],
        advanced: [
            `It is a team convention trade-off:

- **Squash merge:** collapses the PR into **one commit** on main. Gives a clean, readable history where each commit is one reviewed feature, and makes reverting a feature a single revert. Loses the granular commits (and §git bisect§ resolution inside the PR) and breaks the branch-ancestry link, which is awkward for long-lived branches.
- **Merge commit:** preserves every commit and the branch topology. Good for large, collaborative or long-lived branches where individual commits are meaningful. History is busier.
- **Rebase-and-merge:** linear history, keeps individual commits.

My default: squash for short-lived feature branches with messy WIP commits; merge commit when commits are curated and meaningful. Whatever you pick, enforce it with branch protection so history stays consistent.`,
            `**§git bisect§** finds the commit that introduced a bug using **binary search** over history, so it needs only about log₂(n) checks (1,000 commits ≈ 10 steps).

~~~bash
git bisect start
git bisect bad                 # current commit is broken
git bisect good v2.3.0         # a known-good commit
# git checks out the midpoint; test it, then mark it:
git bisect good   # or: git bisect bad
# ...repeat until it names the first bad commit
git bisect reset
~~~

Automate it with a script that exits 0 for good and non-zero for bad: §git bisect run ./test.sh§. It works best with small, atomic commits and a fast, reliable reproduction.`,
        ],
        scenario: [
            `Treat the secret as **compromised the moment it was pushed**; removing it from git is secondary.

1. **Revoke / rotate the secret immediately** (API key, password, token). Public repos are scraped by bots within minutes.
2. **Check for abuse:** review provider logs/billing for use of that credential.
3. **Remove it from history:** §git filter-repo§ (or BFG Repo-Cleaner), force-push the rewritten branches, ask collaborators to re-clone/rebase, and delete or purge stale forks/PR refs. Contact the host if cached views remain.
4. **Replace** it with environment variables or a secrets manager (Vault, AWS Secrets Manager), never in code.
5. **Prevent a repeat:** add the file to §.gitignore§, enable secret scanning / push protection, and a pre-commit hook such as gitleaks.
6. Write a short blameless note on how it happened.

Deleting the file in a new commit is **not** enough: the secret remains in history.`,
        ],
    }),

    "interview-communication": a({
        basic: [
            `Use **Present → Past → Future** and keep it to about 220 words (90 seconds). It is a pitch, not a biography: every sentence should help the interviewer picture you in *this* role.

**Template (fill the brackets with your own facts):**
- *Present:* "I'm a backend engineer with [X] years of experience, currently at [company] building [type of system] in Java and Spring Boot."
- *Past (proof):* "Recently I [concrete achievement with a number: reduced latency, cut cost, owned a service], and before that I [relevant earlier experience]."
- *Future (why here):* "I'm looking for [role/problem type], and [this company's product or scale] is exactly where I want to grow."

Tips: lead with your strongest relevant achievement, avoid childhood and listing every tool, rehearse until it sounds natural but not memorised, and end by handing the conversation back ("happy to go deeper on any of that").`,
            `Show a **repeatable method** and narrate it; the interviewer is grading your process as much as the answer.

1. **Clarify:** restate the problem, ask about input size, duplicates, negatives, sorted or not, edge cases.
2. **Examples:** work through a small example, plus one tricky edge case.
3. **Brute force first:** state it and its complexity, so you always have a correct baseline.
4. **Find the waste:** "What work am I repeating?" Reach for a map, two pointers, sorting, a stack or DP.
5. **Agree on the plan** before typing; then code cleanly.
6. **Test** by dry-running your example, then edge cases; state final time and space complexity.

If you are stuck, say what you have ruled out and what you are trying next. Silence is the worst signal; structured thinking aloud is the best.`,
        ],
        intermediate: [
            `Aim for **~3 minutes** with a clear shape (and draw boxes if there is a whiteboard):

1. **Context (30 s):** what the system does, who uses it, rough scale ("about [N] requests/day, [N] engineers").
2. **Architecture (60 s):** walk the request path: client → gateway → services → data stores/queues, naming the tech and *why* each part exists.
3. **One key decision or trade-off (45 s):** "We chose [X] over [Y] because [constraint]."
4. **Your contribution and result (30 s):** what *you* owned and a measurable outcome.
5. **Invite questions:** "Where would you like me to go deeper?"

Prepare this for your **two or three real projects**. Stay at the level of components and flows, not class names, and only claim what you can defend under follow-up questions.`,
            `Treat a hint as **information, not a verdict**; interviewers give hints because they want you to succeed, and how you use them is itself evaluated.

- **Acknowledge** and **restate** it: "That suggests I should look at [X]; let me think about how that changes things."
- Do not get defensive, and do not abandon your whole approach unless the hint truly breaks it.
- **Think aloud** while you apply it, and explain how it changes your complexity or design.
- Be honest: do not pretend you had already thought of it. Interviewers value coachability.
- Take a brief moment to integrate it rather than rushing, then continue confidently.`,
        ],
        advanced: [
            `Start with the **outcome and the decision**, not the technology. Translate cost into their language: time, money, risk and user impact.

**Structure:** (1) the decision needed, (2) two or three options in plain terms, (3) what each costs and risks, (4) your recommendation, (5) what you need from them.

**Example (cache vs freshness):** "We can make the product page load in half a second instead of three by saving a copy of the data for a minute. The trade-off is that a price change can take up to a minute to appear. I recommend it, because the speed gain is worth more than one-minute-old prices, and we can turn it off for flash sales."

Avoid jargon, use an analogy only if it clarifies, quantify where you can, and check understanding by asking "does that match the business priority?".`,
            `**Own it immediately and fix it cleanly.** Interviewers expect imperfection; they penalise defensiveness and bluffing far more than a mistake.

1. **Stop and say so:** "Wait, I think I made a mistake there."
2. **Correct it** with the reasoning: "A HashMap is not ordered; I was thinking of LinkedHashMap."
3. **Check the consequences:** does the error affect anything you built on it? Fix that too.
4. **Move on calmly.** Do not apologise repeatedly or lose your pace.

If you realise you do not know something, say what you *do* know and how you would find out ("I would check the docs / profile it"). Doubling down on a wrong answer is the single most damaging response.`,
        ],
        scenario: [
            `Say it **out loud the moment you notice**, because it shows self-monitoring, which is a strength.

1. **Pause and state it:** "I've realised this approach fails when [case]. Let me step back."
2. **Be specific** about *why* it is wrong (the counter-example), so it is clear you understand the flaw.
3. **Salvage:** keep any helper code, the parsing or the tests that still apply.
4. **Pick the new approach and state its complexity** before rewriting; ask "does it make sense for me to switch to this?"
5. **Manage time:** if little is left, finish a correct (even if slower) version first, then describe the optimisation verbally.

Do not silently keep patching a broken design or hope the interviewer does not notice. A calm, reasoned pivot often scores *better* than a smooth but lucky solution.`,
        ],
    }),
};
