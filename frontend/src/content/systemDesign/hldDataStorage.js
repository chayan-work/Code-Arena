import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "caching-strategies",
        module: "hld-data-storage",
        order: 202,
        title: "Caching Strategies",
        track: "HLD",
        prerequisites: ["databases-sql-vs-nosql"],
        relatedTopics: ["scalability-and-performance", "consistency-cap-theorem", "load-balancing"],
        estimatedMinutes: 35,
        theory: {
            definition: `A **cache** is a smaller, faster storage layer that sits in front of a slower, more expensive source of truth (a database, an external API, or a computation). It holds a copy of frequently accessed data so future requests can be served quickly.`,
            whyItExists: `Databases and disks are orders of magnitude slower than RAM. A well-indexed SQL query might take 5-20ms, while a Redis \`GET\` on the same data takes under 1ms.

At scale, most systems are **read-heavy** — a social feed is read thousands of times for every write. Re-computing or re-fetching the same answer on every request wastes CPU, I/O, and money, and it also means every read competes for the database's limited connections.

**Caching exists to trade a small amount of staleness for a large amount of speed** and reduced backend load.`,
            coreConcepts: [
                "**Hit vs miss**: a cache hit is served from the fast layer; a miss falls through to the source of truth and (usually) populates the cache for next time.",
                "**TTL (time to live)**: every cached entry has an expiry so stale data eventually self-heals even if nobody explicitly invalidates it.",
                "**Eviction policy**: caches have finite memory, so when full they must evict something — `LRU` (least recently used) and `LFU` (least frequently used) are the two dominant policies.",
                "**Invalidation**: the hard part of caching — deciding when a cached value must be removed or refreshed because the underlying data changed.",
                "**Placement**: caches exist at many layers at once — browser cache, CDN edge cache, application-level cache (Redis/Memcached), and database buffer pool/query cache."
            ],
            howItWorks: `Three dominant patterns exist, differing in **who is responsible for populating and updating the cache**:

| Pattern | How it works | Trade-off |
|---|---|---|
| **Cache-aside** (lazy loading) | App checks the cache first. On a miss, it reads the database, writes the result into the cache, then returns it. A write goes to the database and the matching cache key is *invalidated* (deleted, not updated) so the next read repopulates it. | Simple and safe, but the first read after a miss is slow. |
| **Write-through** | Every write goes to the cache and the database together (synchronously). | Reads are always fresh, but writes are slower. |
| **Write-back** (write-behind) | Writes land in the cache immediately and are flushed to the database asynchronously later. | Fastest writes, but risks data loss if the cache node crashes before the flush. |

Most systems default to **cache-aside** — it's the simplest to reason about and the safest when multiple services can write the same data.`,
            internalMechanics: `An **LRU cache** is typically built from two data structures working together:

1. A **hash map** for O(1) key lookup.
2. A **doubly linked list** to track recency in O(1).

On every access, the accessed node is unlinked and moved to the head of the list; eviction simply removes from the tail — no scanning required.

Distributed caches like **Redis** shard keys across nodes using **consistent hashing**, so adding or removing a node only reshuffles a small fraction of keys. Each shard is also replicated to a follower for failover.

**TTL** is usually implemented *lazily* (checked on read) plus a periodic background sweep — not a timer per key, which would be far too much overhead at millions of keys.`,
            analogy: "Think of a cache like keeping tomorrow's most-used files on your physical desk instead of walking to the archive room in the basement every time. You still trust the archive room as the real record (source of truth); the desk copy is just faster to reach. If someone updates the file in the archive, your desk copy is now out of date until you either re-fetch it or someone tells you to throw your copy away."
        },
        mentalModel: "A cache doesn't answer 'is this data correct forever' — it answers 'how much staleness can this feature tolerate in exchange for how much speed.' Every caching decision is really a decision about acceptable staleness, not about performance alone.",
        examples: {
            realWorld: [
                "A product page on an e-commerce site caches the rendered HTML/price for 60 seconds — a slightly stale price for a minute is an acceptable trade for not hitting the database on every page view.",
                "A CDN (Cloudflare, CloudFront) caches static assets (images, JS bundles) at edge locations close to users so requests never reach the origin server at all.",
                "A social media feed caches the assembled timeline per user in Redis and invalidates it only when that user's own feed changes (a new post from someone they follow), rather than recomputing the ranking on every page load."
            ],
            code: {
                language: "java",
                snippet: "public class ProductCacheService {\n    private final Cache<String, Product> cache; // e.g. backed by Redis client\n    private final ProductRepository repository;\n\n    public Product getProduct(String productId) {\n        Product cached = cache.get(productId);\n        if (cached != null) {\n            return cached; // cache hit\n        }\n        Product fromDb = repository.findById(productId); // cache miss\n        cache.put(productId, fromDb, Duration.ofMinutes(10)); // populate with TTL\n        return fromDb;\n    }\n\n    public void updatePrice(String productId, BigDecimal newPrice) {\n        repository.updatePrice(productId, newPrice); // write to source of truth\n        cache.invalidate(productId); // cache-aside: delete, don't update\n    }\n}",
                explanation: "This is the cache-aside pattern: reads populate the cache lazily on a miss, and writes invalidate (delete) the stale key rather than trying to update it in place — deleting is simpler and safer than keeping two copies in sync, especially when multiple services can write the same key."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Client requests product] --> B{In cache?}\n    B -- Hit --> C[Return cached value]\n    B -- Miss --> D[Read from database]\n    D --> E[Write value into cache with TTL]\n    E --> C\n    F[Write / update product] --> G[Write to database]\n    G --> H[Invalidate cache key]",
            caption: "Cache-aside read path (top) and write-invalidation path (bottom)."
        },
        application: {
            whenToUse: [
                "Read-heavy workloads where the same data is requested far more often than it changes (product catalogs, user profiles, feed rankings).",
                "Expensive computations or joins that produce the same result for many requests (leaderboards, aggregated dashboards).",
                "Reducing load on a downstream system you don't control or that is expensive to scale (a third-party API with rate limits)."
            ],
            whenNotToUse: [
                "Data that must always be perfectly fresh and consistent (e.g. an account balance right before a withdrawal) — caching here risks acting on stale data.",
                "Write-heavy, rarely-read data — the cache would be invalidated almost as fast as it's populated, adding overhead with no benefit.",
                "Very large values that don't fit cache memory economically — cache what's hot, not everything."
            ],
            comparisons: [
                { vs: "CDN caching", note: "A CDN caches whole HTTP responses at the network edge, closest to the user; an application cache (Redis) caches structured data closer to your business logic. Large systems use both, layered." },
                { vs: "Database query cache / buffer pool", note: "That's an automatic, low-level cache the DB engine manages for you (pages in RAM); an application-level cache is explicit and lets you cache computed/joined results the DB itself never would." }
            ],
            advantages: ["Dramatically lower read latency (sub-millisecond vs tens of milliseconds).", "Reduces load on the primary datastore, letting it handle more writes and complex queries.", "Cheap to scale horizontally (adding cache nodes is far cheaper than adding database replicas)."],
            disadvantages: ["Introduces a second source of truth that can drift from the database (staleness).", "Adds an operational component that can fail, requiring cache-miss stampede handling.", "Cache invalidation logic is easy to get subtly wrong, especially with concurrent writers."],
            tradeoffs: ["Freshness vs speed: shorter TTLs mean fresher data but more cache misses and database load.", "Write-through gives freshness but slower/more coupled writes; write-back gives speed but risks data loss on crash.", "Memory cost: caching more keys/longer improves hit rate but costs more RAM."],
            commonMistakes: [
                "Caching without a TTL at all, so a bug in invalidation logic means data is stale forever.",
                "Not handling the 'thundering herd' / cache stampede problem, where a hot key expires and thousands of concurrent requests all miss simultaneously and hammer the database.",
                "Updating the cache instead of invalidating it on writes, which silently reintroduces race conditions when two writers update the same key out of order.",
                "Caching data that's already fast to fetch, adding complexity for no measurable win."
            ]
        },
        practice: {
            think: "Before writing any code, decide: for this specific feature, is a 5-second-stale answer acceptable, or must every read reflect the very latest write? That single answer determines whether you can cache at all, and which pattern to use.",
            attempt: "Design the caching layer for a 'trending posts' endpoint that recomputes a ranked list from a scoring query every time it's called, and is now too slow under load. Decide: what do you cache (the whole response, or just scores), what TTL, what invalidates it, and what happens on a cache miss under heavy concurrent traffic.",
            hint: "Trending scores change gradually, not instantly — you don't need per-write invalidation here. Consider caching the whole computed list with a short TTL (e.g. 30s) and refreshing it in the background before it expires, instead of invalidating on every new post.",
            solution: "Cache the fully-ranked response under a single key (e.g. `trending:global`) with a 30-second TTL, cache-aside style. To avoid a stampede when it expires, use 'refresh-ahead': a background job recomputes and repopulates the key a few seconds before expiry, so user requests almost always hit a warm cache. If the key does expire before refresh, let only the first miss recompute (using a short-lived lock/mutex per key) while other concurrent misses wait briefly and then read the freshly populated cache, instead of all of them hitting the database.",
            explanation: "This works because 'trending' data has a naturally acceptable staleness window (nobody notices if the trending list is 20 seconds old), so we can optimize purely for throughput. The refresh-ahead + single-flight lock combination is the standard fix for cache stampedes: it turns 'N concurrent misses' into '1 recompute + N cheap cache reads'."
        },
        interviewQuestions: {
            beginner: ["What is a cache and why is it faster than a database?", "What does TTL mean and why does every cache entry need one?", "What's the difference between a cache hit and a cache miss?"],
            intermediate: ["Compare cache-aside, write-through, and write-back — when would you pick each?", "How does an LRU cache achieve O(1) get and put?", "How would you invalidate a cached value when the underlying row changes?"],
            advanced: ["How do you prevent a cache stampede on a hot key with millions of QPS?", "How does a distributed cache like Redis shard and rebalance keys across nodes without a full rehash?", "How would you keep a cache consistent across multiple regions with asynchronous replication?"],
            followUps: ["What happens to your design if the cache node goes down entirely — does the system stay correct, just slower?", "How would your answer change if writes were 10x more frequent than reads?"]
        },
        videos: [{ title: "Caching in distributed systems: A friendly introduction", creator: "Gaurav Sen", url: "https://www.youtube.com/watch?v=zw7VwIlkPPc" }],
        revisionCheatSheet: [
            "Cache-aside: app manages the cache; miss reads DB and populates; write invalidates the key.",
            "Write-through: every write updates cache + DB together; reads always fresh, writes slower.",
            "Write-back: writes hit cache first, flushed to DB later; fastest writes, risk of loss on crash.",
            "Eviction: LRU (recency) and LFU (frequency) are the two standard policies for a full cache.",
            "Always set a TTL; never rely solely on explicit invalidation.",
            "Cache stampede fix: refresh-ahead + single-flight lock per key."
        ],
        assessment: {
            questions: [
                { q: "In the cache-aside pattern, what should a write to the database do to the corresponding cache entry?", options: ["Update it to the new value", "Delete/invalidate it", "Leave it untouched", "Extend its TTL"], correctIndex: 1, explanation: "Cache-aside invalidates (deletes) the key on write so the next read repopulates it from the database — updating in place risks races between concurrent writers." },
                { q: "Which caching pattern risks losing recent writes if the cache node crashes before flushing to the database?", options: ["Cache-aside", "Write-through", "Write-back", "Read-through"], correctIndex: 2, explanation: "Write-back (write-behind) acknowledges the write as soon as it hits the cache and flushes to the database asynchronously, so an unflushed write is lost if the cache crashes." },
                { q: "What problem does 'refresh-ahead' with a single-flight lock solve?", options: ["Cache eviction under low memory", "Cache stampede when a hot key expires under concurrent load", "Data corruption from bad TTLs", "Network partitions between cache nodes"], correctIndex: 1, explanation: "It ensures only one request recomputes an expired hot key while others wait for the fresh value, instead of every concurrent request hitting the database at once." },
                { q: "Why does a well-indexed database query still benefit from an in-memory cache in front of it?", options: ["Databases can't use indexes under load", "RAM access is still an order of magnitude faster than even an indexed disk-backed query, and it frees up DB connections", "Caches are always more consistent than databases", "It isn't beneficial — caching a fast query is a mistake"], correctIndex: 1, explanation: "Even a fast indexed query still costs network + query planning + I/O time and consumes a DB connection; a cache read avoids all of that." }
            ]
        }
    })
];
