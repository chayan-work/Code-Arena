import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "databases-sql-vs-nosql",
        module: "hld-data-storage",
        order: 201,
        title: "Databases: SQL vs NoSQL",
        track: "HLD",
        prerequisites: ["requirements-and-scope", "functional-vs-nonfunctional"],
        relatedTopics: ["consistency-cap-theorem", "replication-and-sharding", "transactions-acid-vs-base", "caching-strategies"],
        estimatedMinutes: 35,
        theory: {
            definition: `A **relational (SQL) database** stores data as rows in tables with a fixed schema, related to each other through **foreign keys**, and queried with SQL.

A **NoSQL database** is really an umbrella term for several different data models — **document**, **key-value**, **column-family**, and **graph** — that relax the rigid schema and relational joins of SQL in exchange for flexibility, horizontal scalability, or a data shape that fits the access pattern more naturally.`,
            whyItExists: `The relational model was designed in the 1970s for a world of single-machine databases, structured business data, and a priority on correctness (accounting ledgers, inventory) over raw write throughput. **Normalization** — splitting data into multiple related tables so each fact is stored exactly once — keeps that data consistent and avoids update anomalies.

The cost is that reading a full object (a user with their orders and addresses) requires joining several tables together, and joins get expensive as tables grow and get spread across machines.

NoSQL databases emerged in the 2000s (Amazon's Dynamo paper, Google's Bigtable paper) because internet-scale companies had workloads relational databases struggled with: massive write volume, data too large for one machine, and access patterns that only ever fetch one aggregate at a time (a user profile, a shopping cart) rather than running ad-hoc joins.

NoSQL databases trade some of SQL's consistency and query flexibility for horizontal scalability and a schema shaped like the application's actual access pattern.`,
            coreConcepts: [
                "**Normalization**: organizing relational tables so each piece of data is stored once (e.g. a customer's address lives only in a `customers` table, not copied into every `orders` row), preventing update anomalies at the cost of needing joins to reassemble a full picture.",
                "**Denormalization**: the opposite — duplicating data (e.g. embedding the customer's name directly inside an order document) to avoid a join at read time. Common in NoSQL and in read-optimized SQL tables.",
                "**Index**: an auxiliary sorted data structure (typically a `B-tree`) that maps a column's values to the row locations containing them, so the database can find matching rows without scanning the whole table.",
                "**The four major NoSQL families**: **document** (JSON-like nested objects), **key-value** (opaque blob behind a key), **column-family** (wide rows grouped by column families, optimized for huge sparse datasets), and **graph** (nodes and edges optimized for traversing relationships).",
                "**Schema-on-write vs schema-on-read**: SQL enforces a schema before data is written; document NoSQL databases let you write flexible, evolving shapes and only interpret structure when you read.",
                "**CAP theorem trade-off**: in the presence of a network partition, a distributed database must choose availability or consistency — most NoSQL databases default to availability (`AP`), most SQL databases default to consistency (`CP`), which is why NoSQL is the natural fit for globally distributed, always-write workloads."
            ],
            howItWorks: `A relational database stores rows on disk pages, and a **query planner** decides how to execute a query: either scanning a table sequentially, or — if a matching index exists — jumping straight to the relevant rows via the index and then fetching just those rows from the table (an index lookup, sometimes followed by a "bookmark lookup" into the heap for columns not in the index). A **B-tree** index keeps keys sorted in a balanced tree so both point lookups and range scans run in \`O(log n)\`.

NoSQL databases instead pick a data model that matches how the app already thinks about the data:

| Data model | Example systems | How it works |
|---|---|---|
| **Document** | MongoDB | Stores a whole nested JSON document under one \`_id\`, so "get user 42" is a single lookup with no join. |
| **Key-value** | DynamoDB, Redis | Maps a key straight to an opaque value with \`O(1)\` access and no query language beyond get/put. |
| **Column-family** | Cassandra, HBase | Groups related columns together on disk per row key, so one row can hold millions of sparse columns without wasting space on \`NULL\`s. Optimized for very high write throughput via append-only, log-structured storage (an **LSM-tree**). |
| **Graph** | Neo4j | Stores nodes and edges directly, so traversing "friends of friends" three hops deep is a pointer-chase instead of three expensive self-joins. |`,
            internalMechanics: `Adding an index speeds up reads because the database no longer has to scan every row to find matches. But every \`INSERT\`/\`UPDATE\`/\`DELETE\` on an indexed column must also update that index's B-tree, so each additional index adds write overhead and consumes extra disk space — this is why you index columns you filter, sort, or join on frequently, not every column.

**Cassandra** and other LSM-tree-based stores write updates to an in-memory **memtable** plus an append-only commit log first (sequential disk writes are cheap), then periodically flush sorted immutable files (**SSTables**) to disk and merge them in the background (**compaction**). This makes writes extremely fast, at the cost of reads sometimes needing to check multiple SSTables.

A document database achieves fast single-document reads/writes by storing the whole document contiguously on disk (or in one shard), so there's no join-time cost. The trade-off is that it becomes awkward to enforce relationships across documents or run ad-hoc analytical queries across many of them.`,
            analogy: "A SQL database is like a well-organized filing cabinet with strict labeled folders (tables) and cross-reference cards (foreign keys) telling you which folder to check next — powerful for asking novel questions, but every cross-reference takes an extra trip. A document NoSQL database is like keeping one manila folder per customer with everything about them already stapled together inside — fetching a customer is one trip, but if you need to ask 'which customers live in Texas' across every folder, you have to open every single one because there's no cross-reference structure helping you filter first without a dedicated index."
        },
        mentalModel: "Don't ask 'is SQL or NoSQL better' — ask 'what is the shape of my most frequent query, and does my workload need multi-record transactional correctness or does it need to scale writes horizontally across many machines.' The data model should mirror the access pattern, not the other way around.",
        examples: {
            realWorld: [
                "A banking ledger uses a SQL database (PostgreSQL/MySQL) because transferring money between two accounts must be atomic and consistent — losing or double-counting a cent is unacceptable, and the data model (accounts, transactions) is naturally relational.",
                "A product catalog on an e-commerce site uses a document store (MongoDB) because each product has a different, evolving set of attributes (a shirt has size/color, a laptop has RAM/CPU) that doesn't fit a fixed relational schema well.",
                "A session store or leaderboard uses a key-value store (Redis/DynamoDB) because the access pattern is always 'get value for this exact key' at extremely high throughput and low latency, with no need for joins or ad-hoc queries.",
                "A social network's 'people you may know' feature uses a graph database (Neo4j) because the query is inherently about traversing relationships several hops deep, which relational joins handle poorly at that depth.",
                "A time-series metrics platform (monitoring dashboards) uses a column-family store (Cassandra/HBase) because it ingests extremely high write volume of sparse, wide rows (one row per metric-id, columns for each timestamp) that would bloat a relational schema."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[What is the workload?] --> B{Need multi-record ACID transactions and complex joins?}\n    B -- Yes --> C[SQL: PostgreSQL / MySQL]\n    B -- No --> D{What is the access pattern?}\n    D -- Nested object fetched whole, flexible schema --> E[Document store: MongoDB]\n    D -- Simple key to value, extreme low latency --> F[Key-value store: Redis / DynamoDB]\n    D -- Huge sparse rows, very high write throughput --> G[Column-family: Cassandra / HBase]\n    D -- Deep relationship traversal --> H[Graph store: Neo4j]",
            caption: "A decision path from workload characteristics to a specific database family."
        },
        application: {
            whenToUse: [
                "SQL: when transactions must be atomic and consistent across multiple tables (payments, inventory, bookings), or when the query patterns are not known in advance and you need ad-hoc joins/aggregations.",
                "Document NoSQL: when each record is naturally a self-contained nested object with a schema that varies or evolves per record, and you almost always read/write one whole document at a time.",
                "Key-value NoSQL: when access is always a simple lookup by exact key at very high throughput and low latency (sessions, caches, feature flags).",
                "Column-family NoSQL: when you have very high write volume and huge, sparse row structures (time-series, event logging, IoT telemetry).",
                "Graph NoSQL: when the core queries are about traversing relationships several hops deep (social graphs, fraud-ring detection, recommendation paths)."
            ],
            whenNotToUse: [
                "Don't use SQL when write throughput must scale horizontally far beyond what a single primary (plus read replicas) can absorb, or when the data's shape genuinely varies per record.",
                "Don't use a document/key-value store when the business logic depends on strong multi-record transactional guarantees across different entities (e.g. double-entry accounting) — you'd be fighting the data model.",
                "Don't reach for a graph database just because 'relationships exist' — most relational data with shallow (1-2 hop) relationships is served perfectly well by SQL foreign keys and joins."
            ],
            comparisons: [
                { vs: "Document store vs SQL", note: "Document stores avoid joins by embedding related data, trading some duplication and weaker cross-document consistency for faster single-entity reads/writes and schema flexibility." },
                { vs: "Key-value vs column-family", note: "Both are optimized for write speed and simple access, but key-value has no internal structure to the value (opaque blob), while column-family stores structured, sparse columns you can selectively read within one row." },
                { vs: "SQL vs graph", note: "SQL can model relationships via foreign keys and can join a fixed number of hops, but the cost of a join grows with each additional hop; a graph database's traversal cost stays close to constant per hop because relationships are stored as direct pointers." }
            ],
            advantages: [
                "SQL: strong consistency guarantees, mature tooling, powerful ad-hoc querying via joins and aggregations, well-understood normalization theory prevents data anomalies.",
                "NoSQL (general): horizontal scalability by design, schema flexibility that matches fast-changing product requirements, and each family is purpose-built for a specific access pattern's performance profile."
            ],
            disadvantages: [
                "SQL: harder to scale writes horizontally (sharding a relational schema while preserving joins/transactions is genuinely hard); a rigid schema requires migrations for changes.",
                "NoSQL (general): weaker or no multi-record transactional guarantees in many systems, easier to end up with inconsistent duplicated data, and query flexibility is sacrificed for the one access pattern the database was designed for."
            ],
            tradeoffs: [
                "Consistency vs availability: SQL databases typically favor strict consistency (CP under CAP); many NoSQL databases favor availability under partition (AP), directly reflecting the ACID vs BASE trade-off.",
                "Query flexibility vs write throughput: SQL's joins/indexes give flexible querying at the cost of write overhead; NoSQL databases restrict query flexibility to gain massive write throughput.",
                "Read amplification vs write amplification: adding indexes in either model speeds reads but slows writes — the same underlying trade-off appears in both SQL indexes and NoSQL secondary indexes."
            ],
            commonMistakes: [
                "Choosing NoSQL purely because 'it scales better' without checking whether the workload actually needs horizontal write scale or just wants to avoid schema design work.",
                "Modeling a document database exactly like a relational schema (many small normalized collections requiring app-level joins), which loses NoSQL's main benefit and adds consistency risk.",
                "Adding an index to every column 'just in case,' which silently slows down every write without meaningfully speeding up reads that never use those columns.",
                "Assuming NoSQL means 'no schema at all' — most document databases benefit from an agreed-upon schema at the application layer even though the database itself won't enforce it."
            ]
        },
        practice: {
            think: "Before picking a database, write down: (1) what does one typical read query look like, (2) what does one typical write look like, (3) does correctness require multiple records to change together atomically, and (4) what write throughput and data volume do you expect at peak. The answers usually point at one family clearly.",
            attempt: "You're designing storage for a ride-sharing app's 'driver location updates.' Drivers send their GPS coordinates every 3 seconds; the read path needs 'find drivers within 2km of this rider' at any moment. Decide: SQL or a specific NoSQL family, and justify it against the write volume and query shape.",
            hint: "The write pattern (extremely frequent, simple key-value-shaped writes: driverId -> {lat, lng, timestamp}) and the fact that you don't need multi-record transactions here should point you away from a general-purpose relational database toward something optimized for high-throughput simple writes with geospatial lookups.",
            solution: "Use a key-value or in-memory store with geospatial indexing support (e.g. Redis with its GEO commands, or a purpose-built geo-index) rather than a relational database. The write path is a pure key-value upsert (driverId -> location) happening extremely frequently, which would generate excessive write load and index churn on a relational table; there's no need for joins or multi-row transactions. The 'find drivers within 2km' query is served by Redis's built-in geospatial index (a variant of a sorted set keyed by geohash), giving near-constant-time proximity queries without touching a full SQL query planner. A durable trip/payment history, by contrast, would still live in a SQL database, since that data does need transactional correctness.",
            explanation: "This exercise forces you to separate two different data needs inside one product: 'hot, ephemeral, high-frequency' data (location) is a textbook key-value workload, while 'durable, relational, needs correctness' data (trips, payments) is a textbook SQL workload. Real systems routinely use several database families side by side, each for the sub-problem it fits."
        },
        interviewQuestions: {
            beginner: ["What does it mean for a relational schema to be normalized, and what problem does normalization solve?", "Why does adding a database index speed up reads but slow down writes?", "Name the four major NoSQL data models and one thing each is good at."],
            intermediate: ["When would you choose a document database over a normalized relational schema?", "How does a column-family database like Cassandra achieve very high write throughput?", "How does the CAP theorem explain why many NoSQL databases relax consistency?"],
            advanced: ["How would you migrate a heavily-joined relational schema to a document model without losing referential integrity?", "Why does a graph database traverse multi-hop relationships faster than repeated SQL joins?", "Design the storage layer for a system that needs both strong transactional guarantees on payments and massive write throughput on activity logs — what would you use for each, and why?"],
            followUps: ["What happens to your design if a 'simple' key-value workload suddenly needs an ad-hoc analytical query across all records?", "How would your database choice change if the team had no operational experience running a distributed NoSQL cluster?"]
        },
        videos: [{ title: "Which Is Better? SQL vs NoSQL", creator: "Web Dev Simplified", url: "https://www.youtube.com/watch?v=t0GlGbtMTio" }],
        revisionCheatSheet: [
            "SQL: fixed schema, rows/tables, joins, strong consistency, ACID transactions — good for correctness-critical, relationally-shaped data.",
            "Document (MongoDB): nested JSON per record, flexible schema, fast whole-object read/write, weaker cross-document consistency.",
            "Key-value (Redis/DynamoDB): opaque value behind a key, O(1) access, no query language — sessions, caches, leaderboards.",
            "Column-family (Cassandra/HBase): sparse wide rows, LSM-tree writes, huge write throughput — time-series, logging, telemetry.",
            "Graph (Neo4j): nodes + edges, fast multi-hop traversal — social graphs, recommendations, fraud detection.",
            "Index speeds reads (skip full scan) but slows writes (every write updates the index too).",
            "CAP theorem: SQL tends toward CP (consistency), most NoSQL tends toward AP (availability) under partition."
        ],
        assessment: {
            questions: [
                { q: "Why does adding a database index make writes slower?", options: ["Indexes are stored on a slower disk tier", "Every INSERT/UPDATE/DELETE must also update the index's structure, not just the table", "Indexes lock the whole table on every write", "Indexes only affect SELECT statements, not writes"], correctIndex: 1, explanation: "An index is an extra data structure (typically a B-tree) that must stay in sync with the table, so every write pays the cost of updating both the table and each index on it." },
                { q: "A team needs to store product listings where different product categories have wildly different attributes (a shirt has size/color, a laptop has RAM/GPU). Which data model fits best and why?", options: ["SQL with one wide table containing every possible attribute column", "Document store, since each product can carry only the attributes it needs without a fixed column set", "Key-value store, since products are simple lookups", "Graph database, since products relate to categories"], correctIndex: 1, explanation: "A document database lets each record hold its own nested, variable shape without requiring a rigid predefined column set for every possible attribute across every category." },
                { q: "Why do many NoSQL databases favor availability over strict consistency during a network partition, per the CAP theorem?", options: ["NoSQL databases cannot technically support consistency at all", "They were designed for internet-scale workloads where staying available (even with slightly stale reads) matters more than refusing requests to guarantee perfect consistency", "CAP theorem only applies to SQL databases", "Availability and consistency are unrelated to network partitions"], correctIndex: 1, explanation: "CAP forces a choice under partition; many NoSQL systems (Dynamo-style) choose availability (AP) because their target workloads tolerate brief staleness far better than they tolerate downtime." },
                { q: "Why is a graph database faster than a relational database at traversing 'friends of friends of friends' (3 hops deep)?", options: ["Graph databases don't store data on disk", "Relationships are stored as direct pointers/edges that are followed directly, instead of each hop requiring a new join operation whose cost grows with table size", "Graph databases don't support any indexing", "SQL cannot represent relationships at all"], correctIndex: 1, explanation: "A graph database follows an edge as a direct pointer traversal per hop, while a relational database must perform a new join (and its associated lookup cost) for each additional hop." }
            ]
        }
    }),
    buildTopic({
        id: "object-storage",
        module: "hld-data-storage",
        order: 203,
        title: "Object Storage",
        track: "HLD",
        prerequisites: ["databases-sql-vs-nosql"],
        relatedTopics: ["scalability-and-performance", "case-study-file-storage", "api-design", "security-fundamentals"],
        estimatedMinutes: 30,
        theory: {
            definition: `**Object storage** is a storage architecture that keeps data as whole, immutable **objects** — a blob of bytes plus metadata — addressed by a unique key inside a flat namespace called a **bucket**, accessed over HTTP (typically a REST API).

This is different from files inside a hierarchical directory tree on a mounted disk, which is how traditional file systems and block storage work.`,
            whyItExists: `Traditional file systems and block storage were designed for a single machine (or a small cluster) mounting a disk and navigating directories — great for random-access reads/writes to parts of a file. But this model breaks down once you need to durably store an unbounded number of arbitrarily large files (video, backups, logs) across thousands of machines and multiple datacenters while surviving hardware failure.

**Object storage** exists to solve a different problem: store an arbitrary blob under an arbitrary key, durably, at effectively unlimited scale, accessible over the network from anywhere. It sacrifices fine-grained in-place edits and directory semantics in exchange for massive horizontal scalability, very high durability (often 99.999999999% — "11 nines"), and low cost per gigabyte.`,
            coreConcepts: [
                "**Bucket**: a top-level namespace/container (like a top-level folder) that holds objects and typically has its own access policy and region.",
                "**Key**: the unique string identifier for an object inside a bucket (e.g. `users/42/avatar.png`). Despite looking like a path, there is no real directory structure, just one flat key-to-object mapping — the `/` is cosmetic.",
                "**Object**: the value itself — the raw bytes of the file plus attached metadata (content-type, custom tags, checksums).",
                "**Immutability**: you cannot modify part of an object in place; changing a file means uploading a brand-new object (usually under the same key, replacing it, or as a new version if versioning is enabled).",
                "**Signed URL** (pre-signed URL): a time-limited, cryptographically signed URL that grants a client temporary direct permission to `GET` or `PUT` a specific object without needing its own credentials.",
                "**Lifecycle policy / storage tiering**: rules that automatically move objects between cost/performance tiers (hot, cool/infrequent-access, archive/cold) or delete them, based on age or access pattern."
            ],
            howItWorks: `A client (or your app server) makes an HTTP request — \`PUT\` to upload, \`GET\` to download — naming a bucket and key. The object storage service routes that request to whichever nodes hold (or should hold) that object, using the key to shard across the cluster (often via **consistent hashing** or a metadata index mapping keys to physical shard locations).

Internally, uploading an object writes it to multiple physical replicas (or erasure-coded fragments) across different disks, racks, and availability zones before acknowledging success — this is how the system achieves extreme durability. Losing any single disk, or even a whole datacenter, still leaves enough copies/fragments to reconstruct the object.

Because objects are immutable, there's no need for a locking or partial-write protocol: a \`PUT\` either fully succeeds (the new object is now the whole object) or fails, so there's never a scenario where a client reads a half-written object.`,
            internalMechanics: `A flat key space means there's no true directory tree to traverse. Listing "files under a folder" is actually a prefix query over sorted keys (e.g. list all keys starting with \`users/42/\`) — this is why object storage "folders" in a console are a UI illusion built entirely from key prefixes.

Because whole-object replacement is the only write operation, systems can use content-addressable storage tricks (hashing the object's bytes) for deduplication and integrity checks. They can also safely cache objects aggressively, since a given key's content, once written, never changes underneath a reader (until explicitly overwritten or a new version is written).

A **signed URL** works by embedding a signature (\`HMAC\` over the bucket, key, expiry timestamp, and allowed HTTP verb) that the storage service itself can verify without a database lookup. That's why generating one is cheap and doesn't require routing the actual file bytes through your application server at all — the client uploads/downloads directly to/from the storage service.`,
            analogy: "A file system is like a library with nested shelves, sections, and sub-sections you walk through to find a book (the path matters). Object storage is like a single enormous warehouse with every box given one flat barcode (the key) and a robot that fetches any box instantly given its barcode — there's no concept of 'shelf 3, section B' as a real structural path, only a label that happens to contain slashes. And you never edit a box's contents in place — you replace the whole box with a new one."
        },
        mentalModel: "Treat an object store as a giant, durable, infinitely-scaling hash map from key to immutable blob, not as a disk drive. If your workload needs to modify part of a file frequently or needs a real directory structure and permissions model, you want a file system, not object storage.",
        examples: {
            realWorld: [
                "Amazon S3 stores user-uploaded media (profile pictures, video uploads) for countless applications — each upload is one PUT under a unique key, and a CDN in front of S3 serves the GETs.",
                "Netflix stores its master video files and encoded renditions in object storage, since video files are written once (encoded) and read many times, and never edited in place.",
                "Database and application backups (e.g. nightly PostgreSQL dumps) are written to object storage because backups are naturally write-once, need to survive independently of the primary infrastructure, and benefit from lifecycle policies moving old backups to cold/archive tiers automatically.",
                "A photo-sharing app generates a signed URL so the mobile client uploads the photo bytes directly to S3/GCS, instead of streaming megabytes of image data through the application's own API servers just to forward them along."
            ],
            code: null
        },
        diagram: {
            kind: "sequenceDiagram",
            mermaid: "sequenceDiagram\n    participant Client\n    participant AppServer\n    participant ObjectStore\n    Client->>AppServer: Request to upload a photo\n    AppServer->>ObjectStore: Generate pre-signed PUT URL for key\n    ObjectStore-->>AppServer: Signed URL (expires in 5 min)\n    AppServer-->>Client: Return signed URL\n    Client->>ObjectStore: PUT photo bytes directly to signed URL\n    ObjectStore-->>Client: 200 OK\n    Client->>AppServer: Notify upload complete (store metadata)",
            caption: "A signed URL lets the client upload directly to object storage, keeping large file bytes off the application server entirely."
        },
        application: {
            whenToUse: [
                "Storing large binary blobs that are written once (or rarely) and read many times: images, videos, PDFs, static website assets.",
                "Backups, archives, and data lake storage where durability and low cost per GB matter more than low-latency random access.",
                "Any scenario where you want clients to upload/download directly without routing bytes through your own servers (signed URLs)."
            ],
            whenNotToUse: [
                "Data that needs frequent small in-place updates (a database's transaction log, a file being appended to constantly) — object storage's whole-object-replace model makes this expensive and slow.",
                "Data requiring POSIX file system semantics (locking, directory permissions, random-offset reads/writes) that an application or OS expects, like a database's own data files.",
                "Extremely low-latency access patterns (sub-millisecond) — object storage typically has higher per-request latency than local disk or block storage."
            ],
            comparisons: [
                { vs: "Block storage (EBS-style)", note: "Block storage exposes raw addressable blocks to an OS/application (like a virtual disk) and supports fine-grained random reads/writes — used for database volumes and boot disks; object storage exposes whole objects over HTTP and has no concept of an in-place byte-offset write." },
                { vs: "File storage (NFS/EFS-style)", note: "File storage gives you a real hierarchical directory tree with POSIX semantics mountable by multiple machines; object storage's 'directories' are just key prefixes with no locking or POSIX guarantees." }
            ],
            advantages: ["Virtually unlimited horizontal scalability for both object count and total bytes stored.", "Extremely high durability through automatic multi-replica or erasure-coded storage across failure domains.", "Simple HTTP API makes it trivial to let clients read/write directly via signed URLs, offloading bandwidth from app servers.", "Storage tiering can dramatically cut costs for data that's rarely accessed after creation."],
            disadvantages: ["No partial in-place updates — modifying part of a large object means re-uploading the whole thing.", "Higher latency per request than local block storage, unsuitable for latency-sensitive random access workloads.", "Eventually-consistent semantics in some systems/operations historically caused surprises (though major providers now offer strong read-after-write consistency for new objects)."],
            tradeoffs: [
                "Cost vs access latency: colder tiers (archive) are far cheaper per GB but can take minutes to hours to retrieve an object back.",
                "Simplicity vs flexibility: the flat key/immutable-object model is simple and scales beautifully, but pushes any need for partial updates or transactional multi-object changes into the application layer.",
                "Offloading bandwidth vs control: signed URLs save your servers bandwidth and CPU, but you give up the ability to inspect/transform bytes in flight unless you add a separate validation step (e.g. a completion webhook that scans the uploaded object)."
            ],
            commonMistakes: [
                "Trying to use object storage as if it were a mounted file system for a database or application requiring random-offset writes and locking.",
                "Building 'folders' logic in application code assuming true directory semantics, then being surprised that listing 'a folder' is really an expensive prefix scan at very large key counts without pagination.",
                "Forgetting that objects are immutable and building update logic that tries to patch part of an object instead of replacing it wholesale (or versioning it).",
                "Not setting a lifecycle policy, leaving old/rarely-accessed data in the expensive hot tier indefinitely."
            ]
        },
        practice: {
            think: "Before designing the upload path for any file-heavy feature, ask: does the file need to be read/written in small pieces at low latency (favor block/file storage), or is it written once and read many times as a whole blob (favor object storage)? And does the upload need to avoid burdening your application servers with the raw bytes?",
            attempt: "Design the upload flow for a video-sharing feature where users upload videos up to 2GB. Users on mobile networks need reliable uploads that can survive a dropped connection partway through, and your application servers should not have to proxy 2GB of video bytes themselves.",
            hint: "A single PUT of 2GB over a flaky mobile connection is fragile — look into whether object storage services support uploading an object in smaller parts that can be retried independently and then assembled, plus how signed URLs keep your app servers out of the byte-pushing business.",
            solution: "Use a signed multipart upload: the app server asks the object store to initiate a multipart upload for the target key and returns a set of signed URLs, one per chunk (e.g. 5-10MB each), directly to the client. The client uploads each chunk to its signed URL in parallel or sequentially; if one chunk's upload fails (dropped connection), only that chunk is retried, not the entire 2GB file. Once all chunks succeed, the client (or app server) calls a 'complete multipart upload' request, and the object store assembles the parts into one final immutable object under the key. Throughout this flow, the video bytes never pass through the application server — it only issues signed URLs and later stores metadata (video ID, key, duration) once the app is notified the upload completed.",
            explanation: "This is the standard real-world pattern (e.g. S3 multipart upload) precisely because it addresses both constraints at once: multipart upload turns a fragile all-or-nothing 2GB transfer into many small, independently-retryable transfers, and signed URLs per part mean your app servers spend zero bandwidth/CPU moving video bytes, only issuing lightweight signed requests."
        },
        interviewQuestions: {
            beginner: ["What is the difference between a bucket, a key, and an object in object storage?", "Why can't you edit part of an object in place the way you might edit part of a file?", "What is a signed URL and why is it useful?"],
            intermediate: ["Why does listing objects under a 'folder' in object storage actually work as a key-prefix query rather than a directory traversal?", "How does storage tiering (hot/cool/archive) reduce cost, and what's the trade-off?", "How does object storage achieve very high durability across disk and datacenter failures?"],
            advanced: ["How would you design a multipart upload flow for very large files over unreliable client connections?", "What are the trade-offs of using object storage vs block storage as the backing store for a database?", "How would you build a workflow to validate/scan uploaded objects for malware without routing every upload through your application servers?"],
            followUps: ["What happens to your design if a client needs to resume an interrupted multi-gigabyte upload after closing the app entirely?", "How would you handle versioning if a user needs to recover a file they accidentally overwrote?"]
        },
        videos: [{ title: "File vs Block vs Object Storage", creator: "SNIAVideo", url: "https://www.youtube.com/watch?v=XqSXgNC8M6M" }],
        revisionCheatSheet: [
            "Object storage = flat namespace: bucket + key -> immutable object + metadata, accessed over HTTP.",
            "No partial in-place updates — you replace the whole object (or create a new version).",
            "'Folders' are an illusion built from key prefixes; listing a folder is a prefix scan, not a directory traversal.",
            "Signed URL: time-limited, cryptographically signed permission letting a client PUT/GET directly, bypassing your app server for the bytes.",
            "Multipart upload: split large uploads into independently retryable chunks, assembled server-side once all parts succeed.",
            "Lifecycle policies auto-migrate objects hot -> cool -> archive (or delete) by age/access pattern to cut cost.",
            "Use cases: media, backups, static assets, data lakes — not for random-offset read/write workloads like database files."
        ],
        assessment: {
            questions: [
                { q: "Why is an object in object storage described as 'immutable'?", options: ["Objects can never be deleted", "Modifying an object means replacing the whole object (or writing a new version), not patching part of it in place", "Object storage doesn't support metadata", "Objects can only be read once"], correctIndex: 1, explanation: "Object storage has no partial-write operation; any change to a file's contents is implemented as uploading a whole new object under the key (optionally versioned), not an in-place byte-level edit." },
                { q: "What does a signed URL primarily let you avoid?", options: ["Paying for storage costs", "Routing the file's bytes through your own application server during upload/download", "Using HTTPS for the transfer", "Needing a bucket at all"], correctIndex: 1, explanation: "A signed URL grants a client temporary direct access to a specific object, so large file transfers go straight to/from the object store instead of being proxied through your app servers." },
                { q: "Why does listing objects under a key prefix like `users/42/` not behave like a real file system directory listing?", options: ["Because object storage doesn't support listing at all", "Because there is no actual directory structure — the store performs a scan/query over sorted keys that happen to start with that prefix", "Because prefixes are case-sensitive only in file systems", "Because object storage requires a separate database for listings"], correctIndex: 1, explanation: "Object storage uses a flat key namespace; the appearance of folders is purely cosmetic, built from key prefixes, and listing 'a folder' is really a prefix query over the flat key space." },
                { q: "A team is choosing storage for a database's own data files, which require frequent random-offset reads and writes with strict consistency. What should they avoid, and why?", options: ["SQL databases, because they never need storage", "Object storage, because its whole-object-replace model makes frequent small in-place updates slow and impractical", "Block storage, because it's too fast for databases", "Any storage with metadata support"], correctIndex: 1, explanation: "Object storage is optimized for whole-object write-once/read-many access; a database engine needs low-latency random-offset reads and writes, which is exactly what block storage (or a local file system on block storage) is designed for." }
            ]
        }
    }),
    buildTopic({
        id: "search-systems",
        module: "hld-data-storage",
        order: 204,
        title: "Search Systems (Elasticsearch)",
        track: "HLD",
        prerequisites: ["databases-sql-vs-nosql"],
        relatedTopics: ["replication-and-sharding", "messaging-event-driven", "scalability-and-performance", "consistency-cap-theorem"],
        estimatedMinutes: 35,
        theory: {
            definition: `A **search system** like Elasticsearch is a distributed engine purpose-built for fast full-text and fuzzy search over large volumes of documents. It's built around an **inverted index** — mapping each word to the documents containing it — rather than the row-and-B-tree-index structures relational databases use.`,
            whyItExists: `A relational database's **B-tree index** is excellent for exact-match or range queries on a column (\`WHERE user_id = 42\` or \`WHERE price BETWEEN 10 AND 50\`). But it is fundamentally the wrong structure for "find every document containing the word café or coffee, ranked by relevance, tolerating typos" — a \`LIKE '%coffee%'\` query can't use a B-tree at all and forces a full table scan, and SQL has no native concept of relevance ranking, stemming, or typo tolerance.

Search systems exist because full-text search is a genuinely different problem. Instead of "locate rows matching an exact key," it's "locate documents whose free-text content is conceptually relevant to a query" — and that needs its own specialized index structure, its own text-processing pipeline, and its own scoring model.`,
            coreConcepts: [
                "**Inverted index**: a mapping from each unique term to the list of documents (and positions within them) that contain it — the inverse of a normal document-to-terms mapping, hence 'inverted.'",
                "**Tokenization**: splitting raw text into individual searchable terms (tokens) — e.g. 'Fast Coffee Shop' becomes `['fast', 'coffee', 'shop']`.",
                "**Analyzer**: the full text-processing pipeline applied at both index time and query time — tokenization plus normalization steps like lowercasing, removing stop words ('the', 'a'), and stemming (reducing 'running'/'ran'/'runs' to 'run') so different forms of a word still match.",
                "**Relevance scoring** (`TF-IDF` / `BM25`): a formula that ranks matching documents by how relevant they likely are — term frequency (how often the term appears in this document) weighed against inverse document frequency (how rare/common the term is across all documents, so common words like 'the' contribute little to relevance).",
                "**Sharding and replicas**: an Elasticsearch index is split into shards distributed across nodes for horizontal scale, and each shard has replica copies on other nodes for both fault tolerance and serving more concurrent read traffic.",
                "**Sync challenge**: a search index is a derived, denormalized copy of data whose source of truth lives elsewhere (usually a relational or document database), so it must be kept up to date as that source changes."
            ],
            howItWorks: `When a document is indexed, the **analyzer** tokenizes and normalizes its text fields, and for each resulting term the engine appends an entry to that term's **postings list** (which documents/positions contain it).

A search query is itself run through the same analyzer, so "Coffee" at query time matches "coffee" in the index. The engine then:

1. Looks up each query term's postings list directly — an \`O(1)\`-ish hash lookup rather than a scan.
2. Intersects or unions the matching lists, depending on the query logic.
3. Scores each candidate document with a relevance formula like \`BM25\` (a refinement of TF-IDF that also accounts for document length, so a term appearing twice in a short document scores higher than the same count in a very long one).
4. Returns the top-ranked matches.

To scale beyond one machine, an index is split into multiple **shards** (each a self-contained mini inverted index). A query fans out to every relevant shard in parallel and merges the ranked results, and each shard has one or more **replicas** so a node failure doesn't lose data and read traffic can be spread across replicas.`,
            internalMechanics: `Because the postings list for a term already lists exactly which documents contain it, searching for a term never requires scanning documents that don't contain it at all. This is the core reason full-text search on an inverted index is fast where a relational \`LIKE\` scan is slow: the inverted index turns "search all documents for this word" into "look up this word's precomputed list."

Keeping a search index in sync with the source-of-truth database is a genuinely hard distributed-systems problem, with two common approaches:

| Approach | How it works | Trade-off |
|---|---|---|
| **Dual-write** | The application writes to both the database and the search index in the same request/transaction-ish flow. | Simple, but fragile — if the search-index write fails after the database write succeeds, the two silently drift out of sync. |
| **Change-data-capture (CDC)** | Taps the database's own write-ahead/binlog stream (e.g. via Debezium) and asynchronously replays every committed change into the search index. | Guarantees the index eventually reflects every committed write, without the application needing to remember to write twice — at the cost of the index lagging the database by a short, usually sub-second, delay. |`,
            analogy: "A relational database answering a full-text query is like searching for a phrase by reading every page of every book in a library cover to cover. An inverted index is like the index at the back of a book (or a library's card catalog): it already lists, for the word 'whale,' every page it appears on — you jump straight there instead of reading the whole book. Keeping that index in sync with new books arriving at the library is exactly the sync challenge: someone has to notice a new book arrived and go update the card catalog, either by remembering to do it every time (dual-write) or by having someone watch the library's official arrivals log and update the catalog from that (CDC)."
        },
        mentalModel: "A search system is not a general-purpose database — it's a specialized, denormalized read index optimized for one job: rank documents by textual relevance, fast. Treat it as a derived view of your real data, never as the source of truth, and design explicitly for how that derived view stays fresh.",
        examples: {
            realWorld: [
                "An e-commerce site uses Elasticsearch to power its product search bar, letting users search 'blu tooth headphons' (typos and all) and still find 'Bluetooth Headphones,' ranked by relevance and popularity.",
                "A log aggregation platform (the classic 'ELK stack' — Elasticsearch, Logstash, Kibana) indexes application logs so engineers can full-text search millions of log lines for an error message or request ID in milliseconds.",
                "A job board indexes job postings in Elasticsearch so searching 'senior backend engineer remote' returns relevant postings ranked by how well the text matches, not just exact keyword rows.",
                "GitHub's code search and many SaaS 'search everything' features use an inverted-index-based search service behind the scenes, kept in sync with the primary database via an event stream rather than searching the primary database directly."
            ],
            code: null
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    A[Primary database write committed] --> B[Change-data-capture reads DB write-ahead log]\n    B --> C[CDC connector publishes change event]\n    C --> D[Consumer updates Elasticsearch index]\n    E[User search query] --> F[Analyzer tokenizes query]\n    F --> G[Look up terms in inverted index]\n    G --> H[Score candidate documents with BM25]\n    H --> I[Return ranked results]",
            caption: "Keeping a search index fresh via CDC (top) versus the query-time lookup and ranking path (bottom)."
        },
        application: {
            whenToUse: [
                "Full-text search over large text fields (product descriptions, articles, logs, support tickets) where users expect fuzzy/typo-tolerant, relevance-ranked results.",
                "Search-as-you-type / autocomplete features that need very low query latency over large datasets.",
                "Log and event analytics where you need to search and aggregate across massive, semi-structured text at speed."
            ],
            whenNotToUse: [
                "As your primary transactional data store — search engines generally don't offer strong ACID transaction guarantees and shouldn't hold the only copy of critical data.",
                "For simple exact-match lookups on structured fields that a relational index (or key-value store) already serves well and cheaply — don't add search-engine complexity you don't need.",
                "When you need immediate read-after-write consistency for search results — most search indexes have a small replication/refresh lag, which is usually fine but not always."
            ],
            comparisons: [
                { vs: "SQL `LIKE '%term%'`", note: "A SQL LIKE with a leading wildcard cannot use a B-tree index and forces a full scan; an inverted index turns the same lookup into a direct postings-list fetch, and adds relevance ranking, typo tolerance, and stemming that SQL has no native concept of." },
                { vs: "Dual-write vs CDC for index sync", note: "Dual-write is simpler to implement but risks silent drift between the database and index on partial failure; CDC guarantees eventual consistency by replaying the database's own committed change stream, at the cost of a small lag and extra infrastructure (a CDC connector/pipeline)." }
            ],
            advantages: ["Sub-second full-text search over millions/billions of documents.", "Built-in relevance ranking, typo tolerance, and language-aware analysis (stemming, synonyms) that relational databases lack natively.", "Horizontally scalable via sharding, with replicas providing both fault tolerance and read scaling."],
            disadvantages: ["Introduces a second, denormalized copy of your data that can drift or lag behind the source of truth.", "Not a safe place to keep the only copy of important data — most search engines are not tuned for strict transactional durability guarantees the way a primary database is.", "Operationally heavier: shard/replica management, mapping (schema) design, and analyzer tuning all require ongoing attention."],
            tradeoffs: [
                "Freshness vs simplicity: dual-write keeps things simple but can silently desync; CDC guarantees consistency eventually but adds a pipeline and a small lag.",
                "More shards improve write/query parallelism but increase per-query coordination overhead and resource usage; too few shards limits scale, too many hurts overhead.",
                "Relevance tuning (custom analyzers, boosting) improves result quality but adds ongoing tuning effort and can make search behavior harder to reason about."
            ],
            commonMistakes: [
                "Using the search engine as the system of record and losing the ability to safely rebuild/reindex from a real source of truth if the index gets corrupted.",
                "Dual-writing to the database and the search index without any reconciliation, silently drifting the two out of sync over months.",
                "Not planning shard count up front — resharding an existing large index later is expensive and disruptive.",
                "Ignoring analyzer configuration and being surprised that exact substring or case-sensitive matches behave unexpectedly."
            ]
        },
        practice: {
            think: "Before adding a search engine to a system, ask: is my data's source of truth still a database I fully control and can rebuild the search index from? And how will the search index learn about changes — will my application remember to write to both places, or should something watch the database itself?",
            attempt: "Design how a support-ticket system keeps its Elasticsearch search index in sync with its primary PostgreSQL database, given that tickets are frequently updated (status changes, new comments) by multiple backend services, and a stale search result showing a ticket as 'open' after it was closed minutes ago is a real user complaint you've received.",
            hint: "Multiple services writing to the database directly makes a disciplined dual-write from application code fragile and easy to miss in one of the services. Consider tapping the database's own change stream so nothing needs to remember to update the search index by hand.",
            solution: "Use change-data-capture: attach a CDC connector (e.g. Debezium) to PostgreSQL's write-ahead log so every committed insert/update to the `tickets` table is emitted as a change event regardless of which service performed the write. A consumer service subscribes to that change stream and updates the corresponding Elasticsearch document for each event (upserting on ticket ID). This removes the need for every service that touches tickets to remember to also write to Elasticsearch, and guarantees the index eventually reflects every committed database write, closing the specific gap the complaint identified (previously some services likely didn't dual-write on every code path). Accept that there is a small, typically sub-second, propagation lag, and if the UI needs true instant consistency for the ticket the user just edited, read that one ticket from PostgreSQL directly rather than from the search index right after an edit.",
            explanation: "This works because CDC decouples 'keeping the index fresh' from 'every developer remembering to dual-write in every service and every code path' — it turns index freshness into an infrastructure guarantee tied to the database's own committed writes, which is exactly why CDC is the standard fix for the failure mode of a search index silently drifting behind reality."
        },
        interviewQuestions: {
            beginner: ["What is an inverted index and why does it make text search fast?", "What does an analyzer do to text before it's indexed or searched?", "Why can't a normal SQL index speed up a `LIKE '%word%'` query?"],
            intermediate: ["Explain the difference between term frequency and inverse document frequency in relevance scoring.", "Why does Elasticsearch split an index into multiple shards, and what's the purpose of replicas?", "What's the difference between dual-write and CDC for keeping a search index in sync with a database?"],
            advanced: ["How would you handle a search index falling significantly behind its source of truth during a traffic spike?", "How would you reindex a live search index with a schema/analyzer change without downtime?", "Design the data-sync pipeline for a search index sourced from multiple microservices' databases."],
            followUps: ["What happens to your design if the CDC pipeline itself goes down for an hour — how do you detect and recover the missed updates?", "How would your answer change if search results needed to be strongly consistent with the database immediately after every write?"]
        },
        videos: [{ title: "Inverted Index - The Data Structure Behind Search Engines", creator: "Arpit Bhayani", url: "https://www.youtube.com/watch?v=iHHqnyThrqE" }],
        revisionCheatSheet: [
            "Inverted index: term -> list of documents containing it; turns 'scan everything' into 'look up this term's list.'",
            "Analyzer = tokenization + normalization (lowercasing, stop-word removal, stemming) applied at both index and query time.",
            "Relevance scoring (TF-IDF/BM25): weigh how often a term appears in a document against how rare that term is overall.",
            "Sharding splits an index for scale; replicas provide fault tolerance and extra read capacity.",
            "Search index is a derived, denormalized copy — never the sole source of truth.",
            "Dual-write: simple, but can silently drift out of sync on partial failure.",
            "CDC: taps the database's own change log so the index eventually reflects every committed write, with a small lag."
        ],
        assessment: {
            questions: [
                { q: "Why is a SQL query like `WHERE description LIKE '%wireless%'` typically slow on a large table even with a B-tree index on `description`?", options: ["SQL doesn't support the LIKE operator", "A leading/embedded wildcard match can't use a B-tree index's sorted structure, forcing a full table scan", "B-tree indexes only work on numeric columns", "LIKE queries are cached automatically so speed doesn't matter"], correctIndex: 1, explanation: "A B-tree index speeds up prefix/exact/range lookups because it's sorted, but a substring search with a wildcard in the middle or at the start can't be located via that sorted order, forcing a scan of every row — exactly the problem an inverted index solves." },
                { q: "What is the core idea behind an inverted index?", options: ["It stores documents sorted by their creation date", "It maps each term to the list of documents that contain it, the inverse of a document-to-terms mapping", "It stores an encrypted copy of every document", "It removes duplicate documents automatically"], correctIndex: 1, explanation: "An inverted index flips the natural document-to-terms relationship around: instead of listing which terms are in a document, it lists which documents contain each term, so a term lookup directly returns its matching documents." },
                { q: "A team dual-writes to both PostgreSQL and Elasticsearch from application code, and later notices some documents in the search index are stale. What is the most likely root cause, and what's a more robust fix?", options: ["Elasticsearch has a hard limit on index size; the fix is to buy more storage", "One of the two writes silently failed or was skipped on some code path, causing drift; a more robust fix is change-data-capture off the database's commit log", "PostgreSQL doesn't support full-text data at all; the fix is to stop using PostgreSQL", "Elasticsearch requires a manual reindex every hour regardless of writes"], correctIndex: 1, explanation: "Dual-write is fragile because a partial failure (DB write succeeds, index write fails or is missed) silently desyncs the two; CDC instead derives index updates from the database's own guaranteed commit log, so no code path can forget to update the index." },
                { q: "What is the primary purpose of splitting an Elasticsearch index into multiple shards?", options: ["To make backups easier", "To distribute the index's data and query load across multiple nodes for horizontal scalability", "To enable exact-match SQL queries", "To reduce the need for an analyzer"], correctIndex: 1, explanation: "Sharding splits one logical index into multiple smaller, independently-hosted pieces so both storage and query processing scale across nodes rather than being limited to one machine." }
            ]
        }
    }),
    buildTopic({
        id: "transactions-acid-vs-base",
        module: "hld-data-storage",
        order: 205,
        title: "Transactions: ACID vs BASE",
        track: "HLD",
        prerequisites: ["databases-sql-vs-nosql"],
        relatedTopics: ["consistency-cap-theorem", "distributed-systems-fundamentals", "replication-and-sharding", "distributed-locks"],
        estimatedMinutes: 35,
        theory: {
            definition: `**ACID** (Atomicity, Consistency, Isolation, Durability) is a set of guarantees that traditional relational transactions provide, so that a database always moves between valid states even under concurrent access or failure.

**BASE** (Basically Available, Soft state, Eventual consistency) is the alternative set of looser guarantees many distributed and NoSQL systems adopt instead, deliberately trading strict correctness-at-every-instant for availability and horizontal scalability.`,
            whyItExists: `A database **transaction** groups multiple operations (e.g. debit one account, credit another) so they either all happen or none do. Without that guarantee, a crash mid-transfer could debit one account and never credit the other, silently destroying money. **ACID** exists to make that impossible on a single database.

But ACID's strongest guarantees — especially serializable isolation and synchronous replication for durability across nodes — become expensive or outright impossible to maintain once a system is distributed across many machines and/or geographic regions. A **network partition** (a communication break between nodes) forces a genuine choice:

- Refuse to proceed until the partition heals, preserving strict consistency but sacrificing availability.
- Keep serving requests on both sides of the partition and reconcile later, preserving availability but sacrificing strict, instant consistency.

**BASE** is the name for the second choice, embraced deliberately by systems (Dynamo, Cassandra, many NoSQL stores) that decided availability at scale mattered more than every read reflecting the very latest write at every instant.`,
            coreConcepts: [
                "**Atomicity**: a transaction's operations either all commit or all roll back — there is no partial completion visible to anyone.",
                "**Consistency** (the C in ACID): every transaction moves the database from one valid state to another, respecting all defined constraints (foreign keys, uniqueness, application invariants).",
                "**Isolation**: concurrent transactions appear to execute as if they ran one after another (serially), even though they may physically interleave. Isolation levels control exactly how strictly this illusion is enforced.",
                "**Durability**: once a transaction commits, its effects survive any subsequent crash — typically guaranteed by writing to a write-ahead log flushed to durable storage before acknowledging the commit.",
                "**SQL isolation levels**, from weakest to strongest: `Read Uncommitted`, `Read Committed`, `Repeatable Read`, `Serializable` — each level closes off one more category of anomaly at the cost of more locking/blocking or more aborted transactions.",
                "**BASE**: Basically Available (the system keeps responding to requests even under failure/partition), Soft state (a replica's state may change over time even without new writes, as it catches up), Eventual consistency (if writes stop, all replicas will converge to the same value — eventually, not instantly)."
            ],
            howItWorks: `Isolation levels are defined by which classic anomalies they prevent:

- **Dirty read**: reading another transaction's uncommitted, possibly-to-be-rolled-back write. Possible under \`Read Uncommitted\`, prevented from \`Read Committed\` upward.
- **Non-repeatable read**: re-reading the same row twice within one transaction and getting a different value, because another transaction committed a change in between. Possible under \`Read Committed\`, prevented from \`Repeatable Read\` upward.
- **Phantom read**: re-running the same range query twice within one transaction and getting a different set of rows, because another transaction inserted or deleted a matching row in between. Possible under \`Repeatable Read\`, prevented only at \`Serializable\`.

| Isolation level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| **Read Uncommitted** | Possible | Possible | Possible |
| **Read Committed** | Prevented | Possible | Possible |
| **Repeatable Read** | Prevented | Prevented | Possible |
| **Serializable** | Prevented | Prevented | Prevented |

\`Serializable\`, the strictest level, behaves as if every transaction ran one at a time with no interleaving at all — implemented via extensive locking or optimistic conflict detection, both of which cost throughput.

BASE-style systems sidestep this cost entirely for multi-node operations. Instead of coordinating a globally serializable order across every replica for every write (expensive and partition-intolerant), a write is accepted locally, or by a quorum of replicas, and asynchronously propagated to the rest. Reads may briefly see an older value on a replica that hasn't caught up yet — "eventual consistency" just names the guarantee that, absent new writes, all replicas will converge.`,
            internalMechanics: `A relational database typically implements isolation via a mix of **locking** (an exclusive lock on a row blocks other writers until commit) and **Multi-Version Concurrency Control** (\`MVCC\`) — each transaction sees a consistent snapshot of the data as of when it started, so readers don't block writers. Postgres's \`Repeatable Read\`, for instance, uses MVCC snapshots to prevent non-repeatable reads cheaply, but still needs extra mechanisms (predicate locks or serializable snapshot isolation) to also prevent phantom reads at the \`Serializable\` level.

**Durability** is achieved by writing every change to a **write-ahead log** (\`WAL\`) on durable storage before acknowledging the commit, so a crash can replay the WAL to recover committed transactions even if the in-memory state was lost.

In a distributed BASE-style system, when a network partition splits the cluster into two groups of nodes that can't talk to each other, a strictly-ACID system would have to stop accepting writes on at least one side to avoid diverging states (sacrificing availability). A BASE system instead lets both sides keep accepting writes independently, and uses techniques like **vector clocks**, **last-write-wins**, or **CRDTs** to reconcile any conflicting writes once the partition heals — accepting that, during the partition, different nodes may briefly disagree about the current value.`,
            analogy: "ACID is like a bank teller who insists on completing your entire transaction — debit here, credit there — before letting the next customer at that window even start, and who keeps a paper ledger they write to before ever telling you 'done,' so a power outage can't erase your finished transaction. BASE is like a chain of local branches that each keep serving customers even when the phone lines between branches go down, trusting that once the lines are restored they'll compare notes and reconcile any conflicting entries — customers keep getting served during the outage, but for a while, two branches might disagree about your exact balance."
        },
        mentalModel: "ACID vs BASE is not 'strict vs sloppy' — it's a deliberate trade-off forced by the CAP theorem under a network partition. Ask: if this system's nodes stop being able to talk to each other for 30 seconds, should it stop serving requests to stay correct (ACID-leaning), or keep serving requests and reconcile afterward (BASE-leaning)? The right answer depends entirely on what the data represents.",
        examples: {
            realWorld: [
                "A bank transfer between two accounts in the same relational database uses a full ACID transaction — atomicity ensures the debit and credit either both happen or neither does, and serializable or repeatable-read isolation prevents two concurrent transfers from double-spending the same balance.",
                "Amazon's shopping cart (historically, per the Dynamo paper) is BASE: it stays available even during a partition, occasionally producing conflicting cart versions across replicas that get merged later (e.g. union of items) — availability of 'let me add to my cart' mattered more than perfect real-time consistency.",
                "DNS is a classic BASE system: a DNS record update propagates to resolvers around the world gradually (TTL-based caching), so different users briefly see different, both 'valid at the time,' answers — this is considered totally acceptable for how DNS is used.",
                "A social media 'like count' is commonly eventually consistent across replicas/caches — seeing a count that's a few seconds stale is an acceptable trade for the feature staying fast and available at massive scale."
            ],
            code: null
        },
        diagram: {
            kind: "stateDiagram",
            mermaid: "stateDiagram-v2\n    [*] --> ReadUncommitted\n    ReadUncommitted --> ReadCommitted: prevents dirty reads\n    ReadCommitted --> RepeatableRead: prevents non-repeatable reads\n    RepeatableRead --> Serializable: prevents phantom reads\n    Serializable --> [*]: strictest, lowest throughput",
            caption: "SQL isolation levels form a ladder — each step up closes one more anomaly at the cost of more locking/contention."
        },
        application: {
            whenToUse: [
                "ACID: financial transactions, inventory/stock decrements, booking/reservation systems, and any workflow where two operations must succeed or fail together and correctness must hold at every instant.",
                "BASE: globally distributed systems where availability during network partitions matters more than instantaneous consistency — social feeds, shopping carts, view/like counters, DNS, caching layers."
            ],
            whenNotToUse: [
                "Don't reach for full Serializable isolation everywhere — it's the most correct but also the slowest and most contention-prone level; most application code is correct under Read Committed or Repeatable Read.",
                "Don't build a BASE system for data where a user reading a stale value causes real harm (e.g. showing an already-refunded order as still chargeable) without an explicit reconciliation/compensation plan."
            ],
            comparisons: [
                { vs: "Read Committed vs Repeatable Read", note: "Read Committed lets you see the latest committed data on every read within a transaction (so a second read of the same row can differ if someone else committed a change); Repeatable Read locks in a consistent snapshot at transaction start, so the same row always returns the same value for the rest of that transaction." },
                { vs: "ACID vs BASE", note: "ACID prioritizes strict correctness at every instant, generally at the cost of availability during a partition; BASE prioritizes staying available at every instant, at the cost of temporary inconsistency that resolves eventually." }
            ],
            advantages: ["ACID: strong, easy-to-reason-about correctness guarantees, essential for financial/legal-grade data.", "BASE: much higher availability and horizontal scalability, especially for globally distributed systems."],
            disadvantages: ["ACID: harder to scale across many nodes/regions without sacrificing latency or availability during partitions.", "BASE: requires the application to tolerate and often actively reconcile temporarily inconsistent data, adding real design complexity."],
            tradeoffs: [
                "Isolation strength vs throughput: each stronger SQL isolation level prevents more anomalies but increases locking/contention and lowers concurrent throughput.",
                "Consistency vs availability under partition (CAP): this is the fundamental trade-off ACID and BASE sit on opposite sides of.",
                "Simplicity of reasoning vs scalability: ACID lets developers reason about data as if nothing else were happening concurrently; BASE pushes some of that reasoning (conflict resolution, idempotency) onto the application."
            ],
            commonMistakes: [
                "Assuming 'eventual consistency' means 'eventually, maybe' rather than a real guarantee that convergence happens once writes stop — it's a precise, bounded promise, not a shrug.",
                "Using Serializable isolation everywhere by default without measuring whether the resulting lock contention is actually necessary for correctness.",
                "Building a BASE system without addressing conflict resolution (last-write-wins, vector clocks, CRDTs, or an application-level merge) and being surprised when replicas disagree.",
                "Treating ACID and BASE as mutually exclusive across an entire system, rather than choosing per-subsystem (e.g. ACID for payments, BASE for activity feeds within the same product)."
            ]
        },
        practice: {
            think: "For any given piece of data, ask: what's the actual cost if two users briefly see different values for it? If the answer is 'real financial or legal harm,' lean ACID. If the answer is 'mildly stale but nobody is harmed,' lean BASE and get the availability/scale benefit instead.",
            attempt: "Design the consistency model for a flash-sale checkout system: 1,000 units of a product are available, and 50,000 users click 'buy' within the same 10 seconds. Decide where you need strict ACID guarantees and where you can tolerate BASE-style eventual consistency, and justify each choice.",
            hint: "Separate 'how many units are left, and did this exact purchase succeed or fail' (where overselling is a real, costly bug) from 'the live counter showing remaining stock to browsing users' (where a slightly stale number causes no real harm).",
            solution: "The actual stock decrement and order creation must be ACID: wrap 'check remaining inventory, decrement it, create the order record' in a single transaction with at least Repeatable Read (or use a row-level lock / atomic decrement-if-positive operation) so two concurrent purchases can never both succeed against the last unit — atomicity and isolation here directly prevent overselling. The publicly displayed 'X units left!' counter, by contrast, can be BASE: served from a cache or read replica that updates a second or two behind the real inventory table, since a user seeing '3 left' when it's actually '1 left' causes no real harm and lets that read path scale to 50,000 concurrent viewers without hammering the transactional database. This is a deliberate per-subsystem split: ACID protects the money-and-inventory-critical write path, BASE protects the display/read path from becoming the bottleneck.",
            explanation: "This mirrors how real flash-sale systems are actually built: the correctness-critical operation (does this specific purchase succeed, and is inventory decremented exactly once per sale) gets strict ACID guarantees because getting it wrong means overselling or double-charging, while the informational, read-heavy, high-fanout data (a live counter) gets BASE-style relaxed consistency because staleness there is invisible to correctness and buys massive scalability."
        },
        interviewQuestions: {
            beginner: ["What does each letter in ACID stand for, in plain terms?", "What is a dirty read, and which isolation level prevents it?", "What does 'eventual consistency' actually guarantee?"],
            intermediate: ["What is the difference between a non-repeatable read and a phantom read, and which isolation levels prevent each?", "Why does Serializable isolation reduce throughput compared to Read Committed?", "Why would a distributed system deliberately choose BASE over ACID?"],
            advanced: ["How does MVCC let a database achieve Repeatable Read isolation without blocking readers against writers?", "How does a network partition force a system to choose between strict ACID guarantees and availability, concretely?", "How would you design conflict resolution for a BASE system where two replicas accept conflicting writes during a partition?"],
            followUps: ["What happens to your design if the flash-sale checkout system needs to run across two geographic regions with a real network partition risk between them?", "How would you explain to a product manager why a 'like count' being briefly wrong is an acceptable trade-off but an account balance being briefly wrong is not?"]
        },
        videos: [{ title: "Lesson 109 - BASE Transactions and Eventual Consistency", creator: "Software Architecture Monday", url: "https://www.youtube.com/watch?v=I47J2I-SVi0" }],
        revisionCheatSheet: [
            "ACID: Atomicity (all-or-nothing), Consistency (valid state to valid state), Isolation (concurrent transactions look serial), Durability (committed = survives crashes).",
            "Isolation ladder: Read Uncommitted < Read Committed < Repeatable Read < Serializable — each step prevents one more anomaly (dirty read -> non-repeatable read -> phantom read).",
            "Dirty read: reading uncommitted data. Non-repeatable read: same row, different value on re-read. Phantom read: same query, different row set on re-run.",
            "BASE: Basically Available, Soft state, Eventual consistency — deliberately trades instant consistency for availability at scale.",
            "A network partition forces the CAP choice: stop serving to stay consistent (ACID-leaning) or keep serving and reconcile later (BASE-leaning).",
            "Real systems mix both per subsystem: ACID for money/inventory-critical writes, BASE for high-fanout read/display paths."
        ],
        assessment: {
            questions: [
                { q: "Which SQL isolation level is the first to prevent non-repeatable reads?", options: ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"], correctIndex: 2, explanation: "Repeatable Read guarantees that a row read twice within the same transaction returns the same value, typically via an MVCC snapshot taken at transaction start; Read Committed only prevents dirty reads, not non-repeatable reads." },
                { q: "What specifically distinguishes a phantom read from a non-repeatable read?", options: ["A phantom read involves a change to a single row's value; a non-repeatable read involves rows appearing or disappearing from a range query", "A non-repeatable read involves a single row's value changing between two reads; a phantom read involves a range query returning a different set of matching rows on re-run", "They are the same anomaly with two different names", "Phantom reads only happen in NoSQL databases"], correctIndex: 1, explanation: "A non-repeatable read is about the same row changing value; a phantom read is about a repeated range/set query returning a different set of rows because another transaction inserted or deleted a matching row in between." },
                { q: "Why does a network partition force a distributed system to choose between strict ACID-style consistency and availability?", options: ["Because partitions always cause permanent data loss", "Because nodes on each side of the partition cannot coordinate with each other, so the system must either stop serving requests on at least one side (favoring consistency) or let both sides keep serving independently (favoring availability, risking temporary divergence)", "Because ACID databases cannot run on more than one machine at all", "Because partitions only affect NoSQL databases, never SQL databases"], correctIndex: 1, explanation: "When nodes can't communicate, they can't agree on a single up-to-date value in real time; the system must pick between refusing writes/reads until coordination is restored (consistency) or accepting writes on both sides and reconciling later (availability), which is the essence of the CAP trade-off." },
                { q: "In BASE, what does 'eventual consistency' actually promise?", options: ["That data is never consistent under any circumstances", "That if no new writes occur, all replicas will eventually converge to the same value", "That consistency is checked once per day by an administrator", "That only the primary replica ever holds correct data"], correctIndex: 1, explanation: "Eventual consistency is a specific, bounded guarantee: absent new writes, replicas that temporarily disagree will converge to the same value over time — it is not a vague 'maybe someday' promise." }
            ]
        }
    })
];
