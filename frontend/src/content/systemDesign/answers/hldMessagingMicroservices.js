import { a } from "./util";

// Model answers for the "Messaging & Microservices" module.
// § = backtick, ~~~ = code fence.
export const answers = {
    "queues-vs-streams": a({
        beginner: [
            `- A **message queue** (SQS, RabbitMQ) holds **tasks to be processed once**: a consumer receives a message, processes it and **deletes/acks it**, so it disappears. Competing consumers share the work; the queue is a **work buffer**.
- An **event stream / log** (Kafka, Kinesis) is an **ordered, durable, append-only log** of events that is **retained** regardless of consumption. Many independent consumers each track their **own offset** and can **replay** history.

Queue = "do this job" (consumed and gone). Stream = "this happened" (kept and re-readable).`,
            `**At-least-once** means the system **guarantees every message is delivered, but possibly more than once** (after a crash, timeout or retry before the ack was recorded).

So consumers must be **idempotent**: dedupe by a unique message id (a processed-ids table with a unique constraint, committed with the side effect), or make operations naturally idempotent (upserts, "set state" rather than "increment"). Ack/commit **after** successful processing.`,
            `A **dead-letter queue (DLQ)** holds messages that **repeatedly failed processing** (a malformed payload, a bug, a missing dependency), usually after N delivery attempts.

Without one, a **poison message** is retried forever, blocking the queue or wasting resources. The DLQ **isolates it for inspection and replay** (after a fix), while healthy traffic continues. You must **monitor and alert** on it, otherwise it is a silent data-loss bin.`,
        ],
        intermediate: [
            `Kafka **retains the log by time/size**, independent of consumer reads; a consumer group is just a set of **committed offsets**. A **new group with no committed offset** can start from the **earliest** retained offset (§auto.offset.reset=earliest§) and read the full history, or any offset by seeking.

SQS **deletes a message once a consumer acknowledges it**, so there's no history to replay. A new consumer only sees messages that are currently in the queue (and not yet deleted); gone is gone.`,
            `When SQS delivers a message it doesn't delete it: it becomes **invisible for the visibility timeout**. If the consumer **acks (deletes) before the timeout**, done. If the consumer crashes or takes longer than the timeout, the message **reappears and is delivered again**, possibly to another consumer.

Because "processed but crashed before delete" and "slow" are indistinguishable from "failed", SQS must redeliver: **at-least-once**. Exactly-once would need atomic coordination between processing and deletion, which isn't possible; so make handlers idempotent.`,
            `**Plain queue:** a message goes to **one** consumer, so you need to **fan out**: either publish to a **topic that fans out to one queue per service** (SNS → 3 SQS queues), or have each service poll its own copy. Cost: extra infrastructure and **each queue holds its own copy**; adding a new consumer later can't see past events.

**Stream:** all three consume the **same topic with their own consumer group**: no duplication, independent speeds, and **replay**. Cost: operational complexity, partition management, ordering/rebalance semantics, and consumers must track offsets.`,
        ],
        advanced: [
            `**Queue with autoscaled consumers:** scale on **queue depth / age of oldest message** (not CPU), cap max concurrency to protect downstream systems, use the queue as a **buffer** (it naturally provides backpressure), and set rate limits or batch sizes. If depth keeps growing, shed or prioritise (priority queues).

**Stream with one slow consumer group:** lag in one group doesn't affect others (separate offsets). Fixes: **scale that group's consumers up to the partition count**, optimise processing, batch, split slow work into a separate async step, or increase partitions (planning ahead). Monitor **consumer lag per partition**; alert on growth. Retention must be long enough that a lagging group doesn't lose data.`,
            `1. The consumer receives a message with a **unique event id**.
2. In **one database transaction**: check/insert the id into a **processed_events** table (unique constraint) **and** perform the business write. If the id already exists, skip.
3. **Commit the transaction first, then ack/commit the offset.**

If the app crashes after the DB commit but before the ack, the message is redelivered, the idempotency check finds the id and **skips** it: **effectively once**. The key is that the **dedupe record and the side effect commit atomically**. For external side effects (an email), pass an idempotency key to that system or record intent first.`,
            `A stream guarantees order **only within a partition**. Messages with the same key go to the same partition (by hash), so **per-key order is preserved**, but there's no global order across partitions.

For **order processing** choose the key as **§orderId§** (or §customerId§ if all events for a customer must be sequential): ensures all events of an order are ordered and handled by one consumer at a time. Avoid keys causing **hot partitions** (a mega customer) and remember that changing the partition count later remaps keys.`,
        ],
        followUps: [
            `Use a **stream (Kafka)** partitioned by **customerId** for the consumer that needs per-customer ordering (one consumer processes each partition sequentially), while the unordered consumer can use **its own consumer group** with higher parallelism (or processes in parallel threads/async since order doesn't matter).

If using queues: SNS fan-out to a **FIFO queue with MessageGroupId = customerId** for the ordered service and a **standard queue** for the other. One topic, two delivery guarantees, with different cost/throughput profiles.`,
            `A DLQ filling faster than humans can triage means a **systemic problem** (a bad deploy, schema change, outage of a dependency), not isolated bad messages.

Responses: **alert on DLQ rate**, **stop the bleeding** (roll back the change, pause the consumer to avoid burning messages), **group by error type** to find root cause, **fix then bulk redeploy/replay**, add automation (auto-retry after delay for transient causes), **retention long enough** for replay, and use **circuit breakers** so a dependency outage doesn't dump everything into the DLQ (retry topics with delay instead).`,
        ],
    }),

    "messaging-event-driven": a({
        beginner: [
            `- **Event notification:** a **small event** says "something happened" (§OrderPlaced(orderId)§); consumers that need details **call back** the source. Lightweight and decoupled, but creates **chatty coupling** (callbacks).
- **Event-carried state transfer:** the event **contains the data** consumers need (§OrderPlaced§ with items, price, address), so they can act **without calling back**, and can keep a local copy. Better autonomy and resilience; downsides are larger events and **data duplication/schema coupling**.`,
            `**Dual-write problem:** a service must update its **database** and **publish an event** to a broker, but they are two systems with no shared transaction. If the DB write succeeds and the publish fails (or the process crashes in between), the event is **lost**; if you publish first and the DB commit fails, you announced something that **never happened**.

**Transactional outbox:** write the event to an **outbox table in the same DB transaction** as the business change. A separate relay later reads the outbox and publishes to the broker, so the change and its event are **atomic**, and delivery is **at-least-once** (consumers must dedupe).`,
            `- **Choreography:** services **react to each other's events** with no central coordinator (Order → Inventory → Payment each publishing events). Loose coupling, but the end-to-end flow is **implicit** and harder to follow and debug.
- **Orchestration:** a central **orchestrator** tells each service what to do next and handles failures/compensation. The flow is **explicit and easy to monitor**, but the orchestrator is an additional component and a coupling point.

Use choreography for simple flows, orchestration for complex, branching ones.`,
        ],
        intermediate: [
            `Two separate systems, no shared commit:

- **DB then broker:** write commits, then the app crashes (or the publish fails/timeouts) → the **event is lost**; downstream never learns.
- **Broker then DB:** publish succeeds, then the DB commit fails → **phantom event** for a change that never occurred.
- **Retries:** if publish times out but actually succeeded, retrying creates a **duplicate**; if the DB write is retried after a partial failure, same problem.

There is no sequence of the two calls that is safe; the outbox/CDC pattern or a transactional event store makes them atomic.`,
            `- **Polling relay:** a job periodically selects unsent rows from the outbox and publishes them. **Simple**, no extra infrastructure, but adds **latency (poll interval)**, extra **DB load**, and needs care with ordering and locking (§SELECT ... FOR UPDATE SKIP LOCKED§).
- **CDC relay** (Debezium reading the DB transaction log): near **real-time**, low load on the DB, preserves commit order, scales well. Costs: **more infrastructure** (Kafka Connect), DB-specific setup, operational complexity, and schema/log retention considerations.

Start with polling; move to CDC when volume or latency requires it.`,
            `In **event sourcing** the source of truth is the **append-only sequence of events** (§AccountOpened§, §MoneyDeposited§...). **Current state = fold/replay of the events** for that entity (apply each event in order). To keep reads fast, take periodic **snapshots** and build **read models/projections** (CQRS).

Why: a complete **audit trail**, ability to **rebuild state or new views from history**, temporal queries ("what was the balance last Tuesday?"), debugging, and natural event publishing. Costs: complexity, event schema evolution, eventual consistency of read models.`,
        ],
        advanced: [
            `Example: **Place order** = (1) create order, (2) reserve stock, (3) charge payment, (4) schedule shipment, (5) send confirmation. Compensations: (1) cancel order, (2) release stock, (3) refund, (4) cancel shipment; (5) none needed (notifications are non-compensable; send a "cancelled" notice).

- **Choreography:** each service listens for events and **owns its own compensation**: e.g. Inventory listens to §PaymentFailed§ and releases the reservation; Order listens to failure events and cancels. Logic is **distributed**.
- **Orchestration:** the **orchestrator holds the state machine** and explicitly calls compensations in reverse order when a step fails; services just expose forward and compensating commands.

Make all steps and compensations **idempotent** and retryable.`,
            `Use **backward/forward-compatible evolution**, usually with a **Schema Registry** (Avro/Protobuf/JSON Schema) enforcing compatibility:

- **Add optional fields with defaults** (don't remove/rename/retype fields).
- Deploy **consumers first** for backward-compatible changes (new consumers read old events), or producers first for forward-compatible changes; with a rolling deploy use **FULL compatibility** so any combination works.
- Consumers are **tolerant readers** (ignore unknown fields).
- Include an explicit **schema/version** in the event, and for a truly breaking change publish to a **new topic/version** and migrate consumers gradually (or dual-publish).`,
            `Make the implicit flow visible:

- **Correlation/trace ids** (and causation ids) propagated in event headers, with **distributed tracing** across the broker.
- A **business-process dashboard**: process instance id → events timeline (a "saga log"), showing stuck/failed instances.
- **Structured logging** with the correlation id; **consumer lag, DLQ and retry metrics**.
- An **event catalogue/schema registry** documenting producers and consumers.
- **Timeout monitors** ("order not confirmed within 5 min" alerts), and tooling to **replay events** and re-drive failed sagas.`,
        ],
        followUps: [
            `The orchestrator must be **durable and stateless in memory**: persist the **workflow state (current step, data, status)** to a database or use a workflow engine (Temporal, Camunda, Step Functions). Each step transition is **recorded before** the action is invoked and after it completes.

On restart (or another instance taking over), it **loads unfinished instances** and **resumes from the last recorded state**, re-issuing the current step. Because steps are **idempotent** (idempotency keys per saga step), retries are safe even if the step had actually completed before the crash.`,
            `Pure asynchronous sagas don't fit a step that needs an immediate answer (e.g. validating a payment method before confirming the order).

Options: make **that step a synchronous call** (with timeout, retries, circuit breaker) inside the orchestration; or return a **provisional response** (§PENDING§) immediately and notify later; or **split** the flow into a synchronous "decision" part and asynchronous follow-up. Keep synchronous steps minimal and early (fail fast), ahead of costly side effects, and design compensation if a later async step fails.`,
        ],
    }),

    "microservices": a({
        beginner: [
            `A **microservice** is a **small, independently deployable service** that implements a focused business capability, owns its data and communicates via well-defined APIs or events.

**Database-per-service:** each service has a **private datastore** accessed only through its API, so services can evolve schemas, choose storage technology and deploy independently. A **monolith's shared database** lets any module read or write any table, which is simple (joins, transactions) but couples everything to one schema and one release cycle.`,
            `A **bounded context** is a boundary within which a **domain model and its language are consistent** (from DDD). Service boundaries should follow it because business capabilities change together and own their data and rules (**Ordering, Billing, Shipping**), giving **high cohesion and low coupling**.

Splitting by **technical layers** (a "database service", a "UI service") forces every feature to touch several services, causing chatty calls and coordinated deploys: a distributed monolith.`,
            `An ACID transaction works because **one database coordinates commit/rollback atomically**. With database-per-service, a business operation touches **multiple databases owned by different services**, and there's no shared transaction manager. Two-phase commit across services is slow, blocking, and often unsupported.

So you use **sagas** (a sequence of local transactions with **compensating actions**), eventual consistency, idempotent handlers and the outbox pattern, accepting temporary inconsistency in exchange for autonomy and availability.`,
        ],
        intermediate: [
            `- **Choreography:** services react to events; **no central coordinator**. **Gains:** loose coupling, simple for short flows, no single orchestrator. **Costs:** the overall flow is implicit, hard to trace/debug, risk of cyclic dependencies and hidden coupling.
- **Orchestration:** a **coordinator drives the saga** and the compensation. **Gains:** clear, centralised flow, easier monitoring and changes, simpler error handling. **Costs:** an extra component/service, risk of putting too much logic in the orchestrator, and tighter coupling to it.

Short, simple sagas → choreography; long, complex, branching ones → orchestration.`,
            `An **API gateway** is a single entry point for clients that handles **routing, authentication, rate limiting, TLS termination, aggregation, and monitoring** across services.

A **Backend-for-Frontend (BFF)** is a **client-specific** gateway: one per client type (web, mobile, partner) that shapes responses to that client's needs (aggregating calls, trimming payloads, tailoring auth), owned by the client team. A generic gateway serves everyone with the same API; BFFs avoid a one-size-fits-all API and a bloated gateway.`,
            `Sharing a database breaks the independence that microservices promise:

- **Hidden coupling:** a schema change by one service can break others; teams can't evolve independently.
- **Bypassed business rules:** other services write directly to tables, skipping the owner's validation.
- **Coordinated deployments** and lock-step migrations.
- **Performance coupling** (one service's heavy queries slow the others) and shared failure domain.
- Can't pick the best storage technology per service.

It is the classic "distributed monolith" anti-pattern; share data via APIs/events.`,
        ],
        advanced: [
            `Make each **step and its compensation idempotent and retryable**:

- Assign a **saga id** and an **idempotency key per step**; record in each service which saga/step was applied (and which compensation ran) so repeats are no-ops.
- Step 3 fails → run **compensations for steps 2 then 1 in reverse** (e.g. release reservation, cancel order); use **semantic undo** (a refund, not a delete).
- Compensations must be **always possible and monotonic** ("cancel" works whether or not step ever fully applied; use a tombstone/"cancelled" state so a late-arriving forward step is rejected).
- Retry compensations with **backoff** until success; if they continue to fail, **alert** and escalate to manual resolution (a human-in-the-loop queue).
- Keep the saga state **durable**.`,
            `Ask:

- **Does it change for different reasons / at a different pace** than the host service (separate team, release cadence)?
- **Different scaling, availability, security or technology needs** (e.g. PCI payments, GPU image processing)?
- Is it a **cohesive business capability/bounded context** with clear data ownership?
- Can it work with **loose coupling** (few synchronous calls)?
- Is the **operational cost** justified (the platform and team capacity exist)?

If it shares data intimately or must deploy with the host, keep it inside as a **module**. Prefer a modular monolith first; extract when reasons are proven.`,
            `Before splitting you need the **platform capabilities**:

- **CI/CD** automation and independent pipelines, containerisation/orchestration.
- **Observability:** centralised logging, metrics, **distributed tracing** with correlation ids, alerting.
- **Service discovery and load balancing**, an **API gateway**, and **config/secret management**.
- **Resilience tooling** (timeouts, retries, circuit breakers), messaging infrastructure.
- **Contract testing**, API versioning, and a data-consistency approach (sagas/outbox).
- Team skills and on-call culture for owning services end to end.

Without these, microservices increase pain rather than reduce it.`,
        ],
        followUps: [
            `It's a signal that the **boundary is wrong or the split is premature**: they are effectively one unit. Options: **merge them** back into one service (remove the network hop and deployment ceremony); or **redraw the boundary** so each owns a complete capability and cross-calls are infrequent. If you keep both, at least deploy through **one pipeline** and treat them as a unit. Don't pay the microservices tax without gaining independence.`,
            `Compensation failures are the nasty case. Make compensations **idempotent and retried indefinitely with backoff** (they must eventually succeed), logged durably in a **saga state store**. If a compensation can't succeed automatically (the external system is down for days, the business state forbids it), **escalate**: dead-letter it, **alert**, and place it in a **manual resolution workflow** (ops tooling) while keeping the saga in a "compensation failed" state with full context.

Design compensations to be **as simple and always-possible as feasible** (cancel flags, refunds) and prefer reservation-style steps that are easy to release.`,
        ],
    }),

    "service-discovery": a({
        beginner: [
            `In a monolith, components call each other in-process, with fixed addresses. With many services running as **dynamic, ephemeral instances** (autoscaling, restarts, deployments; IPs change constantly), a caller must **find the current network locations of healthy instances** of the service it wants.

**Service discovery** solves "where is service X right now?" without hard-coding IPs, and keeps the list accurate as instances come and go.`,
            `A **service registry** is a database of **available service instances and their network locations**: service name → list of instances (**IP, port**, metadata such as version, zone, health status, tags).

Instances **register on startup** (or are registered by the platform), **renew via heartbeats**, and are **deregistered** on shutdown or timeout. Clients (or a router) query it to get a current list. Examples: Eureka, Consul, ZooKeeper, etcd, Kubernetes' API (Endpoints).`,
            `- **Client-side discovery:** the **client queries the registry** and picks an instance itself (with client-side load balancing), e.g. Eureka + Spring Cloud LoadBalancer. Fewer hops and smart routing, but every client needs discovery logic and language libraries.
- **Server-side discovery:** the client calls a **fixed endpoint (load balancer/router)** that queries the registry and forwards the request, e.g. Kubernetes Services, AWS ALB. Clients stay simple; the router is an extra hop and a component to scale.`,
        ],
        intermediate: [
            `- **Heartbeats (renewals):** each instance periodically tells the registry "I'm alive"; if heartbeats stop for a **timeout**, the registry **evicts** it.
- **Health checks:** the registry or LB actively probes endpoints (§/health§); failing instances are marked unhealthy and excluded.

Together they remove crashed, hung or overloaded instances, so callers don't route to them. Use readiness vs liveness distinctions, and tune thresholds to avoid evicting healthy instances during transient pauses.`,
            `**DNS-based discovery:** universal and simple (every client already resolves names), no extra client libraries. But **TTL caching** delays updates, DNS isn't designed for health-aware, rapidly changing endpoints, limited metadata, and only coarse load balancing (round robin).

**Purpose-built registries (Eureka, Consul):** real-time **health checks**, richer metadata, watches/push updates, tags, key-value config, smart client-side load balancing. Cost: extra infrastructure to run and clients that integrate with it. Many systems use DNS for stable endpoints and a registry/mesh for dynamic service-to-service calls.`,
            `Eureka is designed for **AP**: during a partition (or when many instances stop heartbeating at once, e.g. network trouble), it **keeps serving the last known instance list** and enters **self-preservation mode** (stops evicting instances), instead of returning nothing.

Rationale: a **stale list is usually better than no list**: most instances are probably still alive, and clients handle the occasional dead one with retries/timeouts. Wiping the registry because of a network blip would turn a partial problem into a **total outage**.`,
        ],
        advanced: [
            `- The **Service** object gives a stable virtual IP (ClusterIP) and DNS name; its **selector** matches Pod labels.
- The **Endpoints/EndpointSlice** controller watches Pods and keeps a list of **ready Pod IPs:ports** (readiness probes decide inclusion).
- **kube-proxy** runs on each node, **watches Services and EndpointSlices** through the API server, and programs the node's networking (**iptables or IPVS rules**) so traffic to the Service's ClusterIP is **DNAT'd to one of the ready Pod IPs** (random/round-robin).
- **CoreDNS** resolves §my-svc.namespace.svc§ to the ClusterIP.

When Pods change, Endpoints update and kube-proxy reprograms the rules, with no client changes (server-side discovery).`,
            `The **control plane (istiod)** watches the platform (Kubernetes services/endpoints) and operator config (routing rules, policies), computes the **full configuration for each Envoy sidecar**, and **pushes it over a persistent gRPC stream (xDS APIs)**: updates arrive as soon as something changes.

Why it scales better than every app polling a registry: **one component watches and fans out** deltas, instead of thousands of clients polling and loading the registry; sidecars hold the config **locally**, so request routing needs **no registry lookups per call** and continues working if the control plane is down; it also gives uniform retries, mTLS, traffic splitting and telemetry without app changes.`,
            `It's a trade-off between **detection speed** and **false positives**:

- **Heartbeat interval** short enough to detect failure quickly (e.g. 5-10 s) but not wasteful.
- **Eviction timeout** should be **several missed heartbeats** (e.g. 3×) and greater than typical **GC/stop-the-world pauses** and brief network blips; otherwise healthy instances get evicted and traffic concentrates on others (a cascade).
- Combine with **client-side retries, outlier detection and circuit breakers** (fast, per-request detection) so slow registry eviction isn't the only protection.
- Use **self-preservation** and tune per environment, measuring actual pause distributions.`,
        ],
        followUps: [
            `A well-designed system should **keep working on the last known good data**: clients (or sidecars) **cache** the instance list and continue routing to known instances, using retries and health-aware load balancing; new instances and removals aren't reflected until it returns.

Design for this: client-side cache with sensible staleness, **fail open** to cached data instead of failing every call, **HA registry cluster** across AZs, retry/backoff for registration, and alerting. Registry downtime should degrade freshness, not availability.`,
            `Put a **server-side discovery layer in front**: expose a **stable name or VIP** via an **internal load balancer, DNS record, or reverse proxy** (NGINX/Envoy, Kubernetes Service/Ingress) that the legacy client can reach with a normal hostname, while the proxy handles registry-driven routing and health checks.

Alternatively a **sidecar/adapter** or **DNS-based discovery** (Consul DNS) lets the legacy app resolve names without changing code. Don't modify the client; adapt at the network layer.`,
        ],
    }),
};
