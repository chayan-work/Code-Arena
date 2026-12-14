import { a } from "./util";

// Model answers for "HLD Case Studies" (URL shortener through real-time analytics).
// § = backtick, ~~~ = code fence.
export const answers = {
    "case-study-url-shortener": a({
        beginner: [
            `**Functional:** create a short URL for a long URL (optionally a custom alias and expiry), **redirect** a short URL to the original, optionally view click analytics and delete/expire links.

**Non-functional:** **very low redirect latency** (e.g. p99 < 100 ms), **high availability** (a dead link is a broken product), **durability** (never lose a mapping), **scalability** (read-heavy, e.g. 100:1), **short, unguessable-enough keys**, no collisions, and abuse protection (rate limiting, malicious-URL checks).`,
            `Many more people **click** links than create them: a short URL is created once but redirected **hundreds or thousands of times** (typical 100:1 or more). So reads dominate traffic.

That drives design: optimise the **redirect path** (a key → URL lookup) with **caching (Redis/CDN)**, **read replicas**, and a simple key-value store; the write path (key generation) can be slower, and consistency can be relaxed after a link is created. Caching hot links gives a large win.`,
            `**Base62** encodes numbers using **62 symbols: a-z, A-Z, 0-9**, producing compact, URL-safe strings. 62 is used because these are the characters that are **safe in URLs without escaping** and readable (no §+§, §/§ of base64), and are easy to type.

Capacity: **62⁷ ≈ 3.5 trillion** keys, so a 7-character code is enough for billions of links. Base64 would add URL-unsafe characters; base58 removes ambiguous characters (0/O, l/I) if readability matters.`,
        ],
        intermediate: [
            `- **Auto-increment + base62:** a counter's number encoded in base62. Simple, **no collisions**, short; but **predictable/enumerable** (competitors can scrape), a single counter is a bottleneck/SPOF, and needs distributed ID allocation (ranges).
- **Key Generation Service (KGS):** pre-generates **random unique keys** into a database; app servers **fetch batches**. Fast, no collision checks at write time, unpredictable; requires an extra service (made highly available) and key-state management.
- **Hash the long URL** (MD5/SHA, take 7 chars): stateless and deduplicates identical URLs, but **collisions** require detection/retry, and the same URL gets the same key (can't support per-user links or analytics easily).

Common choice: **KGS** (or distributed counters with ranges + base62, optionally shuffled).`,
            `- **301 (permanent):** browsers and intermediaries **cache** the redirect, so later clicks **never hit your server**: less load, but you **lose click analytics, can't change/expire the link**, and caches can serve stale mappings.
- **302/307 (temporary):** every click goes through your server, so you can **count clicks, change the destination, expire or disable links**.

A URL shortener's value includes **analytics and control**, so **302** is usually chosen, with caching at your own layer (Redis/CDN) to keep it fast. Use 301 only if SEO/offload outweighs tracking.`,
            `Cache **at the redirect path**, in layers:

- **Redis/Memcached** in front of the DB: **short key → long URL** (and expiry), with an LRU policy and TTL; hot keys follow a Pareto distribution (20% of links get 80% of traffic), so even a modest cache gives a high hit ratio.
- A **CDN/edge cache** for extremely hot links (if using cacheable redirects with short TTLs).
- A **local in-process cache** for the very hottest keys.

Don't cache writes of key creation; invalidate on delete/expire/update. Cache **negative results** (not-found) briefly to protect the DB from probing.`,
        ],
        advanced: [
            `Avoid a single point of failure by **replicating and partitioning key ranges**:

- Run **multiple KGS instances**, each owning a **distinct, non-overlapping key range/prefix** (or pulling pre-allocated batches), so there's no coordination on the hot path.
- **App servers cache a batch** of keys (e.g. 1,000) in memory, so they keep working if KGS is briefly down; unused keys on a crash are acceptable (keys are plentiful).
- Back KGS with a **replicated datastore** (or ZooKeeper/etcd for range allocation), with a standby and health checks; mark keys used **atomically** (§UPDATE ... WHERE used = false§ or a pop from a queue).
- Add monitoring for key-pool depth.`,
            `Take analytics **off the redirect path** and make it **asynchronous**:

- On each click the redirect service **returns the 302 immediately** and **publishes a click event** (key, timestamp, IP-derived geo, user agent) to **Kafka** (fire-and-forget; losing a few events is acceptable).
- Stream processors (Flink/Spark) **aggregate** counts by link/time/geo and write to an **analytics store** (ClickHouse/Cassandra/Druid) or counters in Redis flushed periodically.
- The dashboard reads from the **aggregates**, not raw events; retention/rollups limit storage.

The redirect latency stays unaffected even if analytics is down.`,
            `Shard by the **short key** (hash of the key, or consistent hashing), so lookups go to **one shard**: the access pattern is "get by key", which maps perfectly.

Considerations: hash-based sharding spreads load evenly (range-based would hotspot on recent keys); use **consistent hashing/virtual nodes** for rebalancing; keep a **lookup router/config service**. **Cache** sharding: the cache can use the same key-based partitioning (Redis Cluster), so cache and DB stay aligned; resharding invalidates/relocates some cache entries (warm up gradually). Features like "list all links by user" need a **secondary index/table keyed by user id** (maintained asynchronously), since queries by user span shards.`,
        ],
        followUps: [
            `It's a **product decision with trade-offs**:

- **Return the same short key** (deduplicate): saves storage and keeps one link, but then **per-user ownership, custom expiry and separate analytics** conflict (two users shortening the same URL share counters), and requires a **reverse index** (URL hash → key).
- **Generate a new key each time** (common for public shorteners): simpler, supports per-user analytics and settings, at the cost of more storage.

Typically generate a new key per request (per user/account), and optionally dedupe only for the same user.`,
            `The numbers shrink dramatically: 500 employees creating maybe **a few thousand links per day** and clicking tens of thousands means **~1 QPS average, a few QPS peak**, and a few **MBs of storage** per year, which a **single small database (or even one server) with a small cache** handles.

You'd drop sharding, KGS complexity (use a simple counter), CDN and heavy replication, while keeping basics: backups, auth (SSO), simple analytics. It's a good example of "**design for the actual numbers**", not for Twitter scale.`,
        ],
    }),

    "case-study-pastebin": a({
        beginner: [
            `The key-to-content lookup is the same, but Pastebin deals with **larger, variable-size payloads** (text blobs from bytes to megabytes) rather than a tiny URL string. So it needs a **two-tier storage design**: **metadata** (key, owner, expiry, size, language, visibility) in a database and the **content** stored inline or in **object storage**, plus concerns like syntax highlighting, burn-after-read, expiry cleanup, abuse and bandwidth for serving big blobs.`,
            `Size drives **storage cost, DB performance and bandwidth**: storing large text in the relational database bloats rows and caches, slows queries and backups, and wastes buffer pool memory. With e.g. 10 KB average and millions of pastes per day, total storage is **TBs/year**; reads transfer large payloads, so **network egress** matters.

So large content goes to **object storage (S3)** (cheap, durable, scalable) while the DB keeps small metadata; very small pastes can be inline for speed.`,
            `- **Inline:** the paste text is **stored directly in the database row** (or cache). One lookup returns everything: fast and simple for small pastes.
- **In object storage:** the DB row stores only **metadata and a pointer (object key)**; the text lives in S3/GCS. Needs a second fetch (or redirect to a signed URL) but handles **large or numerous** pastes cheaply and keeps the DB lean.`,
        ],
        intermediate: [
            `Choose from the **size distribution (percentiles)** and cost/latency trade-offs: inline up to a size where the extra DB payload is small (e.g. a few KB-64 KB) and object storage beyond.

- **Too high:** the DB fills with big blobs: slow queries, bloated buffer pool/replication, expensive backups.
- **Too low:** nearly everything is fetched from object storage with an **extra network hop per read** (higher latency, more requests/cost for tiny pastes).

Pick using real data, make it configurable, and consider a hybrid (small inline + cache hot objects).`,
            `Make "read and delete" **atomic**:

- Use a **single conditional update**: §UPDATE pastes SET burned = true WHERE id = ? AND burned = false§ and check **rows affected = 1**; only that request returns the content. Concurrent readers get 0 rows and a 404.
- Or use an atomic Redis operation (§GETDEL§ / Lua script) or a DB transaction with a row lock.
- Make the content retrievable only by the winner, then delete the object asynchronously.

Without atomicity two simultaneous reads could both see the paste before it's marked burned.`,
            `Highlighting is **CPU work that depends on the paste, not the reader**, so do it **once and cache** rather than on every read:

- **Client-side (browser) highlighting** (highlight.js/Prism): zero server cost, scales trivially; best default.
- **Server-side at write time** (or lazily on first read, then cached) if you need consistent output/SEO; run in a background worker so the write path isn't slowed.
- Cache the rendered HTML alongside the raw content, and invalidate if the language/theme changes.

Avoid computing it on every read on the app tier.`,
        ],
        advanced: [
            `Edit history makes a paste a **sequence of immutable revisions**:

- Model §paste§ (id, owner) with a §revisions§ table (revision id/number, parent, content pointer, author, timestamp), and a **"latest" pointer**.
- Store **each revision's content in object storage** (content-addressed to dedupe), and optionally **diffs** to save space for large pastes with small edits (with periodic full snapshots).
- Read API returns the latest (or a specific revision); show diffs on demand; forks/comments become additional entities.
- Careful with **authorisation per revision**, retention of old versions, and cost growth.

It resembles a tiny git: immutable objects plus a mutable pointer.`,
            `Shard the **metadata table by paste key** (hash/consistent hashing), since access is "get by key": reads/writes touch one shard; hot partitions are unlikely with random keys. Secondary access (list by user) needs a **user-keyed index**.

**Object storage tier** is already a scalable, partitioned service keyed by object name: use **well-distributed key prefixes** (hash prefix) to avoid hot partitions, and keep **metadata ↔ object** consistent: write the object first, then the metadata row (and garbage-collect orphan objects with a periodic job). Expiry runs on both tiers (TTL index + lifecycle rules).`,
            `Layer defences:

- **Rate limiting** per IP/user/API key on creation, and **size limits** per paste (with tiered limits for registered users).
- **Quotas** (total storage per account), **expiry by default** for anonymous pastes.
- **Content checks:** block binary/base64 blobs, scan for malware/phishing/abuse patterns, CAPTCHA and reputation for anonymous high-volume users, report/takedown tools.
- **Bandwidth limits** and **cost monitoring** per key.

Legitimate small, occasional pastes pass untouched because limits are generous at low volume and strict only at abusive volume.`,
        ],
        followUps: [
            `Serve **large objects directly from object storage/CDN**, not through the app server:

- Return a **redirect to a signed/presigned URL** (short-lived) or give the client the URL so it downloads **straight from S3/CDN**.
- Put a **CDN in front** of the object bucket so popular pastes are cached at the edge (with appropriate cache headers).
- The app server only does the **cheap metadata/authorisation check**.

This offloads bandwidth and scales with the storage/CDN tier rather than your servers.`,
            `**5× larger pastes** means **5× storage and bandwidth**: e.g. if 1M pastes/day at 10 KB = 10 GB/day (~3.6 TB/year), at 50 KB it's 50 GB/day (~18 TB/year, before replication).

Effects: stronger reason to keep content in **object storage** (not DB), larger **CDN/egress costs**, more emphasis on **compression** (gzip text compresses well, 3-5×), tighter retention/expiry policies, and revisiting inline threshold, cache sizing (fewer pastes fit in memory), and upload size limits. QPS stays the same; **bytes** drive the design.`,
        ],
    }),

    "case-study-chat-application": a({
        beginner: [
            `Chat uses **long-lived, stateful connections** (WebSocket/MQTT) for real-time push, whereas REST is **short-lived and stateless** (any server can serve any request). With chat, a user's connection **terminates on one specific gateway server**, so to deliver a message you must know **which server holds the recipient's connection** (a connection registry), and scaling means managing **hundreds of thousands of open connections per node**, handling reconnects, and routing messages between nodes.

You can't just round-robin per message; you need affinity, a routing layer and graceful draining.`,
            `- **At-least-once:** the message is **guaranteed to arrive but may arrive more than once** (retries after missing acks).
- **Exactly-once:** each message is processed **exactly one time**: impossible to guarantee end to end in a distributed system; it's emulated as at-least-once + idempotency.

Chat relies on **at-least-once delivery with client-side deduplication** using a **unique message id/sequence number**: servers retry until acked, and the receiver ignores duplicates, giving an effectively-once experience.`,
            `Presence changes constantly (connection blips, app backgrounding, mobile networks), and it is **low-value, high-volume** data: a few seconds of staleness doesn't hurt ("last seen 2 min ago"). Strong consistency would require coordination on every heartbeat, with huge cost and little benefit.

So presence is kept in a **fast, in-memory store (Redis with TTL/heartbeats)**, updated asynchronously and fanned out only to interested contacts (often lazily or rate-limited).`,
        ],
        intermediate: [
            `A **connection registry** (e.g. **Redis**/distributed cache) maps **userId (or deviceId) → gateway node id** (and connection id), updated when a client connects/disconnects (with a TTL refreshed by heartbeats).

To route: the chat service **looks up the recipient's gateway**, and **forwards the message** to that gateway node (via an internal RPC or per-gateway pub/sub channel), which pushes it down the socket. If the user is **offline** (no entry), store the message for later sync and trigger a **push notification**. Multiple devices per user mean multiple entries.`,
            `Ordering only matters **within a conversation**: users care that messages in a chat appear in order, not relative to other chats. A **global sequence** needs a **single coordinator/bottleneck** (hard to scale, a SPOF).

**Per-conversation sequence numbers** (assigned by the shard/partition that owns the conversation, e.g. Kafka partition key = conversationId or a counter in the conversation's DB shard) scale horizontally, enable **gap detection** and syncing ("give me messages after seq 120"), and keep ordering cheap.`,
            `Treat receipts as **asynchronous events**, not part of the send path:

- **Sent** = server persisted the message and acked the sender (the only step on the critical path).
- **Delivered** = recipient device acked receipt: the device sends a lightweight ack, and the server **updates status asynchronously** and pushes a status event back to the sender.
- **Read** = client reports when the conversation is viewed (batched, debounced).

Use small status-update messages through the same connection layer, **batch** them for large groups, and store status separately so it never blocks sending.`,
        ],
        advanced: [
            `Design for **clients reconnecting and no data loss**:

- **Gateways are stateless** except for connections: the registry entries expire (TTL) or are cleaned by failure detection (health checks, missed heartbeats), so the system stops routing to the dead node.
- Clients detect the broken connection and **reconnect (with exponential backoff + jitter)** through the load balancer to another node, then **sync missed messages** using their **last seen sequence number**.
- **Messages are durably stored** before acking to the sender, so none are lost; undelivered ones sit in the offline queue.
- Avoid a **thundering herd** with jittered reconnects and connection rate limits.`,
            `Fan-out per recipient would be too expensive for a 50K-member group. Options:

- **Store the message once** (per conversation, with a sequence) and have members **pull/sync** by cursor, with **push notifications** (a small "new message" signal) for online users, not the full payload per member.
- **Fan-out via pub/sub topics** per group, with gateways subscribing to topics for their connected members, so one publish reaches all relevant gateways (not N lookups).
- **Tiered delivery:** push immediately to active/online members, lazily sync others; **rate limit** and batch receipts/typing indicators; shard large groups.
- Limit group size or use "channel" semantics for huge audiences.`,
            `With **E2EE** the server can't read content, so server-side features need alternatives:

- **Search:** do it **on-device** (local index) or use **searchable encryption** with limits; server-side search isn't possible on content.
- **Push previews:** send a **minimal/opaque notification** (e.g. "New message") and let a **client-side notification service extension decrypt** the preview locally.
- Keep **metadata** (who/when/size) available to the server for routing, and handle **multi-device key management** (Signal protocol: per-device keys, key distribution via a key server, sender keys for groups).
- Moderation/backup need client-driven approaches.

Trade-off: privacy over server features.`,
        ],
        followUps: [
            `Use **message ids + client acks + a durable queue with cursor-based sync**:

- The server persists each message and assigns a per-conversation **sequence number**; it's marked "delivered" only after the device **acks**.
- On reconnect, the client sends its **last received sequence** and the server **replays** everything after it; messages in flight are retransmitted, which is safe.
- The client **deduplicates by message id/sequence**, so a retransmit that arrives twice is ignored.

Result: no loss (persist before ack, replay after cursor) and no visible duplicates (idempotent receive).`,
            `A **broadcast channel** is one-to-many with no per-recipient state or replies, so:

- **Publish once** to a stored channel timeline (append-only log), with **no per-subscriber inbox** or read receipts.
- Subscribers **pull by cursor** (CDN-cacheable reads) with a lightweight **push signal** (topic-based push, or WebSocket pub/sub to gateways, plus mobile push notifications via FCM/APNs topics).
- Heavy use of **CDN/caching**; no presence, typing or receipts; **fan-out on read** rather than write.

It resembles a feed/pub-sub system more than a chat system, which scales much more cheaply.`,
        ],
    }),

    "case-study-notification-system": a({
        beginner: [
            `A shared **notification service behind a queue** gives:

- **Decoupling:** producers publish an event and move on; they don't know providers, retries or channel rules.
- **Resilience:** if email/SMS providers are slow or down, the **queue buffers** and workers retry, and the producer isn't blocked or failed.
- **Central logic:** one place for **user preferences, rate limits, templates, dedupe, throttling, provider failover and auditing** instead of duplicated in every service.
- **Scalability:** scale workers per channel independently; absorb spikes.

Direct provider calls from every producer duplicate effort and couple business flows to flaky third parties.`,
            `A **Dead Letter Queue (DLQ)** stores messages that **repeatedly fail** after the maximum retries (invalid payload, permanently rejected number, a bug), so they are moved aside instead of **blocking the queue or being retried forever**.

It's needed to **preserve failures for inspection and replay** (after a fix), keep healthy traffic flowing, and trigger **alerts** when failures spike. It should be monitored: an unwatched DLQ is silent data loss.`,
            `Users experience notifications as **intrusive**: too many create **annoyance, opt-outs and spam complaints** (which can get your sender reputation or SMS numbers blocked and, legally, violate regulations). Also providers have their own rate limits.

So you rate-limit **per user (and per type/channel)**: frequency caps, quiet hours, digesting/batching, and priority rules (security alerts bypass caps, marketing doesn't), independent of overall system throughput.`,
        ],
        intermediate: [
            `Decide channels **once when the event is processed** (using preferences, rules, and the user's state) and **fan out to separate per-channel queues** (email, SMS, push), instead of leaving each producer or worker to decide at send time:

- Each channel queue has its **own worker pool, rate limits, retry/backoff and provider**, scaling independently.
- A failure or slowness in SMS doesn't block email.
- Channel logic (templates, formatting, limits) lives with the channel.
- Preference lookups happen once, centrally.

Deciding at send time duplicates logic and couples channels together.`,
            `Use **bounded exponential backoff with jitter** and classify errors:

- **Transient** errors (timeouts, 5xx, rate-limited): retry with **delay doubling** (e.g. 1 s, 2 s, 4 s... capped) plus jitter, up to a **max attempts/total time** (e.g. 5 attempts or 24 h).
- **Permanent** errors (invalid number, unsubscribed, 4xx): **don't retry**; mark failed immediately.
- After the limit, send to the **DLQ** and alert.
- Use **retry topics/delay queues** rather than sleeping in workers, and keep notifications **idempotent** to avoid duplicates on retry.`,
            `Define a **common channel interface** (§EmailProvider.send(message)§ → result/status) with an **adapter per vendor** (SendGrid, SES, Twilio, FCM), plus a **provider router/factory** that picks the provider by config, region, cost or health.

Why it matters operationally: **vendor failover** (switch to a backup when one is down or degraded), **cost optimisation**, **no vendor lock-in**, **A/B comparisons**, simpler **testing** (fake provider), and **uniform error/status mapping** and metrics across providers. Changing vendors becomes a config change, not a rewrite.`,
        ],
        advanced: [
            `True exactly-once is impossible, so combine **at-least-once delivery with idempotent sending**:

- Give every notification a **unique id (idempotency key)**. Before sending, **record it atomically** in a store (unique constraint/Redis SETNX with TTL) and **skip if already sent**; update status after the provider responds.
- Pass the key to the **provider's idempotency feature** (where supported).
- Handle the **crash window** (sent but not recorded) with a state machine (PENDING → SENT) and provider status queries/webhooks for reconciliation.
- Accept that rare duplicates may still occur and keep messages **harmless to repeat** where possible.`,
            `Absorb it with **buffering and controlled drain**:

- The **queue/Kafka** absorbs the burst (size retention appropriately); producers aren't blocked.
- **Rate-limit consumers** to provider limits (token bucket per provider), and **throttle per user**.
- **Prioritise** queues (critical/transactional vs bulk broadcast) so a broadcast doesn't starve time-sensitive messages.
- **Batch/segment** sends (spread over minutes, by region/cohort), use **multiple provider accounts/failover**, and **autoscale workers**.
- Pre-plan with providers (limits), and use **topic-based push** (FCM topics) for mass pushes instead of per-device calls.`,
            `Use **events/webhooks instead of synchronous replies**: when a provider reports delivery status (delivered, bounced, opened) via **webhook**, the notification service updates its own status store and **publishes a status event** (§NotificationDelivered§, §NotificationFailed§) to a **topic** that interested producers **subscribe to**.

Producers never wait on the send; they learn asynchronously (or can **query a status API** by notification id). Include the correlation id supplied at send time so the producer can match results. This keeps the dependency one-directional and loosely coupled.`,
        ],
        followUps: [
            `Yes, unless you deduplicate: the notification service should treat **producer events as at-least-once** and **dedupe by an idempotency key** (event id, or a hash of user + type + business entity id) stored for a window (e.g. 24 h) with a unique constraint/Redis SETNX. A duplicate event is **recognised and dropped** before fan-out.

Also add **content-based dedupe/collapse keys** for push (e.g. replace "new message" notification) and document that producers must supply stable ids.`,
            `With **costly SMS**, retries must be **conservative and informed**:

- Retry only **clearly transient failures**, with fewer attempts and longer backoff; **never retry ambiguous outcomes blindly** (a timeout may have actually sent), instead **check delivery status via the provider API/webhook** before resending.
- Use **idempotency keys** with the provider to avoid double charges.
- **Fallback to cheaper channels** (push/email) first when appropriate, set **per-user/per-day SMS caps and budgets**, and monitor cost metrics.
- Validate numbers up front to avoid paying for undeliverable messages.`,
        ],
    }),

    "case-study-file-storage": a({
        beginner: [
            `They have **very different access patterns and requirements**:

- **Bytes (file content):** huge, immutable-ish blobs, accessed sequentially, best in **cheap, durable, scalable object storage** (S3-like), served via CDN/signed URLs.
- **Metadata** (names, folders, permissions, versions, chunk lists, sharing, sync cursors): small, **relational/structured, queried and updated frequently with transactions and consistency** (listing a folder, renaming), best in a **database**.

Mixing them would force a database to hold large blobs (slow, expensive) or an object store to handle transactional queries (it can't). Splitting uses each system for what it does well.`,
            `Chunking (e.g. 4 MB blocks) solves:

- **Resumable, reliable uploads/downloads:** a failure only retries the failed chunk, not the entire multi-GB file.
- **Parallel transfer** of chunks for speed.
- **Delta sync:** when a file changes, only the **changed chunks** are re-uploaded.
- **Deduplication:** identical chunks (by hash) are stored once.
- Bounded memory and request sizes, and spreading storage across nodes.`,
            `A **signed (pre-signed) URL** grants **time-limited, scoped access** to upload or download a specific object **directly to/from storage** without credentials.

It matters because file bytes **bypass your application servers**: clients upload/download chunks straight to object storage/CDN, saving bandwidth and CPU, scaling cheaply, while the app still controls authorisation (it issues the URLs after permission checks, with short expiries).`,
        ],
        intermediate: [
            `**Content-hash dedup:** compute a hash (SHA-256) of each chunk; **if a chunk with that hash already exists, don't upload or store it again**, just reference it. This saves storage when many users hold the same file (OS installers, shared documents) or when versions differ slightly.

**Granularity:** **per-chunk (block-level)** is the sweet spot: finer than whole-file (so small edits and partially overlapping files dedupe) but coarse enough to limit metadata overhead. Whole-file hashing only dedupes identical files; very small chunks create large metadata and CPU costs. (Beware of security issues such as cross-user dedup leaking existence of files; mitigate with convergent encryption considerations or per-user dedup.)`,
            `**Small chunks:** better dedup and finer delta sync, fast retry of failures, but **more metadata** (more chunk records), more requests/overhead and slower for large files. **Large chunks:** less metadata and fewer requests (good throughput on big files), but **coarser dedup/delta** (a one-byte change re-uploads a big chunk), and more wasted work on failure.

Typical choice: **4-8 MB** for general files; larger (e.g. 16-64 MB) for video/large media; sometimes **content-defined (variable-size) chunking** (rolling hash) to handle insertions without shifting every chunk.`,
            `Use **per-device sync cursors and a change log**:

- The server keeps an **append-only journal of changes** per user/namespace (file added/updated/deleted with a version and the new chunk list), with a monotonically increasing **cursor/sequence**.
- Each device remembers its **last cursor**; it asks "what changed since cursor N?" (via long-poll/WebSocket notification of new changes).
- For an updated file the device compares the new **chunk hash list** with its local chunks and **downloads only chunks it lacks**; uploads only chunks the server lacks.
- Local file watchers detect edits, and the client re-chunks the changed file and uploads the delta.`,
        ],
        advanced: [
            `A **conflict** arises when both devices modify the same base version while offline. Detect it with **version vectors/base-version ids** (the second commit's base version no longer matches head).

Resolution policies: **don't silently overwrite**: keep both. The typical approach (Dropbox): the first commit wins, and the second becomes a **"conflicted copy"** (§file (Alice's conflicted copy).txt§), leaving manual merge to the user. For mergeable formats (text) you can attempt an **automatic three-way merge**; for structured/collab docs use **OT/CRDT**. Always preserve data and notify the user.`,
            `Chunks are shared (dedup) and referenced by many files/versions, so deleting naively could **destroy data still in use**. Use **reference counting or mark-and-sweep garbage collection**:

- Maintain a **refcount** per chunk (updated transactionally when versions are created/deleted), or periodically **mark** all chunks reachable from live versions and **sweep** unreferenced ones.
- Apply a **grace period** (delete only if unreferenced for e.g. 7-30 days) to survive races and allow **undelete/version recovery**.
- Make deletion **idempotent** and verify with a second check before physically removing.

Never delete a chunk synchronously on a user "delete".`,
            `Real-time collaboration needs **fine-grained, low-latency operations**, not whole-file versions:

- Use **Operational Transformation (OT)** or **CRDTs** so concurrent edits **merge automatically** without conflicts.
- Maintain a **persistent connection (WebSocket)** per editor, with a **session server** (sharded by document) that orders/transforms ops, broadcasts to collaborators, and persists an **operation log with periodic snapshots**.
- Presence/cursors, undo, and offline sync via op merging.
- The file-sync chunk model is kept for binaries, but collaborative documents become a different data model.

It's a different problem class: low-latency fan-out of small edits rather than chunk sync.`,
        ],
        followUps: [
            `Storage remains **consistent but may contain orphan chunks**: chunk uploads are **idempotent and content-addressed**, and the version isn't visible until the **commit-version call** (the metadata transaction) records the chunk list atomically. If that call fails, the file simply **isn't updated** (the old version remains), and the already-uploaded chunks are unreferenced.

On retry the client **re-sends the commit** (idempotent via version/commit token), and the chunks (already present, thanks to dedup) don't need re-uploading. A **garbage collector** later removes chunks that stay unreferenced beyond the grace period.`,
            `For **large video files** (GBs): use **much bigger chunks (16-100 MB)** to reduce metadata and request overhead, favour **parallel multipart uploads** and **resumability**, expect **low dedup/delta benefit** (videos are re-encoded and rarely edited incrementally), so deprioritise dedup complexity, and plan for **massive storage and bandwidth** (egress/CDN costs, tiered storage), transcoding pipelines (adaptive streaming) and streaming reads (range requests). Capacity is dominated by **bytes**, not file count.`,
        ],
    }),

    "case-study-social-media-feed": a({
        beginner: [
            `**Fan-out-on-write (push model):** when a user posts, the system **immediately writes the post id into every follower's precomputed feed (timeline cache)**. A reader just **reads their ready list**: very fast.

The cost is on the **writer**: a user with millions of followers triggers **millions of writes per post** (slow, expensive, and wasteful if many followers are inactive), creating write amplification and lag.`,
            `**Fan-out-on-read (pull model):** nothing is precomputed; when a user opens their feed, the system **fetches recent posts from every account they follow and merges/sorts them** at read time.

Trade-offs vs fan-out-on-write: **cheap, instant writes** (a post is stored once) and no work for inactive followers, but **reads are slower and heavier** (many lookups and a merge per request), with higher read latency and load that scales with the number of followees.`,
            `Accounts differ enormously in follower counts and activity: pushing to **a celebrity's 50M followers** is crushingly expensive (and many followers are inactive), while for an **ordinary user with 200 followers** push is cheap and gives fast reads. A pure pull model makes every read expensive for everyone.

So production systems use a **hybrid**: **push for normal accounts, pull (merge at read time) for high-follower accounts**, tuned by thresholds and activity.`,
        ],
        intermediate: [
            `Choose from **data and cost**: look at the follower distribution and measure **fan-out cost vs read cost**. The threshold (e.g. 10K-100K followers) is where push write amplification exceeds the benefit, tuned with metrics (write queue lag, feed latency).

- **Too high:** too many accounts push to huge audiences → **write storms, fan-out lag**, delayed posts for followers.
- **Too low:** too many accounts are pull → **every reader merges many sources**, so read latency and load rise.

Make it **configurable and dynamic**, and consider activity-aware rules (push only to recently active followers).`,
            `Post content is **large and mutable** (text, media references, counters, edits/deletes). Storing it per follower would **duplicate it N times** (huge storage and inconsistent edits/deletes/like counts).

Storing **IDs** keeps each timeline **tiny** (e.g. 8 bytes per entry, so a feed of 800 posts is a few KB in Redis), and the actual post is **hydrated from a post cache/store by id** at read time (a multi-get), so edits, deletions and counters are **reflected everywhere automatically**.`,
            `Make post creation **write once and return**, then push the fan-out to an **asynchronous pipeline**:

- The API **persists the post** (single write) and **enqueues a fan-out job** (Kafka) before responding; the user sees success immediately.
- **Fan-out workers** consume the queue, fetch follower lists (paginated/batched), and insert the post id into timelines **in parallel** with back-pressure.
- For celebrity accounts skip fan-out (pull at read time).

Latency of the post API is independent of follower count; the cost shows up as eventual feed propagation delay.`,
        ],
        advanced: [
            `**Don't retroactively rewrite history.** The change of the account class should apply **going forward**: new posts are pushed normally once the count falls below the threshold; older posts remain in the pull path.

To avoid thrashing, add **hysteresis** (different thresholds for promoting and demoting, e.g. promote at 100K and demote at 80K) and **time smoothing**. At read time the feed merger already handles both sources (pushed timeline + pulled celebrity posts), so the transition needs no migration; dedupe by post id. Optionally backfill recent posts for followers to improve consistency.`,
            `Take the **chronological candidate set** (e.g. the last 500-1,000 posts from the timeline) and apply **lightweight scoring at read time**:

- A simple **score** combining **recency decay**, **engagement** (likes/comments/shares so far), **author affinity** (how often the viewer interacts with the author), post type (media boosts), and negative signals (muted/seen).
- Precompute per-post engagement and per-pair affinity counters in the background; compute scores with a cheap formula (a weighted sum) and sort; apply diversity rules (don't show 5 posts from the same author in a row) and **filter already-seen** posts.

It yields most of the benefit without a full ML ranking pipeline, and can later be replaced by a model.`,
            `Out-of-order or delayed fan-out means a follower's timeline may receive posts **in a different order than they were created**, or a later post may appear **before** an earlier one.

Mitigation: timelines are **sorted by post timestamp/sequence id (time-ordered IDs like Snowflake)** at **insertion/read** (a sorted set keyed by timestamp), not by arrival order, so order is **eventually correct** even if arrival is jumbled. Accept brief inconsistency (posts appearing slightly later), and use cursors based on timestamp/id for pagination. Strict arrival ordering isn't required for feeds.`,
        ],
        followUps: [
            `The feed read becomes a **merge of the precomputed pushed timeline plus recent posts fetched from each celebrity/pull account the user follows**. With 5,000 follows (say 200 are pull accounts) a naive approach does ~200 lookups per load, which is expensive.

Mitigations: keep **recent-posts lists per celebrity in a cache** (multi-get in parallel), **cap pull sources** per load (only most-engaged or recently active), **cache the merged result** briefly per user, precompute a **pull-merge in the background** for active users, and paginate (load only the top page). Measure p99 and set budgets.`,
            `**Stories** add a second, short-lived content type with different needs: **24-hour TTL** (auto-expiry), **very high write rate** (frequent small posts), strong **recency/ordering and "seen" tracking**, and **media-heavy** storage.

Capacity changes: **more write volume and media bandwidth/storage** (but retained only 24 h, so storage is bounded by TTL), a separate store keyed by author with expiry (TTL indexes), a **stories tray** query (fan-out on read of who has active stories among followees), and extra tracking for views. Estimate it as a **parallel pipeline** to the feed, with its own QPS and storage.`,
        ],
    }),

    "case-study-ecommerce": a({
        beginner: [
            `Because a cart is **just an intention**: most carts are **abandoned** (60-80% never complete checkout). Reserving stock for every add-to-cart would **lock inventory behind customers who never buy**, causing artificial "sold out" states and lost sales.

So inventory is checked at add-to-cart for display, but **only reserved (held) when checkout begins or payment is initiated**, for a limited time.`,
            `- **Optimistic locking:** don't hold anything; at purchase time perform a **conditional update** (§UPDATE stock SET qty = qty - 1 WHERE id = ? AND qty >= 1§ or a version check). If someone bought it first, the update fails and the customer is told it's gone. Good for **low contention**, but the customer may reach the **last step and fail**.
- **Reservation-with-TTL:** **temporarily hold** the units for a customer during checkout (a hold record with an expiry, e.g. 10-15 min); released automatically if not paid. Customers get a **guarantee while paying**; the cost is held inventory and cleanup logic.`,
            `**Search is for discovery**: if the index shows a product available for a few seconds after it sold out (or vice versa), the cost is minor (the user finds out at checkout), and strict consistency would be very expensive at search scale. **Inventory is the source of truth for fulfilment**: errors cause **overselling**, refunds and unhappy customers, so it needs **strong consistency** and atomic updates.

So search uses **eventually consistent, async-updated indexes**, while checkout validates against the **authoritative inventory DB**.`,
        ],
        intermediate: [
            `Customers dislike **filling in an address and payment details only to be told "sold out"** at the last step. Reservation-with-TTL **guarantees availability during checkout**, so the commit step is predictable and conversion is higher.

Optimistic locking is fine for low-demand items but, for popular products, **many customers will lose the race after investing effort**. Reservations convert contention into an explicit, time-bounded hold (with a visible countdown), a better storefront experience.`,
            `The hold should **expire automatically after its TTL** and the units be **returned to available stock**:

- Implement with **TTL records** (a DB row with §expires_at§ + a **sweeper job**, or Redis key expiry events) and make release **idempotent**.
- Clear the hold early if payment **fails or the user cancels/abandons**.
- Handle the race where **payment completes just after expiry** (re-check/reacquire stock; if unavailable, refund or backorder).
- Don't release holds for payments **in flight** without checking status.`,
            `A single mutable status field allows **invalid and ambiguous transitions** (SHIPPED → CREATED), hides history and encourages scattered if/else logic.

An **explicit state machine** (CREATED → PAID → PACKED → SHIPPED → DELIVERED / CANCELLED / REFUNDED) defines **which transitions are legal and which events trigger them**, enforces rules in **one place**, supports **audit history** (transition log), makes **idempotent event handling** and **compensation (saga)** clearer, and is testable (every state/event pair).`,
        ],
        advanced: [
            `A **lost or delayed confirmation callback** leaves the order in "payment pending" while money may have moved. Make the flow **self-healing**:

- Record the payment attempt with an **idempotency key** and state §PAYMENT_PENDING§ **before** calling the PSP.
- On timeout, don't assume failure: **query the PSP's status API** (poll with backoff) or wait for the webhook, and run a **reconciliation job** that finds stale pending payments and resolves them (confirm order, or **refund/void** if inventory/hold expired).
- Webhook handlers are **idempotent**.
- If the payment succeeded but a later saga step failed, run **compensation** (refund, release stock).

Never leave a customer charged without an order or vice versa.`,
            `A flash sale is a **massive-contention, bursty** workload on one SKU:

- Put a **virtual waiting room/queue** in front to admit users at a controlled rate (protect the system).
- Keep the **stock counter in Redis** (atomic §DECR§ with Lua/§INCR§ checks) for the hot SKU rather than the relational DB; hand over successful decrements into a durable **order queue**; reconcile with the DB asynchronously.
- Use **reservation tokens** with short TTLs, **rate limit per user**, a **CDN-cached static page**, and strict **idempotency** to prevent double purchase.
- **Pre-warm** capacity, degrade non-critical features, and **sell-out fast responses** (cache "sold out").
- Beware bots (CAPTCHA, purchase limits).`,
            `A marketplace needs **per-seller inventory and rules**: each seller owns their stock, pricing, fulfilment and payouts.

Changes: **partition inventory by seller/warehouse** (a seller-owned inventory service or integration APIs/feeds, with sync lag handling), **multi-seller carts and orders** (split into **sub-orders per seller** with independent fulfilment and state machines), **payment splitting/escrow and payouts** (marketplace payments, commissions, refunds per sub-order), catalogue **normalisation and moderation**, per-seller **SLAs/ratings**, and stronger **eventual-consistency handling** (seller inventory updates are slower and less reliable than first-party stock).`,
        ],
        followUps: [
            `The risk is **double order/payment for the same cart**. Protect with **idempotency and atomic state transitions**:

- Make checkout operate on a **cart version/checkout session id**; the first request atomically transitions the cart to §CHECKING_OUT§ (conditional update), the second **fails or returns the existing session**.
- Use an **idempotency key** for order creation/payment, and a **unique constraint** (cart id → order id).
- Reservations are **per cart**, so two holds aren't taken twice.

The UI should show "already being processed".`,
            `A flash sale shifts from **average to extreme peak**: e.g. average 200 QPS might become **50-100× for minutes** (tens of thousands of requests/second at the SKU page and checkout), with huge concurrency on one inventory row.

Plan for the **peak**, not the average: **pre-scale/warm** servers, caches and DB connections, add a **waiting room and rate limiting**, serve static content from the **CDN**, move the hot-counter path to an **in-memory store**, test with realistic **load tests**, and de-scope non-essential features. Capacity is sized for the **burst duration and concurrency**, then scaled back.`,
        ],
    }),

    "case-study-booking-system": a({
        beginner: [
            `A booking involves **time ranges and unique resources**, so you must prevent **overlapping reservations** on the same resource (a room, seat, slot), and multiple customers compete **simultaneously** for the same scarce resource. A simple counter (stock) only decrements a number, but bookings must check **range overlap atomically** across possibly many days, handle **temporary holds/expiry**, cancellations, partial availability across multi-night stays, and the check-and-reserve step has to be atomic across **several rows**.`,
            `Two bookings **overlap** if their time intervals intersect on the **same resource**: for half-open ranges [start, end), **A overlaps B if A.start < B.end AND B.start < A.end**.

It matters because the **definition of boundaries** is where bugs live: a stay ending on day X (checkout) and another starting on day X (check-in) is **not** an overlap if end is exclusive; using inclusive/exclusive inconsistently leads to **double bookings or false conflicts**. Define it once (half-open intervals) and use it everywhere (code, DB constraints, tests).`,
            `**Search/availability browsing** can show slightly stale data: a few seconds of staleness just means a user might click something that turns out unavailable, and you re-validate at booking. Strong consistency for search would be extremely expensive at scale.

**Confirmation** commits real-world commitments (money, seat), where a double booking is costly and unacceptable, so it must check the **authoritative state atomically**. So: eventually consistent read path, strongly consistent write path.`,
        ],
        intermediate: [
            `- **Pessimistic locking:** lock the resource/rows (§SELECT ... FOR UPDATE§ or a distributed lock) while checking and booking. Simple correctness, but **holds locks during user think-time** (bad), reduces concurrency, can deadlock.
- **Optimistic locking:** no locks; check availability and **commit with a conditional write/version check**; if another booking slipped in, the commit fails and the user retries. Great at **low contention**, but users can fail late.
- **Reservation-with-TTL:** create a **temporary hold** (with expiry) that makes the resource unavailable to others during checkout/payment, then **confirm** or let it expire. Good UX, bounded lock duration.

Use short DB transactions for the actual write regardless.`,
            `Consumer flows have **human think-time**: users take minutes to enter details and pay. Pessimistic locks held over that time hurt concurrency; optimistic commits make users **fail at the last step** (frustrating, high abandonment).

A **TTL hold** gives the user a **guaranteed window** (e.g. 10 minutes with a countdown), keeps locks short (the hold is a quick write), and **automatically releases** if abandoned. It balances fairness, UX and resource utilisation.`,
            `Index so overlap checks are **index-range lookups**, not scans:

- Use **a composite index on (resource_id, start, end)** and the overlap predicate (§start < :end AND end > :start§), or
- Use **per-resource per-day inventory rows** (one row per room-night): booking a stay decrements/marks all nights in range inside one transaction (**easy to index and lock**, and enforce with unique constraints), or
- Use native **range types with exclusion constraints** (PostgreSQL §tstzrange§ + §EXCLUDE USING gist§) which index and **enforce no-overlap in the DB**.

Combine with a search read model (denormalised availability cache) for browsing.`,
        ],
        advanced: [
            `A crashed client holding a lock would block the resource forever, so **locks must be leases** (with expiry) and fenced:

- Give every lock a **TTL** (Redis §SET NX PX§ or DB lock with §expires_at§); if the holder crashes, it **auto-expires**.
- If processing may exceed the TTL, **renew (heartbeat)**, and use **fencing tokens** so a stale holder's late write is rejected.
- Better: avoid long-held locks entirely; use **short-lived DB row locks** during commit and **TTL reservations** for think-time. Always keep **database constraints** (unique/exclusion) as the final guard.`,
            `- **Hotel (one unit per resource per date range):** model by **room (or room type inventory) × date**; availability is a **range query/decrement across nights**; overlapping ranges are the core invariant.
- **Seat map (flights/events):** the resource is a **specific discrete seat**; booking is a **set of seat ids** (atomically hold several seats together), no range overlaps but **high contention on popular seats**, with a **seat-hold with TTL**, partial-failure handling (all-or-nothing for a group), and real-time **map updates** (WebSocket) as seats get held/sold. Often requires a **queue/waiting room** for on-sales.`,
            `On cancellation (or hold expiry) trigger a **waitlist workflow**:

- Waitlisted customers are stored **ordered (priority/FIFO) per resource/date range** with their requirements.
- A **cancellation event** (outbox/Kafka) triggers a worker that finds the first eligible waitlisted customer whose request now fits, creates a **TTL hold** for them, and **notifies** them (email/push) to confirm within a window.
- If they don't confirm in time, **offer to the next** in line; make steps **idempotent** and atomic (so two cancellations don't offer the same slot twice).
- Define fairness rules and expiry.`,
        ],
        followUps: [
            `It depends on your **interval convention**. Use **half-open intervals [start, end)** so a stay that ends on day X (checkout) and one that starts on day X (check-in) **don't overlap**: the overlap predicate §a.start < b.end AND b.start < a.end§ then returns false for adjacent ranges.

If implemented inconsistently (inclusive on both ends) you'd wrongly block valid back-to-back bookings, or inversely allow a true overlap. Add **boundary tests** (same-day turnover, one-night stays, zero-length ranges) and enforce overlap prevention with a **DB-level constraint** so concurrent requests can't both pass.`,
            `A **popular event sell-out** is a **spike with extreme contention** on a tiny inventory, unlike steady hotel bookings:

- Expect **huge concurrent demand in minutes** (100× normal), so use a **virtual waiting room**, strict **rate limiting**, **in-memory/atomic seat holds**, short TTL holds, queue-based processing, and **bot protection**.
- Capacity is sized for **peak concurrency** and read amplification (seat map refreshes), not daily averages.
- Steady-state hotel bookings are comparatively low-QPS with longer-lived holds and more relaxed latency, so a conventional relational design suffices.`,
        ],
    }),

    "case-study-payment-gateway": a({
        beginner: [
            `If a response is lost (timeout, dropped connection), the client **can't know whether the payment was processed**. Retrying blindly may **charge the customer twice**.

An **idempotency key** (unique per logical payment, reused on retries) lets the gateway **recognise a repeat and return the original result** instead of charging again. It makes retries safe, which is essential in an unreliable network.`,
            `A card payment is a **multi-stage lifecycle**:

- **Authorized:** the issuer approved and **reserved funds** on the card (no money moved yet).
- **Captured:** the merchant **requests the reserved funds** (can be partial/delayed), triggering the actual charge.
- **Settled:** funds are actually **transferred** from the issuer through the network to the merchant's bank (days later).

Others: voided (cancel authorisation), refunded, failed, disputed (chargeback). The gateway models these as a **state machine** with legal transitions.`,
            `Raw card numbers (PANs) are **extremely sensitive**, and storing or even touching them puts you in the heaviest **PCI-DSS** compliance scope with large legal, security and breach liability.

So use **tokenisation**: card details are collected by the **PSP's hosted fields/iframe or SDK** and exchanged for a **token** the merchant stores and uses instead; the gateway (or the PSP's vault) holds the real data in a hardened environment. This drastically reduces scope and risk.`,
        ],
        intermediate: [
            `**New key:**
1. Validate the request and authentication.
2. **Atomically insert the idempotency record** (key, merchant, request hash, status §IN_PROGRESS§) with a unique constraint.
3. Create the payment record (§PENDING§), call the **external processor** (passing the key), and handle the response.
4. Update the payment state and **store the final response** against the key (§COMPLETED§), return it.

**Seen key:** look up the record: if **COMPLETED** → return the **stored response** (no new charge); if **IN_PROGRESS** → return 409/"processing" (or wait); if the **request body differs** → reject (422). Never process again.`,
            `Webhooks (from the PSP) are delivered **at-least-once**: the same event can arrive multiple times (retries after slow responses, duplicate sends) or out of order. A non-idempotent handler could **double-apply** side effects (credit an account twice, ship twice).

Make handlers idempotent by **recording the event id** in a table with a unique constraint **in the same transaction as the effect**, skipping duplicates; make state transitions **conditional** (only move forward), and verify webhook **signatures**. Ack fast and process asynchronously.`,
            `A **Saga** models checkout as a sequence of local steps (reserve inventory → charge payment → create shipment) with **compensating actions** for each.

If **payment succeeds but a later step fails** (e.g. shipping can't be scheduled), the saga runs compensations in reverse: **refund/void the payment**, release inventory, and mark the order failed; all steps are **idempotent and retried** until they succeed. State is persisted so the saga can resume after crashes. No distributed ACID transaction is needed.`,
        ],
        advanced: [
            `This is the **"unknown outcome"** problem: the processor may have charged the card, but the gateway has no record.

Design for it:
- **Write intent first**: persist the payment as §PENDING§ with the idempotency key **before** calling the processor, and pass the **same idempotency key** to the processor (so a retry can't double charge).
- On restart, a **recovery job** finds stale §PENDING§ payments and **queries the processor's status** (by key/reference) to resolve them (mark succeeded/failed), or safely **retries** with the same key.
- Run **reconciliation** with processor reports as a backstop.
Never assume failure after a timeout.`,
            `Run a periodic **reconciliation (settlement matching) job**:

1. Pull the processor's **transaction/settlement reports or API listings** for a period.
2. **Match** them against the gateway's records by reference id/amount/status.
3. Classify **discrepancies**: missing locally (a charge we don't know about → create/inspect), missing at processor (we think paid but not → investigate/void), **status/amount mismatches**.
4. Auto-resolve known patterns (update status, trigger refunds/voids) and **raise exceptions to a review queue** with alerts.
5. Keep an **audit trail** and track discrepancy rates/aging.

It catches everything idempotency and retries missed.`,
            `Introduce a **provider abstraction (adapter per processor)** and a **routing layer**:

- A common §PaymentProcessor§ interface with adapters (Stripe, Adyen...) and a **router** choosing the processor by rules (cost, region, card type, success rate) and **health**.
- **Failover:** on processor outage/timeouts/high error rates (circuit breaker), route new payments to a secondary.
- **Safety:** for ambiguous outcomes, **don't automatically retry on another processor** (risk of double charge); first resolve the status or use per-processor idempotency; failover only for failures known to be definite (declined by outage before processing).
- Per-processor reconciliation and tokens (token vault portability), and consistent internal state machine.`,
        ],
        followUps: [
            `It **reintroduces the double-charge risk**: the gateway sees the retry as a **brand-new payment** with a new key and processes it again, producing duplicates despite the idempotency design.

Defences: document and enforce that keys are **stable per logical payment** (generated once and persisted before first send); add **secondary dedupe heuristics** (same merchant + order reference + amount + card token within a short window → flag/block as potential duplicate), enforce a **unique constraint on the merchant's order reference**, alerts on suspicious duplicates, and reconciliation to detect and refund them.`,
            `**High-value B2B:** low volume, huge amounts → prioritise **correctness, auditability, manual review/fraud checks, strong consistency, longer settlement flows** and compliance; **reliability** targets are about never being wrong (zero loss/double charge), with relaxed throughput, richer reconciliation and approvals.

**High-volume low-value consumer:** massive **throughput and low latency**, high availability, aggressive **autoscaling**, rate limiting, fraud scoring at speed, and tolerance for small automated corrections. Capacity numbers (QPS, storage), failover design, and review processes differ by orders of magnitude.`,
        ],
    }),

    "case-study-ride-sharing": a({
        beginner: [
            `A plain B-tree index on (lat, lng) can efficiently filter **one dimension** but not "**nearby in 2D**": a range on latitude returns a long horizontal strip of the globe, and then longitude must be filtered across it; the combined 2D proximity query degenerates into big scans. Also, **distance** isn't a simple index range.

Geospatial problems need **spatial indexes** (geohash, quadtree/S2/H3 cells, R-tree) that map 2D locations to **cell ids**, so "drivers near me" becomes lookups of a few neighbouring cells.`,
            `**Drivers send location updates continuously** (every 3-5 seconds) for **all active drivers**, so with 1M active drivers you get **~200-300K writes per second** of tiny updates, far more than ride requests (a few thousand per second). These writes must be **ingested, indexed spatially and kept fresh**, which dominates the scaling and storage design (in-memory geo-index, streaming ingestion, sharding by geography).

Ride requests are comparatively rare events with heavier but fewer operations.`,
            `**Surge pricing** adjusts fares upward in areas where **demand exceeds supply**, to (1) **attract more drivers** to those areas and (2) **reduce demand** from price-sensitive riders, rebalancing the marketplace and reducing wait times.

Mechanically: split the map into cells, compute a **demand/supply ratio** per cell over a short window, and map it to a **price multiplier** (with caps, smoothing and transparency to the rider before confirming).`,
        ],
        intermediate: [
            `- **Geohash:** encodes lat/lng into a **string/integer where shared prefixes mean nearby** (fixed grid at each precision). Simple, works with any key-value/sorted index (prefix queries); drawbacks: **edge/boundary effects** (neighbours across cell borders need neighbour-cell queries) and uniform cell sizes (uneven density).
- **Quad-tree:** recursively **subdivides space adaptively**: dense areas split into smaller cells. Handles **uneven density** well, good for in-memory trees; more complex to update/distribute and rebalance.

Many production systems use hierarchical cell systems (**S2, H3**) which are geohash-like but with better properties.`,
            `**Pure nearest-driver** maximises rider ETA but can be **unfair and inefficient**: drivers just finishing near a busy centre get most rides while others far away starve; **long idle times** reduce satisfaction/retention, and greedy choices can make the **global system less efficient** (a slightly farther driver may be a better overall match when considering other pending requests).

**Fairness-aware / batched matching** (assign by waiting time, utilisation balance, or global optimisation in short batches) improves **driver earnings fairness, retention and overall throughput**, at the cost of slightly longer ETAs for some riders.`,
            `Surge depends on **aggregated demand/supply over areas and time windows**, which is **expensive and noisy** to compute per request, and must be **consistent**: two riders next to each other shouldn't see different multipliers, and the price must be **stable** during a session.

So a **background job** (every 30-60 s) aggregates requests/available drivers per cell (streaming), computes smoothed multipliers, and **publishes them to a fast lookup store (cache)**. Ride requests just **read the current multiplier**: cheap, consistent and resistant to flapping.`,
        ],
        advanced: [
            `Model the trip as a **persisted state machine** (REQUESTED → MATCHED → DRIVER_ARRIVING → IN_PROGRESS → COMPLETED / CANCELLED), driven by events, **not by the live connection**.

For connection drops mid-trip: the **server keeps the trip state** and continues; the driver/rider app **reconnects and resyncs** the latest state; use **heartbeat timeouts** (a few missed pings) only to **flag** "driver offline", not end the trip. Record **GPS from the phone locally** and upload when back online, so fare calculation uses the full route. Define timeouts for reassignment (if the driver disappears before pickup) and handle edge cases (idempotent transitions, duplicate events).`,
            `Scale ingestion horizontally and **partition by geography**:

- **Stateless ingestion gateways** receive updates over lightweight protocols (UDP/MQTT/WebSocket), publish to **Kafka partitioned by geo cell (or driver id)**.
- **Stream consumers** update an **in-memory geo-index** (Redis Geo / custom service) sharded by region; keep only the **latest location per driver** (overwrite, no history in the hot path); asynchronously archive history to cheap storage for analytics.
- Reduce load with **adaptive update rates** (slower when stationary), **batching/compression**, and client-side filtering.
- Scale each region independently (cell-based architecture).`,
            `**Pooling** turns matching from "pick the nearest driver" into a **combinatorial optimisation**:

- Consider **route overlap and detour limits**: for each candidate rider-pair/driver, compute **insertion costs** (added time/distance for existing riders), and constraints (max detour, seats, time windows).
- Matching moves from per-request greedy to **batched assignment (a few seconds window)** using heuristics or optimisation (bipartite matching/insertion heuristics/ILP).
- Needs **routing/ETA service calls** at scale, **dynamic re-matching** as new riders appear, fare splitting, and more complex state machine (multi-stop trips).`,
        ],
        followUps: [
            `Prevent double assignment with **atomic driver reservation**: when an offer is sent, **mark the driver as "offered/locked"** using an **atomic conditional update** (compare-and-set in Redis/DB: §AVAILABLE → OFFERED§ for ride A); the second matching attempt sees the driver is **no longer available** and picks another.

Use **TTL on the offer** (if the driver doesn't respond in ~10-15 s, release and offer to the next), idempotent accept handling, and a **single owner (shard) per driver** so the decision is serialised.`,
            `**Dense small city:** many drivers in a small area, so choose **finer cells** (higher geohash/H3 resolution) and expect **high contention per cell**, but fewer cells overall; capacity is driven by **update rate and concurrent requests in the same dense cells**.

**Sprawling low-density region:** few drivers per cell, long distances, so use **coarser or adaptive cells** (quad-tree/variable resolution) and **wider search radii** (query more neighbour rings), with longer ETAs and sparse supply. Indexing must adapt to density, and capacity is dominated by geographic distribution, not total counts.`,
        ],
    }),

    "case-study-real-time-analytics": a({
        beginner: [
            `Raw event tables are **huge (billions of rows)**, and aggregating them on every load means **scanning and computing across massive data** (seconds to minutes), which is **slow and expensive**, can't serve many concurrent viewers, and wouldn't be "real-time".

Instead, **pre-aggregate**: a stream processor continuously updates **small rollup tables / materialised views** (counts per minute, per dimension), and the dashboard reads those **tiny, fast aggregates**.`,
            `- **Tumbling window:** **fixed-size, non-overlapping** time buckets (every 1 minute: 12:00-12:01, 12:01-12:02). Each event belongs to **exactly one** window. Simple, cheap: "events per minute".
- **Sliding window:** **fixed-size windows that move continuously** (last 5 minutes, recomputed every 10 s), so windows **overlap** and an event belongs to several. Gives smoother "rolling" metrics but costs more computation/state.

(There are also session windows, grouped by activity gaps.)`,
            `For a live dashboard **speed and cost matter more than the last decimal**: an approximate unique-visitor count of 1.02M vs 1,020,317 is equally useful to a human, and approximation lets you use **tiny, bounded memory** and fast mergeable sketches (HyperLogLog, Count-Min) instead of storing every distinct item or exact counts across a huge stream.

Exact counts are needed only where money or correctness is involved (billing).`,
        ],
        intermediate: [
            `HyperLogLog hashes each element to a uniform bit string and tracks, in **many small registers (buckets chosen by the first bits)**, the **maximum number of leading zeros** seen. A hash with many leading zeros is rare (probability 2⁻ᵏ), so the **largest observed run implies roughly how many distinct elements** were seen. Averaging (harmonic mean) across registers reduces variance.

It needs only **~1.5 KB for billions of items** with ~1-2% error, is **mergeable** (take register-wise max), and never stores the elements themselves.`,
            `A **Count-Min Sketch** uses a 2D array of counters with **d rows, each with its own hash function**. To add an item, **increment one counter in each row** (at that row's hash position). To estimate frequency, **take the minimum of the d counters** the item maps to.

Collisions can only **overcount** (never undercount), and the minimum reduces the chance of a bad collision. **Trade-off:** a small fixed memory and fast updates in exchange for **approximate counts with one-sided error** (overestimates), controlled by width (error) and depth (confidence); great for heavy hitters/top-K, not for exact rare-item counts.`,
            `Dashboards need **fast, indexed, concurrent reads**, while stream processors are built for **continuous computation** with internal state that **isn't a query engine** (no ad hoc lookups, scaling issues if every viewer queries it, state may be mid-update).

Writing results to a **materialised view/serving store (Redis, ClickHouse, Druid, Pinot)** **decouples** compute from serving: the dashboard queries a stable, optimised, scalable store; processors can restart/scale/reprocess without affecting readers; and historical data and different query patterns are supported.`,
        ],
        advanced: [
            `- **Lambda architecture:** two paths: a **batch layer** (accurate, reprocesses all data) plus a **speed/stream layer** (fast, approximate) with a **merge at query time**. Gives accuracy and low latency, but **two codebases** to maintain and keep consistent.
- **Kappa architecture:** **only streaming**: everything is a stream; to reprocess, **replay the log (Kafka)** through the same code. Simpler (one pipeline), but replay at large scale/long history can be heavy and requires a durable log with long retention.

Choose **Kappa** when your stream engine can produce accurate results and you can replay (modern Flink/Kafka setups), the typical modern default; choose **Lambda** if you have separate batch needs (complex historical ML/backfills) or tools that favour batch accuracy.`,
            `Use **separate pipelines/paths by requirement**:

- **Exact metrics (billing):** process with **exactly-once semantics** (Flink checkpoints + transactional sinks or idempotent upserts), store **raw immutable events** in durable storage, compute from a **deduplicated ledger**, **reconcile** with a batch job, and keep audit trails. Don't use sketches.
- **Approximate metrics (dashboards):** use the cheap, fast sketch/windowed pipeline.

Same ingested stream, **different guarantees and sinks** for each use. Label which numbers are exact vs estimated.`,
            `Scale **horizontally** at each stage:

- Increase **Kafka partitions** (by a key with good distribution) and **parallelism of Flink/Spark tasks** (one task per partition), adding nodes (autoscaling).
- Reduce load with **pre-aggregation near the source** (local combiners, map-side aggregation), **batching**, and **sampling** for low-value streams.
- Handle **skew** (hot keys) with key salting/two-stage aggregation.
- Scale state backends (RocksDB, incremental checkpoints), and the **serving store** (shard/replicate).
- Add **back-pressure** and monitoring of consumer lag and watermarks.`,
        ],
        followUps: [
            `If the processor **falls behind**, events are processed **late** relative to their event time. Accuracy depends on how time is handled:

- With **event-time processing and watermarks**, windows still compute **correct values** once the backlog is processed (allowed lateness), but **results are delayed** and dashboards show stale numbers temporarily.
- With **processing-time windows**, the backlog gets bundled into the wrong windows: **spikes and wrong values**.

Use event time, handle **late data** (allowed lateness/updates to prior windows), monitor lag, scale out to catch up, and show data freshness on the dashboard.`,
            `- **"Per calendar day":** use **tumbling windows aligned to the day boundary (in the right timezone)**, updated incrementally, with care for **late events** and daylight-saving/timezone handling; results finalised after the window closes (plus lateness).
- **"In the last 60 seconds":** use a **sliding window** (or a ring buffer of small tumbling buckets e.g. 1 s buckets summed over 60) recomputed continuously, with higher state/compute cost and approximate boundaries.

Calendar windows are about **correct finalised totals**; rolling windows about **freshness and smoothness**.`,
        ],
    }),
};
