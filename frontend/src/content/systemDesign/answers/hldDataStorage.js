import { a } from "./util";

// Model answers for the "Data & Storage" module (caching, SQL vs NoSQL, object
// storage, search, transactions). § = backtick, ~~~ = code fence.
export const answers = {
    "caching-strategies": a({
        beginner: [
            `A **cache** is a small, fast store that keeps copies of frequently read data so you avoid recomputing it or fetching it from a slower source.

It is faster than a database because it is typically **in memory** (RAM access in nanoseconds-microseconds vs disk/network in milliseconds), uses simple **key-value lookups** with no query planning, joins, transactions or disk durability work, and sits **closer to the application**. It trades capacity and durability for speed, so it holds only the hot subset of data.`,
            `**TTL (time to live)** is how long an entry stays valid before it expires and is removed.

Every entry needs one because: (1) it **bounds staleness**: even if you miss an invalidation, the data self-corrects after the TTL; (2) it **limits memory**, since stale and unused keys age out; (3) it is a safety net for bugs. Choose TTL by how stale the data may be, and add **random jitter** so many keys don't expire simultaneously (which would cause a stampede).`,
            `- **Cache hit:** the requested data is **found in the cache** and returned immediately.
- **Cache miss:** it is **not there**, so the system must fetch it from the source (database), usually storing it in the cache for next time.

The **hit ratio** (hits / total requests) is the key health metric. A 95% hit ratio means only 5% of requests reach the database; a drop to 70% can mean the database receives 6× more load.`,
        ],
        intermediate: [
            `- **Cache-aside (lazy):** the app checks the cache, on a miss reads the DB and fills the cache; writes go to the DB and **invalidate** the key. Simple and resilient (works if cache is down). **Default choice** for read-heavy data.
- **Write-through:** writes go to the cache and **synchronously to the DB**. Cache is always fresh; costs write latency; may cache data that's never read. Pick when reads need fresh data right after writes.
- **Write-back (write-behind):** write to the cache and **flush to the DB asynchronously**. Fastest writes and batching, but **data loss risk** if the cache dies before flush. Pick for write-heavy, loss-tolerant workloads (counters, metrics).`,
            `Combine a **hash map** (key → node, O(1) lookup) with a **doubly linked list** (nodes ordered from most to least recently used).

- **get(key):** look up the node via the map, **move it to the head** of the list (O(1) because you hold the node pointer in a doubly linked list), return the value.
- **put(key, value):** if it exists update and move to head; otherwise insert at head and, if over capacity, **remove the tail** node and its map entry.

Each operation is a constant number of pointer updates, hence O(1). In Java, §LinkedHashMap§ with access order implements it.`,
            `Options, from simplest to most robust:

1. **TTL only**: accept bounded staleness.
2. **Delete on write (cache-aside)**: after the DB commit, delete the key; the next read repopulates. Prefer delete over update to avoid races leaving stale values.
3. **Event-driven invalidation**: publish a change event (CDC or an outbox/Kafka topic) and have consumers evict keys: works across services and caches.
4. **Versioned keys** (§user:42:v7§) so a change just moves to a new key.

Beware the race "read stale from DB, write after delete"; mitigate with short TTLs, delayed double delete or versions.`,
        ],
        advanced: [
            `A stampede happens when a hot key expires and thousands of requests miss at once, hammering the DB. Combine:

- **Single-flight / request coalescing:** only one request rebuilds the value (per-key lock or §SET NX§); others wait briefly or get the stale value.
- **Stale-while-revalidate** / **logical expiry:** serve the old value while one background worker refreshes it.
- **Probabilistic early refresh:** refresh a bit before the TTL expires.
- **TTL jitter** and **pre-warming** the hottest keys.
- **Replicate hot keys** across nodes / a local in-process cache layer so one Redis node doesn't take millions of QPS.

For truly hot keys, never let them expire naturally; refresh them proactively.`,
            `Redis Cluster uses **16,384 hash slots**: §slot = CRC16(key) mod 16384§. Each master owns a range of slots. Because keys map to **slots, not nodes**, adding a node just **moves some slots** (and their keys) to it; keys in unmoved slots don't change, so there's no global rehash.

Clients cache the slot map and follow §MOVED§/§ASK§ redirects during migration. Alternatives: **consistent hashing** with virtual nodes (Memcached clients, Dynamo-style), where a new node takes over only a slice of the ring.`,
            `Realistic options accept **eventual consistency across regions**:

- Treat each region's cache as a **local, TTL-bounded** copy; invalidate via a **cross-region event stream** (replicated Kafka/pub-sub) from the source-of-truth DB's change feed.
- Keep a **home region** for each entity's writes, and route a user's reads to the same region after their write (**read-your-writes** via sticky routing or a "min version" token).
- Use **short TTLs** and **version numbers** so a stale replica can't overwrite newer data.
- For critical data, bypass cache or read from the primary region.

State the staleness bound (e.g. "a few seconds") and why it is acceptable.`,
        ],
        followUps: [
            `It should stay **correct but slower** if you designed it as an optimisation (cache-aside): requests fall through to the DB. The real danger is **load**: the DB suddenly receives 100% of reads and may fall over (a cold-cache stampede).

Mitigate with: **cache replicas / clustering** so a single node failure loses only a fraction, **request coalescing**, DB **connection limits and rate limiting/load shedding**, circuit breakers, and a **warm-up** procedure when the node returns. If the cache is part of correctness (write-back), a failure can lose data, which is why write-back needs replication and persistence.`,
            `With **writes 10× reads**, caching helps little: each write invalidates or updates the entry before it's read much, so the hit ratio is low, and the invalidation traffic and consistency risk cost more than they save.

Shift focus to the **write path**: batching, async writes via a queue, write-optimised stores (LSM-trees), partitioning, and possibly **write-back caching** for counters. Cache only genuinely hot, read-often data, and measure hit ratio to decide whether the cache earns its complexity.`,
        ],
    }),

    "databases-sql-vs-nosql": a({
        beginner: [
            `**Normalisation** organises data so each fact is stored **once**: split into related tables (customers, orders, products) linked by keys, following normal forms (1NF, 2NF, 3NF).

It solves **redundancy and anomalies**: update anomalies (changing a customer's address in many rows), insert and delete anomalies, and inconsistent copies. Costs: more **joins** at read time, so heavily read-optimised systems sometimes **denormalise** deliberately.`,
            `An index (usually a B-tree) is a **sorted structure** that lets the DB locate rows without scanning the table, so reads become O(log n).

Writes slow down because **every INSERT/UPDATE/DELETE must also update each index** (and possibly rebalance pages), and indexes consume memory and disk. So index columns used in filters, joins and ordering, and avoid redundant or rarely used indexes, especially on write-heavy tables.`,
            `1. **Key-value** (Redis, DynamoDB): extremely fast lookups by key; caches, sessions.
2. **Document** (MongoDB, Couchbase): flexible nested JSON records; content catalogues, user profiles.
3. **Wide-column / column-family** (Cassandra, HBase): massive write throughput and horizontal scale; time series, activity logs.
4. **Graph** (Neo4j): relationship traversals; social networks, recommendations, fraud rings.

(Time-series and search stores are common extra categories.)`,
        ],
        intermediate: [
            `Choose a **document DB** when:

- Data is naturally **hierarchical and read as a whole** (a product with variants, an order with line items), so one read fetches everything without joins.
- The **schema evolves frequently** or varies per record (heterogeneous catalogues).
- You need easy **horizontal scaling** with access mostly by key/id.

Stay **relational** when you need **strong transactions across multiple entities, complex joins, ad-hoc queries, and referential integrity**. A hybrid (relational core + document store for flexible pieces) is common.`,
            `Cassandra is built on an **LSM-tree** write path: a write goes to a **commit log (sequential append)** and an **in-memory memtable**, then is acknowledged: no random disk I/O or read-before-write. Memtables are periodically flushed as immutable **SSTables**, and background **compaction** merges them.

It also scales writes by **partitioning data across many nodes** with consistent hashing, **leaderless replication** (any replica accepts writes), tunable consistency, and no joins or global transactions. The cost is slower, more complex reads (check memtable + several SSTables, bloom filters) and eventual consistency.`,
            `Under a **network partition** a system must choose consistency or availability. Many NoSQL systems target **internet-scale availability and low latency**, so they choose **AP**: keep accepting reads and writes on both sides, allow replicas to diverge, and reconcile later (**eventual consistency**).

Synchronous coordination across nodes (needed for strong consistency) also costs latency, even without partitions (PACELC). Relaxing consistency lets them scale horizontally with no global locks, often with **tunable** per-request consistency (quorums).`,
        ],
        advanced: [
            `1. **Design by access patterns:** identify queries, then **embed** data that is read together (one-to-few) and **reference** data that's large, shared or changes independently (one-to-many).
2. **Denormalise deliberately**, and decide which fields are copied and how copies are updated (events, change streams).
3. **Enforce integrity in the application/service layer**: check references on write, use **transactions** where the DB supports multi-document ACID, and run **reconciliation jobs** to detect orphans.
4. **Migrate gradually**: dual-write or CDC, backfill, validate parity, switch reads, then retire the old tables.
5. Keep the relational DB as source of truth for entities that genuinely need strict constraints.

Be honest: you trade DB-enforced integrity for flexibility and read speed.`,
            `A graph DB stores relationships as **direct pointers (index-free adjacency)** between nodes. Traversing a hop is a pointer chase whose cost depends on the **local neighbourhood size**, not on the total data size.

In SQL, each hop is a **join**, requiring index lookups and intermediate result sets, and cost grows with table size and the number of hops (friends-of-friends-of-friends can explode into huge joins). Graph databases keep multi-hop queries (§MATCH (a)-[:FRIEND*3]->(b)§) fast and expressive. They are weaker at bulk aggregations and simple tabular workloads.`,
            `Use **polyglot persistence**:

- **Payments/ledger → relational ACID database** (PostgreSQL/MySQL): transactions, constraints, strong consistency, auditability, idempotency keys, modest throughput.
- **Activity logs → a write-optimised, horizontally scalable store**: Kafka as the ingestion log, then Cassandra/ScyllaDB/ClickHouse (or object storage + analytics) for append-heavy data, queried by key/time.

Connect them via **events** (outbox from the payments DB), never synchronous dual writes. Rationale: each store is chosen for its **access pattern and consistency needs**: don't pay ACID costs on logs, don't risk eventual consistency on money.`,
        ],
        followUps: [
            `Key-value stores can't answer ad-hoc queries efficiently (every query becomes a full scan). Don't bend the primary store: **feed an analytical system**:

- Stream changes (CDC/streams) into a **data warehouse or OLAP store** (BigQuery, ClickHouse, Redshift) or a **search index** for secondary access patterns.
- For a few known query shapes, add **secondary indexes / materialised views**.
- Run analytics there, keeping the operational store fast.

The principle: **separate OLTP from OLAP**, rather than overloading one database.`,
            `Prefer **operational simplicity**: a managed relational DB (RDS/Aurora/Cloud SQL) or a **managed** NoSQL service (DynamoDB, Atlas) instead of self-running Cassandra. Distributed databases are hard to operate (repairs, compaction, capacity, tuning), and mistakes cost data or availability.

Start with PostgreSQL (it scales surprisingly far, with JSONB for flexibility), add read replicas and caching, and adopt a distributed store only when measured needs demand it, ideally as a managed service. Team skill and on-call burden are legitimate architectural constraints.`,
        ],
    }),

    "object-storage": a({
        beginner: [
            `- **Bucket:** a top-level **container** with a globally unique name; holds objects and settings (permissions, lifecycle, region).
- **Key:** the **unique name/identifier** of an object inside a bucket (e.g. §photos/2025/cat.jpg§). The slashes are just part of the string.
- **Object:** the stored item: the **data (bytes)** plus **metadata** (content type, size, custom tags) and its key.

Access is by bucket + key over an HTTP API (GET/PUT/DELETE), not by file paths on a mounted filesystem.`,
            `Object storage treats each object as an **immutable unit**. There is no byte-level random write API. To change anything you **upload a whole new object** under the same key (which replaces the old one, or creates a new version).

This design makes **replication, erasure coding, caching and consistency** simple and scalable. For partial updates you must redesign: split data into smaller objects, use append-friendly formats, or use block/file storage if you need in-place edits.`,
            `A **signed (pre-signed) URL** is a time-limited URL with an embedded **cryptographic signature** that grants temporary access to a specific object and operation (GET or PUT) without giving the client credentials.

Useful because clients can **upload/download directly to/from storage**, bypassing your servers (saving bandwidth and CPU), while you retain control: expiry, scope (one key, one method), and content-length/type limits. Keep expiry short and never sign more than needed.`,
        ],
        intermediate: [
            `Object stores have a **flat namespace**: keys are just strings. The "/" has no special meaning to storage, but the **list API supports a prefix and a delimiter**, e.g. prefix §photos/2025/§, delimiter §/§, so the service scans keys in lexicographic order starting at the prefix and groups "common prefixes" as folders.

So "listing a folder" is a **sorted range query on key names**, not a directory tree walk. Consequences: there are no real directories, renaming a "folder" means copying every object, and key design (prefixes) affects performance and listing convenience.`,
            `Tiers match **data temperature** to price: **hot** (frequent access, higher storage price, low retrieval cost), **cool/infrequent** (cheaper to store, small retrieval fee), **archive/cold** (cheapest storage, but **retrieval takes minutes to hours** and costs more, with minimum storage durations).

**Lifecycle rules** move objects automatically by age. Trade-off: lower storage cost versus **higher access latency, retrieval fees and early-deletion charges**. Get it wrong (archiving data you read often) and you can *increase* cost.`,
            `By **redundancy across independent failure domains**: objects are stored with **replication or erasure coding** (data split into fragments plus parity, any subset can rebuild the object), spread across many disks, servers, racks and **multiple availability zones**.

The system continually **verifies checksums, detects bit rot and repairs** lost fragments in the background. This yields "11 nines" (99.999999999%) annual durability. Cross-region replication adds protection against region loss. Note durability (not losing data) is different from availability.`,
        ],
        advanced: [
            `Use **multipart upload** coordinated by the client with presigned URLs:

1. Client asks the API to **initiate** an upload; the server creates a multipart upload id and returns presigned URLs per part (e.g. 8-64 MB parts).
2. Client uploads parts **in parallel**, retrying individual failed parts; each returns an **ETag/checksum**.
3. Client persists the list of completed parts (locally) so it can **resume**.
4. Client calls **complete** with the part list; storage assembles the object atomically.
5. A lifecycle rule **aborts stale incomplete uploads** to avoid paying for orphan parts.

Add content hashing for integrity, and have the server track upload state so you can show progress and clean up.`,
            `| | Object storage | Block storage |
|---|---|---|
| Access | HTTP API, whole objects | Low-level blocks, in-place random reads/writes |
| Latency | Tens of ms | Sub-ms to ms |
| Update model | Immutable, replace entire object | Update any block |
| Scale / cost | Practically unlimited, cheap | Limited per volume, pricier |

Databases need **low-latency random writes, fsync semantics and in-place updates**, so they run on **block storage**. Object storage is great for **backups, snapshots, WAL archives, data lakes and cold data** (many modern engines store immutable files such as SSTables or Parquet there, using local caches).`,
            `Make the pipeline **event-driven and out-of-band**:

1. Client uploads straight to a **quarantine/ingest bucket** using a presigned URL.
2. The **object-created event** triggers a function/worker (Lambda, queue consumer) that streams the object through a **scanner** (ClamAV or a commercial engine).
3. If clean, **move/copy it to the "clean" bucket** (or tag it); if infected, delete or quarantine it and notify.
4. Application serves content **only from the clean bucket**; the object's state is tracked in the DB (§PENDING_SCAN → CLEAN/INFECTED§).
5. Enforce size/type limits and run with least-privilege roles.

Your application servers never proxy the bytes.`,
        ],
        followUps: [
            `Persist the **upload session state** server-side and client-side:

- Use multipart/resumable upload protocols (S3 multipart, **tus**, GCS resumable sessions), where the upload has an id that remains valid for days.
- The client **stores the upload id and the completed parts** (local DB/file). On restart it asks "which parts exist?" (§ListParts§ or the session offset) and continues from there.
- Verify with **per-part checksums**, set a reasonable **expiry** on sessions, and clean up abandoned ones with lifecycle rules.`,
            `Turn on **bucket versioning**: every overwrite or delete creates a **new version** (or a delete marker) instead of destroying the old one. The user (or an API) can list versions and **restore** a previous one by copying it as the latest.

Add **lifecycle rules** to expire old versions after N days or keep N versions (to control cost), and optionally **object lock / MFA delete** for compliance. In the app, expose a "version history" feature mapped to the storage version ids, and note that storage costs multiply with versions.`,
        ],
    }),

    "search-systems": a({
        beginner: [
            `An **inverted index** maps each **term → the list of documents (and positions) containing it**, the reverse of a document → words mapping, like a book's index.

For a query, the engine looks up each term and **intersects or unions the posting lists**, instead of scanning every document. Lookup is nearly independent of corpus size, and the structure also stores term frequencies and positions for **ranking and phrase queries**.`,
            `An **analyzer** processes text into the **terms** stored in the index, applied identically at index and query time. Pipeline: **character filters** (strip HTML), **tokenizer** (split into words), and **token filters**: lowercasing, **stop-word** removal, **stemming/lemmatisation** ("running" → "run"), synonyms, ASCII folding.

It makes search tolerant and relevant ("Running" matches "run"). A mismatch between index-time and query-time analysis is a classic cause of "why doesn't my search find this?".`,
            `A B-tree index sorts values by their **beginning**, so it can find "words starting with X". A pattern with a **leading wildcard** (§'%word%'§) can match anywhere, so the index order is useless and the DB must **scan every row** and test each string.

Search engines solve this by tokenising text into an **inverted index** (and n-grams or suffix structures for substring search). In PostgreSQL you'd use full-text search or trigram (§pg_trgm§) indexes.`,
        ],
        intermediate: [
            `- **Term frequency (TF):** how often a term appears **in a document**. More occurrences suggest more relevance (usually with diminishing returns).
- **Inverse document frequency (IDF):** how **rare** the term is across **all documents**. Common words ("the") get low weight; rare words ("kubernetes") get high weight.

**TF-IDF** (and BM25, the modern default) multiplies them, so a document ranks high when it contains many of a rare query term. BM25 also **normalises by document length** and saturates TF.`,
            `- **Shards** split an index into pieces distributed across nodes, so the data and query load **scale horizontally**, and a query runs in **parallel across shards** and merges results.
- **Replicas** are copies of shards that provide **high availability** (failover if a node dies) and **extra read throughput**.

The number of primary shards is fixed at index creation (changing needs a reindex/split), so size it carefully; replica count can be changed live.`,
            `- **Dual-write:** the application writes to the DB **and** to the search index. Simple, but not atomic: if one write fails the two diverge, and ordering races cause stale data.
- **CDC (change data capture):** read the DB's **transaction log** (Debezium → Kafka) and apply changes to the index asynchronously. The DB remains the **single source of truth**, ordering is preserved, retries are natural, and the index can be rebuilt by replaying.

Prefer **CDC (or an outbox)** for reliability; accept a small replication lag.`,
        ],
        advanced: [
            `1. **Detect** lag: monitor consumer lag / "seconds behind" of the indexing pipeline and alert.
2. **Scale the indexers:** add consumers/partitions, use **bulk indexing** and a larger refresh interval during the spike.
3. **Throttle or prioritise:** index high-value updates first, **coalesce** multiple updates per document (only the latest matters).
4. **Protect the cluster:** back-pressure, queue buffering (Kafka absorbs the spike).
5. **Degrade gracefully:** show slightly stale results; for must-be-fresh items fall back to the DB.
6. After the spike, verify and **reconcile** (compare counts/versions).

Use external **version numbers** on writes so out-of-order updates can't overwrite newer data.`,
            `Use **versioned indices with an alias**:

1. Create **§products_v2§** with the new mapping/analyzers.
2. **Backfill** it from the source of truth (or with the reindex API), while **also applying live updates** (dual-index writes or CDC feeding both) to catch changes made during the copy.
3. **Validate** (document counts, sample queries, relevance tests).
4. **Atomically swap the alias** (§products§ → v2) so clients switch instantly.
5. Keep v1 briefly for rollback, then delete.

Clients always query the alias, never the concrete index name.`,
            `Avoid giving the search service direct access to each service's database. Instead:

- Each microservice publishes **domain events** (outbox → Kafka) describing changes to its entities.
- A **search-indexing service** consumes the topics, **joins/denormalises** data into search documents (it may keep a small local store or fetch missing parts), and **bulk-indexes** into Elasticsearch, keyed by document id with **external versioning**.
- Handle **ordering per key** (partition by entity id), **idempotency**, retries and a **DLQ**.
- Provide a **full reindex/backfill path** (snapshot + replay) and reconciliation jobs.
- Monitor lag and index freshness per source.`,
        ],
        followUps: [
            `Detect with **lag/heartbeat monitoring**: alert when the pipeline's consumer lag or "last processed timestamp" stops advancing, plus periodic **count/checksum comparisons** between DB and index.

Recover: because CDC reads from the **log (retained by the DB/Kafka)**, once the pipeline restarts it resumes from its **last committed offset** and replays the missed changes. If the log was truncated or you can't trust state, run a **backfill/reindex** from the DB (using a "modified since T" query or a full scan). Make index writes **idempotent and versioned** so replaying is safe.`,
            `Search indexes are **eventually consistent** by nature (near-real-time refresh), so strict "read your own write" needs compromises:

- **Read-your-writes for the writer:** after a write, serve that user's results from the **DB** or merge in their just-written items, or wait for the index refresh (§refresh=wait_for§) for that request.
- Make critical lookups (by id) go to the **DB**, using search only for discovery.
- Or use a database with **built-in full-text search** (PostgreSQL FTS) so queries hit the same transactional store, accepting limited search features/scale.

Be explicit about the latency/complexity cost of strong consistency.`,
        ],
    }),

    "transactions-acid-vs-base": a({
        beginner: [
            `- **Atomicity:** all steps of a transaction happen, or none do (all-or-nothing).
- **Consistency:** a transaction moves the database from one **valid state to another**, respecting constraints and rules.
- **Isolation:** concurrent transactions don't see each other's half-finished work, as if they ran one at a time (to a configurable degree).
- **Durability:** once committed, the data **survives crashes** (written to a log/disk).

Example: transferring money debits one account and credits another inside a single transaction.`,
            `A **dirty read** is reading data written by another transaction that **has not committed yet**. If that transaction rolls back, you used data that never existed.

It's prevented by **READ COMMITTED** and any stricter level (Repeatable Read, Serializable). Only READ UNCOMMITTED allows it.`,
            `**Eventual consistency** guarantees that **if no new updates are made, all replicas will eventually converge to the same value**. It does **not** guarantee **when** (no time bound), that reads immediately reflect the latest write, or the **order** in which different replicas see updates in the meantime. A client may read stale data or see changes out of order temporarily. It trades immediate agreement for availability and speed.`,
        ],
        intermediate: [
            `- **Non-repeatable read:** within one transaction, reading the **same row twice returns different values** because another transaction updated and committed it in between.
- **Phantom read:** re-running the **same range query returns different sets of rows** because another transaction inserted or deleted matching rows.

**READ COMMITTED** allows both. **REPEATABLE READ** prevents non-repeatable reads (and in many MVCC databases, phantoms too, though the SQL standard allows them). **SERIALIZABLE** prevents all of them.`,
            `Serializable must make concurrent transactions behave as if they ran **one after another**, so the DB uses extra **locking (range/predicate locks)** or conflict detection (**SSI**) and **aborts transactions that conflict**, which then must retry. Readers may block writers, hot rows become contention points, and abort/retry work is wasted.

Read Committed only protects each statement from dirty reads, with fewer locks and almost no aborts, so **throughput and latency** are better. You choose Serializable only for invariants (e.g. "at least one doctor on call") that weaker levels can't protect.`,
            `At large scale, **coordinating strictly** (distributed transactions, 2PC, synchronous replication) adds **latency, reduces availability** (any participant failure blocks) and limits throughput. BASE (**B**asically **A**vailable, **S**oft state, **E**ventually consistent) systems accept temporary inconsistency to remain **always responsive, partition tolerant and horizontally scalable**.

Fit: feeds, likes, carts, telemetry, caches, where being briefly stale is harmless. They compensate with idempotency, conflict resolution and sagas.`,
        ],
        advanced: [
            `With **MVCC**, each write creates a **new version** of a row (stamped with a transaction id). A reader works against a **snapshot** taken at the start of its transaction (for Repeatable Read), seeing only versions committed before that snapshot and ignoring newer ones.

So readers read the **old versions** while writers create new ones: **neither blocks the other**. Old versions are cleaned up later (vacuum/purge). The snapshot is what makes repeated reads return the same data. Writers still conflict with other writers on the same row.`,
            `If a partition splits the replicas, enforcing ACID-style **strong consistency** requires a **majority/quorum** to agree on each commit. The minority side can't reach a majority, so to stay consistent it must **refuse writes (and maybe reads)**, which means it is **unavailable**.

If instead it keeps accepting writes on both sides to stay **available**, the replicas **diverge** and you lose strict consistency. Concretely: a booking system either says "try again later" on the isolated side (CP) or lets both sides sell the last seat and reconciles later (AP).`,
            `Pick a strategy per data type:

- **Last-write-wins (LWW)** with timestamps: simple but can silently **lose updates** and relies on clocks (use hybrid logical clocks).
- **Version vectors / vector clocks** to detect true conflicts (concurrent updates), then **merge** (union carts) or surface both versions to the application/user.
- **CRDTs** (counters, sets, registers) that **merge automatically** without conflicts by design.
- **Business-level resolution** (e.g. compensating transactions, "first confirmed booking wins").

Choose based on how costly a lost update is, and document the rule so behaviour is predictable.`,
        ],
        followUps: [
            `A real partition risk between regions forces a choice for each operation:

- **Inventory decrement (must not oversell):** keep one **home/authoritative region per product** (or use a globally consistent store like Spanner at the cost of cross-region latency); the isolated region **rejects or queues** checkout.
- Or **split the stock** into per-region allocations so each region can sell its share independently without coordination, and rebalance later.
- Everything else (browsing, cart) stays AP with eventual consistency.

Reconcile after the partition heals, and design the UX for "temporarily unavailable" or "reserved" states.`,
            `Explain by **cost of being wrong**:

> "If a like count shows 1,203 instead of 1,205 for a few seconds, nobody is harmed and it corrects itself, so we choose speed and availability. If an account balance is wrong even briefly, someone might overspend, double-pay or make a decision on false information, which has legal and financial consequences, so we choose correctness and accept occasional 'try again' delays."

Frame it as **where we spend our reliability budget**: money gets strict guarantees; engagement metrics get speed.`,
        ],
    }),
};
