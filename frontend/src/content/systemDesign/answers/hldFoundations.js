import { a } from "./util";

// Model answers for the "HLD Foundations" module. Arrays align by index with
// each topic's interviewQuestions (beginner / intermediate / advanced / followUps).
export const answers = {
    "requirements-and-scope": a({
        beginner: [
            `Because the **same prompt can imply wildly different systems**. "Design a chat app" could mean 1:1 messaging for 1,000 users or a WhatsApp-scale platform with groups, media and end-to-end encryption. Starting to draw boxes before knowing scale, features and constraints means solving the wrong problem.

Clarifying questions also:
- Show **structured thinking** and ownership, which interviewers grade explicitly.
- Cheaply expose assumptions *before* they get baked into the design.
- Let you **shrink the problem** to a must-have core that fits in 45 minutes.

Do it in the first 3-5 minutes, restate the problem in your own words, and write down the agreed scope.`,
            `**MoSCoW** is a prioritisation scheme:

- **M**ust have: the system is useless without it (send/receive a message).
- **S**hould have: important, but there is a workaround (delivery receipts).
- **C**ould have: nice to have if time allows (typing indicators).
- **W**on't have (this time): explicitly out of scope (voice calls, message search).

In an interview it forces a **short must-have list (3-5 items)** to design properly, and the "Won't" list shows deliberate scoping instead of forgetfulness.`,
            `**Changes architecture:** "Do users need to see messages in real time, or is a refresh fine?" Real time implies WebSockets/long-lived connections and a presence layer; refresh-based could be plain REST polling.

**Does not change it:** "Should the sign-up button be blue?" or "Do we need dark mode?" These affect UI only.

A good clarifying question is one where **the two possible answers lead to different designs** (read-heavy vs write-heavy, strong vs eventual consistency, global vs single region, scale in the thousands vs hundreds of millions). If both answers lead to the same design, don't spend time on it.`,
        ],
        intermediate: [
            `Treat it as an invitation to **make and declare assumptions**, not a blank cheque.

1. Say: "I'll state my assumptions; please correct me." Then list: users/scale (e.g. 10M DAU), read:write ratio, core features, latency and availability targets.
2. Propose a **must-have scope** and a "won't have" list, and ask for a quick yes/no.
3. Pick sensible defaults (the typical interpretation of that product) and proceed.

This shows leadership and keeps momentum; the interviewer can still redirect you cheaply. Silence or endlessly asking more questions is the failure mode.`,
            `Explicit out-of-scope items show **control, not weakness**:

- It proves you **recognised** the feature and deliberately deferred it ("I'm excluding search and analytics so I can go deep on delivery guarantees").
- It **protects your time** in a 45-minute session and prevents the interviewer from expecting a design for everything.
- It documents boundaries for a real project, avoiding **scope creep** and surprise requirements.
- It invites correction early if you excluded something essential.

Say it out loud and, where relevant, note where the design could extend to cover it later.`,
            `Stop when **additional answers would no longer change the core architecture** and you can state: users/scale, core use cases, key NFRs (latency, availability, consistency), and constraints.

Rules of thumb:
- About **3-6 high-impact questions**, grouped (functional, scale, constraints), in roughly **3-5 minutes** of a 45-minute interview.
- If you catch yourself asking about details that won't alter the design, move on.
- Summarise what you heard and **state assumptions** for anything still unknown; then proceed. You can revisit if new information appears.`,
        ],
        advanced: [
            `You can't predict the changes, but you can make the **likely axes of change cheap**:

- **Modular boundaries** (clear modules/bounded contexts) so a change touches one area.
- **Stable interfaces and versioned APIs** between components.
- **Configuration and feature flags** instead of hard-coded rules; data-driven rules.
- **Extensible data models** (e.g. nullable/optional fields, schema evolution, event versioning) and avoiding premature irreversible decisions like exact shard keys.
- **Asynchronous events** so new consumers can be added without touching producers.
- Keep **cheap-to-reverse choices** where uncertainty is high, and record assumptions and ADRs.

Don't over-engineer: pay the flexibility cost only where change is plausible (pricing rules, notification channels, payment providers), not everywhere.`,
            `**10× growth in 12 months** changes *what you build first* and *what you leave room for*:

- Pick **horizontally scalable, stateless** components from day one; choose a **shardable data model** (a partitionable key) even if you start with a single DB.
- Plan the **growth path** (single DB → replicas → shard), with capacity numbers at each stage, and design **migration paths**, not the final system.
- Invest earlier in **observability and load testing** so you see bottlenecks before users do.
- Avoid choices that are hard to change at scale (global unique ids, cross-entity joins, hard-coded single region).

**Fixed, known user base:** a simpler architecture (a well-run monolith with one primary and a replica) is correct, and over-engineering is the main risk. Ask "what does 10× change first?" and design to that.`,
        ],
        followUps: [
            `Handle it **openly and quickly**; recovering well is itself a positive signal.

1. **Say it**: "That changes an assumption I made; let me adjust."
2. Identify **exactly what depends** on that assumption (data model? consistency? scale?) rather than redrawing everything.
3. Salvage the parts that still hold (API, components), and **rework only the affected pieces**.
4. State the new trade-off aloud ("with eventual consistency I can drop the lock service").

Avoid defending the old design or silently patching it. Interviewers often plant a surprise precisely to see this reaction.`,
            `A **2-week sprint** changes the must-have list toward **the thinnest end-to-end slice that delivers value and can be shipped and observed**:

- Prefer **boring, existing technology** the team already runs; fewer new components.
- Cut anything requiring new infrastructure (multi-region, custom streaming, ML ranking) unless it is the core value.
- Include **operability basics** (logging, metrics, a rollback path) because you'll own it in production.
- Defer scale features; leave **seams** (interfaces, config) for them.

In a 45-minute interview you optimise for **showing breadth and depth of design**; in a sprint you optimise for **delivering and learning**.`,
        ],
    }),

    "functional-vs-nonfunctional": a({
        beginner: [
            `- **Functional requirement:** *what* the system does (a user-visible capability). Example: "a user can upload a photo and share a link."
- **Non-functional requirement (NFR):** *how well* it does it, a quality attribute. Example: "the link must open in under 200 ms at p99, with 99.95% availability."

Functional requirements shape APIs and the data model; NFRs (latency, availability, durability, consistency, scalability, security, cost) shape the **architecture**. A good requirement is **measurable**.`,
            `**p99 latency** is the value that **99% of requests are faster than**; the slowest 1% are slower. If p99 is 800 ms, one in a hundred requests takes at least 800 ms.

Why it beats the average:
- **Averages hide the tail.** A few 10-second requests barely move the mean but ruin real users' experience.
- A single page load may fan out to many calls, so the **chance of hitting at least one slow call grows** (tail latency amplification).
- Heavy users issue the most requests, so they meet the tail more often.

Track p50, p95 and p99 (and sometimes p99.9), and define SLOs on percentiles, not averages.`,
            `Downtime per year = (1 − availability) × 525,600 minutes:

- 99% → ~3.65 **days**
- 99.9% ("three nines") → ~8.8 **hours**
- 99.99% ("four nines") → ~**52.6 minutes**
- 99.999% → ~5.3 minutes

So 99.99% leaves about **4.4 minutes per month**, meaning you can't rely on manual recovery: you need redundancy, automatic failover and zero-downtime deploys. Each extra nine usually costs roughly an order of magnitude more effort and money.`,
        ],
        intermediate: [
            `Because architecture is driven by **NFRs and scale**, not features. A "photo sharing" app for 5,000 office employees can be a single server plus a managed database. The same feature list at 500M users needs a CDN, object storage, sharding, async processing, multi-region replication and a very different consistency story.

Differences that change the design: **traffic volume and read:write ratio**, **latency targets**, **availability and durability** requirements, **consistency** needs (a bank vs a feed), **data size**, **security/compliance**, and **budget**. This is why you must pin down NFRs before drawing the architecture.`,
            `- **Availability** = the system **responds** when asked (uptime).
- **Durability** = data, once acknowledged, is **never lost**.

**Available but not durable:** an in-memory cache or a store with async replication that always responds, but loses the last few writes if the node crashes.
**Durable but not available:** a system that writes safely to disks on three nodes but refuses requests during a partition or maintenance to protect consistency (a CP database).

A payments ledger prioritises durability (and consistency); a session cache prioritises availability and can tolerate loss.`,
            `"Scalable" is **vague and untestable**: scalable to what, in what dimension, and with what latency? A usable NFR is **specific and measurable**:

> "Support 20,000 requests/second at peak with p99 latency under 300 ms, and scale linearly to 5× by adding nodes without downtime."

It names the **load, the quality target, and the growth mode**. Always give numbers, percentiles and conditions, so the requirement can drive design choices and later be verified with a load test.`,
        ],
        advanced: [
            `During a **network partition**, nodes can't talk to each other. The system must choose:

- **Consistency (C):** reject or delay requests that can't be confirmed across replicas, so everyone sees the same data, but **availability drops**.
- **Availability (A):** keep serving, possibly stale or conflicting data, so **consistency is weakened**.

So "always correct" and "always responsive" become **directly conflicting NFRs** once partitions occur (and partitions are unavoidable). Choosing CP vs AP is therefore a business decision: bank balance → consistency; shopping cart or like counter → availability. Outside partitions, the trade becomes latency vs consistency (PACELC).`,
            `The feature is the same ("increment a counter"), but the **cost of being wrong** differs:

- **Banking ledger:** correctness is paramount. Prioritise **strong consistency, durability, auditability and exactly-once effects**; accept higher latency and lower availability during failures. Use ACID transactions, synchronous replication, idempotency keys.
- **Social media like-count:** being off by a few likes is harmless. Prioritise **availability, low latency and throughput**; accept **eventual consistency** and approximate counts. Use sharded or buffered counters, async aggregation, caching.

Ordering NFRs per use case (and writing down what you're *willing to sacrifice*) is exactly what interviewers want to see.`,
            `**Designing an SLA:** start from user impact, define **SLIs** (what you measure: successful requests/total, latency), set **SLOs** (internal targets, e.g. 99.95%) tighter than the external **SLA** (e.g. 99.9%, with penalties), and use an **error budget** to balance reliability and shipping speed.

**Stricter SLA (99.9% → 99.99%)**: allowed downtime falls from ~8.8 hours to ~53 minutes a year, so you need:
- Elimination of single points of failure, **multi-AZ** and often **multi-region** active-active designs.
- **Automated failover** (humans are too slow), health checks, redundancy at every tier.
- Zero-downtime deploys, canaries, feature flags, safe schema migrations.
- Careful dependency management: the system can be no more available than the **product of its hard dependencies** (use timeouts, fallbacks, graceful degradation).
Cost and complexity grow steeply, so confirm the business really needs the extra nine.`,
        ],
        followUps: [
            `Explain that CAP says: when a **partition happens** you can't have both. Then turn it into a **choice by scenario**:

- "Which operations must never return stale data? (e.g. payments, inventory decrement) Those become CP: during a partition they fail or wait."
- "Which can be stale or merged later? (profile views, feeds) Those stay AP."

Offer a **mixed design** (strong consistency for money, eventual for everything else), explain the user-visible effect ("sometimes you'll see an error and retry" vs "sometimes data is seconds old"), and point out that "both, always" is only achievable when the network never fails, which isn't real life.`,
            `The **internal admin tool** (tens of users, business hours) can accept lower availability (say 99%), simple infrastructure, a single region, minute-level latency and manual recovery. Security and auditability may matter more than scale.

The **global customer-facing product** needs high availability (99.95%+), multi-region deployment, strict p99 latency budgets, CDN/caching, autoscaling, DDoS protection, localisation and data-residency compliance, plus rigorous observability.

Same feature, but the NFR targets (and thus cost, redundancy and operational maturity) differ by orders of magnitude, so always ask who the users are and what failure costs.`,
        ],
    }),

    "capacity-estimation": a({
        beginner: [
            `**Back-of-the-envelope estimation** is a rough, order-of-magnitude calculation of load and resources: requests per second, storage per year, bandwidth, number of servers.

It comes first because it **drives design decisions**: 50 requests/s fits a single database; 50,000 requests/s demands caching and sharding. It is fast (minutes), cheap, and catches "this won't fit" problems before you invest in a design. The goal is the **right magnitude** (10× matters, 20% doesn't), not precision.`,
            `Because the answer only needs to be **right within an order of magnitude**, and clean numbers make mental maths fast and error-free: one day is about 100,000 seconds (really 86,400), 1 KB ≈ 10³ bytes, 1 million = 10⁶.

Exact figures add false precision: your inputs (DAU, actions per user, payload size) are guesses anyway. Using powers of ten/two keeps the focus on **what matters** (is it 10² or 10⁵ QPS?) and lets you compare against known reference numbers quickly. Always state the assumptions so they can be challenged.`,
            `A **peak factor** is the ratio between peak and average traffic (commonly 2-3×, much higher for events like a sale or a match). Traffic is not flat: usage clusters in the evening, at launches or after notifications.

A system sized for the **average** will be overloaded at the peak, causing latency spikes, errors and outages precisely when it matters most. So: compute average QPS, multiply by the peak factor, and **provision for peak** (plus headroom, typically 20-50%) while using autoscaling to avoid paying for it all day.`,
        ],
        intermediate: [
            `Chain the numbers and show every assumption:

1. **Daily writes:** users × DAU% × writes per user per day (e.g. 100M users × 10% = 10M DAU × 5 writes = 50M/day).
2. **Bytes per record:** payload + metadata + indexes (e.g. 1 KB) → 50M × 1 KB = **50 GB/day**.
3. **Retention:** × 365 × years (e.g. 5 years) ≈ **90 TB**.
4. **Replication:** × 3 copies ≈ **270 TB**, plus headroom (30-50%) and backups.
5. Sanity check: does this fit one node (no) or need sharding (yes)?

Mention media separately (object storage) and growth rate, since users usually increase over time.`,
            `NFRs (latency target, availability, consistency, retention) **define what you must size for**; estimation then turns them into numbers (QPS, storage, bandwidth). Only with those numbers can you **justify the architecture**: whether one SQL database suffices or you need replicas, a cache and sharding.

If you choose a database first, you'd be picking technology without evidence. The correct order: requirements → NFRs → estimation → architecture and technology choices, which are then validated against the numbers.`,
            `A scheduled promotion means traffic is **spiky and predictable**, so average QPS is the wrong sizing basis.

- Ask for the **expected peak** (e.g. 20× at 9 a.m. when the promo starts) and its duration.
- Size for the peak or use **pre-scaling** (scale up before the event) and **load shedding** / queueing for overflow.
- Use **CDN and caching** to absorb read spikes, a **waiting room** or rate limit for extreme bursts, and **pre-warm caches**.
- Load-test at the peak level.

State: "500 QPS average, but 10,000 QPS for ten minutes at promo time; I'd design for the peak and scale back afterwards."`,
        ],
        advanced: [
            `**Smooth, predictable daily cycles:** estimate average and a peak factor (2-3×), use **autoscaling** on a schedule plus metrics, and plan capacity from historical curves.

**Bursty, unpredictable traffic (breaking news):** peaks can be 10-100× and arrive in seconds, faster than autoscaling reacts. Design for:
- **Headroom and over-provisioned baseline** for critical paths, plus fast scaling.
- **Edge caching/CDN** so spikes mostly hit cache (read-heavy news).
- **Queues and load shedding** for writes; graceful degradation (serve a cached or simplified page).
- **Rate limiting** and backpressure to protect backends.
- Elastic or serverless components, and load tests of the worst plausible burst.

The estimate shifts from "average × factor" to "**worst credible burst and how you survive it**".`,
            `If you assume a **read-heavy 100:1** ratio, you'll invest in caches, replicas and CDNs. If the real ratio is closer to **1:1** (a logging, telemetry or messaging workload), caching barely helps: every write must reach durable storage, and the bottleneck becomes **write throughput, replication and disk I/O**.

Consequences: caches with low hit ratios add cost and staleness bugs, while the actual problem (write path, indexes, single primary) is neglected. So estimate the read:write ratio explicitly, validate it with the interviewer or real data, and design the write path (batching, partitioning, LSM-tree stores, queues) accordingly.`,
            `Rough thresholds that map numbers to architecture:

- **Hundreds to a few thousand QPS, GBs-to-low-TBs:** a **single relational DB** (with good indexes) is fine.
- **Read-heavy beyond one node's capacity (e.g. 5-20k QPS reads):** add a **cache** and **read replicas**.
- **Write-heavy beyond what one primary handles, or data beyond one machine's disk (tens of TB):** **sharding/partitioning** (or a distributed store).

Always show the arithmetic ("peak writes 8k/s exceeds a single primary's ~5k/s comfortable limit, so we shard by user id"). Prefer the simplest design that meets the numbers with headroom.`,
        ],
        followUps: [
            `Don't rebuild; **find the bottleneck and scale it incrementally**:

1. Instrument and measure the real traffic and bottlenecks.
2. Apply the cheapest fixes first: caching, query/index tuning, vertical scale, read replicas.
3. Scale horizontally the stateless tier; introduce queues for spikes.
4. If needed, **partition** the dominant data (by a key) behind an abstraction so you can migrate gradually (dual-write, backfill, switch reads).
5. Use **feature flags and canaries** for each step.

Good designs have **seams** (clear service/data boundaries) so the part that was mis-estimated can be replaced without touching everything.`,
            `Present it as a **range with assumptions**, not a single number: "Between 3,000 and 6,000 requests/second at peak, assuming 10M DAU and 5-10 requests per user per day."

- State **which assumptions dominate** the uncertainty and how you'll validate them (pilot data, similar systems, load tests).
- Explain the **decision it supports** ("either number leads to the same architecture, sharding isn't needed yet") so precision isn't required.
- Plan **headroom and checkpoints**: "we'll revisit after two weeks of production data."

Stakeholders usually need confidence in the decision, not a fake exact figure.`,
        ],
    }),

    "networking-basics": a({
        beginner: [
            `**TCP** is connection-oriented and **reliable**: a handshake, ordered delivery, retransmission of lost packets, flow and congestion control. **UDP** is connectionless and **best-effort**: no handshake, ordering or retransmission, so lower overhead and latency.

It matters because it dictates the **trade-off between correctness and timeliness**: use TCP when every byte must arrive in order (HTTP, databases, file transfer), UDP when a late packet is worthless and you prefer speed (live audio/video, gaming, DNS queries, QUIC building its own reliability).`,
            `- A **forward proxy** sits in front of **clients**, forwarding their requests to the internet (hides the client, enables filtering/caching in corporate networks).
- A **reverse proxy** sits in front of **servers**, receiving client requests and forwarding them to backends (hides the server, adds TLS termination, caching, compression, load balancing, rate limiting; e.g. NGINX, Envoy).

Memory aid: a forward proxy **represents the client**; a reverse proxy **represents the server**.`,
            `1. The app asks the OS **stub resolver**, which checks local caches (and the hosts file).
2. On a miss it asks a **recursive resolver** (ISP or public like 8.8.8.8), which checks its own cache.
3. The resolver queries a **root server** (which points to the TLD servers), then the **TLD server** for ".com" (which points to the domain's nameservers), then the **authoritative nameserver**, which returns the IP.
4. The answer is **cached** at each layer for the record's **TTL** and returned to the client.

Record types: A/AAAA (address), CNAME (alias), MX, NS, TXT.`,
        ],
        intermediate: [
            `For live calls, **timeliness beats completeness**. With TCP, a lost packet blocks all later data until it is retransmitted (**head-of-line blocking**), so audio freezes then bursts. A short glitch is better than a delay.

With UDP the application decides: skip the lost frame, use **forward error correction**, jitter buffers and adaptive bitrate (as WebRTC/RTP do). Retransmitting a packet 200 ms late is useless since the moment has passed. UDP also has less per-packet overhead and no connection setup.`,
            `- A **load balancer** distributes traffic across **identical backend instances** to scale and provide availability (L4 or L7).
- An **API gateway** is a **smart front door** for APIs: authentication, rate limiting, request routing/aggregation, versioning, transformation, usage metrics, and it routes to **different services**.

A system needs both when it has many services and many instances: the gateway handles cross-cutting API concerns and routes to a service, and each service sits behind a load balancer (or service mesh) that spreads requests across its instances. Many products combine both roles.`,
            `Opening a connection is expensive: **TCP handshake (1 round trip) + TLS handshake (1-2 round trips)** before the first byte of data, plus slow-start congestion windows on new connections. With a 100 ms RTT that's 200-300 ms of pure setup.

**Keep-alive** reuses a connection for many requests, and **connection pooling** keeps ready connections so each request skips the handshake and benefits from an already-warm congestion window. For HTTPS it saves the costly TLS negotiation (also helped by session resumption and HTTP/2 multiplexing). It's a cheap, large latency win, especially for service-to-service calls and databases.`,
        ],
        advanced: [
            `A **layer-4** balancer sees only **IP addresses and ports**, so it can forward connections but treats all traffic on a port alike.

A **layer-7** balancer **terminates the connection and understands HTTP**, so it can route by **URL path, host, headers, cookies or method**, do canary/A-B routing, rewrite requests, terminate TLS, apply WAF rules, and make smart decisions based on content.

The cost: it must parse requests (CPU), usually terminate and re-establish TLS, and add a hop and some **latency and per-request overhead**; it also scales less cheaply than L4 (which can use fast packet forwarding). Common design: L4 in front for raw throughput, L7 behind for routing.`,
            `**DNS TTL** is a cache hint, and **many resolvers and clients ignore or extend it** (browsers, JVM caches, ISPs). Even with a 30-second TTL, some clients keep using a dead IP for minutes. DNS changes are inherently slow and unpredictable, so DNS failover can't be sub-second.

**Sub-second failover alternatives:**
- **Anycast** IPs: the same IP is advertised from multiple locations, and routing shifts automatically.
- A **floating/virtual IP** (VRRP, keepalived) or a **load balancer** that health-checks backends in milliseconds and removes unhealthy ones.
- **Client-side load balancing/retries** with multiple endpoints.
Use DNS for coarse region routing, and the LB/anycast layer for fast failover.`,
            `A solid path (client → server):

1. **DNS** with **geo/latency-based routing** (e.g. Route 53) returns the **nearest region**, and anycast/CDN edge IPs where possible. *Reduces latency; health checks add resilience.*
2. **CDN / edge** terminates **TLS** close to the user (shorter handshake RTT) and caches cacheable responses.
3. **Global/regional L7 load balancer / gateway** performs auth, rate limiting and routing; **L4/L7 LB** spreads traffic across instances in multiple **AZs**, with health checks.
4. **Reverse proxy / service layer** with keep-alive and connection pooling to backends; HTTP/2 or gRPC internally.
5. Data replicated per region.

Mention TLS session resumption, HTTP/3, retries/timeouts, and failover to another region on health-check failure.`,
        ],
        followUps: [
            `Scale it **horizontally and in layers** without a new single choke point:

- Run **multiple proxy instances** behind an **L4 balancer or anycast/ECMP** (cheap and fast), keeping the proxies **stateless**.
- Use **DNS round-robin or geo-routing** to split across clusters or regions.
- Offload work: **TLS termination on hardware or dedicated nodes**, caching, compression; tune connection reuse.
- Push traffic away from the proxy: **CDN** for static/cacheable content.
- Autoscale on connection count/CPU.

The principle: the proxy becomes a **horizontally scaled tier** itself, with a simpler, higher-throughput layer (L4/anycast) in front.`,
            `**QUIC/HTTP-3** runs over UDP but provides **reliable, ordered streams, built-in TLS 1.3, and faster connection setup** (often 0-1 RTT). It also removes TCP's **head-of-line blocking** across streams (a lost packet only delays its own stream) and supports **connection migration** (a phone moving from Wi-Fi to cellular keeps the connection).

So the old "reliable = TCP, fast = UDP" rule blurs: for modern web APIs, particularly on lossy mobile networks, QUIC gives reliability **and** lower latency. Trade-offs: UDP may be rate-limited or blocked by some networks (fallback to TCP), more CPU (user-space implementations), and less mature tooling.`,
        ],
    }),

    "api-design": a({
        beginner: [
            `An operation is **idempotent** if repeating it produces the **same server state** as doing it once. By HTTP semantics, **GET, HEAD, OPTIONS, PUT and DELETE are idempotent** (also "safe" for GET/HEAD/OPTIONS, which don't change state). **POST is not**, and **PATCH may not be**.

Why it matters: networks fail, so clients and proxies **retry**; idempotent methods are safe to retry without double effects. For non-idempotent operations (create order, charge card) you add an **idempotency key**.`,
            `- **Polling:** the client **repeatedly asks** the server "anything new?" Simple, but wasteful (many empty responses) and delayed by the poll interval.
- **Webhook:** the server **calls the client's URL** when an event happens (push). Efficient and near real-time, but the receiver must be **publicly reachable, secure the endpoint (signatures), and handle retries/duplicates**.

Use webhooks for event notifications between systems (payment succeeded), and polling when the client can't expose an endpoint or events are rare/cheap to check. Many APIs offer both (and webhook + a reconciliation poll as a safety net).`,
            `With **offset pagination** (§LIMIT 20 OFFSET 100000§) the database must **scan and discard** the first 100,000 rows before returning 20, so the cost grows linearly with the page depth, even with an index. Deep pages therefore get slower and heavier on the DB.

**Keyset (cursor) pagination** (§WHERE id < :last_id ORDER BY id DESC LIMIT 20§) uses an index seek, so the cost is **constant** regardless of depth.`,
        ],
        intermediate: [
            `| | REST (JSON/HTTP) | gRPC (protobuf/HTTP2) |
|---|---|---|
| Strengths | Ubiquitous, human-readable, browser-friendly, cacheable, easy to debug | Fast, compact binary, strict typed contract, streaming, codegen |
| Weaknesses | Verbose, loose contract, no native streaming | Hard in browsers, harder to debug, tighter coupling to schema |

**Choose REST** for public/third-party APIs, browser clients and simple CRUD. **Choose gRPC** for **internal, high-throughput, low-latency service-to-service** calls, streaming, and polyglot teams that benefit from generated clients. Many systems use REST at the edge and gRPC inside.`,
            `With offset pagination, if rows are **inserted or deleted while the user pages**, the window shifts: an item can be **skipped or shown twice** (insert on page 1 pushes an item from page 1 to page 2). That is a correctness bug, not just slowness.

A **cursor** ("give me items after this specific item/key") is anchored to a **position in the sort order**, so concurrent writes before that position don't shift the results. Needs a **deterministic, unique sort key** (e.g. §(created_at, id)§) and returns an opaque next-cursor. The trade-off: no jumping to an arbitrary page number.`,
            `Client sends a unique **Idempotency-Key** header (UUID per logical attempt).

**Server stores**, in a table with a **unique constraint on the key**: the key (scoped per client/user), a **hash of the request body**, the **status** (in-progress/completed), and the **stored response** (status code and body).

Flow: insert the key atomically; if new → process, save response; if it exists → return the saved response (or **409** if still in progress, **422** if the same key arrives with a different body).

**Retention:** keep long enough to cover realistic client retries (commonly **24 hours to a few days**), then expire. The order itself should also have its own business uniqueness protection.`,
        ],
        advanced: [
            `Aim to **never break existing clients**:

- Prefer **additive changes** (new optional fields, new endpoints); clients must be **tolerant readers**.
- Use **explicit versioning** (URI §/v2/§, header, or media type) only for breaking changes; run versions in parallel.
- **Deprecate with a policy**: announce, add §Deprecation§/§Sunset§ headers, measure usage per version/client, contact stragglers, then retire.
- Keep the **contract in code** (OpenAPI), add **contract tests** and diff checks in CI to catch accidental breaks.
- Decouple internal models from the external contract via DTOs so internals can evolve.

Support old versions for a defined window (e.g. 12-24 months) rather than "indefinitely".`,
            `Webhooks are **at-least-once**, so receivers must be **idempotent**:

1. **Verify authenticity** (HMAC signature, timestamp to prevent replay).
2. Each event has a unique **event id**: in the **same transaction** as your side effect, insert it into a §processed_events§ table with a **unique constraint**; a duplicate hits the constraint and is skipped.
3. **Acknowledge fast** (return 2xx quickly), put the work on a **queue** and process asynchronously, so slow handling doesn't trigger provider timeouts and retries.
4. Handle **out-of-order** events (use timestamps/versions) and keep a reconciliation job against the provider's API.`,
            `Offset and simple cursors break down when the **sort key changes** between requests: an item can move across pages and you'll see duplicates or gaps. Options:

- **Snapshot the ranking:** compute the ranking once and give the cursor a **snapshot id/timestamp**; subsequent pages read from that fixed snapshot (cached list of ids in Redis, with TTL).
- **Cursor on (score, id)** with a **stable tiebreaker** accepts that scores drift but still avoids most duplicates; document that it's best-effort.
- Pre-compute and cache feeds per user.
- Deduplicate on the client by item id.

State the trade-off: strict consistency of paging needs a frozen snapshot (memory/complexity), while best-effort cursors are cheaper.`,
        ],
        followUps: [
            `Make the **expiry window longer than any legitimate retry horizon**, and expire based on **time, not size** or LRU eviction:

- Use a store with **native TTL** (Redis, DynamoDB TTL) keyed by (client, key), with a TTL of e.g. 24-72 hours, longer than the client's maximum retry duration and documented to clients.
- **Never evict early** under memory pressure silently; size the store for retention (millions of small keys are cheap) or shard by key.
- Include the **request hash**, so reusing an old key with a different body is rejected rather than treated as new.
- Keep a **durable record of the business operation** (e.g. unique order reference) so even an expired key can't create a duplicate.`,
            `Separate **contract from consumption**:

- Keep one **core service/domain logic**, and expose **two facades**: a **stable, versioned, rate-limited public REST API** (strong backward compatibility, auth via API keys/OAuth, documentation, quotas) and a **private high-throughput interface** (gRPC or batch endpoints, service-to-service auth/mTLS, looser versioning because you control both ends).
- Different **SLAs, rate limits and observability** per audience.
- Avoid leaking internal models into the public contract.

This lets internal callers get efficiency (bulk operations, binary protocol) while third parties get stability.`,
        ],
    }),

    "architecture-styles": a({
        beginner: [
            `A **monolith** is deployed as **one unit** (one codebase/process, often one database); modules call each other in-process. **Microservices** are **many small, independently deployable services**, each owning its data and communicating over the network.

Monolith: simpler to build, test, deploy and debug; fast calls; transactional; but scales and releases as a whole, and a big codebase can slow teams. Microservices: independent scaling/deploys and team autonomy, but with **distributed-system costs** (latency, partial failures, data consistency, operations). A well-structured modular monolith is often the right start.`,
            `The **client-server model** splits a system into **clients** (request resources/services: browsers, mobile apps) and **servers** (provide them). Communication is request/response over a network.

Almost every other style builds on it: a monolith is one big server; microservices are many servers that are also clients of each other; event-driven systems add brokers between them; three-tier is client-server with separate presentation, logic and data servers.`,
            `The **strangler-fig pattern** is for **incrementally migrating a legacy system**: put a **routing facade/proxy** in front, build new functionality as new services, **redirect traffic one slice at a time** from old to new, and finally retire the old code when nothing is left.

It avoids a risky "big bang" rewrite: the system keeps working throughout, each step is small and reversible, and you get value (and feedback) early. Named after strangler figs that grow around and replace a host tree.`,
        ],
        intermediate: [
            `Organisational factors matter as much as technical ones:

- **Team size and autonomy:** many teams stepping on each other in one codebase and release train → separate services let teams **deploy independently**.
- **Different delivery speeds and ownership** (a fast-moving product team vs a stable core team).
- **Scaling the organisation** (communication overhead) and clear **domain ownership**.
- **Different scaling, technology or compliance needs** per component.
- Mature **DevOps/platform capability** (CI/CD, monitoring), without which microservices hurt.

Conway's Law: the architecture tends to mirror the org. A small team usually should *not* adopt microservices.`,
            `Because the **boundary is the expensive part**. If services are split along unclear lines, they end up **chattily coupled**: every operation spans several services, needs distributed transactions, shared data, and **coordinated deployments**. You get the costs of distribution (network failures, latency, consistency problems) **without the benefits** of independence: a "distributed monolith".

Good splits follow **bounded contexts** with high internal cohesion and low coupling. Draw boundaries in a modular monolith first (it's cheap to move code across modules), and extract services once the boundaries have proven stable.`,
            `Producers **publish events** to a broker without knowing who consumes them; consumers subscribe independently. So you can add or remove consumers without changing producers, services scale and fail independently, and temporal coupling disappears (the consumer doesn't need to be up at the time).

The cost: **the flow becomes implicit**. There's no single call stack, so tracing a business transaction across services is hard (you need correlation ids, distributed tracing, event catalogues), debugging asynchronous failures is harder, ordering/duplicates/eventual consistency must be handled, and there's a risk of "event spaghetti" with hidden dependencies.`,
        ],
        advanced: [
            `**Conway's Law:** "organisations design systems that mirror their own communication structure." If you have four teams, you tend to get four components, and the interfaces between components resemble the interfaces between teams.

Implications: a "perfect" architecture on paper will erode if it doesn't match team boundaries; ownership gaps produce poorly maintained seams; cross-team coordination shows up as tight coupling. The **inverse Conway manoeuvre** deliberately shapes team structure (cross-functional teams aligned to bounded contexts) to get the desired architecture. When you design a system, design the **team topology** alongside it.`,
            `Example: migrate **"Notifications"** out of a monolith.

1. **Facade/router** (API gateway or an in-process interface) in front of the notification calls.
2. Build the new service behind the facade; initially **shadow traffic** (dual-run, compare results).
3. **Route by slice** (feature flag): e.g. 1% of users → 10% → 100%, or by channel (email first).
4. **Shared data:** keep the monolith's DB as the source of truth at first and have the new service read via an API; later move data using **dual writes or change-data-capture (CDC)** with a backfill and reconciliation, then flip ownership of the table to the service.
5. Remove the old code path once traffic is 100% and verified; keep a rollback switch until then.

Highlight the risks: data consistency during dual-write, and rollback.`,
            `**SOA** typically relies on **centralised middleware (an enterprise service bus, ESB)** for routing, transformation, orchestration and protocol mediation: "smart pipes, dumb endpoints" reversed. **Microservices** push logic into the **services themselves**, using lightweight protocols (HTTP/gRPC, messaging): "**smart endpoints, dumb pipes**".

Operationally: a central ESB is a **bottleneck and single point of failure**, owned by one team, and changes there couple many services and slow delivery. Microservices avoid that, but each team now owns its integration logic, resilience (retries, timeouts, circuit breakers) and observability, needing a strong platform and automation.`,
        ],
        followUps: [
            `It suggests the **boundary is wrong**: the two services are really **one cohesive unit** that was split along a technical, not a domain, line. Signals: coordinated deploys, synchronous calls on every request, shared data, a change in one always requiring a change in the other.

Fix: **merge them** back into one service (the cheapest fix: you lose nothing but the network hop), or redraw the boundary so each owns a **complete capability** and communication is infrequent or asynchronous. Don't keep paying the distribution tax for no independence benefit. Next time, validate boundaries with domain analysis (bounded contexts) before splitting.`,
            `Debugging gets **harder but more structured**:

- There is **no single stack trace**: failures surface later and elsewhere (a consumer fails minutes after the producer succeeded).
- You must rely on **correlation/trace ids** propagated through event headers, **distributed tracing**, and consistent structured logs.
- New failure modes: **lag, duplicates, out-of-order events, poison messages** (look at consumer lag, DLQs).
- Reproduction needs the **event payload and ordering**; replaying events becomes a debugging tool.
- Ownership and runbooks must cover the broker itself.

So before switching, invest in observability: tracing across the broker, lag dashboards and a DLQ process.`,
        ],
    }),

    "components-and-services": a({
        beginner: [
            `A **bounded context** (from Domain-Driven Design) is an explicit boundary **within which a domain model and its vocabulary are consistent**. Inside it each term has one precise meaning.

The same word can legitimately mean different things across contexts: **"Customer"** in Sales is a prospect with a pipeline stage; in Billing it is an account with payment details; in Support it is a person with tickets. Forcing one shared "Customer" class creates a bloated model everyone fights over. Separate contexts each own their model and **translate at the boundaries**.`,
            `- **Synchronous:** the caller **sends a request and waits** for the response (HTTP/gRPC). Simple, immediate result, but couples availability and latency: if the callee is down or slow, so is the caller.
- **Asynchronous:** the caller **sends a message/event and continues** (queues, topics); the receiver processes later. Decouples timing and scale, absorbs bursts, improves resilience, but adds complexity: eventual consistency, ordering and duplicates, harder debugging, and no immediate result.

Use sync when you need the answer now (check a price); async for work that can happen later or must survive downstream outages (send email, update analytics).`,
            `A shared database is a **hidden, tightly coupled interface**: any schema change can break other services, teams can't deploy independently, and anyone can write to anyone's tables, bypassing business rules. Performance coupling (one service's heavy queries slow another) and the inability to choose different storage technologies follow.

**Data ownership** means the service is the only code that touches its data, and others use its **API or events**. That keeps the schema an internal detail, makes invariants enforceable in one place, and enables independent evolution and scaling.`,
        ],
        intermediate: [
            `Use **domain discovery** before any technical decisions:

1. **Event Storming** workshops with domain experts: map domain events, commands and actors on a timeline.
2. Listen for **language shifts**: where the same term changes meaning or different teams use different words, there's likely a boundary.
3. Look at **organisational structure, responsibilities and data ownership**, and where processes naturally hand off.
4. Identify **core, supporting and generic** subdomains.
5. Draw a **context map** showing relationships (upstream/downstream, shared kernel, anti-corruption layer).

Then validate the candidate contexts against use cases and change patterns before choosing services.`,
            `**Tempting to merge but keep separate:** **Orders** and **Payments**. They look chatty, but they change for different reasons (pricing/fulfilment vs payment providers/compliance), have different scale and security needs (PCI), and may be owned by different teams.

**Look separate but should probably merge:** a **"User Profile" service and "User Preferences" service** that are always read and updated together, with the same team, same data lifecycle, and constant synchronous calls. The split adds latency and consistency problems for no independence gain.

Test: do they **change together and need each other to function**, or do they change **independently with a clear contract**?`,
            `Availability multiplies: if each call in a chain of five services has 99.9% availability, the chain is about **99.5%** (0.999⁵). Latency adds up too (and **tail latency** compounds). A slow or failing link **holds threads and connections** in all callers upstream, which can trigger **cascading failures**.

Also: debugging, retries (which multiply load) and deployment coupling worsen with depth. Mitigations: shorten chains, use **timeouts, circuit breakers, bulkheads**, caching, **asynchronous messaging** for non-critical steps, and denormalised local data to avoid calls.`,
        ],
        advanced: [
            `Reason from **requirements for that interaction**, not a rule:

1. **Does the caller need the result to proceed?** If yes (validate a card before confirming), lean sync. If no (send a receipt), async.
2. **Failure and availability:** can the caller still work if the callee is down? If it must, decouple with a queue.
3. **Latency and load shape:** bursts and slow consumers favour async buffering.
4. **Consistency:** a strict, immediate guarantee suggests sync (or a transaction), while eventual is OK for async.
5. **Ordering, idempotency and error handling** complexity you're willing to take on.
6. **User experience:** a spinner is fine for 200 ms, not for a 30 s job.

Often the answer is hybrid: sync for the critical decision, async for the follow-up work.`,
            `**Ubiquitous language** is the shared vocabulary used by engineers and domain experts **inside a bounded context**, in conversations, docs and code (class/method names).

Example: a logistics expert says "**shipment**" for goods leaving a warehouse and "**delivery**" for the final handover. If engineers code both as "Order" and "Package" and use "Delivery" loosely, a requirement like "cancel a delivery" is ambiguous: cancel the shipment? refund the order? With a ubiquitous language the code has §Shipment§ and §Delivery§ and each operation (§shipment.recall()§, §delivery.reschedule()§) matches how experts speak. This **removes translation errors, reveals gaps**, and keeps code understandable.`,
            `It suggests the boundary is **drawn around a technical layer or a fragment of one capability**, so the two services are really one. They are **temporally and logically coupled**: the dependency is hard and chatty.

Fixes: **merge** them into one service (simplest), or **move the responsibility** so each service owns a complete capability (move the data or logic the caller keeps requesting), or make the dependency **asynchronous** by replicating the needed data locally via events. Re-evaluate the boundary with domain analysis; if they must deploy together anyway, you've gained nothing from separating them.`,
        ],
        followUps: [
            `Not necessarily. Team structure influences architecture (Conway's Law), but **service boundaries should follow the domain**, not the org chart at a given moment.

First assess whether the two teams' services belong to the **same bounded context** (similar language, tight coupling, frequent joint changes). If so, merging may make sense, ideally later and gradually. If they represent distinct domains, keep them separate but let one team own both (a team can own several services). Avoid reorganising code in response to every reorg: merge services only when the **technical and domain analysis** says so.`,
            `Look at the **root cause** rather than the symptom. First try cheap resilience on the **communication pattern**: timeouts, circuit breakers, bulkheads, caching, and make the interaction **asynchronous** where the caller doesn't truly need an immediate answer (replicate needed data via events).

If the dependency is **hard, chatty and unavoidable** (every request needs the other service), that is evidence the **boundary is wrong**, and the right fix is to merge or redraw it. Order of operations: stabilise with the communication pattern now (quick, reversible), then revisit the boundary with the data you've gathered.`,
        ],
    }),
};
