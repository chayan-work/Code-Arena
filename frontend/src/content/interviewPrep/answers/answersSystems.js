import { a } from "../util";

// Model answers for the systems / ops / interview-skills materials.
// Arrays line up by index with the questions in ../materialsSystems.js.
// Behavioural and career answers are frameworks with [placeholders]: fill them
// with your own real stories, never invented ones.
// § = backtick, ~~~ = code fence.
export const answers = {
    "hld-framework": a({
        basic: [
            `- **Functional requirements (FR):** *what* the system does: the features and user actions ("a user can shorten a URL", "post a tweet", "follow someone").
- **Non-functional requirements (NFR):** *how well* it does it: **scalability** (users, QPS), **latency** (p99 targets), **availability** (99.9%?), **durability** (never lose data), **consistency** (strong vs eventual), security, cost, maintainability.

Why separate them: FRs decide your **API and data model**; NFRs decide your **architecture** (caching, replication, sharding, queues). Two systems with identical features can need totally different designs: a banking ledger prioritises consistency and durability, a "like" counter prioritises availability and throughput.

In an interview: ask clarifying questions for both, prioritise a short must-have list, state out-of-scope items and write down assumptions (DAU, read:write ratio, data size, latency SLO).`,
            `Use a **back-of-the-envelope chain** and round to clean numbers (1 day ≈ 100,000 seconds).

**QPS:** users × active% × actions/day ÷ 86,400. Example: 10M DAU × 5 reads/day = 50M reads/day ÷ ~100K s ≈ **500 reads/s average**. Multiply by a **peak factor** (2-3×, or more for events) ≈ **1,500 reads/s peak**. Estimate writes separately via the read:write ratio.

**Storage:** records/day × bytes/record × retention × replication. Example: 1M new records/day × 1 KB × 365 days × 3 replicas ≈ **~1 TB/year**.

**Bandwidth:** QPS × average payload size.

State the assumptions explicitly so they can be challenged, and **use the result**: "1,500 reads/s fits one DB with a cache; 1 TB/year needs no sharding yet, but write-heavy growth would."`,
        ],
        intermediate: [
            `Decide from the **access patterns and requirements**, not fashion.

**Choose SQL (relational)** when you need: **ACID transactions** and strong consistency (payments, orders, inventory), **complex queries/joins/aggregations**, a clear structured schema, constraints and referential integrity, moderate scale (scale reads with replicas, writes with sharding later).

**Choose NoSQL** when you need: **massive horizontal scale and write throughput** with simple access by key (Cassandra/DynamoDB), **flexible or evolving schema** (document stores like MongoDB), specific models (graph, time-series, wide-column, key-value cache), or very low latency at huge scale, accepting **eventual consistency** and limited joins.

State the workload first: "reads by id, 100K writes/s, no joins → wide-column/key-value; orders with transactions → PostgreSQL". It is normal and fine to use **both** (polyglot persistence), e.g. SQL as the source of truth, Elasticsearch for search, Redis for caching.`,
            `**Where:** place a **cache-aside** layer (Redis/Memcached) in front of the database for hot, read-heavy, rarely-changing data (profiles, product pages); a **CDN** for static assets and cacheable API responses; and a local in-process cache for tiny, very hot values. Don't cache data that must be always exact or is rarely read twice.

**Invalidation strategy:**
- **TTL** (with jitter) as the baseline bound on staleness.
- **Delete on write:** update the DB, then delete the key (safer than updating the cache).
- **Event-driven invalidation** from a change stream/Kafka for cross-service data.
- Handle **stampede** (single-flight lock), **penetration** (cache negative results / Bloom filter) and **hot keys** (local cache, replicate).

Mention the trade-off out loud: "we accept up to N seconds of staleness for this data because …" and name the metric you'd watch (hit ratio, DB load).`,
        ],
        advanced: [
            `**Choosing the shard key** is the key decision: it should have **high cardinality, even distribution, and match the dominant access pattern** so that most queries touch **one shard** (e.g. §user_id§, §tenant_id§). Avoid monotonic keys such as timestamps with **range** sharding (all new writes hit the last shard).

**Strategies:** **hash-based** (even spread; range queries hard), **range-based** (efficient ranges, risk of hotspots), **consistent hashing** (adding nodes moves few keys), or a **directory/lookup service** (flexible, extra hop).

**Avoiding/handling hot partitions:**
- **Salt or composite keys** (§celebrityId#0..9§) to spread one hot entity over several partitions.
- **Cache** hot reads; **replicate** hot partitions for reads.
- Split extremely large tenants/users onto dedicated shards.
- **Rate-limit** and queue bursts.
- Plan **resharding** (consistent hashing/virtual nodes) and avoid **cross-shard joins/transactions** (denormalise or use sagas).`,
            `**Ordering:** Kafka-style systems order only **within a partition**, so choose a **partition key** (§orderId§, §accountId§) so that all events that need ordering go to the same partition and are handled by one consumer at a time. Global ordering is expensive and rarely required.

**"Exactly-once" effects** are really **at-least-once delivery + idempotent processing**:
- An **idempotency key / event id** with a unique constraint, written **in the same transaction** as the side effect.
- **Transactional outbox** so a DB change and its event are atomic.
- Naturally idempotent operations (upserts, "set state" with version checks).
- Within Kafka, **idempotent producers and transactions** for consume-transform-produce.

Be explicit that true end-to-end exactly-once doesn't exist; what you guarantee is that **the effect is applied once** even if the message is delivered twice.`,
        ],
        scenario: [
            `Start by **measuring**, not assuming: find the first bottleneck with capacity math (10× the QPS, storage growth, connections) and load tests. Usually it breaks in this order:

1. **The database** (write throughput, connections, slow queries): the usual first casualty.
2. **Hot keys / hot cache** and cache hit ratio dropping.
3. **Single points of failure** and stateful components; thread/connection pools; the load balancer.
4. **Downstream dependencies** (third-party rate limits).

**Response, cheapest first:** scale the **stateless tier horizontally**; **cache** more; add **read replicas**; fix slow queries/indexes; move non-critical work to **queues** (async); **CDN**; **rate limiting** and load shedding; then **partition/shard** the data and consider a different store for the heaviest workload. Plan **graceful degradation** (turn off expensive features) and add **autoscaling, alerts and runbooks**. Quote numbers: "at 10×, ~5,000 writes/s exceeds a single primary, so we'd batch writes and shard by user id."`,
        ],
    }),

    "scaling-caching-queues": a({
        basic: [
            `A **load balancer** spreads incoming requests across many servers. We need it for:

- **Horizontal scalability:** add servers to handle more traffic.
- **Availability:** **health checks** remove failed instances automatically, so no single server is a point of failure.
- **Zero-downtime deploys** (rolling/blue-green) and **TLS termination**.
- **Efficiency:** algorithms like round-robin, least-connections, or consistent hashing for stickiness/caching.

**L4** balancers route on IP/port (fast, simple); **L7** balancers route on HTTP details (path, host, headers, cookies), enabling path-based routing and A/B tests. For the LB itself to be highly available, use a managed one or run a redundant pair (with a virtual IP/DNS). The app tier behind it should be **stateless** (sessions in Redis/JWT) so any instance can serve any request.`,
            `A **CDN (Content Delivery Network)** is a globally distributed network of **edge servers** that cache and serve content from a location **close to the user**.

Benefits: **lower latency** (shorter network path), **less load on the origin** (cache hits never reach it), better **availability** and DDoS absorption, and cheaper bandwidth.

How it works: the user's DNS lookup resolves to the nearest edge; on a **cache hit** the edge responds; on a **miss** it fetches from the **origin** and caches it per §Cache-Control§/TTL.

Use for static assets (images, JS/CSS, video), and cacheable API responses. Concerns: **invalidation/purging** (use versioned file names such as §app.3f9c.js§), caching of personalised content (vary by headers or don't cache), and cost.`,
        ],
        intermediate: [
            `They solve **different problems**, and are commonly combined.

- **Replication** keeps **copies of the same data** on multiple nodes. Goals: **availability** (failover), **read scaling** (serve reads from replicas), durability. It does **not** increase write capacity (all writes still go to the leader), and async replicas lag (eventual consistency).
- **Sharding (partitioning)** **splits the data** across nodes so each holds only part. Goals: scale **writes and storage** beyond one machine. It adds complexity: the shard key, cross-shard queries/transactions, rebalancing, and hot shards.

Typical growth path: optimise → cache → **read replicas** → **vertical scale** → **shard**. In a sharded system each shard is itself **replicated** for availability.`,
            `**Consistent hashing** maps both **nodes and keys onto a circular hash space (a ring)**. A key belongs to the **first node found moving clockwise** from the key's position.

**Why it is used:** with naive §hash(key) % N§, changing N (adding or removing a server) **remaps almost every key**, wiping caches and forcing huge data moves. With a ring, adding/removing a node only affects its **neighbouring range**: on average about **K/N keys** move.

**Virtual nodes:** each physical node is placed at many positions on the ring (e.g. 100-200 "vnodes") for an **even load distribution** and smoother rebalancing, and to give stronger machines more vnodes.

Used by: Cassandra, DynamoDB, Memcached clients, CDNs, load balancers, sharded caches. Replication can use the next N distinct nodes on the ring.`,
        ],
        advanced: [
            `**CAP theorem:** in a distributed data store you can guarantee at most two of **Consistency** (every read sees the latest write), **Availability** (every request gets a non-error response) and **Partition tolerance**. Since network partitions **will** happen, the real choice is **C vs A *during a partition***.

- **CP** (consistency first): refuse or delay requests to avoid stale/conflicting data. **Example: a bank balance or seat booking**; better to say "try again" than to double-sell. (ZooKeeper, etcd, HBase.)
- **AP** (availability first): keep answering, possibly with stale data, and reconcile later. **Example: a shopping cart, a "like" counter, a news feed**; slightly stale is fine. (Cassandra, DynamoDB default.)

Add nuance: when there is **no** partition, the trade-off is **latency vs consistency** (the **PACELC** theorem), consistency is a spectrum (strong, causal, eventual), and many systems let you tune it **per operation** (quorum reads/writes, §R + W > N§).`,
            `**Fan-out on write (push):** when a user posts, **precompute** and write the post id into each follower's feed (stored in a cache/Redis list). **Reads are fast** (read one list). Writes are **expensive and slow for users with many followers** (a celebrity with 50M followers causes a write storm), and it wastes work for inactive followers.

**Fan-out on read (pull):** store posts once per author; when a user opens the feed, **fetch and merge** recent posts from everyone they follow. **Writes are cheap**, but **reads are slow and heavy**.

**Hybrid (what real systems do):** **push for normal users**, **pull for celebrities** (merge their recent posts at read time), and push only to **active** users. Also precompute a ranked feed, cache aggressively, and paginate with cursors. Mention the trade-off in terms of read:write ratio and follower distribution.`,
        ],
        scenario: [
            `Walk through options **from cheapest and least risky to most complex**, and **diagnose first**.

1. **Find out what the writes are doing:** slow-query log / §pg_stat_statements§, lock waits, hot rows, unnecessary updates, write amplification.
2. **Cheap fixes:** remove unneeded **indexes** (each index adds write cost), fix queries, **batch** many small writes into one, shorten transactions, avoid chatty updates, tune connection pool and checkpoint settings.
3. **Scale up:** a bigger instance / faster disks (IOPS). Quick, but limited and costs more.
4. **Offload non-critical work:** move **reads** to replicas, write **asynchronously via a queue** (absorb bursts and write at a steady rate), drop heavyweight writes such as audit/analytics to a separate store.
5. **Reduce data size:** **archive/partition** old data (time-based partitions), smaller rows.
6. **Shard** the order table by a key such as §customer_id§ (largest effort: operational and query complexity).
7. Consider a write-optimised store for the heaviest workload (event log, wide-column).

Say which you'd do first (steps 1-2 are almost always the right start) and why you delay sharding.`,
        ],
    }),

    "observability-debugging": a({
        basic: [
            `The three pillars of observability, each answering a different question:

- **Logs:** discrete, timestamped **events** with detail ("payment 123 failed: card declined"). Best for *what exactly happened* in a specific case. Use **structured (JSON)** logs and avoid logging secrets.
- **Metrics:** **numeric time-series** aggregated over time (request rate, error %, latency percentiles, CPU, queue depth). Cheap, ideal for dashboards and **alerting**; tells you *that* something is wrong and how bad.
- **Traces:** the path of **one request across services** as a tree of timed **spans**. Tells you *where* the time went or which hop failed.

Workflow: an alert on a **metric** → a **trace** to find the slow/failing service → **logs** (filtered by trace/correlation id) for the root cause. Tools: Prometheus/Grafana, ELK/Loki, OpenTelemetry/Jaeger/Zipkin.`,
            `A **correlation id** (request id / trace id) is a **unique id generated at the system's edge** (gateway or first service) and **propagated through every hop**: in an HTTP header (§X-Request-Id§ or W3C §traceparent§), in Kafka message headers, and into async work. Every service includes it in **every log line** (in Java via **MDC**) and returns it to the client.

Why: in a distributed system one user action touches many services, and their logs are interleaved with thousands of others. Filtering on the id gives you the **entire story of one request** across all services in one query. It also lets support say "give me the request id from the error page".

Implementation: a servlet filter/interceptor to read-or-create it and put it in MDC; client interceptors to forward it; copy it into thread-pool tasks and Kafka headers (MDC does not cross threads automatically).`,
        ],
        intermediate: [
            `Work from **symptom to cause** and **measure rather than guess**:

1. **Scope it:** all requests or some (one tenant, one parameter)? Since when (a deploy, a data change, traffic growth)? Check dashboards for p50/p95/p99 latency, rate and errors.
2. **Trace it:** open a slow request's **distributed trace** to find the slowest span: our code, the DB, or a downstream call.
3. **Database:** look at the actual queries, run **EXPLAIN**, look for an **N+1**, a missing index, lock waits, or a changed plan.
4. **Dependencies:** slow third-party/internal calls, missing timeouts, retries.
5. **Resources:** CPU, **GC pauses**, memory, **thread pool saturation and queueing**, connection pool exhaustion (take **thread dumps**).
6. **Profile** (async-profiler / flame graph) if it is CPU-bound.
7. **Fix, then verify** with before/after numbers and add an alert or test so it cannot silently regress.`,
            `Two complementary checklists:

- **RED** (for **services / request-driven** systems, the user's view): **R**ate (requests per second), **E**rrors (failed requests %), **D**uration (latency distribution, p95/p99). Apply per endpoint or service.
- **USE** (for **resources**: CPU, memory, disk, network, thread/connection pools): **U**tilisation (% busy), **S**aturation (queued/waiting work), **E**rrors.

Use **RED to detect and scope a user-visible problem** ("checkout latency is up"), then **USE to find the constrained resource** ("DB connection pool is 100% utilised with a queue"). They resemble Google's **four golden signals** (latency, traffic, errors, saturation). Alert primarily on symptoms (RED/SLOs) and use USE metrics for diagnosis.`,
        ],
        advanced: [
            `Capture with §jstack <pid>§, §jcmd <pid> Thread.print§ or §kill -3 <pid>§. Take **3 dumps about 5-10 seconds apart**: one snapshot shows a state, several show **what is stuck vs what is moving**.

What to look for:
- **Deadlock:** the dump ends with "Found one Java-level deadlock" listing the threads and the locks they hold and wait for.
- **Thread states:** many threads in §BLOCKED§ ("waiting to lock <0x…>") → find the **owner** thread holding that monitor and what it is doing; many in §WAITING§/§TIMED_WAITING§ in a pool's §getTask§/queue §take§ → the pool is idle; many stuck in the **same stack frame** (a socket read, JDBC call, §Future.get§) → a slow dependency or **pool starvation**.
- **Hot CPU threads:** match the native thread id (§top -H§, hex "nid") to a Java thread.
- Group identical stacks to see the **dominant pattern**. Tools: fastThread, IntelliJ's analyser.`,
            `A good alert is **actionable, urgent, and tied to user impact**:

- **Symptom-based, not cause-based:** page on "error rate/latency SLO is burning", not "CPU is 80%" (which may be harmless).
- Based on **SLOs and burn rate** (multi-window: a fast window for sudden outages and a slow one for gradual burn) to avoid both noise and missed slow degradations.
- **Low false-positive rate:** every page that needs no action trains people to ignore alerts (alert fatigue).
- Includes **context and a runbook link**: what it means, dashboards, likely causes, mitigation steps.
- **Right severity and route:** page for urgent customer impact, ticket/Slack for the rest.
- Has an **owner**, is reviewed regularly, and has a sensible duration/threshold to avoid flapping.

Test: "if this fires at 3 a.m., is there something a human must do right now?" If not, it shouldn't page.`,
        ],
        scenario: [
            `**Priority: stop the customer pain, then find the cause.** Since the errors began with a deploy, the deploy is the prime suspect.

**Minutes 0-3 (triage):** acknowledge the page; confirm impact on the dashboard (30% errors, which endpoints/regions, since when); declare an incident, assign roles (incident lead, comms), and open a channel.
**Minutes 3-7 (mitigate first):** **roll back** the last deploy (or turn off the feature flag / shift canary traffic). Don't debug for an hour while users suffer. Check that the error rate returns to normal.
**Minutes 7-12 (if rollback isn't possible/doesn't help):** check logs/traces for the **top error** and its first occurrence, recent config/dependency/data changes, DB and downstream health, resource saturation.
**Minutes 12-15:** confirm recovery, post a status update to stakeholders, keep the new version out of production, preserve evidence (logs, heap/thread dumps).

**Afterwards:** a **blameless post-mortem** (timeline, root cause, why tests/canary missed it, action items such as canary analysis, automated rollback, better alerts).`,
        ],
    }),

    "docker-cicd": a({
        basic: [
            `- A Docker **image** is a **read-only template**: a layered filesystem plus metadata (the app, runtime, libraries, config, default command). It is built from a §Dockerfile§ and is **immutable and versioned** (§myapp:1.4.2§).
- A **container** is a **running instance of an image**: an isolated process (using Linux namespaces and cgroups) with a thin **writable layer** on top.

Analogy: image = class / recipe; container = object / dish. You can run many containers from one image; deleting a container discards its writable layer (so use **volumes** for data that must persist).

Containers share the host **kernel** (lighter and faster than VMs, which each carry a full OS). Good practice: small base images, one process per container, a non-root user, and tags/digests instead of §latest§.`,
            `**Docker Compose** defines and runs a **multi-container application** from one §docker-compose.yml§: services (app, database, Redis, Kafka), their networks, volumes, environment variables, ports, and start-up dependencies.

~~~yaml
services:
  app:
    build: .
    ports: ["8080:8080"]
    environment: [SPRING_DATASOURCE_URL=jdbc:postgresql://db:5432/shop]
    depends_on: [db]
  db:
    image: postgres:16
    volumes: [pgdata:/var/lib/postgresql/data]
volumes: { pgdata: {} }
~~~

§docker compose up§ starts the whole stack with service-name DNS (§db§ resolves automatically). It is ideal for **local development, integration tests and demos**: a one-command, reproducible environment. It is not an orchestrator for production at scale (use Kubernetes/ECS for that).`,
        ],
        intermediate: [
            `A **multi-stage build** uses **one image to build** and a **different, minimal image to run**, copying only the final artifact across.

~~~dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline          # cached layer unless pom changes
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
COPY --from=build /app/target/app.jar /app/app.jar
USER 1000
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
~~~

Benefits: **much smaller image** (JRE only, no Maven/JDK/source), a **smaller attack surface**, faster pulls/deploys, **reproducible** builds inside Docker, and good **layer caching** (copy the pom first so dependencies rebuild only when they change).`,
            `Both reduce deployment risk by running the new version alongside the old one.

- **Blue/green:** two full, identical environments. **Blue** serves production while **green** gets the new version and is tested; then you **switch all traffic at once** (LB/DNS). **Rollback is instant** (switch back). Cost: double the infrastructure during the deploy, and all users hit the new version at the same moment.
- **Canary:** release the new version to a **small percentage of traffic** (1% → 10% → 50% → 100%) while monitoring error rate and latency; **auto-abort/rollback** on regression. It limits the **blast radius** and tests with real traffic. Requires good metrics, traffic splitting and versions that can coexist.

Both need **backward-compatible database changes**, since old and new code overlap. Rolling updates are the simple cousin: replace instances gradually.`,
        ],
        advanced: [
            `During a zero-downtime (rolling/blue-green/canary) deploy, **old and new application versions run at the same time against the same database**, so every schema change must work for **both**. Use **expand → migrate → contract** (parallel change):

1. **Expand:** add the new column/table (**nullable or with a default**), do not drop or rename anything. Deploy the migration first.
2. **Deploy code** that **writes both** old and new structures and reads the old (or new with fallback).
3. **Backfill** existing data in the background in small batches.
4. **Switch reads** to the new structure, deploy.
5. **Contract:** in a *later* release, once nothing uses the old column, drop it.

Never rename/drop/change a column type in the same release as the code that depends on it. Avoid long **table locks** (use online DDL, §CREATE INDEX CONCURRENTLY§, batch backfills). Use Flyway/Liquibase in the pipeline and test the migration against production-sized data.`,
            `Modern JVMs (10+, and 8u191+) are **container-aware**: they read the **cgroup memory and CPU limits** instead of the host's. Points to know:

- **Heap sizing:** the default max heap is only ~**25%** of the container memory. Set §-XX:MaxRAMPercentage§ (e.g. 60-75%) or §-Xmx§ explicitly. The **total footprint is more than heap**: Metaspace, thread stacks, code cache, direct buffers and native memory. If the sum exceeds the limit the kernel **OOMKills** the container (exit 137), even though no Java §OutOfMemoryError§ occurred.
- **CPU limits** determine §availableProcessors()§, which sizes GC threads, the ForkJoin common pool and some thread pools; a tiny CPU limit (<2) can select the Serial GC and cause **CPU throttling** latency spikes.
- Tune with §-XX:+UseG1GC§/ZGC, enable GC logging, and expose JVM metrics (heap, GC pause, non-heap).
- In Kubernetes, set **requests and limits** deliberately and size the heap from the limit.`,
        ],
        scenario: [
            `The failure was a **non-backward-compatible, hard-to-reverse migration coupled to the release**. What should have been done:

1. **Make every migration backward compatible** with the *previous* app version (expand/contract), so rolling back the code is always safe even if the schema stays new.
2. **Decouple schema changes from code releases:** ship the expand migration in an earlier release, and the contract step later, after the code is stable.
3. **Avoid destructive "down" migrations as a rollback plan.** Prefer **roll-forward** fixes and forward-compatible changes; take a verified **backup/snapshot** before risky migrations.
4. **Rehearse** the migration and the rollback in a **staging environment with production-like data**.
5. Use **feature flags** to disable new behaviour without redeploying, and **canary** releases to catch problems while exposure is small.
6. Automate checks in CI (migration lint, compatibility test: new schema + old app).

Right now: roll **forward** with a hotfix or restore from the pre-migration snapshot if data wasn't changed, and write a post-mortem with these action items.`,
        ],
    }),

    "aws-essentials": a({
        basic: [
            `**Amazon S3** is highly **durable (11 nines), scalable object storage**: you store objects (files with metadata) in **buckets** and access them over HTTP by key.

Common uses: **static assets and website hosting** (often behind CloudFront), **user uploads** (via pre-signed URLs), **backups and archives** (lifecycle rules to Glacier), **data lake** and logs for analytics, build artifacts, and event sources (S3 events trigger Lambda/SQS).

Key concepts: **storage classes** (Standard, Infrequent Access, Glacier) for cost; **versioning**; **encryption** (SSE-S3/KMS); **bucket policies and IAM** for access; **Block Public Access** on by default; strong read-after-write consistency. It is *object* storage: no in-place partial updates, no POSIX filesystem, and not a database.`,
            `An **IAM role** is an AWS identity with **permissions but no long-term credentials**. Instead of access keys, a trusted entity (an EC2 instance, an ECS task, a Lambda function, another account, a federated user) **assumes the role** and receives **temporary, auto-rotating credentials** from STS.

A role has: a **trust policy** (who may assume it) and **permission policies** (what it can do, e.g. §s3:GetObject§ on one bucket).

Why it matters: it removes **hard-coded access keys** from code and config, which are a top cause of leaks. Apply **least privilege**, one role per workload. Roles also enable cross-account access. (An IAM *user* is a person/legacy identity with long-lived keys; prefer SSO and roles.)`,
        ],
        intermediate: [
            `| | Security Group | Network ACL |
|---|---|---|
| Applies to | **Instance / network interface** | **Subnet** |
| State | **Stateful** (return traffic automatically allowed) | **Stateless** (must allow both directions) |
| Rules | **Allow only** | **Allow and deny**, evaluated in numbered order |
| Default | Deny inbound, allow outbound | Default NACL allows all |

Use **security groups** as the main control (e.g. app SG allows port 8080 only from the load-balancer SG; DB SG allows 5432 only from the app SG, so rules reference *other groups*, not IPs). Use **NACLs** as a coarse subnet-level safeguard, e.g. to **explicitly block** a bad IP range. A common interview trap: because NACLs are stateless you must also allow the ephemeral return ports.`,
            `Both involve a second copy of the database, but for **different purposes**:

- **Multi-AZ:** a **synchronous standby in another Availability Zone**, used for **high availability and durability**. On failure (or maintenance) RDS **automatically fails over** (typically 1-2 minutes) and the **same endpoint** (DNS) points to the new primary. In the classic setup the standby **cannot serve reads**.
- **Read replica:** an **asynchronous** copy for **scaling reads** (reporting, heavy read traffic). It has its **own endpoint**, can lag behind (eventual consistency), can be cross-region, and can be **promoted** to a standalone DB (a manual DR option).

So: Multi-AZ = survive failures; read replica = scale reads. Production databases usually use **both**. Aurora differs: storage is shared across AZs and replicas read the same volume with low lag.`,
        ],
        advanced: [
            `With SQS **standard queues**, when a consumer **receives** a message, SQS does not delete it; the message becomes **invisible** for the **visibility timeout** (default 30 s). The consumer must **delete** it after success.

Interaction with failures:
- Consumer **crashes or is too slow** (processing exceeds the timeout) → the message **becomes visible again** and is **delivered to another consumer**: this is **at-least-once** delivery, so duplicates happen and handlers must be **idempotent**.
- If the timeout is **too short** for long tasks, messages are processed twice concurrently; set it **above the p99 processing time**, or extend it dynamically (§ChangeMessageVisibility§ heartbeat).
- **§maxReceiveCount§ + a dead-letter queue** moves "poison" messages out after N failed receives.

Also: **long polling** (§WaitTimeSeconds§) to reduce empty receives, and **FIFO queues** for ordering/deduplication (with message group ids).`,
            `Design for **no single point of failure across at least two Availability Zones**:

- **DNS & edge:** Route 53 (health checks) and **CloudFront** for static content and edge caching.
- **Load balancing:** an **Application Load Balancer** spanning ≥2 AZs, with health checks, in **public subnets**.
- **Compute:** an **Auto Scaling Group** across AZs in **private subnets** (min ≥ 2), with scaling policies on CPU/requests, launching from an immutable AMI/launch template or containers on ECS/EKS; **stateless** instances (sessions in ElastiCache or JWT, uploads in S3).
- **Data:** **RDS Multi-AZ** (+ read replicas), ElastiCache with replication, S3 for objects; backups and tested restores.
- **Networking:** a **NAT gateway per AZ**, tight **security groups**, IAM roles instead of keys.
- **Operations:** CloudWatch alarms, centralised logs, **Infrastructure as Code**, rolling/blue-green deploys, and cross-region DR if the RTO/RPO requires it.`,
        ],
        scenario: [
            `Use an **IAM role attached to the EC2 instance** (an **instance profile**) instead of access keys.

1. Create a role that **EC2 can assume** (trust policy for §ec2.amazonaws.com§).
2. Attach a **least-privilege policy**: only the needed actions on the exact bucket/prefix:

~~~json
{ "Effect": "Allow", "Action": ["s3:GetObject"], "Resource": "arn:aws:s3:::my-bucket/reports/*" }
~~~

3. Attach the role to the instance (instance profile).
4. The AWS SDK's **default credentials provider chain** automatically fetches **temporary credentials** from the instance metadata service (use **IMDSv2**), and refreshes them, so there is **no secret in code, config or the image**.

Extras: keep the bucket private (**Block Public Access**), add a bucket policy restricting access to the role, use a **VPC gateway endpoint** so S3 traffic stays off the public internet, enable encryption (KMS), and CloudTrail for auditing. For containers use **ECS task roles** or **IRSA** on EKS; for Lambda the execution role.`,
        ],
    }),

    "os-networking-security": a({
        basic: [
            `| | TCP | UDP |
|---|---|---|
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Guaranteed, **retransmits** lost packets | **Best effort**, no retransmission |
| Ordering | **Ordered** delivery | No ordering guarantee |
| Congestion/flow control | Yes | No (app's responsibility) |
| Overhead / latency | Higher | **Lower** |
| Typical use | HTTP(S), databases, SSH, email | DNS queries, video/voice calls, gaming, QUIC |

Choose **TCP** when correctness matters more than a bit of latency; choose **UDP** when **timeliness** matters more than perfection (a late video frame is useless; just show the next one). Note that HTTP/3 runs over **QUIC**, which is built on UDP but adds its own reliability and encryption.`,
            `**DNS (Domain Name System)** translates human-readable names (§api.example.com§) into **IP addresses**, like an internet phone book.

Resolution (when not cached): the app asks the OS **stub resolver** → a **recursive resolver** (ISP/8.8.8.8) → which queries a **root server** (points to the §.com§ TLD servers) → **TLD server** (points to the domain's nameservers) → the **authoritative nameserver** returns the record. Results are **cached** at every layer for the record's **TTL**.

Record types: **A/AAAA** (IPv4/IPv6), **CNAME** (alias), **MX** (mail), **TXT**, **NS**. Uses beyond lookups: **load distribution**, geo-routing and failover (Route 53). Gotchas: TTL means changes propagate slowly, and "it's always DNS" is a joke because stale caches and misconfigured records cause many outages.`,
        ],
        intermediate: [
            `A simplified **TLS 1.3** handshake (TLS 1.2 has one more round trip):

1. **ClientHello:** supported TLS versions, cipher suites, a random value and the client's **key-share** (ephemeral Diffie-Hellman public value), plus the server name (SNI).
2. **ServerHello:** the chosen cipher and the server's key-share; both sides can now compute a **shared secret** and derive session keys. The server then sends its **certificate** (encrypted) and a signature proving it holds the private key.
3. The client **verifies the certificate chain**: signed by a trusted CA, hostname matches, not expired or revoked.
4. Both send **Finished** messages (a MAC over the handshake), confirming that nothing was tampered with.
5. From then on, data is encrypted with fast **symmetric keys** (AES-GCM / ChaCha20).

Key ideas: **asymmetric** crypto is used only for authentication and key exchange; **symmetric** encryption carries the data. **Ephemeral (ECDHE)** keys give **forward secrecy**, so a stolen private key can't decrypt past traffic.`,
            `From the OS viewpoint:

- A **process** has its **own virtual address space**, file descriptor table and resources; the kernel isolates processes from each other. Creating/switching processes is heavier (separate page tables, TLB flush), and communication needs **IPC** (pipes, sockets, shared memory).
- A **thread** is a schedulable unit **within** a process, sharing its address space, heap and open files, but with its own **stack, registers and program counter**. Switching between threads of the same process is cheaper, and communication is just shared memory, which also means **races** and the need for synchronisation.

The kernel schedules **threads** (tasks) onto CPU cores; a crash (segfault) in one thread can take the **whole process** down. Java threads map 1:1 to OS threads (virtual threads in Java 21 are multiplexed over a few OS threads).`,
        ],
        advanced: [
            `A classic end-to-end question: follow the request through each layer.

1. **Browser:** parse the URL; check the HSTS list, browser/OS cache.
2. **DNS** lookup (cache → recursive resolver → root/TLD/authoritative) → IP.
3. **TCP** 3-way handshake (SYN, SYN-ACK, ACK) with the server or CDN edge.
4. **TLS** handshake for HTTPS (certificate check, key exchange).
5. **HTTP request** sent (HTTP/2 or /3), with cookies/headers.
6. **Server side:** CDN/edge → **load balancer / reverse proxy / WAF** → application server → business logic → **cache / database / other services** → response.
7. The **response** (status, headers, HTML) returns, possibly compressed.
8. **Browser rendering:** parse HTML → DOM, CSS → CSSOM, run JavaScript, build the render tree, **layout, paint, composite**, fetching sub-resources (CSS/JS/images, parallelised, reusing the connection).

Tailor depth to the role: for a backend role spend the most time on steps 5-7 (proxies, app server, caching, DB) and mention timeouts, keep-alive, and failure handling at each hop.`,
            `**Virtual memory** gives each process the illusion of a **large, private, contiguous address space**, independent of the physical RAM layout.

- The **MMU** translates virtual addresses to physical ones using **page tables** (memory is divided into fixed-size **pages**, typically 4 KB). The **TLB** caches recent translations for speed.
- **Demand paging:** pages are loaded only when touched. A **page fault** occurs when a page isn't in RAM; the OS loads it from disk (or **swap**) and resumes the process.
- **Isolation and protection:** a process cannot read another's memory, and pages carry permissions (read/write/execute).
- Enables **memory-mapped files** (§mmap§), shared libraries, copy-on-write (§fork§), and **overcommit**.
- **Thrashing:** when the working set exceeds RAM, constant swapping destroys performance.

Java relevance: the heap may be *reserved* (virtual) before it is *committed* (physical); **swapping a JVM heap** causes terrible GC pauses; and container limits count resident (physical) memory.`,
        ],
        scenario: [
            `A "connection reset" (**TCP RST**) means some endpoint (server, load balancer, firewall or proxy) **abruptly closed or refused the connection**. Only at **peak** suggests a **limit being hit** or an **idle-timeout mismatch**:

1. **Accept queue / backlog overflow:** the server can't §accept()§ fast enough, so §somaxconn§/§backlog§ overflows → resets or dropped SYNs.
2. **Exhausted limits:** file descriptors (§ulimit -n§), Tomcat/Netty **max connections** or thread pool, **DB or HTTP client pool** exhaustion.
3. **Idle-timeout mismatch:** the load balancer closes idle connections (e.g. 60 s) **before** the app's keep-alive timeout (or vice versa), so a client **reuses a connection that the other side already closed**. Make the **server keep-alive longer than the LB idle timeout**.
4. **Ephemeral port exhaustion / TIME_WAIT** on a client or proxy with many short connections; or the **conntrack table full** (NAT/firewall; see §dmesg§ "nf_conntrack: table full").
5. **Instances restarting/OOM-killed** or failing health checks during peak, or a deploy.
6. Network issues (MTU) are less likely.

Check §ss -s§, §netstat§, LB access/health logs, app metrics (pool usage, queue depth), kernel logs; fix with aligned timeouts, bigger limits, connection pooling and keep-alive reuse, and capacity.`,
        ],
    }),

    "behavioural-star": a({
        basic: [
            `For a behavioural round, answer with the same **Present → Past → Future** structure (about 90 seconds), but pick details that show **qualities the role needs**: ownership, collaboration, learning, impact.

**Skeleton (use only true facts about you):**
- *Present:* "I'm a [role] at [company], working on [system/product] with [stack]."
- *Past (two highlights):* "I [achievement with a number] and [second highlight, ideally showing teamwork or ownership]."
- *Future:* "Now I'm looking for [kind of problems/scale/team], which is why [this role] interests me."

Avoid reading your resume aloud, personal history from school days, and negativity about employers. End with a bridge to the role. Rehearse until it sounds conversational, not memorised.`,
            `Be **honest, brief and forward-looking**. Never badmouth your employer or team.

**Formula:** (1) a neutral, true reason, (2) what you're moving **toward**, (3) a positive close.

Examples (choose the one that is actually true for you):
- *Growth:* "I've learned a lot in [area]; now I want to work on [bigger scale / different problems] that my current scope doesn't offer."
- *Company change:* "My company is [winding down / restructuring], so I'm using the time to choose my next role deliberately. I'm looking for [what you want]."
- *Role fit:* "I've been wanting more [backend depth / ownership / mentoring] than my current setup gives me."

Don't overshare drama, don't lie (reference checks exist), and don't make it only about salary. Finish by connecting to the role: "…and that's why [this team] is appealing."`,
        ],
        intermediate: [
            `Use **STAR**: Situation, Task, Action, Result. Spend most time on **Action** (your decisions) and **Result** (impact), and quantify. Skeleton with **your own real incident**:

- **Situation (15%):** "In [month], [service] started [symptom: 5xx errors, slow checkout], affecting [N users/% of traffic]."
- **Task:** "I was on call / the owner, responsible for restoring service and finding the cause."
- **Action:** *Mitigate first* (rollback, flag off, scale out), then *investigate* (dashboards, traces, logs, thread/heap dump, DB plans), *identify the root cause* ("a missing index/N+1/pool exhaustion after release X"), *fix* it, and *communicate* progress.
- **Result:** "Service recovered in [time]; error rate back to [x]; and afterwards I [added alert/test/runbook/post-mortem] so it can't recur."

Pick an incident where **you** took concrete steps, mention what you learned, and keep technical depth ready for follow-ups. Say "I", not only "we".`,
            `Show **maturity, evidence and respect**. Structure with STAR, focusing on how you disagreed, not who was right.

- **Situation/Task:** briefly state the technical or priority disagreement and what was at stake ("[teammate] preferred [option A], I thought [option B] because [concern]").
- **Action:** you **listened first** and restated their view; moved the debate to **data and shared goals** (a small benchmark/prototype, a written comparison of trade-offs, asking a third person to weigh in); stayed respectful; agreed on **how to decide**.
- **Result:** the outcome (whichever way it went), the relationship afterwards, and what you learned. Being the one who **changed their mind** can be a strong answer.

Avoid stories where the other person was simply a fool, or where you "won" through seniority. Show that you can **disagree and commit**.`,
        ],
        advanced: [
            `Interviewers want **honesty, accountability and learning**, not a disguised success story.

1. **Context and decision:** what you decided and why it was reasonable with the information you had.
2. **What went wrong:** state it plainly ("it caused [impact]"), with no excuses or blame.
3. **How you noticed** and what you did: you told stakeholders early, mitigated, and fixed or reverted.
4. **What you changed afterwards:** a concrete habit or process (design review for risky changes, load test earlier, feature flags, write down assumptions and revisit them).

Choose a decision with **real but recoverable consequences**, not a trivial one and not a catastrophe. Close with how the lesson changed your later decisions, ideally with a short example of applying it. Avoid "my weakness is that I care too much".`,
            `Show a **repeatable prioritisation method**, plus communication.

1. **Clarify:** who needs what by when? What is the **impact** (users, revenue, risk) and the **consequence of delay** of each item? Often "everything is urgent" turns out to be two urgent things.
2. **Rank** by impact × urgency (and effort): production incidents and security first; then commitments with dates; then the rest.
3. **Make trade-offs visible:** tell stakeholders what will slip: "I can do A today or B, not both; which matters more?" Ask the manager/owner to decide priorities rather than silently overloading yourself.
4. **Sequence and protect focus:** time-box, do quick wins that unblock others, **delegate or say no** where reasonable.
5. **Communicate** progress and revise when new information arrives.

Back it with a real example from your work (what was competing, how you decided, the outcome).`,
        ],
        scenario: [
            `Shipping with a **known risk** is a judgment call that you make **transparently**, not silently.

1. **Assess the risk:** likelihood, **blast radius**, severity (data loss/security/safety vs a cosmetic bug), reversibility, and the cost of delay.
2. **Draw the line:** if it involves **security, data loss, compliance or user harm**, escalate and **don't ship** without a fix or explicit sign-off from the right owner.
3. **For tolerable risks, reduce them:** a **feature flag**, **canary/limited rollout**, monitoring and alerts on the specific failure, a tested **rollback plan**, and a ticket to fix it with a deadline.
4. **Communicate openly:** document the risk and decision, and make sure the product owner/stakeholders **knowingly accept** it. Never hide it.
5. After release, watch the metrics and follow up.

Closing line: "I'm comfortable shipping with a known, bounded and monitored risk when the business accepts it explicitly; I'm not comfortable hiding it or shipping an unbounded one."`,
        ],
    }),

    "project-walkthrough": a({
        basic: [
            `Choose the project where you have **real depth and measurable impact**, and tell it in about **2 minutes**:

1. **Problem and users:** what business problem, who uses it, why it mattered.
2. **Scale and constraints:** rough numbers (requests/day, data size, team size, deadlines).
3. **Architecture in one breath:** the main components and the technology, along with the request flow.
4. **Your contribution:** the parts **you** designed or built.
5. **Outcome:** a measurable result (latency reduced, cost saved, reliability improved) and what you learned.

Then **pause** and let the interviewer pick where to go deeper. Prepare a one-page diagram you could draw from memory. Don't include confidential details (company data, secrets, internal names); describe the problem generally. Be ready for any component you mention to be probed.`,
            `Be **precise about "I" versus "we"**. Interviewers dig exactly here to separate people who built things from those who were nearby.

- State the team size and your **specific role**: "I was one of four backend engineers; I owned [module/service], designed [X], and implemented [Y]."
- Describe the **decisions you made or influenced**, not just tasks you were assigned.
- Say clearly what you **did not** do ("the front-end and infra were handled by teammates").
- Mention collaboration: reviews, mentoring, working with product/QA/ops.

Never claim others' work, because follow-ups will expose it. Honest, specific ownership of a smaller piece is much stronger than vague ownership of everything.`,
        ],
        intermediate: [
            `Answer with **constraints → options → decision → consequences**, not "it's the best practice".

> "Given [constraints: team size, deadline, scale, existing stack, consistency requirement], we considered [A] and [B]. We chose [A] because [reason tied to a constraint]. The trade-off was [cost/limitation], which we accepted/mitigated by [X]."

Be ready to compare against at least one **alternative** and to say when your choice would be **wrong** (e.g. "at 100× the traffic I'd revisit this"). It is fine, even good, to admit that part of the reason was **practical** (time, the team knew Spring and Postgres). Avoid claiming it was perfect or that you'd change nothing; reflect on what you'd do differently with hindsight.`,
            `Pick a bug with **technical depth** (a race condition, memory leak, N+1, deadlock, data inconsistency, a production-only issue), and tell it as an investigation:

1. **Symptom:** what was observed and the business impact.
2. **Hypotheses:** what you suspected first, and what ruled it out.
3. **Investigation:** the **tools and evidence** (logs, metrics, thread/heap dump, EXPLAIN, a reproduction test, bisecting changes).
4. **Root cause:** the actual mechanism, explained clearly.
5. **Fix and verification:** the change, and how you proved it (a test reproducing it, load test, monitoring).
6. **Prevention:** an alert, test, review checklist or design change.

This showcases debugging methodology, persistence and communication. Practise explaining the root cause in two sentences before the details.`,
        ],
        advanced: [
            `Walk through it systematically instead of just saying "add more servers":

1. **Quantify:** "100× means roughly [N] req/s and [X] TB of data". Identify the **first bottlenecks** (usually the database).
2. **Stateless app tier** behind a load balancer with **autoscaling**.
3. **Caching** (Redis, CDN) for hot reads; fix expensive queries and indexes.
4. **Database scaling:** read replicas → partitioning/**sharding** by a good key; consider a different store for the heaviest data.
5. **Asynchronous processing:** queues/Kafka to absorb spikes, move non-critical work off the request path, make consumers idempotent.
6. **Protection:** rate limiting, back-pressure, timeouts, circuit breakers, bulkheads.
7. **Operations:** observability, load testing, capacity planning, multi-AZ/region, cost.
8. **Migration plan:** incremental, what changes first, how you'd avoid downtime.

Name the **trade-offs** (consistency, complexity, cost) at each step and say what stays the same.`,
            `Answer honestly and constructively: it shows **self-awareness and seniority**. Prepare a short list for each project, framed as "what I'd harden next", for example:

- **Single points of failure** and untested failover/backups.
- **No idempotency** on retried operations; no **timeouts/retries/circuit breakers** on downstream calls.
- **Concurrency edge cases** (lost updates, race conditions) and **data consistency** across services.
- No **back-pressure/rate limiting**; unbounded queues or pools.
- **Observability gaps** (no tracing, weak alerts), no load or chaos tests.
- **Security** hardening, secrets management, input validation.

For each, add **how you'd fix it and in what priority** ("first idempotency keys on payments because the money impact is highest"). Never say "there were none"; it signals inexperience.`,
        ],
        scenario: [
            `Stay **calm, curious and non-defensive**; this is a test of how you handle critique.

1. **Acknowledge:** "That's a fair concern; let me think through the interleaving." Don't dismiss it.
2. **Reason it out loud:** "Two requests read the same row, both compute from the old value, and the last write wins, so we'd lose an update" (or double-process).
3. **Say whether the system handled it:** be honest. If it did, explain how (a unique constraint, optimistic version column, atomic §UPDATE ... WHERE§, idempotency key, a single-writer queue). If it didn't, admit it: "this was a gap; here's what I'd do."
4. **Propose fixes with trade-offs:** an atomic conditional update (simplest), **optimistic locking** with retry (low contention), **pessimistic lock** (high contention), a **unique constraint**, or partitioning the writes through a queue.
5. Mention **testing it**: a concurrency test that fires many parallel requests.

Turning the challenge into a collaborative design discussion shows depth and humility.`,
        ],
    }),

    "resume-job-search": a({
        basic: [
            `Treat it as a **2-3 minute guided tour in reverse chronological order** that supports the role you're applying for, not a reading of the document.

1. **One-line headline:** your level and focus ("backend engineer with [X] years in Java/Spring, payments/e-commerce…").
2. **Current role in most detail:** what the team/product does, what **you** own, and **2-3 achievements with numbers** (impact, scale).
3. **Earlier roles briefly:** what you learned and why you moved on (growth, not complaints).
4. **Close with relevance:** "which brings me to this role, where [matching skills/problems]".

Prepare for any bullet on your resume to be probed in depth, and **remove or downplay** anything you can't discuss confidently. Keep numbers honest and consistent with what you'd say in a background check. Practise it aloud with a timer.`,
            `A strong answer is **specific, researched and connects the company's needs to your skills**; generic praise ("great brand, good culture") is weak.

- **Product / problem:** what they build and a challenge that excites you (scale, domain, reliability, data).
- **Engineering:** things you learned from their blog, tech stack, open-source work or talks, and how it matches your experience.
- **Fit and growth:** how your background helps them, and what you will learn there.
- **People / culture:** only if you have real evidence.

Example frame: "I've read about [specific system/product]; I've worked on [similar problem, e.g. high-volume order processing], and I want to deepen [X] at a scale like yours." Avoid answers that centre only on salary, brand name or "work-life balance".`,
        ],
        intermediate: [
            `Do your **market research first** (levels.fyi, Glassdoor, recruiters, peers) for the role, level, city and company type, then respond with a **researched range** rather than a single number or "negotiable".

- Give a **range** whose lower end you would actually be happy with, anchored to the market and the role's level: "Based on the scope and what I'm seeing for this level, I'm targeting [X-Y]. I'm flexible depending on the overall package and the role."
- Talk **total compensation**: fixed pay, variable/bonus, ESOPs (ask for the vesting schedule and a realistic valuation), benefits.
- If you can, ask **them** for the budgeted range first.
- Don't undersell yourself, don't inflate your current pay, and keep the tone collaborative.

Negotiate after you have an offer, when you have the most leverage, and have a **walk-away number** (and alternatives) in mind.`,
            `Choose by **relevance to the job description**, not by what you're proudest of. Read the posting, identify the top 2-3 needs (e.g. high-throughput services, reliability, Kafka, ownership), and pick the achievement that proves them.

Structure it in 60-90 seconds using **STAR + a number**: "At [company] the [problem]. I [action: designed/optimised/led] by [method]. As a result [metric: latency down x%, cost down y%, incidents down z]."

Prefer **outcomes over duties** ("reduced p99 from 1.2 s to 300 ms by removing an N+1 and adding a cache" beats "worked on performance"). Be ready for deep follow-ups, state clearly what **you** did, and have a backup achievement for a different angle (leadership, collaboration).`,
        ],
        advanced: [
            `Compare offers on **total value and fit**, not just the headline number.

1. **Compensation:** fixed vs variable vs equity; be realistic about ESOP value and liquidity; benefits; relocation/notice buy-out.
2. **Growth and learning:** scope, technical challenge, scale, mentors, promotion path.
3. **Team and manager:** talk to the people you'd work with; their quality shapes your growth more than the logo.
4. **Stability and risk:** company's financial runway, business model, layoffs, reputation.
5. **Work style:** location/remote, hours, on-call load, culture.
6. **Long-term career impact:** what's on your resume in 2-3 years.

Make a **weighted decision matrix** with *your* priorities, ask clarifying questions, sleep on it, and **negotiate using competing offers honestly** (never fabricate one). Request a reasonable **deadline extension** if you're waiting on another process, and decline politely and promptly where you say no.`,
            `Frame it as a **30-60-90 plan** with learning first, then contribution, then ownership, and show you'd involve your manager.

- **Days 1-30, learn:** set up the environment, read the architecture and key code paths, understand the domain, the deploy/release process, on-call and monitoring; meet the team and stakeholders; ship **small fixes or tests** early to learn the workflow.
- **Days 31-60, contribute:** take a **well-scoped feature or bug area**, participate in reviews and design discussions, improve docs/tests, shadow on-call.
- **Days 61-90, own:** deliver a **medium feature end to end**, start proposing improvements (performance, reliability, tooling), and take part in on-call.

Throughout: agree **expectations and success criteria** with your manager, hold regular 1:1s, ask for early feedback, and write down what you learn. Mention that you'd adapt this to what the team needs.`,
        ],
        scenario: [
            `Be **honest and professional**, and don't be forced into a number before you know the role.

**Step 1: deflect politely and ask for their range.** "I'm still learning about the role's scope and level, so I'd like to understand the budgeted range first. Could you share it?"

**Step 2: if they press, be truthful about current pay and give a researched expectation.** "My current fixed compensation is [X] with [Y] variable. Based on the market for this level, I'm looking for around [range], depending on the scope and the total package."

Guidelines:
- **Never inflate** your current CTC: employers can verify with payslips, Form 16 or the previous employer, and a lie can cost you the offer.
- Quote **ranges**, anchor to the **market and role level**, not to your current pay (especially if you're underpaid).
- You can add context if relevant ("my current company is winding down, so I'm selective about the next role") without sounding desperate.
- Keep the tone warm: you want the process to continue, and negotiate seriously only once you have an offer.`,
        ],
    }),
};
