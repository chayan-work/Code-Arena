import { a } from "./util";

// Model answers for the "Scalability & Reliability" module.
// § = backtick, ~~~ = code fence.
export const answers = {
    "load-balancing": a({
        beginner: [
            `- **L4 (transport layer)** balancers route on **IP address and TCP/UDP port**; they forward connections without looking at the payload. Very fast, simple, protocol-agnostic.
- **L7 (application layer)** balancers **terminate the connection and read HTTP**, so they can route by **URL path, host, headers or cookies**, terminate TLS, rewrite requests, and do content-aware decisions (canary, A/B, path-based microservice routing).

Trade-off: L7 is more flexible but uses more CPU and adds a little latency; L4 is cheaper and handles more raw throughput.`,
            `A **health check** is a periodic probe (TCP connect, HTTP §GET /health§, or a deeper dependency check) that tells the load balancer whether a backend can serve traffic.

Without it the LB would keep sending requests to **crashed or overloaded instances**, causing user-visible errors. With health checks, unhealthy instances are removed from rotation automatically and re-added when they recover. Keep checks **lightweight and meaningful** (liveness vs readiness) so they neither miss real failures nor cause false evictions.`,
            `**Round robin** sends requests to servers **in a fixed rotation** (1, 2, 3, 1, 2, 3...). It's simple, stateless and spreads requests evenly **by count**. It works well when servers are **identical and requests cost about the same**; it ignores each server's actual load and request cost (weighted round robin adds capacity weights).`,
        ],
        intermediate: [
            `Choose **least-connections** when **request durations vary a lot** (long-lived or heavy requests such as uploads, WebSockets, slow queries). Round robin can pile slow requests on one server by bad luck; least-connections sends new work to the server with the **fewest active requests**, adapting to real load.

For uniform, short requests round robin is as good and cheaper. Variants: weighted least-connections, least response time, and "power of two choices" (pick two at random, send to the less loaded), which scales well.`,
            `**Sticky sessions** pin a user to one server (via cookie or IP hash) because that server holds their **session state in memory**. This breaks horizontal scalability because:

- **Load becomes uneven**: a few heavy users overload one server, and you can't rebalance freely.
- **Failure loses sessions**: when that server dies or is scaled in, users lose their state.
- **Autoscaling and rolling deploys** must drain sticky users, and new servers get no traffic from existing sessions.

Better: make servers **stateless** and store sessions in **Redis/DB** or in a **JWT**, so any server can handle any request.`,
            `With §hash(key) % N§, changing the number of servers remaps **almost every key**, so most clients suddenly hit a different server (cache misses, lost affinity).

**Consistent hashing** places servers and keys on a ring; a key goes to the next server clockwise. Adding or removing a server affects only **its neighbouring arc (~1/N of keys)**, and all other mappings stay unchanged. With virtual nodes the load stays even. This preserves cache hit ratios and affinity during scale events.`,
        ],
        advanced: [
            `**Tier 1, global:** route users to the right **region** using **DNS-based GSLB or anycast** with **latency/geo-based routing** and **health checks** per region; failover to another region when a whole region is unhealthy. Also consider weighted routing for gradual shifts and data-residency rules.

**Tier 2, regional:** an **L4/L7 load balancer** spreads traffic across **instances in multiple AZs** with health checks, TLS termination and connection draining; inside, an internal LB or service mesh handles service-to-service traffic.

Add: capacity headroom so surviving regions can absorb a failed region (N+1), low TTLs or anycast for faster failover, per-region autoscaling, and observability of regional error and latency to drive routing decisions.`,
            `Remove the single point of failure by **redundancy at every layer**:

- Run **multiple LB instances** in **different AZs**, behind **anycast/ECMP** (routers spread flows) or a **floating virtual IP** with VRRP/keepalived (active-passive failover in seconds).
- Use **managed cloud LBs** that are already distributed across AZs.
- **DNS** with multiple LB IPs plus health checks for coarse failover.
- Keep the LB **stateless** where possible (or synchronise connection state), automate config, and monitor/alert on LB health.
- Be able to scale LB capacity (autoscaling) and test failover regularly.`,
            `Flapping (instances toggling healthy/unhealthy) is often caused by **short pauses** that fail a check, creating a feedback loop (removed instance overloads the rest).

Mitigations:
- Require **N consecutive failures** to mark unhealthy and **M consecutive successes** to restore (hysteresis).
- Use **appropriate timeouts and check intervals** longer than typical GC pauses; separate **liveness** from **readiness** checks.
- Tune the JVM (GC choice, heap) and monitor pause times.
- Use **passive/outlier detection** (eject by observed error rates) and a **minimum-healthy-percentage** ("panic mode") so the LB doesn't eject everyone.
- Gradual **slow-start** for recovering instances.`,
        ],
        followUps: [
            `Use **connection draining (deregistration delay)**: the LB stops sending **new** requests to the instance but lets **in-flight requests finish** (up to a timeout, e.g. 30-300 s) before closing connections. If the server has genuinely failed, those in-flight requests will error out and clients should **retry safely (idempotent calls)** on another instance.

Applications should handle SIGTERM gracefully (stop accepting, finish work, then exit) so deployments and scale-in don't drop requests.`,
            `- **Uniform request costs:** simple **round robin** (or random) is enough and cheap, and spreads load evenly.
- **Highly variable costs:** use **least-connections / least-outstanding-requests / least response time**, or **power-of-two-choices**, so heavy requests don't stack on one node. Consider **request-cost-aware** routing, separate pools for slow endpoints, and timeouts or queueing to protect against head-of-line blocking.`,
        ],
    }),

    "scalability-and-performance": a({
        beginner: [
            `- **Vertical scaling (scale up):** a **bigger machine** (more CPU/RAM/disk). Simple, no code changes, but has a **hard ceiling**, grows costly, and is still a single point of failure.
- **Horizontal scaling (scale out):** **more machines** sharing the load behind a balancer. Practically unlimited and improves availability, but requires **stateless or partitioned** design and distributed-systems complexity.

Typical approach: scale up while cheap and simple, design to scale out for the long term.`,
            `If each server holds **per-user state in memory**, a request must go to the **same server** that holds it, so you need sticky routing and can't freely add, remove or replace servers (state is lost on failure or scale-in).

**Stateless** servers keep no request-to-request state locally: state lives in a **shared store** (DB, Redis, JWT). Then **any server can handle any request**, so the load balancer can distribute evenly, autoscale freely and replace instances without disruption.`,
            `A **read replica** is a copy of the primary database kept up to date by (usually asynchronous) replication, serving **read-only queries**.

Most applications are **read-heavy**, so sending reads to replicas **offloads the primary**, and you can add more replicas to scale read throughput. They also provide failover candidates. Caveats: **replication lag** (stale reads) and no extra **write** capacity.`,
        ],
        intermediate: [
            `**N+1 problem:** an app runs **1 query** to fetch N parent rows, then **N additional queries** (one per row) to fetch each row's related data, producing N+1 round trips, which turns a quick page into a slow one as N grows.

**Fixes:** use a **JOIN / fetch join** or eager loading to get everything in one query; or **batch** the lookups (§WHERE id IN (...)§); use ORM batch fetching/entity graphs; use **DTO projections**; or cache. Detect it by logging queries or asserting query counts in tests.`,
            `Opening a DB connection is **expensive** (TCP + TLS + auth) and the DB can only handle a limited number of concurrent connections. A **pool** keeps a set of ready connections to reuse.

- **Too small:** requests **queue waiting for a connection**, adding latency or timeouts even though the DB is idle.
- **Too large:** the DB is overwhelmed with concurrent queries (context switching, memory), **contention increases and total throughput can drop**; with many app instances the sum may exceed DB limits.

Size it from the DB's capacity (often small, e.g. ~10-20 per instance), using Little's law and load tests; monitor pool wait time.`,
            `A **CDN** caches content at **edge servers close to users**:

- **Lower latency:** shorter network distance and TLS termination at the edge.
- **Lower origin load:** cache hits never reach your servers, so the origin handles far fewer requests and less bandwidth (also absorbing traffic spikes and DDoS).

Works best for static assets and cacheable responses (with proper §Cache-Control§). Manage invalidation with versioned URLs or purge APIs.`,
        ],
        advanced: [
            `Read replicas scale **reads only**. Consider sharding when:

- The **write load exceeds what a single primary can handle** (CPU, IOPS, WAL/replication throughput) even after optimisation, caching and vertical scaling.
- The **dataset no longer fits** one node's disk/memory working set (index sizes, backup/restore time too long).
- **Replication lag** or the replicas' own load becomes unacceptable.
- Maintenance operations (migrations, vacuum) become risky because of size.

First exhaust cheaper options (query/index tuning, caching, archiving old data, bigger instances), then shard by a key that keeps most queries on one shard. Present numbers (writes/s, GB, p99) to justify the jump in complexity.`,
            `Replicas may be **behind**, so a user who just wrote data and reads from a replica may see stale data. Options:

- **Read-your-writes routing:** read from the **primary** for a short window after a write (or for that user/entity).
- Track a **replication position/version token** (LSN/GTID) returned on write; the next read goes to a replica only if it has caught up to that token, else the primary.
- **Sticky session/region** routing for the writing user.
- Return the **newly written data from the write response** and update the client UI optimistically.
- Use **synchronous replication** for specific critical replicas (with latency cost).`,
            `Look at **where time is spent** (traces/APM, metrics):

- **Database bottleneck:** high query latency and **slow query log** entries, high DB CPU/IO wait, lock waits, connection pool saturation (requests waiting for connections), the app mostly idle waiting.
- **Application tier:** high app **CPU**, GC pauses, thread pool saturation, hot methods in a **flame graph**, with the DB comparatively quiet.
- **Network:** high latency between hops with low CPU on both ends, retransmissions/packet loss, large payload transfer time, DNS/TLS handshake time, cross-AZ/region chatter.

Use **distributed traces** (span breakdown), USE/RED metrics, and profilers, and measure before optimising.`,
        ],
        followUps: [
            `**Profile first.** Adding servers helps only if the bottleneck is the part you replicate; if the real bottleneck is a slow query, a lock, or a downstream service, more servers add cost (and may make it worse by hammering the same DB).

Profiling takes minutes and tells you **which** change will have effect (a missing index may give 100× for free). The exception: during an active outage from capacity exhaustion, scale out first for immediate relief, then profile to find the real fix.`,
            `**Read-heavy social feed:** cache aggressively (CDN, Redis), read replicas, precomputed/denormalised feeds (fan-out on write), horizontal scaling of the stateless read tier, and accept eventual consistency.

**Write-heavy IoT ingestion:** caching doesn't help; focus on the **write path**: a durable **ingestion log (Kafka)**, batching, **partitioning/sharding by device id or time**, write-optimised stores (LSM/time-series DBs), downsampling and retention, and horizontally scaled consumers with back-pressure.`,
        ],
    }),

    "reliability-and-availability": a({
        beginner: [
            `- **Availability:** the fraction of time the system is **up and able to serve requests** (uptime %).
- **Reliability:** the probability that the system **performs correctly** (without failure) for a given time: it includes giving the **right results**, not just responding.

A system can be **available but unreliable** (it responds, but with wrong data or frequent partial failures) or reliable but briefly unavailable for maintenance. Both matter: users care that the system works *and* is correct.`,
            `Downtime per year = (1 − 0.999) × 525,600 min ≈ **526 minutes ≈ 8.76 hours** (about **43.8 minutes per month**, ~1.4 minutes per day).

For comparison: 99% ≈ 3.65 days/year; 99.99% ≈ 52.6 minutes/year. At three nines you can't rely on manual fixes for every incident, so automation and redundancy are needed.`,
            `A **single point of failure (SPOF)** is any component whose failure **takes down the whole system**: one database, one load balancer, a single AZ, a lone config server, a shared DNS provider, even one person with knowledge.

Find SPOFs by walking the request path and asking "what if this dies?", then add **redundancy** (replicas, multi-AZ), automatic **failover**, and tests. Remember hidden SPOFs: shared dependencies, certificates expiring, a single region.`,
        ],
        intermediate: [
            `- **MTBF** (mean time between failures): how long the system typically runs before failing.
- **MTTR** (mean time to repair/recover): how long it takes to restore service after a failure.

**Availability = MTBF / (MTBF + MTTR).** Example: MTBF 1,000 h and MTTR 1 h → 99.9%. Improving availability means **fewer failures (raise MTBF)** or **faster recovery (lower MTTR)**.`,
            `Raising MTBF (preventing failures) has **diminishing returns**, since failures are inevitable (hardware, bugs, human error, dependencies), and each extra "nine" is very costly. Lowering MTTR with automation (health checks, **automatic failover, rollbacks**, good alerting, runbooks) is usually **cheaper and faster to achieve**, and it benefits **every** failure type, including unknown ones.

Example: cutting recovery from 30 minutes to 3 minutes improves availability by about the same as making failures 10× rarer. Modern SRE practice emphasises **fast detection and recovery**.`,
            `- **Active-passive:** one instance (or site) **serves traffic**; a standby waits and takes over on failure. Simple, less capacity cost wasted in logic complexity, but **failover time**, an unproven standby, and idle capacity.
- **Active-active:** **all instances serve traffic simultaneously**. Better utilisation, no failover gap (just redistribution), and continuously proven, but needs **stateless design or data synchronisation**, conflict handling, and capacity headroom so survivors can absorb the load.

Choose active-passive for simplicity and stateful primaries; active-active for stateless tiers and strict availability.`,
        ],
        advanced: [
            `For **serial dependencies** (all must work), availability **multiplies**: 0.999⁵ ≈ **0.995 = 99.5%**, about **44 hours/year of downtime**, far worse than any single component.

To do better: add **redundancy** to components (parallel: availability = 1 − (1 − a)ⁿ, e.g. two 99.9% replicas ≈ 99.9999%), remove hard dependencies from the critical path (use **caches, async messaging, fallbacks**), and make non-critical dependencies **optional**. This shows why a long chain of microservices hurts availability.`,
            `Classify dependencies: **critical** (the request can't succeed without it) vs **non-critical** (enhances the response).

For non-critical ones, protect the core path with **timeouts, circuit breakers, bulkheads** and **fallbacks**: serve cached or default data, hide the widget (recommendations, reviews), queue work for later, or reduce features. Use **feature flags / kill switches** to disable heavy features under load, **load shedding** to drop low-priority requests, and **static fallback pages**.

Make degradation **visible** (metrics/alerts) and test it regularly with failure injection.`,
            `**Reduce MTTR (recovery speed):** good **monitoring and alerting** (fast detection), clear **on-call** rotations, **runbooks**, dashboards, tracing, **one-click rollback/feature flags**, automated failover, **practised incident response**, blameless post-mortems that fix gaps.

**Raise MTBF (fewer failures):** code review and testing, **CI/CD with canaries**, capacity planning, redundancy, chaos testing, dependency hygiene, change management, removing known risk (SPOFs).

Both matter, but MTTR improvements usually give the best return early.`,
        ],
        followUps: [
            `It's a **reliability failure**: users care about **correct** results, and a system that's up but returns wrong data 1% of the time is **not trustworthy** (arguably worse than an outage, since errors go unnoticed and spread bad data).

Detect via **correctness SLIs**, not just uptime: data validation and **invariants/checksums**, **reconciliation jobs** comparing sources of truth, **canary/synthetic checks with known answers**, shadow comparisons between versions, anomaly detection, and user-reported error tracking. Define SLOs on **correctness** as well as availability.`,
            `- **Stateless components:** easy. Run **multiple identical instances** (active-active) behind a load balancer; failures are handled by simply routing around; autoscale and replace freely.
- **Stateful components:** harder, since replicas must hold the **same data**: use **replication** (leader-follower with failover, or quorum), consensus for leader election, backups and PITR, careful **consistency** choices, and failover testing. Redundancy must preserve correctness (avoid split brain) and cost more.`,
        ],
    }),

    "fault-tolerance": a({
        beginner: [
            `A **timeout** bounds how long a caller waits for a remote call. Without one, a slow or hung dependency ties up **threads, connections and memory** indefinitely, causing the caller to become slow or crash (cascading failure).

Timeouts convert "unknown, possibly forever" into a definite **failure you can handle** (retry elsewhere, fall back, return an error). Set them explicitly on every network call (connect + read) based on the dependency's p99, and respect an overall **deadline** across the chain.`,
            `1. **Closed:** normal operation; calls pass through and failures are counted.
2. **Open:** the failure threshold was exceeded; calls **fail immediately** (or use a fallback) without hitting the dependency, for a cooldown period.
3. **Half-open:** after the cooldown, a **limited number of trial calls** are allowed; if they succeed the breaker **closes**, if they fail it **re-opens**.`,
            `If many clients **fail at the same moment** and retry using the same exponential schedule (1 s, 2 s, 4 s...), their retries **synchronise** into waves that hit the recovering service all at once (a **thundering herd**), prolonging the outage.

**Jitter** adds **randomness** to each delay (e.g. a random value between 0 and the backoff), so retries **spread out over time**, smoothing the load. "Full jitter" (random between 0 and the cap) is a robust default.`,
        ],
        intermediate: [
            `Retries with backoff still **keep sending traffic to a dependency that's failing**, each waiting for timeouts, so threads and connections stay occupied and the dependency is **hammered while trying to recover** (retries amplify load).

A **circuit breaker** **stops calls entirely** once failures cross a threshold, so the caller **fails fast** (freeing resources), the dependency gets **breathing room**, and a fallback can be served immediately. It then **probes** for recovery (half-open). Retries handle transient blips; breakers handle sustained failure.`,
            `**Bulkhead isolation** partitions resources (thread pools, connection pools, semaphores, even instances) so that **a failure or slowness in one part can't exhaust resources used by others**, like watertight compartments in a ship: a breach floods one compartment, not the whole vessel.

Example: separate thread pools for the payment, recommendation and search calls, so a slow recommendation service saturates only its own pool, while checkout keeps working.`,
            `If a request **times out or fails after reaching the server**, the client doesn't know whether the operation executed. Retrying a **non-idempotent** operation (charge, create order) can **execute it twice**.

Make it safe with **idempotency keys** (the server records the key and returns the saved result for repeats), **conditional/versioned writes**, natural idempotency (set vs increment), or **check state before retrying** (query the status). Only auto-retry operations that are idempotent or protected by a key.`,
        ],
        advanced: [
            `Bursty latency creates **false positives** if thresholds are naive. Tune with data:

- Use a **sliding window with minimum call volume** (don't trip on 2 of 3 calls failing) and a **failure-rate threshold (e.g. 50%)** plus **slow-call rate** thresholds based on measured p99.
- Set the **open duration (cooldown)** to a realistic recovery time (e.g. 10-30 s), with a few **half-open trial calls**.
- Separate **timeouts/retries** from breaker policy, and treat expected burst latency with adequate **timeouts** or queues.
- Test with realistic load/chaos, watch breaker state change metrics, and adjust to avoid flapping.`,
            `Fault-tolerance mechanisms often **look right but fail in practice** (timeouts too long, wrong fallback, breaker never opens, retry storms, hidden shared pools).

**Chaos engineering** injects real failures in a controlled way (kill instances, add latency, drop packets, block a dependency, fail an AZ) with a **steady-state hypothesis** ("checkout success stays ≥99%") and a limited **blast radius**. It validates that failover, timeouts, breakers, bulkheads and alerts **actually work**, finds hidden dependencies, and builds team confidence. Start in staging, then carefully in production (game days, Chaos Monkey/Gremlin/Litmus).`,
            `- **Critical dependency (payments):** correctness over availability. **No fake success**: use **idempotent retries**, queue the payment for async processing if appropriate ("order received, payment pending"), try a **secondary provider**, fail clearly otherwise, and always reconcile. Keep strong monitoring and alerts.
- **Non-critical (recommendations):** availability over completeness. Use a **graceful fallback**: cached, popular or empty results, hide the widget, set a short timeout and breaker, and never let it affect checkout latency.

Decide fallbacks per dependency **in advance** and test them.`,
        ],
        followUps: [
            `Generally **don't retry against the same dependency while the breaker is open**: the point is to fail fast and let it recover. Retrying would defeat the breaker and add load.

What you do instead: **use the fallback** if there is a good one (cached data, default, a secondary provider), or return a quick, clear error; a **client-level retry later** (after the cooldown, with backoff) is fine. If a **different healthy instance or provider** exists, route there. The best response depends on the fallback's value.`,
            `Look for the **signature**: a **sudden jump in request rate to a service without matching growth in user traffic**, a **high ratio of retried to first attempts** (instrument a retry-count/attempt header), rising error rates and latency in the callee accompanied by **increasing load**, saturated queues/threads, and traffic **in synchronised waves** (periodic spikes at backoff intervals).

Alert on **request amplification** (downstream QPS / upstream QPS) and on retry-rate metrics; dashboards by attempt number help. Mitigate by retry budgets, jitter and breakers.`,
        ],
    }),

    "rate-limiting-and-throttling": a({
        beginner: [
            `- **Rate limiting** sets a **hard cap** on how many requests a client may make in a period; requests over the limit are **rejected** (e.g. 429).
- **Throttling** **slows down or queues** excess traffic (or degrades service) rather than refusing outright, smoothing load.

In practice the terms overlap; the key difference is **reject vs delay**. Both protect backends from abuse and overload and enforce fair use.`,
            `**HTTP 429 Too Many Requests.** It should be accompanied by a **§Retry-After§** header (seconds or a date) telling the client when to try again, and often informative headers like §X-RateLimit-Limit§, §X-RateLimit-Remaining§ and §X-RateLimit-Reset§ (or the standardised §RateLimit-*§ headers).

(503 Service Unavailable is used for overload not tied to one client's quota.)`,
            `A fixed window counter resets at fixed boundaries (e.g. every minute), so a client can send the full limit **at the end of one window and again at the start of the next**, **2× the limit** within a short span across the boundary. It also doesn't smooth bursts within the window.

So it's cheap and approximate: fine for coarse protection, not for exact enforcement. Sliding window or token bucket algorithms are more accurate.`,
        ],
        intermediate: [
            `- **Token bucket:** tokens are added at a constant rate up to a **capacity**; each request consumes a token. **Allows bursts** up to the bucket size, then limits to the refill rate. Good for APIs that tolerate bursts.
- **Leaky bucket:** requests enter a queue and are processed at a **constant output rate** (leak); overflow is dropped. **Enforces a smooth, constant rate**, with no bursts downstream.

So: token bucket = bursts allowed; leaky bucket = constant output.`,
            `**Boundary problem:** with fixed windows, requests clustered around the window boundary can reach nearly **2× the limit** in a short period.

**Sliding window counter** reduces this by weighting the previous window: estimated count = current_window_count + previous_window_count × (fraction of the previous window still overlapping the sliding window). It approximates a true sliding window using **just two counters** (low memory) while smoothing the boundary spike.`,
            `Different layers protect different things:

- **Gateway:** stops abusive or over-quota clients **early**, cheaply, protecting everything behind it, per client/API key/IP.
- **Inside a service:** protects **that service's own capacity** (and expensive endpoints) from any caller, including internal ones, buggy upstream services or retry storms that bypass the gateway; limits can be endpoint-specific or based on concurrency.

Defence in depth: gateway for external quotas, service-level for self-protection and load shedding.`,
        ],
        advanced: [
            `Shared state must be **centralised and updated atomically**:

- Store counters/tokens in **Redis**, using **atomic operations**: §INCR§ + §EXPIRE§ for fixed windows, a **Lua script** (executed atomically) for token bucket/sliding window (read tokens, refill, decrement, in one step), or sorted sets for sliding logs.
- Avoid read-modify-write in app code (races).
- Reduce load with **local counters that sync periodically** (approximate, allows slight overage), and shard keys across Redis nodes.
- Decide **failure mode** (fail open vs closed) if Redis is unavailable, and keep the added latency low (co-locate, pipeline).`,
            `Build keys from the **tenant identity** (and not just IP), so quotas are isolated: §tenant:{id}:endpoint:{name}§ (and optionally user within tenant). Use **tiered limits per plan**, per-endpoint costs (expensive endpoints consume more tokens), and **separate quotas for different resources**.

Prevent noisy neighbours with **per-tenant concurrency limits and fair queuing**, and keep a global limit as a safety net. Avoid keys that can be spoofed or shared (IP behind NAT unfairly groups users). Provide visibility (headers/dashboards) of usage and remaining quota.`,
            `- **Sliding window log (exact):** stores a **timestamp for every request** in the window. Accurate, but memory and CPU grow with the request rate (O(requests) per key), which is heavy at high volume.
- **Sliding window counter (approximate):** keeps **two counters** per key with weighted estimate; **O(1) memory/time**, very cheap, with small error (assumes even distribution within the previous window).

At high volume prefer the **counter** (or token bucket); use the log only where exactness is crucial and volumes are small (e.g. security-sensitive limits).`,
        ],
        followUps: [
            `- **Login endpoint (security):** very **strict** limits keyed by **account + IP** (and device), small token buckets, **progressive delays/lockouts**, CAPTCHA, alerting on credential-stuffing patterns, and **fail closed**. Don't reveal whether the account exists. Limits protect users, not capacity.
- **Public read API (fairness/capacity):** **generous per-key quotas**, burst allowance (token bucket), tiered plans, caching headers, informative headers, and often **fail open** so a limiter outage doesn't take the API down.`,
            `A well-behaved client that honours **Retry-After** (and uses backoff and jitter) **recovers smoothly**: its requests resume when capacity returns and the system sees reduced pressure.

A client that **retries immediately** keeps **hitting the limit**, wastes capacity on rejected requests (still costing CPU and bandwidth), may worsen the overload (retry storm) and can be **escalated to longer blocks**, ban, or deprioritised. Protect yourself with cheap early rejection, penalty backoff for abusers, and clear documentation.`,
        ],
    }),

    "disaster-recovery-multi-region": a({
        beginner: [
            `- **RPO (Recovery Point Objective):** the maximum acceptable **data loss measured in time**: "we can lose at most the last 5 minutes of data." It sets how often you back up or how closely you replicate.
- **RTO (Recovery Time Objective):** the maximum acceptable **downtime**: "we must be back within 30 minutes." It sets how fast you must fail over or restore.

RPO is about **data**, RTO is about **time to recover**. Tighter objectives cost more.`,
            `- **Active-passive (primary/standby):** one region **serves all traffic**; the other holds replicated data and a standby stack, activated on disaster. Simpler and cheaper, with **failover time** (RTO > 0) and possibly some data loss if replication is async.
- **Active-active:** **both regions serve live traffic** simultaneously. Lowest RTO (the other region is already serving) and lower latency for local users, but requires **data replication with conflict handling**, global routing, and capacity for one region to absorb the other's load.`,
            `DNS failover depends on **caches honouring TTL**: resolvers, OSes, browsers and clients cache answers (and many exceed the TTL), so some users keep going to the dead region for minutes. Plus the **health-check detection time + DNS propagation**.

**Health-check-triggered failover at a load balancer / anycast / global accelerator** removes unhealthy endpoints within seconds with no client-side caching. Use DNS for coarse routing and an LB/anycast layer for fast failover.`,
        ],
        intermediate: [
            `Synchronous replication across regions makes every write wait for a **cross-region round trip (tens to hundreds of ms)** and makes the primary **unavailable if the link fails**. So most systems replicate **asynchronously**, acknowledging the write locally first.

Implication: if the primary region dies, the **writes not yet replicated are lost**, so **RPO = replication lag** (seconds to minutes, not zero). Set RPO based on observed lag, monitor it, and for critical data use synchronous replication within the region plus careful cross-region strategies.`,
            `Active-active introduces **concurrent writes to the same data in different regions**: **write conflicts** and **replication-lag-induced inconsistency**. You need **conflict resolution** (LWW, CRDTs, region ownership, application-level merge), global **uniqueness** handling (ids, usernames), and careful **routing** (sticky users to a home region). It also needs more complexity for testing and operations. Active-passive has a single writer, so no conflicts.`,
            `Decide with **business impact numbers**:

- Cost of downtime per hour (revenue, SLA penalties, reputation, safety/compliance).
- How likely is a **regional** failure compared to multi-AZ failures (multi-AZ in one region covers most incidents).
- Required **RTO/RPO**: if hours of downtime and the loss of some data is acceptable, **backups with cross-region copies** (restore on demand) are enough.
- Compliance requirements.

Live multi-region DR is expensive and complex; choose the cheapest tier (backup/restore → pilot light → warm standby → active-active) that meets RTO/RPO.`,
        ],
        advanced: [
            `Options by data semantics:

- **Avoid conflicts:** assign a **home region per record/user** so only that region accepts writes for it (others read or forward).
- **Last-write-wins** using hybrid logical clocks: simple but can silently lose updates.
- **CRDTs** (counters, sets, registers) for data that can merge automatically.
- **Application-level merge** (union carts, field-level merge), or keep **all versions (siblings)** and resolve on read.
- **Business rules** (e.g. the earliest confirmed booking wins, with compensation).

Make resolution **deterministic** so both regions converge to the same result, and test with injected conflicts.`,
            `Practise with **controlled game days**:

1. **Failover drills in staging** that mirror production; automated **DR tests** on a schedule.
2. In production, **shift a small percentage of traffic** (or one tenant) to the secondary region to prove it can serve load.
3. **Fault injection** of region-level failures (block traffic, disable a dependency) with limited blast radius and rollback.
4. **Restore backups** regularly into a clean environment and verify data integrity.
5. Measure **actual RTO/RPO**, update runbooks, and check dependencies (DNS, secrets, certificates, quotas, capacity) in the target region.

Untested DR plans usually don't work.`,
            `- **Tight RPO (near zero):** needs **synchronous (or quorum) replication**, at the cost of write latency and availability coupling; looser RPO allows **asynchronous replication** (and cheaper, faster).
- **Tight RTO (seconds):** requires **active-active or hot standby with automated, health-check-driven failover** (LB/anycast/global routing), not manual steps or DNS-TTL-dependent switching.
- **Loose RTO (hours):** backup restore or warm standby with a manual or scripted promotion is acceptable.

So RPO selects the **replication mode**, RTO selects the **failover mechanism and standby readiness**.`,
        ],
        followUps: [
            `Reframe it honestly: **zero data loss and zero downtime across region failures is physically very expensive** (synchronous cross-region replication adds latency, and a partition forces a choice: CAP).

Offer quantified options: "**RPO ≈ seconds, RTO ≈ a minute** with active-active/async replication costs X; **zero RPO** requires synchronous multi-region quorum with +100 ms write latency and Y cost." Ask which **data and operations** truly need it (usually a small core), apply the strongest guarantee there, and use cheaper tiers elsewhere. Show the cost of each nine and let the business choose.`,
            `- **Ledger (strong consistency):** one **authoritative write region**, **synchronous replication** (or a consensus store across ≥3 regions) so no committed write is lost; accept higher write latency and reduced availability in a partition; manual or tightly controlled failover to avoid split brain; strong audit/reconciliation.
- **Social feed (eventual):** **active-active with async replication**, conflict-tolerant data types, region-local writes, and automatic failover; small windows of staleness or lost recent updates are acceptable; focus on low latency and availability.`,
        ],
    }),
};
