import { sheet } from "./util";

// Cheat sheet 1 of 2 for "Core Java: HashMap & Collections".
// § = backtick, ~~~ = code fence. Facts are for Java 8+ unless a version is named.
export const javaHashMap = sheet({
    id: "java-hashmap-internals",
    module: "Core Java · HashMap & Collections (1 of 2)",
    title: "HashMap & Hashing Internals",
    blurb: "How HashMap really works: hashCode/equals, buckets, resize, treeification, Java 7 vs 8, ConcurrentHashMap, and the production bugs they cause.",
    minutes: 45,

    sections: [
        {
            no: 1, id: "overview", title: "Module overview", view: "full", type: "md",
            body: `**What it is:** §HashMap<K,V>§ is Java's general-purpose hash table: it stores key→value pairs and finds a key in **O(1) on average** by turning the key into an array index.

**Why it exists:** scanning a list for a key is O(n). Hashing jumps straight to the right slot, so lookups stay fast as data grows.

**Where it shows up:** caches, lookup/reference data, counting and grouping, de-duplication (§HashSet§ is a §HashMap§ inside), memoisation, request-scoped context, indexes built in memory, almost every Java service.

**Why interviewers love it:** one topic tests Java fundamentals (§equals§/§hashCode§), data structures, complexity, concurrency, memory and debugging. It is the most frequently asked Java internals question.

**What a 3-5 year developer must know:** the §put§/§get§ flow, the §equals§/§hashCode§ contract, resize and load factor, treeification (Java 8), why it's not thread-safe, how §ConcurrentHashMap§ differs, and how a bad key class causes real production bugs.

### Subtopic map (study in this order)

| # | Subtopic | Priority |
|---|---|---|
| A | Hashing and the §equals§/§hashCode§ contract | 🔴 P0 |
| B | Table structure, §put§/§get§ flow, index calculation | 🔴 P0 |
| C | Load factor, resize, presizing | 🔴 P0 |
| D | Collisions, treeification, Java 7 → 8 changes | 🟡 P1 |
| E | Map family: LinkedHashMap, TreeMap, ConcurrentHashMap, Hashtable | 🔴 P0 |
| F | Production pitfalls: mutable keys, concurrency, memory | 🟡 P1 |

> The second sheet, **Java Collections Framework**, covers List/Set/Queue choices, sorting, fail-fast behaviour and concurrent collections.`
        },
        {
            no: 2, id: "concepts", title: "Fundamental concepts", view: "full", type: "md",
            body: `| Concept | Simple definition | Why it matters | Key detail | 💡 Example |
|---|---|---|---|---|
| 🔴 **hashCode()** | An §int§ summary of an object, used to pick a bucket | Wrong hash = slow or "lost" entries | Equal objects **must** return equal hashes | §"hi".hashCode()§ = 3329 |
| 🔴 **equals()** | Logical equality check | Decides if two keys are "the same" | Used **after** the hash narrows candidates | §new Point(1,2).equals(new Point(1,2))§ |
| 🔴 **Bucket / bin** | One slot in the internal array | Entries with the same index share a bin | Bin holds a linked list or a tree | §table[5]§ |
| 🔴 **Collision** | Two different keys map to the same bucket | Normal and expected | Resolved by chaining (list/tree), not overwriting | "Aa" and "BB" share a hash |
| 🔴 **Capacity** | Length of the bucket array | Controls average chain length | Always a **power of two** (default 16) | §new HashMap<>(32)§ |
| 🔴 **Load factor** | Max fullness before resizing | Trades memory for speed | Default **0.75** | resize at 12 of 16 |
| 🔴 **Threshold** | §capacity × loadFactor§ | The size that triggers resize | Resize when §++size > threshold§ | 12 for default |
| 🔴 **Resize / rehash** | Double the array and redistribute | Costly O(n) pause | Nodes move by one hash bit | 16 → 32 |
| 🟡 **Treeification** | Bin converts to a red-black tree | Defends against heavy collisions | Needs bin ≥ 8 **and** capacity ≥ 64 | Java 8+ |
| 🟡 **Fail-fast iterator** | Detects concurrent structural change | Prevents silent corruption | Uses §modCount§; best effort only | §ConcurrentModificationException§ |
| 🟡 **Key immutability** | Key fields used in hash never change | Mutating a key strands its entry | Use immutable keys (String, records) | §record OrderKey(long id)§ |`
        },
        {
            no: 3, id: "core", title: "Core knowledge", view: "full", type: "md",
            body: `### Structure 🔴
- Internal state: §Node<K,V>[] table§, §size§, §modCount§, §threshold§, §loadFactor§.
- Each §Node§ holds §hash§, §key§, §value§, §next§. Heavy bins become §TreeNode§ (red-black tree).
- The table is **allocated lazily** on the first §put§ (not in the constructor).
- Defaults: **capacity 16, load factor 0.75, threshold 12**. Capacity is always rounded **up to a power of two** (§new HashMap<>(20)§ → 32).

### Behaviour 🔴
- **One null key** allowed (hash 0, bucket 0) and any number of null values.
- **Not synchronised** and **not ordered** (iteration order can change after a resize).
- §put§ on an existing key **replaces the value** and returns the old one; the original key object stays.
- §get§ returns §null§ for "absent" *and* "mapped to null": use §containsKey§ to tell them apart.
- §keySet()§, §values()§, §entrySet()§ are **live views**, not copies. Removing through them modifies the map.
- Iterators are **fail-fast** (best effort) via §modCount§.

### The key contract 🔴
- If §a.equals(b)§ then §a.hashCode() == b.hashCode()§ (**mandatory**).
- Equal hashes do **not** imply equal objects (collisions are legal).
- §hashCode§ must be **stable** while the object is a key. §equals§ must be reflexive, symmetric, transitive, consistent and return §false§ for §null§.
- Override **both** or neither.

### Typical hash values 🟡
| Type | hashCode |
|---|---|
| §Integer§ | the value itself |
| §Long§ | §(int)(v ^ (v >>> 32))§ |
| §Boolean§ | 1231 / 1237 |
| §String§ | §s[0]*31^(n-1) + … + s[n-1]§, **cached** after first call |
| §List§ | §31*h + e.hashCode()§ starting from 1 |
| §Objects.hash(a,b,c)§ | §Arrays.hashCode§ (allocates a varargs array) |
| §enum§ | **identity hash**: differs between JVM runs, so §HashMap§ order of enum keys is not stable (use §EnumMap§) |
| default §Object§ | identity-based |

### Limitations 🟡
- Worst case degrades when many keys share a bucket.
- Memory heavy: each entry costs roughly 32 bytes for the node (approximate, compressed oops) **plus** boxed keys and values.
- Not safe for concurrent writes (lost updates, wrong size, possible data loss).`
        },
        {
            no: 4, id: "internals", title: "Internal working (under the hood)", view: "full", type: "md",
            body: `### Layout 🔴
~~~
 table (Node[])            capacity = 16
 +-----+
 |  0  | -> null
 |  1  | -> [k1|v1] -> [k9|v9]            <- collision: chained list
 |  2  | -> null
 |  3  | -> (tree bin: red-black tree)    <- >=8 nodes and capacity >= 64
 | ... |
 | 15  | -> [k7|v7]
 +-----+
~~~

### Step 1: hash spreading and index 🔴
~~~java
static int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);   // mix high bits into low bits
}
int index = (table.length - 1) & hash;   // bit-mask instead of modulo
~~~
- The mask only uses the **low bits**, so XOR-ing the **high 16 bits** into them stops keys that differ only in the high bits from colliding.
- Because capacity is a **power of two**, §(n-1) & hash§ equals §hash mod n§ but is cheaper, and every bucket is reachable.

### Step 2: put(k, v) 🔴
~~~
1. table null/empty?            -> resize() to allocate (lazy init)
2. compute hash and index i
3. tab[i] empty?                -> place new Node, done
4. else check first node:       same hash AND (== key OR equals) -> existing -> replace value
5. if first is TreeNode         -> tree insert
6. else walk the list:          match -> replace value
                                end  -> append new Node (tail)
                                list was already >= 8 nodes -> treeifyBin()
7. new key: ++modCount; if (++size > threshold) resize()
~~~
Treeify only happens if **capacity ≥ 64**; otherwise §treeifyBin§ simply **resizes** (more buckets usually fixes the clustering).

### Step 3: get(k) 🔴
~~~
hash -> index -> first node? compare hash && (== || equals)
   yes -> return value
   no  -> tree bin? tree lookup : walk the list comparing hash then equals
~~~
Hash is compared **first** (cheap §int§ check) so §equals§ runs rarely.

### Resize 🔴
- Triggered when §++size > threshold§: for the default map the **13th insertion**.
- New table is **2×**; threshold doubles too.
- Each bin is **split in two** using one extra hash bit: §(hash & oldCap) == 0§ → stays at index §j§, otherwise moves to §j + oldCap§. **Relative order is preserved**, and no re-hashing of keys is needed.
- Cost is O(n), so presizing avoids it for large maps.

### Treeification 🟡
- Bin has ≥ 8 nodes (the constant is §TREEIFY_THRESHOLD = 8§: adding to a bin that **already holds 8** treeifies) **and** §table.length ≥ MIN_TREEIFY_CAPACITY (64)§.
- Tree ordering: by hash, then §compareTo§ if keys are the same §Comparable§ class, then a tie-break. **Comparable keys give true O(log n)**; non-comparable colliding keys may need to search both subtrees.
- Untreeify at ≤ 6 nodes (§UNTREEIFY_THRESHOLD§) during resize split or removal. The 8-vs-6 gap prevents flip-flopping.

### Java 7 vs Java 8 🟡
| | Java 7 | Java 8+ |
|---|---|---|
| Collision structure | Linked list only | List → red-black tree |
| Worst-case lookup | O(n) | O(log n) for treeified bins |
| Insert in bin | **Head** insertion | **Tail** insertion |
| Resize | Re-hashes, reverses chain order | Lo/hi split, order preserved |
| Concurrent resize | Could create a **cyclic list → infinite loop, 100% CPU** | No cycle (but still unsafe: lost updates) |
| Hash function | More shifts | §h ^ (h >>> 16)§ |

### ConcurrentHashMap (Java 8+) 🔴
~~~
get      -> no lock (volatile reads)
put      -> empty bin?  CAS the new node in (lock-free)
            else        synchronized on the FIRST node of that bin only
resize   -> cooperative: several threads help move bins
size     -> striped counters (baseCount + CounterCell[]), not one hot variable
~~~
- No null keys or values (a returned §null§ must mean "absent").
- Compound methods (§computeIfAbsent§, §merge§, §compute§) are **atomic per key**, but run the function **while holding the bin lock**.
- Java 7 used 16 lock **segments**; Java 8 locks per bin and uses CAS.

### LinkedHashMap 🟡
§HashMap§ plus a **doubly linked list** through all entries (§before§/§after§). §accessOrder=true§ makes iteration order least→most recently accessed; override §removeEldestEntry§ to build an **LRU cache**.`
        },
        {
            no: 5, id: "comparisons", title: "Comparison tables", view: "full", type: "md",
            body: `### Map implementations 🔴
| Feature | HashMap | LinkedHashMap | TreeMap | Hashtable | ConcurrentHashMap |
|---|---|---|---|---|---|
| Ordering | None | Insertion (or access) | Sorted by key | None | None |
| get/put | O(1) avg | O(1) avg | O(log n) | O(1) avg | O(1) avg |
| Null key | 1 allowed | 1 allowed | ❌ (natural ordering) | ❌ | ❌ |
| Null values | ✅ | ✅ | ✅ | ❌ | ❌ |
| Thread-safe | ❌ | ❌ | ❌ | ✅ (whole-object lock) | ✅ (fine-grained) |
| Equality uses | §equals/hashCode§ | §equals/hashCode§ | **§compareTo§/comparator** | §equals/hashCode§ | §equals/hashCode§ |
| **When to choose** | Default | Predictable order, LRU | Sorted/range queries | **Legacy only** | Concurrent shared map |

### HashMap vs synchronizedMap vs ConcurrentHashMap 🔴
| Feature | HashMap | §Collections.synchronizedMap§ | ConcurrentHashMap |
|---|---|---|---|
| Locking | none | **one mutex for everything** | per-bin + CAS |
| Reads block? | no | **yes** | **no** |
| Iteration | fail-fast | must lock manually | weakly consistent, never throws CME |
| Atomic compound ops | no | no (needs external lock) | §putIfAbsent§, §compute§, §merge§ |
| **When to choose** | single thread | rarely | concurrent access |

### equals vs == vs hashCode 🔴
| Check | Compares | Used by HashMap |
|---|---|---|
| §==§ | reference identity | fast pre-check |
| §equals()§ | logical equality | final key match |
| §hashCode()§ | bucket selector | first filter |

### Chaining vs open addressing 🟢
| | Chaining (HashMap) | Open addressing (IdentityHashMap) |
|---|---|---|
| Collision | extra nodes in the bin | probe next slot in the array |
| Memory | node object per entry | compact arrays |
| Behaviour at high load | degrades gracefully | degrades sharply |

### Special-purpose maps 🟢
| Map | Use when |
|---|---|
| §EnumMap§ | keys are an enum (array indexed by ordinal, fastest, ordered) |
| §IdentityHashMap§ | compare keys by **reference**, not §equals§ |
| §WeakHashMap§ | entries should vanish when the key is garbage collected (canonicalising caches) |
| §Map.of§ / §Map.copyOf§ | small immutable maps (no nulls; iteration order **randomised per JVM run**) |`
        },
        {
            no: 6, id: "rules", title: "Rules and facts to memorise", view: "full", type: "md",
            body: `### Critical 🔴
- Default **capacity 16**, **load factor 0.75**, resize on the **13th** insert.
- Capacity is always a **power of two**; index is §(n-1) & hash§; hash is §h ^ (h >>> 16)§.
- **Treeify: bin ≥ 8 nodes AND capacity ≥ 64.** **Untreeify: ≤ 6.**
- **One null key, many null values.** §Hashtable§/§ConcurrentHashMap§ allow neither.
- **Override §equals§ ⇒ override §hashCode§.** Equal objects ⇒ equal hashes.
- **Never mutate fields used in §hashCode§** while the object is a key.
- §HashMap§ is **not thread-safe**; use §ConcurrentHashMap§.
- §HashSet§ = §HashMap§ with a dummy value (§PRESENT§); a **duplicate §add§ returns §false§** and doesn't replace the element.
- §put§ returns the **previous value** (or §null§).

### Important 🟡
- Iteration cost is **O(capacity + size)**: a huge, mostly empty map is slow to iterate.
- Iteration order is **table order**, not insertion order; it can change after resize.
- §computeIfAbsent§ with a function that **modifies the same map** throws §ConcurrentModificationException§ (Java 9+).
- §merge§ with a function returning §null§ **removes** the key; §merge§ with a null value throws.
- §getOrDefault§ returns the default only when the key is **absent**, not when it maps to §null§.
- §putIfAbsent§ **does** overwrite an existing §null§ value.
- §Map.of(...)§ is immutable, rejects nulls and duplicate keys; §Map.copyOf§ (Java 10).
- §HashMap.newHashMap(n)§ (Java 19) sizes the map correctly for §n§ expected entries.
- Collections' §clone()§ of HashMap is **shallow**.

### Good to know 🟢
- §Collectors.toMap§ throws §IllegalStateException§ on duplicate keys unless you pass a merge function.
- §String.hashCode§ collisions are easy to craft (§"Aa"§ and §"BB"§), which is why treeified bins matter against hash-flooding.
- Java 21 adds **SequencedMap** (§firstEntry§, §lastEntry§, §reversed()§) implemented by §LinkedHashMap§ and §TreeMap§.`
        },
        {
            no: 7, id: "complexity", title: "Complexity and performance", view: "full", type: "md",
            body: `### Time complexity 🔴
| Operation | HashMap avg | HashMap worst | LinkedHashMap | TreeMap | ConcurrentHashMap |
|---|---|---|---|---|---|
| get / containsKey | O(1) | O(log n) (O(n) in Java 7) | O(1) | O(log n) | O(1) |
| put / remove | O(1) | O(log n) | O(1) | O(log n) | O(1) |
| containsValue | O(n) | O(n) | O(n) | O(n) | O(n) |
| Iterate all | O(capacity + n) | | O(n) | O(n) | O(capacity + n) |
| Resize | O(n), occasional | | | n/a | O(n), cooperative |

Space: **O(n)**, but with a large constant (node + boxed key + boxed value + table slot).

### Backend cost view 🟡
| Cost | What drives it |
|---|---|
| **CPU** | §hashCode§ and §equals§ cost per key (long Strings, big composite keys, §Objects.hash§ allocation) |
| **Memory** | ~32 B/node + boxed objects; load factor wastes up to 25% of slots; resize briefly needs old + new tables |
| **GC** | millions of nodes put pressure on old gen; short-lived maps churn young gen |
| **Latency** | resize is a pause inside one §put§; a slow §hashCode§ is paid on every access |
| **Throughput** | single §HashMap§ can't be shared for writes; §synchronizedMap§ serialises everything |

### Tuning 🟡
- Know the size? Presize: §new HashMap<>((int)(expected / 0.75f) + 1)§ (or §HashMap.newHashMap(expected)§ on Java 19+) to avoid repeated resizes.
- Lower load factor = faster, more memory. Higher = smaller, more collisions. **0.75 is a good default; rarely change it.**
- Prefer primitive-friendly structures (arrays, §IntObjectMap§ from a library) for hot numeric maps to avoid boxing.`
        },
        {
            no: 8, id: "code", title: "Code cheat sheet", view: "full", type: "md",
            body: `### 1. Correct equals / hashCode 🔴
~~~java
public final class OrderKey {
    private final String tenant;
    private final long orderId;
    public OrderKey(String tenant, long orderId) { this.tenant = tenant; this.orderId = orderId; }

    @Override public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof OrderKey k)) return false;       // handles null
        return orderId == k.orderId && Objects.equals(tenant, k.tenant);
    }
    @Override public int hashCode() { return Objects.hash(tenant, orderId); }
}
~~~
Use the **same fields** in both, keep the class **immutable**, and prefer a **record** (§record OrderKey(String tenant, long orderId) {}§) which generates both correctly.

### 2. Count / group / multimap idioms 🔴
~~~java
Map<String, Integer> freq = new HashMap<>();
for (String w : words) freq.merge(w, 1, Integer::sum);                 // counting

Map<String, List<Order>> byCity = new HashMap<>();
for (Order o : orders) byCity.computeIfAbsent(o.city(), c -> new ArrayList<>()).add(o);   // multimap

Map<String, List<Order>> grouped = orders.stream().collect(Collectors.groupingBy(Order::city));
~~~
Prefer §merge§/§computeIfAbsent§ over "get, null-check, put" (shorter, and atomic on §ConcurrentHashMap§). ⚠️ Never modify the map inside the mapping function.

### 3. Presizing 🟡
~~~java
Map<Long, User> byId = new HashMap<>((int) (users.size() / 0.75f) + 1);
// Java 19+: HashMap.newHashMap(users.size())
~~~

### 4. Safe removal while iterating 🔴
~~~java
map.entrySet().removeIf(e -> e.getValue() == null);   // preferred
map.values().removeIf(Objects::isNull);

Iterator<Map.Entry<String,Integer>> it = map.entrySet().iterator();
while (it.hasNext()) if (it.next().getValue() < 0) it.remove();   // iterator's own remove
~~~
Calling §map.remove(k)§ inside a for-each throws §ConcurrentModificationException§.

### 5. LRU cache with LinkedHashMap 🟡
~~~java
class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int max;
    LruCache(int max) { super(16, 0.75f, true); this.max = max; }   // true = access order
    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) { return size() > max; }
}
~~~
Not thread-safe: wrap with §Collections.synchronizedMap§ or use Caffeine in production.

### 6. Thread-safe counters 🔴
~~~java
ConcurrentHashMap<String, LongAdder> hits = new ConcurrentHashMap<>();
hits.computeIfAbsent(url, k -> new LongAdder()).increment();       // low contention, no lost updates
ConcurrentHashMap<String, Integer> simple = new ConcurrentHashMap<>();
simple.merge(url, 1, Integer::sum);                                // atomic per key
~~~
⚠️ §map.put(k, map.get(k) + 1)§ is a **race** even on a §ConcurrentHashMap§ (two separate operations).

### 7. Mutable key bug (do not do this) ⚠️
~~~java
List<Integer> key = new ArrayList<>(List.of(1));
Map<List<Integer>, String> m = new HashMap<>();
m.put(key, "x");
key.add(2);                 // hash changed
m.get(key);                 // null: entry sits in the old bucket, now unreachable
~~~

### 8. toMap with duplicates 🟡
~~~java
Map<String, User> byEmail = users.stream()
    .collect(Collectors.toMap(User::email, u -> u, (a, b) -> a));   // merge function avoids IllegalStateException
~~~`
        },
        {
            no: 9, id: "questions", title: "Common interview questions", view: "full", type: "qa",
            groups: [
                {
                    title: "Level 1: Fundamentals",
                    items: [
                        { q: "How does HashMap store and retrieve data?", a: "It keeps an array of buckets. For a key it computes §hash = h ^ (h >>> 16)§, picks the bucket §(n-1) & hash§, then compares hash and §equals§ along the bin (list or tree). Average cost is O(1) because the array jump is direct and bins stay short.", follow: ["What if two keys land in one bucket?", "Why compare the hash before equals?"] },
                        { q: "What happens when you put a key that already exists?", a: "The old value is **replaced** and returned; the key object already in the node is kept. §size§ and §modCount§ don't change.", follow: ["How do you only insert when absent?", "What does put return?"] },
                        { q: "Can HashMap contain null keys or values?", a: "**One null key** (hash 0, bucket 0) and any number of null values. §Hashtable§ and §ConcurrentHashMap§ allow neither; §TreeMap§ rejects a null key under natural ordering.", follow: ["How do you tell 'absent' from 'mapped to null'?", "Why does ConcurrentHashMap ban nulls?"] },
                        { q: "Why must you override hashCode when you override equals?", a: "Lookups go hash → bucket first. If equal objects have different hashes they land in different buckets, so §get§ misses and a §HashSet§ holds 'duplicates'. The contract: equal objects must have equal hashes.", follow: ["Is the reverse required?", "What does a record generate?"] },
                        { q: "Is HashMap ordered? Thread-safe?", a: "No to both. Order depends on hashes and capacity and can change after resize. Use §LinkedHashMap§ for insertion order, §TreeMap§ for sorted order, §ConcurrentHashMap§ for concurrency.", follow: ["Why do small Integer keys look sorted?"] },
                        { q: "What is a collision and how does Java handle it?", a: "Different keys mapping to the same bucket. HashMap **chains** them in the bin: a linked list, converted to a red-black tree when the bin is long (Java 8+).", follow: ["Is a collision a bug?", "What is open addressing?"] }
                    ]
                },
                {
                    title: "Level 2: Intermediate",
                    items: [
                        { q: "Explain what happens inside put(k, v).", a: "Lazy-init the table; compute hash and index; empty bin → insert node; otherwise match first node, or walk the list/tree comparing hash then §equals§; replace on match, else append; treeify if the bin was already ≥ 8 and capacity ≥ 64; then §++size > threshold§ triggers resize.", follow: ["Where does insertion happen (head/tail)?", "What increments modCount?"] },
                        { q: "Why is the table size a power of two?", a: "Index = §hash & (n-1)§ is a cheap bit-mask that equals modulo only for powers of two, and it makes every bucket reachable. It also makes resize cheap: each node either stays at §j§ or moves to §j + oldCap§ based on one hash bit.", follow: ["What does new HashMap<>(20) give?"] },
                        { q: "What are load factor and threshold?", a: "Load factor (default 0.75) is how full the table may get; threshold = capacity × load factor. When size exceeds the threshold the table doubles. Lower factor = fewer collisions, more memory.", follow: ["When would you change it?", "At which insert does the default map resize?"] },
                        { q: "Why does HashMap spread the hash with h ^ (h >>> 16)?", a: "Index uses only the low bits. XOR-ing the high 16 bits into the low 16 stops keys that differ only in their upper bits from colliding when the table is small.", follow: ["What was different in Java 7?"] },
                        { q: "HashMap vs Hashtable vs ConcurrentHashMap?", a: "§HashMap§: fast, unsynchronised, one null key. §Hashtable§: legacy, every method synchronised (one lock), no nulls. §ConcurrentHashMap§: CAS + per-bin locks, lock-free reads, no nulls, atomic compound operations. Use §HashMap§ single-threaded, §ConcurrentHashMap§ when shared.", follow: ["Why not synchronizedMap?", "Is size() exact in CHM?"] },
                        { q: "How does HashSet work?", a: "It wraps a §HashMap§: elements are keys, the value is a shared dummy object. §add§ returns §false§ if the key exists (and does not replace the stored element). Uniqueness is therefore decided by §equals/hashCode§.", follow: ["How is LinkedHashSet different?", "How does TreeSet decide equality?"] }
                    ]
                },
                {
                    title: "Level 3: Advanced",
                    items: [
                        { q: "When does a bin treeify, and why?", a: "When adding to a bin that already has ≥ 8 nodes **and** the table has ≥ 64 buckets (otherwise it resizes instead). It turns O(n) bin scans into O(log n), mitigating bad hash functions and hash-flooding attacks. It untreeifies at ≤ 6 (gap avoids thrashing). Comparable keys give the best behaviour.", follow: ["What orders tree nodes?", "Why is a small table resized instead?"] },
                        { q: "How does resize work without re-hashing?", a: "Capacity doubles; each bin splits into lo/hi lists using §(hash & oldCap)§: 0 stays at index j, 1 moves to j + oldCap. Order within each list is preserved. Nodes are reused, only links change.", follow: ["How did Java 7 differ?", "Cost of resize?"] },
                        { q: "How does ConcurrentHashMap stay thread-safe without locking the whole map?", a: "Reads are lock-free (volatile). Inserting into an empty bin uses CAS; otherwise it synchronises on the **first node of that bin only**. Resizing is cooperative and the size is kept in striped counters. Compound methods are atomic per key but hold the bin lock while the function runs, so keep functions short and never touch the same map.", follow: ["Java 7 segments vs Java 8?", "What does computeIfAbsent guarantee?"] },
                        { q: "Why did concurrent use of HashMap cause an infinite loop in Java 7?", a: "Resize re-linked chains with head insertion, reversing them. Two threads resizing at once could create a **cycle** in a bucket's list, so a later §get§ spun forever at 100% CPU. Java 8's order-preserving split removed the cycle but the map is still unsafe (lost updates, missing entries).", follow: ["So is it safe in Java 8?"] },
                        { q: "What goes wrong with mutable keys?", a: "The entry is stored under the hash at insertion time. If a field used in §hashCode§ changes, lookups compute a different bucket, so the entry is unreachable (a leak) and may also be duplicated by re-insertion. Use immutable keys.", follow: ["Does a mutable *value* matter?", "Is String a safe key and why?"] },
                        { q: "How does LinkedHashMap implement an LRU cache?", a: "It threads a doubly linked list through entries. With §accessOrder=true§ every §get§/§put§ moves the entry to the tail; §removeEldestEntry§ is called after insertion, and returning §size() > max§ evicts the head (least recently used).", follow: ["Is it thread-safe?", "What would you use in production?"] },
                        { q: "Why is Java's Enum.hashCode a problem for HashMap iteration order?", a: "It is identity-based, so it varies between JVM runs. Iteration order of a §HashMap<Enum,…>§ can differ run to run (e.g. flaky test assertions). §EnumMap§ gives stable ordinal order and is faster.", follow: ["How are Map.of orders affected?"] }
                    ]
                },
                {
                    title: "Level 4: Scenario-based",
                    items: [
                        { q: "Entries you just put cannot be found with get(). What do you check?", a: "1) §equals/hashCode§ missing or inconsistent (§equals§ overridden alone). 2) Key was **mutated** after insertion. 3) Different key types (§Long§ vs §Integer§: never equal). 4) A §hashCode§ that depends on a changing/transient field. 5) Wrong map instance or a race on a non-thread-safe map.", follow: ["How would you unit-test the contract?"] },
                        { q: "Your service counts requests per user in a shared HashMap and the totals are wrong.", a: "Races: §get§+§put§ is not atomic and §HashMap§ isn't thread-safe. Use §ConcurrentHashMap.merge(k, 1, Integer::sum)§ or §LongAdder§ values; for cross-instance counts use Redis §INCR§ or the DB.", follow: ["Why is put(k, get(k)+1) wrong even on a CHM?"] },
                        { q: "A cache built on HashMap keeps growing until OOM.", a: "Unbounded map with no eviction (and strong refs). Add a bound/eviction (LRU via LinkedHashMap or Caffeine with max size/TTL), use weak/soft references only deliberately, and watch for keys that never repeat (per-request ids).", follow: ["Memory per entry?", "WeakHashMap pitfalls?"] },
                        { q: "Lookups slowed down after adding a new key class.", a: "Suspect its §hashCode§: constant, low-entropy, or based on one field → long bins. Sample hash distribution, check bin lengths via a heap dump, fix §hashCode§ (use all identifying fields), make keys §Comparable§ so treeified bins stay O(log n).", follow: ["How would an attacker abuse this?"] }
                    ]
                }
            ]
        },
        {
            no: 10, id: "scenarios", title: "Scenario-based engineering problems", view: "full", type: "scenarios",
            items: [
                {
                    title: "API got slower after a deploy: HashMap lookups dominate the profile",
                    body: `**Problem:** CPU profile shows time inside §HashMap.getNode§ / §equals§ after introducing a new composite key.

**Possible causes**
- Poor §hashCode§ (constant, only one field, or bit-clashing arithmetic) → long bins.
- Expensive §hashCode§/§equals§ (deep object graph, large strings recomputed each call).
- Table too small / thrashing resizes on a hot path.

**Investigation**
- Sample real keys and count distinct §hashCode§ values and bucket occupancy.
- Heap dump / JFR: look at §TreeNode§ counts (treeified bins are a symptom).
- Microbenchmark §hashCode§ and §equals§.

**Solutions**
- Rebuild §hashCode§ from all identifying immutable fields (§Objects.hash§ or a record).
- Cache a precomputed hash in an immutable key (as §String§ does).
- Presize the map.

**Trade-offs:** a richer hash costs a little CPU per call but removes O(n) bins; caching the hash costs 4 bytes but only works for immutable keys.`
                },
                {
                    title: "Intermittent wrong counts / missing entries in a shared map",
                    body: `**Problem:** metrics maps show lost increments; occasionally a key is missing or §size()§ is off.

**Possible causes**
- Plain §HashMap§ written by several threads (lost updates, torn resize).
- Check-then-act (§if (!map.containsKey(k)) map.put(k, v)§) race, even on a §ConcurrentHashMap§.

**Investigation**
- Find shared static maps and who writes them; thread dump of writers; reproduce with a concurrent test.

**Solutions**
- §ConcurrentHashMap§ with §merge§/§computeIfAbsent§/§putIfAbsent§.
- §LongAdder§ for hot counters.
- Confine the map to one thread or build it immutably then publish it (§Map.copyOf§).

**Trade-offs:** CHM has some overhead and weakly consistent iteration; §LongAdder§ sums are approximate while writes are in flight.`
                },
                {
                    title: "Memory grows steadily: a HashMap cache never shrinks",
                    body: `**Problem:** heap after full GC keeps rising; the dominator tree points at a static §HashMap§.

**Possible causes**
- No eviction; high-cardinality keys (user id × timestamp).
- Strong references to large values.
- Mutable keys left behind (cannot be removed because they can't be found).

**Investigation**
- Heap dump in MAT: retained size of the map, sample keys, check size growth versus traffic.

**Solutions**
- Bound the cache (Caffeine: size/TTL), or LRU via §LinkedHashMap§.
- Normalise keys; remove entries on lifecycle events.
- Soft/weak refs only if you accept eviction under GC.

**Trade-offs:** eviction adds misses and DB load; tune size from hit-ratio metrics.`
                },
                {
                    title: "ConcurrentModificationException in production logs",
                    body: `**Problem:** §ConcurrentModificationException§ thrown from a loop over a map's §keySet()§ or §entrySet()§.

**Possible causes**
- The loop calls §map.remove§/§put§ (structural change) instead of the iterator's methods.
- Another thread modifies the map while this one iterates.

**Investigation**
- Read the stack trace's iterator frame, find the writer; check whether the map is shared.

**Solutions**
- §removeIf§ / §Iterator.remove()§ for single-thread cases.
- Iterate a copy (§new ArrayList<>(map.keySet())§) if you must modify.
- §ConcurrentHashMap§ (weakly consistent iterators never throw) for shared maps.

**Trade-offs:** copies cost memory; a CME is only a best-effort detector, so never rely on it for correctness.`
                },
                {
                    title: "Service hangs at 100% CPU on one thread (legacy Java 7 / old JVM)",
                    body: `**Problem:** a thread spins inside §HashMap.get§ or §transfer§; no deadlock reported.

**Possible causes**
- Java 7: concurrent resize created a cyclic bucket list.

**Investigation**
- Thread dump (several, a few seconds apart): same thread in the same §HashMap§ frame. Check the JVM version.

**Solutions**
- Replace with §ConcurrentHashMap§ (or confine writes); upgrade the JVM.

**Trade-offs:** none worth keeping the unsafe map: this is a correctness bug, not tuning.`
                },
                {
                    title: "computeIfAbsent hangs or throws 'Recursive update'",
                    body: `**Problem:** a memoised function (e.g. recursive Fibonacci) calls §computeIfAbsent§ recursively on the same map.

**Possible causes**
- The mapping function modifies the same map: §HashMap§ throws §ConcurrentModificationException§ (Java 9+); §ConcurrentHashMap§ can throw §IllegalStateException: Recursive update§ or block on the bin lock.

**Investigation**
- Stack trace shows §computeIfAbsent§ re-entering itself.

**Solutions**
- Check with §get§, compute outside the lambda, then §putIfAbsent§; or memoise with an explicit loop/array.

**Trade-offs:** the get-then-put pattern may compute twice under contention; accept it if the function is idempotent.`
                }
            ]
        },
        {
            no: 11, id: "mistakes", title: "Common mistakes and misconceptions", view: "full", type: "md",
            body: `| ⚠️ Mistake / misconception | ✅ Correct understanding |
|---|---|
| "HashMap lookup is always O(1)." | Average O(1); worst O(log n) with tree bins (O(n) before Java 8). Depends on a good hash. |
| "Collisions overwrite entries." | They are **chained**; only an *equal* key replaces a value. |
| "Overriding §equals§ alone is enough." | Without §hashCode§, equal objects hash differently and lookups fail. |
| "Unequal objects must have unequal hashes." | No. Equal hashes for unequal objects are legal; only the reverse is required. |
| "§HashMap§ keeps insertion order." | No. Small Integer keys merely *look* sorted. Use §LinkedHashMap§. |
| "ConcurrentHashMap makes compound actions atomic." | Only its own compound methods (§merge§, §compute§…). §get§ then §put§ is still a race. |
| "ConcurrentHashMap allows nulls." | It rejects null keys **and** values. |
| "§size()§ on a CHM is exact." | It is an estimate under concurrent updates; use §mappingCount()§ for large maps. |
| "Treeification happens at 8 entries." | Needs bin ≥ 8 **and** table ≥ 64; below that the table resizes. |
| "Mutating a value breaks the map." | Values are free to change; **keys** (hash inputs) are not. |
| "The map keeps the new key on §put§ of a duplicate." | The **original key stays**, only the value is replaced. |
| "§Map.of§ order is insertion order." | Unspecified and randomised per JVM run. |
| "Increasing capacity always helps." | Oversized tables waste memory and slow iteration (O(capacity)). |
| "§Collectors.toMap§ overwrites duplicates." | It **throws** §IllegalStateException§ unless you give a merge function. |
| "Interview mistake: reciting trivia." | Explain the flow and the *why* (power of two, spread, load factor), then mention trade-offs. |`
        },
        {
            no: 12, id: "framework", title: "Interview answer framework", view: "full", type: "md",
            body: `### Structure
**Definition → Why it exists → Internal working → Example → Trade-off → Real use**

Aim for **60-90 seconds**, then stop and let the interviewer pick the depth. Rambling comes from reciting everything you know; instead answer the question asked, give **one example**, and name **one trade-off**.

### Example: "How does HashMap work?"
**⛔ Weak answer**
> "It stores key value pairs using hashing, and it's fast. If two keys have same hash there is a collision and it uses linked list. It is not thread safe."

Why weak: vague, no flow, no complexity, no §equals§/§hashCode§, no Java 8 detail.

**✅ Strong answer**
> "HashMap is a hash table: an array of buckets of nodes. For a key it computes §hashCode§, spreads it with §h ^ (h >>> 16)§ and picks the bucket with §(n-1) & hash§. It then compares the hash and §equals§ along that bin to find or insert the entry, so lookups are O(1) on average. Collisions are chained in the bin; since Java 8, a bin with 8+ nodes becomes a red-black tree when the table is at least 64 buckets, giving O(log n) worst case. When size passes capacity × 0.75 it doubles and redistributes. It's not thread-safe, so for shared state I'd use §ConcurrentHashMap§. Correctness depends on keys having consistent, immutable §equals§/§hashCode§."

Why strong: ordered flow, the *why*, complexity, Java 8 detail, one trade-off, one practical rule: about 12 seconds of speech per idea.

### Drills
- **Compare:** state the 2-3 differences that change a decision, then "I'd choose X when…".
- **Scenario:** *symptom → hypothesis → how I'd verify → fix → trade-off*.
- **Don't know a detail?** Say what you do know and how you'd confirm it ("I'd check the §HashMap§ source / a heap dump").`
        },
        {
            no: 13, id: "usecases", title: "Real-world engineering use cases", view: "full", type: "md",
            body: `### Backend use cases 🔴
- **Lookup tables / reference data** loaded at startup (country codes, feature flags) as an immutable map.
- **Counting and grouping** in reports (§groupingBy§, §merge§ frequency maps).
- **De-duplication** with §HashSet§/§Set<Long>§ of processed ids in a batch job.
- **Memoisation** of expensive pure computations.
- **Request-scoped context** and caches keyed by tenant/user.

### Production use cases 🟡
- **In-process caches** (usually Caffeine, which is a concurrent hash map plus eviction).
- **Idempotency / de-dupe** windows for message handlers (with a bounded TTL structure).
- **Connection and session registries** in gateways (a §ConcurrentHashMap§ from id → connection).
- **Rate limiting buckets** keyed by user or API key.

### Architectural use cases 🟡
- The same hashing idea scales out: **consistent hashing** for sharding (Redis Cluster, Cassandra), partition-by-key in Kafka.
- Join strategies: **hash join** builds a hash table of the smaller side.

### Performance use cases 🟡
- Replace nested-loop lookups (O(n²)) with a map (O(n)): the classic Two Sum.
- Presize big maps in bulk loads; avoid boxing on hot paths.

### Failure scenarios ⚠️
- Wrong §hashCode§ → silent cache misses and duplicate processing.
- Unbounded map → memory leak.
- Unsafe sharing → lost updates and (Java 7) infinite loops.
- Hash-flooding on attacker-controlled keys (mitigated by treeified bins and Comparable keys; also by input limits).`
        },
        {
            no: 14, id: "quick", title: "Quick revision (5-10 minutes)", view: "quick", type: "md",
            body: `### ⚡ Top concepts
- Array of buckets; chain collisions in list → red-black tree (Java 8).
- Index = §(n-1) & (h ^ (h >>> 16))§; capacity power of two; lazy init.
- Defaults: **16 / 0.75 / threshold 12**, resize on **13th** insert, table doubles.
- Treeify: bin ≥ 8 **and** capacity ≥ 64; untreeify ≤ 6.
- Contract: equal ⇒ equal hash. Override both. Immutable keys.

### ⚡ put flow
lazy init → hash → index → empty? insert : match (hash, then §==§/§equals§) → replace : append/tree → §++size > threshold§ → resize.

### ⚡ Comparisons
- §HashMap§ (fast, unsafe, 1 null key) · §Hashtable§ (legacy, locked, no nulls) · §ConcurrentHashMap§ (CAS + bin locks, no nulls) · §LinkedHashMap§ (order/LRU) · §TreeMap§ (sorted, O(log n), §compareTo§ equality).
- §synchronizedMap§ = one lock for all reads and writes.

### ⚡ Internals worth knowing
- Resize splits bins into lo/hi with §hash & oldCap§; order preserved.
- Java 7: head insertion, chains reversed, concurrent resize → infinite loop.
- CHM: lock-free get, CAS into empty bin, §synchronized§ on bin head, striped size counters.
- §HashSet§ = §HashMap§ + dummy value.

### ⚡ Complexity
get/put/remove O(1) avg; worst O(log n) (Java 8+); iterate O(capacity + n); resize O(n); TreeMap O(log n).

### ⚡ Traps
§put(k, get(k)+1)§ is a race · mutating keys · enum hash varies per run · §computeIfAbsent§ modifying its own map · §toMap§ duplicates throw · §Map.of§ order randomised · §get§ null ambiguity.

### 🎯 Critical questions
1. Walk through §put§. 2. Why power of two? 3. Why §equals§ + §hashCode§? 4. When does a bin treeify? 5. HashMap vs CHM internals. 6. Build an LRU cache. 7. Why did Java 7 loop forever?`
        },
        {
            no: 15, id: "onepage", title: "One-page ultra-quick revision", view: "quick", type: "md",
            body: `~~~
HASHMAP: ONE-PAGE SHEET
==============================================================
STRUCTURE   Node[] table; Node{hash,key,value,next}; bins = list or red-black tree
DEFAULTS    capacity 16 | load 0.75 | threshold 12 | resize when ++size > threshold (13th)
INDEX       i = (n-1) & (h ^ (h >>> 16))        n is a power of two
TREEIFY     bin >= 8 nodes AND capacity >= 64   (else resize)   UNTREEIFY <= 6
NULLS       HashMap: 1 null key, many null values.  Hashtable/CHM: none
ORDER       none. LinkedHashMap = insertion/access. TreeMap = sorted
SAFETY      HashMap NOT thread-safe -> ConcurrentHashMap (CAS + per-bin lock, lock-free get)

CONTRACT    a.equals(b)  =>  a.hashCode() == b.hashCode()   (reverse not required)
            override both | same fields | immutable keys | records are ideal

COMPLEXITY  get/put/remove O(1) avg, O(log n) worst (Java 8+) | iterate O(capacity+n)
            resize O(n) | TreeMap O(log n) | containsValue O(n)

PUT FLOW    init table -> hash -> index -> empty? insert
            else match hash+(==|equals) -> replace value  |  append / tree insert
            ++size > threshold -> resize (split bins by hash & oldCap, order kept)

COMPARE     Hashtable: legacy, 1 big lock | synchronizedMap: 1 lock | CHM: fine-grained
            HashSet = HashMap with dummy value | EnumMap for enum keys | Map.of immutable

IDIOMS      merge(k,1,Integer::sum) | computeIfAbsent(k, x -> new ArrayList<>())
            removeIf / iterator.remove() | presize (n/0.75)+1 | LRU: accessOrder + removeEldestEntry

CRITICAL MISTAKES
  - equals without hashCode            - mutating keys after put
  - HashMap shared across threads      - get-then-put on a CHM (still racy)
  - modifying map inside computeIfAbsent  - unbounded map used as a cache
  - assuming order / assuming O(1) always

TOP QUESTIONS  put flow | why 2^n | treeify rule | HashMap vs CHM | LRU | Java 7 loop
~~~`
        },
        {
            no: 18, id: "priority", title: "Topic priority", view: "full", type: "md",
            body: `### 🔴 P0: Must know
- §put§/§get§ flow, buckets, collision chaining.
- §equals§/§hashCode§ contract and immutable keys.
- Defaults (16, 0.75), resize behaviour, power-of-two index.
- HashMap vs Hashtable vs ConcurrentHashMap vs §synchronizedMap§.
- Not thread-safe; what goes wrong.
- §HashSet§ built on §HashMap§; null handling.
- Complexity (avg vs worst).

### 🟡 P1: Strongly recommended
- Treeification rule (8 / 64 / 6) and why.
- Java 7 vs 8 differences; the infinite-loop story.
- §LinkedHashMap§ LRU; §TreeMap§ ordering and §compareTo§ equality.
- §merge§/§computeIfAbsent§ semantics and pitfalls.
- Presizing and iteration cost.
- Common production bugs (mutable keys, unbounded cache, races).

### 🟢 P2: Advanced differentiators
- Lo/hi bin split during resize.
- ConcurrentHashMap internals (CAS, TreeBin, cooperative resize, counters).
- Hash-flooding and Comparable tie-breaking in tree bins.
- §Enum.hashCode§ nondeterminism; §Map.of§ randomised order.

### ⚪ P3: Specialised
- §IdentityHashMap§, §WeakHashMap§, open addressing designs.
- Custom hash tables (primitive maps like fastutil/Eclipse Collections) for high-performance code.
- Java 21 SequencedMap; JDK 19 §newHashMap§.`
        }
    ],

    flashcards: [
        { q: "Default capacity, load factor and threshold of HashMap?", a: "16, 0.75, 12. It resizes when §++size > threshold§: the 13th insertion." },
        { q: "How is the bucket index computed?", a: "§(n - 1) & hash§ where §hash = h ^ (h >>> 16)§ and n is a power of two." },
        { q: "Why XOR the high 16 bits into the low 16?", a: "The mask uses only low bits; spreading stops keys that differ only in high bits from colliding in small tables." },
        { q: "Why is capacity always a power of two?", a: "Bit-mask indexing replaces modulo, every bucket is reachable, and resize can split bins with a single hash bit." },
        { q: "What is the equals/hashCode contract?", a: "Equal objects must have equal hashCodes. Equal hashes don't imply equal objects. hashCode must be stable while the object is a key." },
        { q: "What happens if you override equals but not hashCode?", a: "Equal objects hash to different buckets, so get() misses and HashSet allows 'duplicates'." },
        { q: "How does HashMap handle collisions?", a: "Chaining inside the bin: a linked list, converted to a red-black tree when long (Java 8+)." },
        { q: "When does a bin treeify?", a: "Adding to a bin with ≥ 8 nodes AND table capacity ≥ 64; otherwise the table resizes. Untreeify at ≤ 6." },
        { q: "Worst-case get complexity in Java 7 vs Java 8?", a: "Java 7: O(n) (linked list). Java 8+: O(log n) for treeified bins." },
        { q: "How does resize redistribute nodes?", a: "Each bin splits in two by §hash & oldCap§: stays at index j or moves to j + oldCap. Order is preserved; no re-hashing." },
        { q: "Why did concurrent resize cause an infinite loop in Java 7?", a: "Head-insertion re-linking reversed chains; two threads could create a cycle in a bucket list so get() spun forever." },
        { q: "Does HashMap allow null keys?", a: "Yes, exactly one (hash 0, bucket 0), plus any number of null values. Hashtable and ConcurrentHashMap allow none." },
        { q: "How do you distinguish 'absent' from 'mapped to null'?", a: "Use containsKey(). get() returns null for both." },
        { q: "What does put return?", a: "The previous value for that key, or null. The original key object is kept." },
        { q: "How is HashSet implemented?", a: "A HashMap with elements as keys and a shared dummy value (PRESENT). add() returns false for an existing element." },
        { q: "HashMap vs Hashtable?", a: "Hashtable is legacy: all methods synchronised, no nulls, default capacity 11. HashMap is unsynchronised, allows one null key, faster." },
        { q: "How does ConcurrentHashMap (Java 8) lock?", a: "CAS for empty bins; synchronized on the first node of the bin otherwise; lock-free reads; striped counters for size." },
        { q: "Why is map.put(k, map.get(k) + 1) unsafe even on a ConcurrentHashMap?", a: "Two separate operations: another thread can update in between. Use merge(), compute() or LongAdder." },
        { q: "Can computeIfAbsent modify its own map inside the function?", a: "No. HashMap throws ConcurrentModificationException (Java 9+); ConcurrentHashMap may throw 'Recursive update' or block." },
        { q: "How do you build an LRU cache with LinkedHashMap?", a: "Constructor (cap, 0.75f, true) for access order, and override removeEldestEntry to return size() > max." },
        { q: "TreeMap equality: equals or compareTo?", a: "compareTo / the comparator. An inconsistent comparator makes entries 'disappear'." },
        { q: "Time to iterate a HashMap?", a: "O(capacity + size): a huge, sparse table is slow to iterate." },
        { q: "How should you presize a HashMap for n entries?", a: "capacity ≈ n / 0.75 + 1, or HashMap.newHashMap(n) on Java 19+." },
        { q: "Why is Enum.hashCode a problem for HashMap order?", a: "It is identity-based and changes between JVM runs, so iteration order may vary. Use EnumMap." },
        { q: "What does Collectors.toMap do on duplicate keys?", a: "Throws IllegalStateException unless a merge function is supplied." },
        { q: "Scenario: lookups fail for keys you just inserted. Top suspects?", a: "equals/hashCode missing or inconsistent; key mutated after insertion; mismatched key types (Long vs Integer)." }
    ],

    checklist: {
        Beginner: [
            "I can explain what a hash table is and why lookup is O(1) on average.",
            "I know HashMap's defaults (16, 0.75) and that it allows one null key.",
            "I can explain what hashCode and equals are for.",
            "I know HashMap is unordered and not thread-safe."
        ],
        Intermediate: [
            "I can walk through put() and get() step by step without notes.",
            "I can explain load factor, threshold and when a resize happens.",
            "I can write a correct equals/hashCode (and know when to use a record).",
            "I can compare HashMap, LinkedHashMap, TreeMap, Hashtable and ConcurrentHashMap.",
            "I know merge(), computeIfAbsent() and removeIf() and use them instead of get-then-put."
        ],
        "Interview-ready": [
            "I can explain why capacity is a power of two and the h ^ (h >>> 16) spread.",
            "I can state the treeify rule (8 / 64 / 6) and why it exists.",
            "I can explain the Java 7 vs Java 8 differences, including the infinite-loop bug.",
            "I can explain how ConcurrentHashMap achieves thread safety in Java 8.",
            "I can build an LRU cache with LinkedHashMap from memory.",
            "I can handle follow-ups on mutable keys, enum hashing and iteration cost."
        ],
        Strong: [
            "I can debug a slow-lookup or wrong-count production issue using profiling and heap dumps.",
            "I can explain hash-flooding and how tree bins and Comparable keys mitigate it.",
            "I can discuss resize cost, presizing and memory per entry with real numbers.",
            "I can choose between HashMap, CHM, Caffeine and an external cache for a given design and justify it."
        ]
    }
});
