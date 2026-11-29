import { buildTopic } from "./schema";

export const topics = [
    buildTopic({
        id: "queues-vs-streams",
        module: "hld-messaging-microservices",
        order: 501,
        title: "Queues vs Streams",
        track: "HLD",
        prerequisites: ["distributed-systems-fundamentals"],
        relatedTopics: ["messaging-event-driven", "idempotency", "scalability-and-performance"],
        estimatedMinutes: 30,
        difficulty: "Medium",
        theory: {
            definition: `A **message queue** and an **event stream** are both mechanisms for moving data asynchronously between producers and consumers. They differ in a fundamental way: who owns a message after it has been read, and how many independent parties get to read it.

A **queue** (Amazon SQS, RabbitMQ) hands each message to exactly one consumer and then removes it — built for point-to-point work distribution.

A **stream** (Apache Kafka, Amazon Kinesis) appends every message to a durable, ordered log that is retained for a configured window regardless of who has already read it. Many independent consumer groups can each read the same log at their own pace, including replaying it from the beginning.`,
            whyItExists: `Distributed systems need to **decouple producers from consumers**, so a slow or temporarily-down consumer doesn't block the producer, and so load can be leveled instead of hitting a backend synchronously at peak traffic.

But "decoupled asynchronous delivery" actually covers two different jobs:

- **Distributing work**: exactly one worker should handle each job (resize this image, send this email, charge this card).
- **Broadcasting a fact**: every interested system should react independently (an order was placed — billing, inventory, and analytics all care, but none of them should have to coordinate with the others).

A queue is optimized for the first job; a stream is optimized for the second. Picking the wrong one either forces awkward workarounds (fanning a queue out per consumer) or adds unneeded operational complexity (managing consumer group offsets for a job that only ever needed one worker).`,
            coreConcepts: [
                "**Point-to-point vs pub/sub**: a queue delivers one message to exactly one consumer among a competing pool of workers; a stream lets N independent consumer groups each receive their own copy of every message.",
                "**Message lifecycle**: a queue deletes a message once it's acknowledged; a stream retains messages for a retention window (time-based or size-based) even after every current subscriber has read them — this is what makes replay possible.",
                "**Delivery semantics**: `at-most-once` (a message can be lost and is never retried), `at-least-once` (retried until acknowledged, so duplicates are possible), and `exactly-once` (not a real transport guarantee in almost any system — what's actually achievable is **effectively-once**, pairing at-least-once delivery with an idempotent consumer that de-duplicates).",
                "**Consumer groups and partitions** (Kafka-style streams): a topic is split into partitions for parallelism and per-partition ordering. Each consumer group tracks its own offset into each partition, completely independently of every other group reading the same topic.",
                "**Dead-letter queue (DLQ)**: when a message fails processing repeatedly (a poison message — malformed payload, a bug that always throws), it's moved off the main queue after a configured number of retries, so it stops blocking every healthy message behind it in line.",
                "**Backpressure**: when producers sustainably outpace consumers, queue depth (or consumer lag, for a stream) grows without bound unless something gives — autoscaling the consumer pool, shedding low-priority load, or explicit flow control back to the producer."
            ],
            howItWorks: `Queues and streams differ in exactly how a consumer receives and clears a message:

| | Queue (e.g. SQS) | Stream (e.g. Kafka) |
|---|---|---|
| **Receiving a message** | A consumer calls \`receive\`, which makes the message invisible to other consumers for a configurable **visibility timeout** — it isn't deleted yet. | Every message is appended to a partition's log with a monotonically increasing **offset**; a consumer group reads forward from its own committed offset. |
| **Marking it done** | The consumer explicitly deletes the message after processing. | The consumer group commits the offset it has processed up to — the message itself is never removed. |
| **On failure / redelivery** | If the consumer crashes or is slower than the visibility timeout, the message becomes visible again and is redelivered to another consumer — this is exactly why queues default to at-least-once delivery. A redrive policy routes it to a DLQ once its receive count exceeds a threshold, so it stops looping. | "Redelivering" just means resetting the committed offset backwards — the data was never deleted, so how far back you can go is governed only by the retention window. |

This is why a queue's model naturally deletes on completion, while a stream's model naturally retains the data and just moves a pointer.`,
            internalMechanics: `SQS's **visibility timeout** is a leasing mechanism, not a lock. The message row stays in the queue's storage, just flagged invisible until the timeout expires or the consumer deletes it. That's why a slow consumer risks duplicate processing: its lease expires before it finishes, another worker picks up the same message, and both are now "in flight" at once.

Kafka's log is physically an append-only sequence of **segment files** per partition, replicated to follower brokers for durability. A consumer's offset is just an integer, stored either in Kafka itself (a compacted internal topic, \`__consumer_offsets\`) or externally. So "replaying" a consumer group from scratch is nothing more than resetting that stored integer to 0 and letting the group re-read the still-present log from the beginning.`,
            analogy: "A queue is like a deli ticket counter: one ticket, one customer served, and then it's gone — if the clerk needs to redo an order, the ticket briefly disappears and reappears if nobody finishes it. A stream is more like a broadcast TV channel with a built-in DVR: the show airs once, but it's recorded, so any number of viewers can watch it live, an hour later, or replay it from the start — each viewer's remote (offset) is independent of everyone else's, and watching it twice doesn't erase it for the next viewer."
        },
        mentalModel: "The real question is never 'do I need ordering' or 'do I need durability' first — both queues and streams can offer those. The question is: does exactly one worker need to handle this message and then it's done (queue), or do multiple independent audiences need to see the same fact, possibly at different times, possibly replayed (stream)? Answer that first, and the delivery-semantics and DLQ questions become details, not decisions.",
        examples: {
            realWorld: [
                "An order-fulfillment worker pool pulls PaymentCaptureRequested messages from an SQS queue — exactly one worker should charge the card for a given order, so a competing-consumer queue is the right shape, not a broadcast.",
                "A Kafka topic named user-clicks is consumed independently by a real-time fraud-detection service, a batch analytics warehouse loader, and a personalization service — each reads the same log at its own pace and can replay history (e.g. to rebuild personalization models) without affecting the other two consumers.",
                "An SQS queue configured with a redrive policy moves any message that has failed processing 5 times into a dead-letter queue, so a single malformed payload from a buggy upstream service doesn't stall the thousands of healthy messages queued behind it."
            ],
            code: {
                language: "java",
                snippet: "public class OrderEventConsumer {\n    private final ProcessedEventRepository processedEvents; // dedup table keyed on eventId\n    private final InventoryService inventoryService;\n\n    public void handle(OrderPlacedEvent event) {\n        // Both SQS and Kafka give at-least-once delivery in practice, so this handler\n        // must tolerate being invoked more than once for the same eventId.\n        if (processedEvents.exists(event.getEventId())) {\n            return; // duplicate delivery — already handled, safe to ignore\n        }\n        inventoryService.reserve(event.getOrderId(), event.getItems());\n        processedEvents.markProcessed(event.getEventId()); // ideally same DB txn as the reserve() call\n    }\n}",
                explanation: "Neither queues nor streams give you real exactly-once delivery at the transport layer — what's achievable in practice is at-least-once delivery plus an idempotent consumer. This handler de-duplicates using a persisted event-id check, ideally committed in the same local transaction as the side effect it guards, turning 'may be delivered more than once' into 'effectively processed exactly once'."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    P[Producer] --> Q[Point-to-point Queue e.g. SQS]\n    Q --> W1[Worker A consumes and deletes message]\n    W1 -- fails N times --> DLQ[Dead-Letter Queue]\n    P --> S[Stream / Topic e.g. Kafka - retained log]\n    S --> G1[Consumer Group: Fraud Detection - own offset]\n    S --> G2[Consumer Group: Analytics - own offset]\n    S --> G3[Consumer Group: Personalization - own offset]\n    G2 -. can replay from offset 0 .-> S",
            caption: "A queue delivers each message to exactly one worker and deletes it; a stream retains the log so multiple independent consumer groups can each read (and replay) it at their own pace."
        },
        application: {
            whenToUse: [
                "Distributing discrete units of work to a pool of workers where exactly one worker should handle each job (image resizing, sending a single email, charging a single payment).",
                "Broadcasting a business event that multiple independent, decoupled systems need to react to without knowing about each other (order placed → billing, inventory, notifications, analytics).",
                "Needing to reprocess or replay historical events — rebuilding a search index, backfilling a new consumer, recomputing analytics after a bug fix — which only a retained log supports."
            ],
            whenNotToUse: [
                "Don't reach for a stream just to distribute one-off background jobs to a worker pool — a queue's competing-consumer model is simpler and doesn't require you to manage consumer group offsets or retention.",
                "Don't use a plain queue when several unrelated services must all react to the same event — you'd need one queue per consumer plus a fan-out mechanism (e.g. SNS-to-SQS), which is exactly what a stream already gives you natively.",
                "Don't pick a stream purely for 'it scales better' — a well-partitioned queue service can handle very high throughput too; pick based on the delivery topology (one consumer vs many), not raw throughput alone."
            ],
            comparisons: [
                { vs: "SNS fan-out to multiple SQS queues", note: "This recreates stream-like broadcast semantics on top of queue primitives — each downstream service gets its own queue copy of every message — but you lose native replay: once a message is consumed and deleted from a fan-out queue, that queue can't be rewound, whereas a Kafka consumer group can reset its offset." },
                { vs: "Kafka partitions vs SQS FIFO groups", note: "Kafka guarantees order only within a partition (chosen by a message key); SQS FIFO queues guarantee order only within a message group ID. Both trade full global ordering for parallelism — global ordering across all keys/groups isn't offered by either at scale." }
            ],
            advantages: [
                "Queues: simple competing-consumer model, natural backpressure via visibility timeout, cheap to reason about for one-shot task distribution.",
                "Streams: durable replay, multiple independent readers of the same data, natural fit for event-driven architectures with several downstream consumers."
            ],
            disadvantages: [
                "Queues: no replay once a message is deleted, and fanning out to many consumers means duplicating the queue per consumer.",
                "Streams: operationally heavier (partition management, offset tracking, rebalancing on consumer group changes), and 'exactly-once' framing on marketing pages still requires idempotent application logic in practice."
            ],
            tradeoffs: [
                "Redelivery window: a longer visibility timeout (queue) reduces duplicate processing risk for slow consumers but delays legitimate redelivery if a worker actually crashed.",
                "Retention length (stream): longer retention enables more replay but costs more storage; shorter retention saves cost but forecloses recovering from a bug discovered days later.",
                "Ordering vs parallelism: more partitions/groups increase throughput but only guarantee ordering within a partition/group, not globally."
            ],
            commonMistakes: [
                "Assuming 'exactly-once' is a transport guarantee and skipping idempotency in the consumer — almost every real system is at-least-once under the hood.",
                "Never configuring a DLQ, so one poison message retries forever and head-of-line-blocks every healthy message behind it.",
                "Treating a stream's consumer lag the same as a queue's depth alert — a growing queue means work isn't getting done; growing lag on one consumer group might be fine if that group is just a slow batch job, while another group on the same topic is healthy.",
                "Using a single shared queue for logically distinct workloads (e.g. urgent payment retries and low-priority email sends) so a burst of low-priority work starves the urgent one — separate queues or priority partitioning are needed instead."
            ]
        },
        practice: {
            think: "Before picking queue or stream, count how many independent systems need to see each event, and ask whether any of them will ever need to replay history. If the answer to 'how many independent consumers' is 'exactly one, and it's a disposable job,' you want a queue. If it's 'more than one, or someone will need to replay,' you want a stream.",
            attempt: "Design the async messaging layer for an order-placement flow where an OrderPlaced fact must independently trigger: (1) inventory decrementing stock, (2) billing charging the card, (3) a notification service emailing the customer, and separately, a data team wants to be able to backfill a new fraud-detection consumer next month against the last 30 days of orders. Decide what transport to use, and how you'd prevent one slow consumer (say, the notification service having an outage) from affecting the others.",
            hint: "Three independent consumers of the same fact, plus a future consumer that needs 30 days of history it wasn't even listening for at the time, is a strong signal against a plain queue — a queue's messages are gone once any one consumer takes and deletes them.",
            solution: "Publish OrderPlaced as an event-carried-state-transfer event to a Kafka topic partitioned by order ID (or customer ID, if per-customer ordering matters), with retention set to at least 30+ days to satisfy the future fraud-detection backfill requirement. Inventory, billing, and notifications each run as their own consumer group, so each tracks its own offset independently — an outage in the notification service just means its consumer group's lag grows while inventory and billing continue unaffected, since they are reading the same log through entirely separate offset pointers. When the fraud-detection team is ready, they create a new consumer group and either start from 'earliest' to replay the full 30-day retention window, or from 'latest' if they only need events going forward — no coordination with the other three consumers is required either way.",
            explanation: "This works because a stream decouples 'how many consumers exist' from 'how the data is stored' — the topic doesn't know or care who's reading it or how far behind they are, as long as they're within the retention window. A queue could not satisfy the backfill requirement at all, because once billing (say) received and deleted a message, it would be permanently gone for anyone else, including a consumer that didn't exist yet."
        },
        interviewQuestions: {
            beginner: [
                "What is the fundamental difference between a message queue and an event stream?",
                "What does it mean for a delivery guarantee to be 'at-least-once', and what must a consumer do to handle it safely?",
                "What is a dead-letter queue and why does a queue need one?"
            ],
            intermediate: [
                "Why can a brand-new Kafka consumer group replay a topic from the beginning, while a new SQS consumer cannot see messages that were already deleted?",
                "How does SQS's visibility timeout mechanism lead to at-least-once (rather than exactly-once) delivery?",
                "If three independent services need to react to the same event, what are your options with a plain queue versus a stream, and what does each cost you?"
            ],
            advanced: [
                "How would you design backpressure handling for a queue whose consumer pool is autoscaled, versus a stream where one consumer group is falling behind while others are healthy?",
                "Walk through how you'd achieve 'effectively-once' processing on top of an at-least-once transport, including where the idempotency check should be committed relative to the side effect.",
                "How does partitioning affect ordering guarantees in a stream, and how would you choose a partition key for an order-processing topic?"
            ],
            followUps: [
                "What happens to your design if one of the three downstream consumers needs strict ordering per customer, but another doesn't care about ordering at all?",
                "How would your answer change if the DLQ itself started filling up faster than an on-call engineer could triage it?"
            ]
        },
        videos: [{ title: "Kafka vs RabbitMQ vs SQS | Message Queues Explained", creator: "ThatNotesGuy", url: "https://www.youtube.com/watch?v=tyrlLoYdodk" }],
        revisionCheatSheet: [
            "Queue (SQS, RabbitMQ): one message → one consumer; deleted after ack; no replay.",
            "Stream (Kafka, Kinesis): one message → many independent consumer groups; retained log; replayable.",
            "At-least-once is the realistic default for both — build idempotent consumers, don't assume exactly-once.",
            "DLQ isolates poison messages after N failed retries so they stop blocking the healthy backlog.",
            "Backpressure: growing queue depth or consumer lag means autoscale consumers, shed load, or apply flow control — don't just let it grow.",
            "Choose queue for point-to-point disposable work; choose stream when multiple consumers (present or future) need the same data, possibly replayed."
        ],
        assessment: {
            questions: [
                { q: "A payment-charging task must be handled by exactly one worker out of a pool of 20. Which transport fits best, and why?", options: ["A stream, because it retains history", "A queue, because it delivers each message to only one competing consumer", "Either works identically for this case", "A stream, because consumer groups guarantee exactly-once"], correctIndex: 1, explanation: "A queue's competing-consumer model ensures exactly one worker takes and removes each message — exactly the point-to-point semantics this task needs; a stream is built for multiple independent consumers reading the same data, which isn't the requirement here." },
                { q: "Why can a new Kafka consumer group read a topic's history from the beginning, but a new SQS consumer cannot see previously delivered messages?", options: ["Kafka is simply faster than SQS", "SQS deletes a message once any consumer acknowledges it, while Kafka retains the log for a retention window regardless of what's been read", "SQS doesn't support multiple consumers at all", "Kafka stores messages only in memory, so replay is instant"], correctIndex: 1, explanation: "A stream's durability model retains messages for a configured window independent of consumption, enabling replay via resetting an offset; a queue's model deletes a message once acknowledged, so it's gone for good." },
                { q: "What does 'at-least-once' delivery obligate the consumer to do?", options: ["Nothing — the transport guarantees no duplicates", "Tolerate receiving the same message more than once, typically via an idempotency/dedup check", "Always process messages in strict global order", "Reject any message it has seen before, causing data loss"], correctIndex: 1, explanation: "At-least-once means a message can be redelivered (e.g. after a visibility timeout expires or a consumer crash), so consumers must be designed to handle duplicates safely, usually by deduplicating on a unique event ID." },
                { q: "What specific problem does routing a message to a dead-letter queue after N failed attempts solve?", options: ["It speeds up the queue overall", "It prevents a single poison message from blocking every healthy message queued behind it", "It guarantees exactly-once delivery", "It increases the queue's storage capacity"], correctIndex: 1, explanation: "Without a DLQ, a message that always fails processing (a poison message) would be retried indefinitely, and depending on the queue's ordering, could block healthy messages behind it — a DLQ isolates it for manual inspection instead." },
                { q: "A Kafka topic has one consumer group whose lag is steadily growing while two other consumer groups on the same topic are healthy. What does this most likely indicate?", options: ["The entire topic is broken and all consumers are affected equally", "That one specific consumer group is falling behind (e.g. a slow batch job or an outage), independent of the other groups, since each group tracks its own offset", "The producer has stopped sending messages", "The stream has silently converted itself into a queue"], correctIndex: 1, explanation: "Because each consumer group tracks its own offset independently, one group falling behind is isolated to that group — it doesn't affect the log itself or any other group's ability to read it." }
            ]
        }
    }),
    buildTopic({
        id: "messaging-event-driven",
        module: "hld-messaging-microservices",
        order: 502,
        title: "Messaging & Event-Driven Architecture",
        track: "HLD",
        prerequisites: ["queues-vs-streams"],
        relatedTopics: ["microservices", "transactions-acid-vs-base", "idempotency"],
        estimatedMinutes: 35,
        difficulty: "Hard",
        theory: {
            definition: `**Event-driven architecture (EDA)** structures a system around services producing and reacting to events — facts about something that already happened — instead of calling each other directly and waiting for a response.

There are three common flavors of what an "event" actually carries:

- **Event notification**: a thin message saying only that something happened (e.g. just an ID), forcing the consumer to call back for details.
- **Event-carried state transfer**: the event embeds the full relevant state, so consumers don't need a callback.
- **Event sourcing**: the sequence of events itself is the durable source of truth, and current state is derived by replaying them, rather than being stored directly.`,
            whyItExists: `As soon as a business process spans multiple services (place an order → reserve inventory → charge payment → schedule shipping), a purely synchronous chain of calls creates **tight temporal coupling**: every service in the chain must be up and fast for the whole flow to succeed, and a failure deep in the chain has to somehow unwind everything that already happened.

Event-driven design breaks that chain into independent reactions to facts, so services don't block on each other and can fail or retry independently.

But publishing an event reliably alongside a database write is not free. If you write to your database and then separately call the message broker, the two operations can succeed or fail independently — the database commit can succeed while the broker call fails (the event is silently lost), or vice versa. This is the **dual-write problem**, and the **transactional outbox pattern** exists specifically to eliminate it.`,
            coreConcepts: [
                "**Event notification**: a minimal payload (e.g. `OrderId 123 changed`) — loosely coupled since the event schema barely depends on the producer's internals, but consumers pay an extra round trip to fetch details, and that data might have changed again by the time they fetch it.",
                "**Event-carried state transfer**: the event itself carries the data a consumer needs (e.g. `Order 123 placed, items: [...], total: $42`) — no callback needed, but the event schema is now coupled to producer internals, and consumers can act on a snapshot that's already stale relative to the source.",
                "**Event sourcing**: instead of storing current state and overwriting it, you store the append-only sequence of state-changing events, so current state = `fold(events)`. This enables full audit history, temporal queries (\"what did the balance look like last Tuesday\"), and replay — at the cost of real complexity (snapshotting for performance, schema evolution of old events, rebuilding read models).",
                "**Choreography**: each service listens for events from others and independently decides what to do next. No central coordinator makes it easy to add a new reactive service, but the overall business process becomes implicit and scattered — harder to observe or debug as a whole (\"who actually owns the checkout workflow?\").",
                "**Orchestration**: a central saga orchestrator explicitly invokes each participant in sequence and tracks the overall workflow as an explicit state machine. The process becomes visible and centrally debuggable, but the orchestrator becomes a required dependency — and a place where coupling re-accumulates.",
                "**Transactional outbox**: instead of writing to the database and publishing to a broker as two separate operations, write the business row and an outbox row (representing the event to publish) in the same local ACID transaction. A separate relay process then reads unpublished outbox rows and publishes them, eliminating the window where one write can succeed without the other.",
                "**Eventual consistency cost**: because event-driven processing is asynchronous, there's always a window where different services momentarily disagree about the state of the world (inventory hasn't been decremented yet, even though the order shows as placed). The trade is availability and decoupling now, for a bounded amount of staleness elsewhere."
            ],
            howItWorks: `In the outbox pattern, a service's write path opens one local database transaction that inserts both the business row (e.g. a new \`Order\`) and a corresponding row into an \`outbox\` table (event type, aggregate id, JSON payload, published flag). Because both inserts are in the same transaction, they either both commit or both roll back — it's structurally impossible for the order to exist without a pending event, or for an event to exist for an order that was never actually created.

A separate relay then does the risky part:

1. Reads unpublished outbox rows, ordered so per-aggregate order is preserved.
2. Publishes each one to the broker.
3. Marks it published.

This publish-then-mark sequence isn't itself atomic across the database and the broker, so the relay only guarantees **at-least-once** delivery — downstream consumers still need to be idempotent.`,
            internalMechanics: `The relay can work two ways:

- **Polling**: a scheduled job periodically queries something like \`SELECT * FROM outbox WHERE published = false ORDER BY created_at\`. Simple, but it adds polling-interval latency and repeated query load.
- **CDC (change data capture)**: a tool like Debezium tails the database's write-ahead log/binlog directly, detects the insert into the outbox table the moment it's committed, and streams it to the broker with near-zero added latency and no polling overhead.

Either way, the relay marks (or deletes) the outbox row only after a successful publish acknowledgment from the broker. A crash between "broker acknowledged" and "row marked published" will cause that event to be re-published on relay restart — which is exactly why downstream consumers must be idempotent, mirroring the at-least-once discussion in queues vs streams.`,
            analogy: "Writing the business fact and drafting its notification in the same transaction is like sealing a signed contract and its notice-of-signing letter in one envelope before either leaves your desk: you never mail a notice for a contract that didn't actually go through, and you never finalize a contract without eventually mailing its notice — even if the mail truck (the relay) is delayed and only picks it up later. Choreography is like everyone at a company independently reading the company newsletter and deciding what it means for their own department; orchestration is like a single project manager reading a checklist aloud and explicitly telling each department when it's their turn."
        },
        mentalModel: "For every event, ask: is this a doorbell (a notification — go fetch details yourself) or a package (it already carries what you need)? And for every multi-step business process, ask: is this driven by a conductor who calls each player by name (orchestration), or by mutual agreement where each player listens for cues and decides for themselves (choreography)? Every design choice here trades some coupling for some visibility, and some strict consistency for some staleness — there is no option that avoids all three costs at once.",
        examples: {
            realWorld: [
                "An e-commerce checkout publishes an OrderPlaced event using event-carried state transfer (item list, total, shipping address embedded); inventory, billing, and shipping each subscribe and act independently in a choreography style — no service calls another directly, and adding a fourth subscriber (say, a loyalty-points service) requires no changes to the existing three.",
                "A ride-booking flow uses a central TripOrchestrator service that explicitly sequences reserve-driver → charge-rider → confirm-trip → notify-both-parties, and on a failure at any step, executes the specific compensating actions for whatever already succeeded — this orchestration style makes the whole booking workflow visible and testable as one state machine, at the cost of the orchestrator being a required dependency for every booking.",
                "A banking ledger implemented via event sourcing stores only the append-only sequence of Deposited/Withdrawn/Reversed events; the displayed balance is computed by folding them, and a disputed transaction is resolved by replaying the exact historical sequence rather than trusting a single mutable 'current balance' column that could have been corrupted by a bug."
            ],
            code: {
                language: "java",
                snippet: "@Transactional\npublic void placeOrder(Order order) {\n    orderRepository.save(order); // business write\n    OutboxEvent event = new OutboxEvent(\n        UUID.randomUUID(), \"OrderPlaced\", order.getId(), toJson(order), Instant.now(), false\n    );\n    outboxRepository.save(event); // same local transaction — atomic with the business write\n}\n\n// Runs on a separate schedule/thread, independent of the request that placed the order\npublic void relayOutboxEvents() {\n    List<OutboxEvent> pending = outboxRepository.findUnpublishedOrderByCreatedAt();\n    for (OutboxEvent event : pending) {\n        broker.publish(event.getAggregateId(), event.getType(), event.getPayload());\n        outboxRepository.markPublished(event.getId()); // crash here re-publishes on restart\n    }\n}",
                explanation: "Because the order row and the outbox row commit in one local transaction, there is no window where the order exists without a pending event, or an event exists for an order that was never committed — the dual-write problem is eliminated at the source. The relay's publish-then-mark step is not atomic across two systems (the database and the broker), so it only provides at-least-once delivery — a crash between the two lines can re-publish the same event, which is why every consumer of this event still needs to be idempotent."
            }
        },
        diagram: {
            kind: "sequenceDiagram",
            mermaid: "sequenceDiagram\n    participant Svc as Order Service\n    participant DB as Order DB (business + outbox tables)\n    participant Relay as Outbox Relay / CDC\n    participant Broker as Message Broker\n    participant Cons as Downstream Consumers\n    Svc->>DB: BEGIN TXN: insert Order row + insert Outbox row\n    DB-->>Svc: COMMIT (atomic)\n    Relay->>DB: poll or tail WAL for unpublished outbox rows\n    Relay->>Broker: publish OrderPlaced event\n    Broker-->>Relay: ack\n    Relay->>DB: mark outbox row published\n    Broker->>Cons: deliver event to each subscriber",
            caption: "The transactional outbox pattern: the business write and the outbox write commit atomically; a separate relay handles the at-least-once publish to the broker."
        },
        application: {
            whenToUse: [
                "Cross-service business workflows with several independent side effects that shouldn't require the producer to know about every consumer (order placement triggering billing, inventory, and notifications).",
                "Systems that need an audit trail, temporal queries, or the ability to rebuild derived state from scratch — event sourcing's strengths.",
                "Any service that publishes an event as a side effect of a database write — the outbox pattern applies almost universally there, not just to complex workflows."
            ],
            whenNotToUse: [
                "A single, simple operation fully contained within one service and one database transaction doesn't need events or an outbox at all — plain ACID is simpler and sufficient.",
                "Steps that must be synchronously consistent before responding to the user (e.g. 'did the payment succeed' needs to be known before showing a confirmation page) are usually better served by a direct synchronous call for that specific step, even inside an otherwise event-driven system.",
                "Choosing full event sourcing purely for 'auditability' when a simple audit log table alongside normal CRUD would satisfy the requirement with far less operational complexity."
            ],
            comparisons: [
                { vs: "Choreography vs orchestration", note: "Choreography scales better with fewer services and less need for cross-service visibility, since there's no central coordinator to become a bottleneck; orchestration wins once the workflow has several steps with compensations, because the state machine and failure handling live in one place instead of being implicit across services." },
                { vs: "Outbox with polling vs outbox with CDC (e.g. Debezium)", note: "Polling is simpler to build and reason about but adds latency (bounded by poll interval) and repeated query load; CDC tails the database log directly for near-real-time publishing with no polling overhead, at the cost of running and operating an additional CDC connector." }
            ],
            advantages: [
                "Decouples producers from consumers — new subscribers can be added without changing the producer.",
                "The outbox pattern removes an entire class of 'lost event' or 'phantom event' bugs caused by the dual-write problem.",
                "Choreography and orchestration both let individual services fail and retry independently instead of one synchronous chain failing as a unit."
            ],
            disadvantages: [
                "Eventual consistency means there is always a window of disagreement between services — this must be explicitly designed for, not discovered in production.",
                "Choreographed workflows can become very hard to trace end-to-end ('which of our twelve services actually handles a refund?') without strong distributed tracing.",
                "Event sourcing adds real long-term complexity: schema evolution of old events, snapshotting for replay performance, and rebuilding read models after any get out of sync."
            ],
            tradeoffs: [
                "Coupling vs visibility: choreography reduces coupling but hides the workflow; orchestration exposes the workflow explicitly but re-introduces a central dependency.",
                "Event richness vs staleness: event-carried state transfer avoids callbacks but can hand consumers already-stale data if the source changes again quickly.",
                "Outbox relay latency: polling interval directly trades latency for query load; CDC nearly eliminates that trade but adds an operational component."
            ],
            commonMistakes: [
                "Writing to the database, then calling the message broker as a separate step with no outbox — the classic dual-write bug where a crash between the two calls silently drops or duplicates an event.",
                "Building an orchestrator that becomes a 'distributed monolith': every new feature requires changing the central orchestrator, defeating the coupling benefits event-driven design was supposed to provide.",
                "Forgetting that outbox relays only guarantee at-least-once delivery, and shipping non-idempotent consumers that double-charge or double-ship on a re-publish.",
                "Treating event schemas as an implementation detail and changing them without versioning, breaking every downstream consumer still expecting the old shape."
            ]
        },
        practice: {
            think: "Before choosing choreography or orchestration, ask how many steps the workflow has and whether any step can fail in a way that requires undoing several already-completed steps in a specific order. A short deterministic sequence with real compensations usually wants a visible coordinator; a handful of independent reactions to one fact usually doesn't.",
            attempt: "Design the event-driven flow for a hotel booking system with three steps: (1) reserve the room, (2) charge the guest's card, (3) send a confirmation email. If charging the card fails, the reserved room must be released. Decide whether to use choreography or orchestration, and explain exactly how you'd reliably publish the initial 'room reserved' fact without risking the dual-write problem.",
            hint: "A failure at step 2 needs to specifically undo step 1 — that's a compensating action tied to a known prior step, not an independent reaction to a fact. Think about whether that's easier to express as 'billing-service, upon PaymentFailed, independently decides to call inventory to release the room' versus 'one place that already knows a room was reserved for this booking, and explicitly releases it.'",
            solution: "Use an orchestration-based saga: a BookingOrchestrator calls reserve-room, then charge-payment, then send-confirmation, each as its own local transaction in its own service. The initial room-reserved fact is persisted using the transactional outbox pattern inside the inventory service's own database transaction (insert the reservation row and an outbox 'RoomReserved' event row atomically), so there's no window where a room is reserved without an event ever being published, or an event published for a reservation that didn't actually commit. If charge-payment fails, the orchestrator explicitly invokes a compensating release-room action against the inventory service (rather than hoping some independent listener notices) and marks the booking failed; the confirmation email step is never reached.",
            explanation: "Orchestration fits here because compensations must be applied to a specific, known prior step in a specific order — that's naturally expressed as an explicit sequence with explicit undo actions, not as several services independently reacting to a shared fact. The outbox pattern is used for the initial event regardless of whether you choose choreography or orchestration, because the dual-write problem exists at the point where any service commits state and needs to reliably tell the rest of the system about it."
        },
        interviewQuestions: {
            beginner: [
                "What is the difference between event notification and event-carried state transfer?",
                "What problem does the transactional outbox pattern solve, and what is the 'dual-write problem' it avoids?",
                "What is the difference between choreography and orchestration for a multi-service workflow?"
            ],
            intermediate: [
                "Walk through exactly why writing to a database and then separately calling a message broker can lose or duplicate an event.",
                "Compare polling-based and CDC-based outbox relays — what does each cost and gain?",
                "In event sourcing, how do you derive 'current state' if you never store it directly, and why would you want to?"
            ],
            advanced: [
                "Design a saga for a workflow with 5 steps and specific compensations for each; where would you put the compensation logic in a choreography-based version versus an orchestration-based version?",
                "How would you version an event schema so that old and new consumers can both read the same topic during a rolling deployment?",
                "What operational tooling would you add to make a choreographed system's end-to-end business process debuggable in production?"
            ],
            followUps: [
                "What happens to your saga design if the orchestrator itself crashes mid-workflow — how does it resume correctly?",
                "How would your design change if one of the steps needed a synchronous, immediate answer rather than an eventual one?"
            ]
        },
        videos: [{ title: "What is the Transactional Outbox Pattern? | Designing Event-Driven Microservices", creator: "Confluent, an IBM Company", url: "https://www.youtube.com/watch?v=5YLpjPmsPCA" }],
        revisionCheatSheet: [
            "Event notification: thin event, consumer calls back for details. Event-carried state transfer: event carries the data itself.",
            "Event sourcing: store the sequence of events as the source of truth; current state = fold(events).",
            "Choreography: services react independently, no coordinator, workflow is implicit. Orchestration: a central coordinator explicitly drives and compensates.",
            "Transactional outbox: write business row + outbox row in one local transaction; a separate relay (polling or CDC) publishes at-least-once.",
            "Outbox eliminates the dual-write problem, but doesn't eliminate the need for idempotent consumers.",
            "Event-driven design always trades some synchronous consistency for eventual consistency — design explicitly for the disagreement window, don't discover it in production."
        ],
        assessment: {
            questions: [
                { q: "What specific failure does the transactional outbox pattern prevent?", options: ["Slow database queries", "The dual-write problem, where a database write and a message-broker publish can succeed/fail independently of each other", "Network latency between services", "Consumers processing events out of order"], correctIndex: 1, explanation: "By writing the business row and the outbox event row in one local ACID transaction, it becomes impossible for one to commit without the other — eliminating the window where an event is lost or published for a change that never actually committed." },
                { q: "In event-carried state transfer, what is the main trade-off compared to event notification?", options: ["It always requires a callback to the producer", "The event schema becomes coupled to the producer's internal data, and the payload can go stale relative to the source", "It cannot be used with a message broker", "It provides strict synchronous consistency"], correctIndex: 1, explanation: "Carrying full state in the event avoids a callback round trip but couples consumers to that schema and risks the consumer acting on data that's already outdated by the time it's processed." },
                { q: "In a choreography-based saga, if a payment step fails after inventory was already reserved, who is responsible for releasing the inventory?", options: ["A central saga orchestrator explicitly calls the release action", "The inventory service (or another listener) independently reacting to a PaymentFailed event", "The database automatically rolls back both services", "Nothing needs to happen — choreography doesn't support compensations"], correctIndex: 1, explanation: "Choreography has no central coordinator — each service listens for relevant events and decides its own next action, so the compensating release action is triggered by a service reacting to the failure event on its own." },
                { q: "Why does a CDC-based outbox relay (e.g. using Debezium) typically publish events with lower latency than a polling-based relay?", options: ["CDC skips the database entirely", "CDC tails the database's write-ahead log directly and reacts the moment a row commits, instead of waiting for the next scheduled poll interval", "Polling is inherently slower at the network layer", "CDC uses a faster message broker"], correctIndex: 1, explanation: "A polling relay is bounded by however often it runs its query; CDC observes the underlying transaction log in near real time, so it can react essentially as soon as the outbox row is committed." },
                { q: "Why must consumers of outbox-relayed events still be idempotent, even though the outbox guarantees atomicity between the business write and the event write?", options: ["Because the outbox pattern doesn't actually guarantee atomicity", "Because the relay's publish-then-mark-published step is not itself atomic across the database and the broker, so a crash there can cause the same event to be re-published", "Because message brokers never support delivery guarantees", "Idempotency isn't actually required once you use an outbox"], correctIndex: 1, explanation: "The outbox pattern solves the write-side atomicity problem, but the relay's own publish step is still only at-least-once — a crash between the broker acknowledging and the row being marked published will cause a re-publish on restart, so downstream consumers must still de-duplicate." }
            ]
        }
    }),
    buildTopic({
        id: "microservices",
        module: "hld-messaging-microservices",
        order: 503,
        title: "Microservices",
        track: "HLD",
        prerequisites: ["architecture-styles", "components-and-services"],
        relatedTopics: ["messaging-event-driven", "service-discovery", "api-design", "distributed-locks"],
        estimatedMinutes: 40,
        difficulty: "Hard",
        theory: {
            definition: `**Microservices** is an architectural style where a system is decomposed into small, independently deployable services. Each service owns its own bounded piece of the domain and its own data store.

Services communicate over the network — synchronously via **REST/gRPC**, or asynchronously via **messaging** — rather than through in-process function calls against a shared codebase and database.`,
            whyItExists: `A monolith's pain shows up at organizational scale before it shows up at technical scale. Many teams committing to one codebase and one deploy pipeline means every release is coupled to everyone else's changes, a single bug can crash unrelated features, and the build/test/deploy cycle slows down as the codebase grows.

Microservices exist to let independent teams own a service end-to-end — its API, its database, its on-call rotation — and deploy it on their own schedule. Teams can scale only the components that actually need more capacity (checkout vs. a rarely-used admin report), and even choose different tech stacks where it genuinely helps.

None of this is free. It trades a simpler, single-process system for a distributed one, with everything distributed systems bring: network failures, partial failures, eventual consistency, and a much larger number of moving parts to operate.`,
            coreConcepts: [
                "**Bounded context** (from Domain-Driven Design): a service's boundary should map to a bounded context — a part of the domain with its own internally-consistent model and vocabulary. `Order` means something different to the catalog team (a line-item reference) than to the shipping team (a package to route) — services should split along these conceptual seams, not along arbitrary technical layers like 'all database access' or 'all validation logic'.",
                "**Database-per-service**: each service exclusively owns its schema; no other service is allowed to read or write it directly — the only way in is that service's API. This is the rule that actually delivers independent deployability; a shared database between two 'independent' services silently recreates the exact coupling microservices were supposed to remove.",
                "**Synchronous vs asynchronous communication**: REST/gRPC calls fit when the caller genuinely needs an immediate answer to proceed; messaging/events fit for background work or broadcasting a fact. Overusing synchronous calls creates cascading failure chains (a slow downstream service makes every upstream caller slow or time out) and tight temporal coupling (every service in the chain must be up simultaneously).",
                "**The saga pattern**: once a business transaction spans several services, each with its own local database, there is no cross-service distributed transaction (no two-phase commit across independent services' databases in practice). A saga instead runs each step as its own local transaction and, if a later step fails, explicitly executes compensating actions to undo the steps that already succeeded — in either a **choreography** flavor (services react to each other's completion events) or an **orchestration** flavor (a central saga orchestrator explicitly sequences steps and compensations).",
                "**API gateway / backend-for-frontend (BFF)**: a single entry point in front of all services handling cross-cutting concerns (authentication, rate limiting, routing, request logging) so clients don't talk to N services directly. A BFF variant tailors a purpose-built API for a specific client type (mobile vs. web) instead of forcing every client to separately aggregate calls across many services.",
                "**Operational complexity vs independent deployability**: this is the honest, unavoidable trade-off — microservices buy independent deploys, independent scaling, and fault isolation, at the direct cost of needing distributed tracing, service discovery, eventual consistency handling, network failure handling, and many more moving parts to operate than a single deployable monolith."
            ],
            howItWorks: `Designing service boundaries starts from the domain, not the org chart or the database schema: identify the bounded contexts (Order Management, Inventory, Payments, Shipping), and give each one its own service and its own database.

Cross-service business processes (place an order) become **sagas**: each step commits locally, and every step with a side effect worth undoing gets an explicit compensating action (\`release-reserved-inventory\` undoes \`reserve-inventory\`; \`refund-payment\` undoes \`charge-payment\`). The two flavors coordinate this differently:

| | Choreography | Orchestration |
|---|---|---|
| **Who drives the workflow** | Each service reacts to events from others; no central coordinator. | A central saga orchestrator explicitly calls each participant in sequence. |
| **Visibility** | The overall process is implicit and scattered across services — harder to observe as a whole. | The workflow is an explicit, centrally debuggable state machine. |
| **Coupling** | Adding a new reactive service requires no changes elsewhere. | The orchestrator becomes a required dependency — a place where coupling re-accumulates. |

An **API gateway** sits in front of all of this, handling auth and routing so a mobile client makes one call to the gateway rather than five calls to five services.`,
            internalMechanics: `An orchestration-based saga is typically implemented as an explicit **state machine** persisted in a database table (\`sagaId\`, \`currentStep\`, \`status\`). If the orchestrator process crashes mid-workflow, it can resume from the last recorded step rather than starting over or losing track of what already happened — this persisted state is what makes the saga durable across restarts, not just an in-memory sequence of calls.

Compensating actions must run in the reverse order of the forward steps that succeeded, and each compensation itself must be idempotent and safe to retry, since the orchestrator may crash mid-compensation and need to replay it.

A database-per-service boundary is usually enforced not just by convention but by infrastructure — separate schemas, separate credentials, sometimes separate physical database instances — so a well-meaning developer can't quietly "just join across two services' tables" under deadline pressure.`,
            analogy: "A monolith is one large kitchen where every chef shares the same pantry and the same recipe book — coordination is fast and consistent, but if one chef ruins a step, the whole meal is delayed, and any change to the recipe book affects every chef. Microservices are a food court: every stall has its own pantry (its own database), cooks independently, and can be scaled or replaced without touching the stall next door — but now you need a food-court directory (service discovery) to find each stall, and an explicit plan for what happens if you've already paid and the burger stall runs out of buns halfway through your order (a saga compensation)."
        },
        mentalModel: "Microservices are an organizational and operational trade you make for independence — not a performance optimization and not free architectural virtue. Before splitting a component out, ask: do these two things change together and get read/written together almost every time? If so, splitting them into separate services just adds network calls and a saga's worth of complexity without buying you any real independence.",
        examples: {
            realWorld: [
                "An e-commerce checkout system split into order-service, inventory-service, payment-service, and shipping-service, each with its own database, coordinated via a saga so a payment failure triggers an explicit compensating release of the reserved inventory rather than a distributed rollback across four databases.",
                "Amazon's well-known 'two-pizza team' model, where each small team owns a service end-to-end — its code, its database, its on-call rotation — and deploys independently multiple times a day, which is only possible because the database-per-service boundary actually holds.",
                "An airline booking saga where reserve-seat commits locally in the seating service; if the subsequent charge-payment step then fails, the orchestrator issues a compensating release-seat call rather than attempting any kind of cross-service distributed rollback."
            ],
            code: {
                language: "java",
                snippet: "public class OrderSagaOrchestrator {\n    public void execute(OrderSagaContext ctx) {\n        try {\n            inventoryClient.reserve(ctx.orderId(), ctx.items());\n            paymentClient.charge(ctx.orderId(), ctx.amount());\n            shippingClient.schedule(ctx.orderId());\n            ctx.markCompleted();\n        } catch (PaymentFailedException e) {\n            inventoryClient.release(ctx.orderId(), ctx.items()); // undo the step that already committed\n            ctx.markFailed(\"payment_failed\");\n        } catch (ShippingUnavailableException e) {\n            paymentClient.refund(ctx.orderId(), ctx.amount());\n            inventoryClient.release(ctx.orderId(), ctx.items());\n            ctx.markFailed(\"shipping_unavailable\");\n        }\n    }\n}",
                explanation: "Each call here is a local transaction inside its own service's database — there is no distributed transaction spanning all four services. When a later step fails, the orchestrator explicitly runs compensating actions for every step that already succeeded, in reverse order. The saga's correctness depends entirely on every compensating action being idempotent and safe to retry, since ctx (the persisted saga state) must let the orchestrator resume correctly even if it crashes mid-compensation."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    Client --> GW[API Gateway]\n    GW --> OS[Order Service + own DB]\n    OS --> SO[Saga Orchestrator]\n    SO --> INV[Inventory Service + own DB]\n    SO --> PAY[Payment Service + own DB]\n    SO --> SHIP[Shipping Service + own DB]\n    PAY -- payment fails --> SO\n    SO -- compensate: release reservation --> INV",
            caption: "An order-placement saga: each service owns its own database, and the orchestrator explicitly runs compensating actions when a later step fails."
        },
        application: {
            whenToUse: [
                "Large systems with multiple teams that need independent deploy cadence and clear service ownership boundaries.",
                "Components with genuinely different scaling profiles or resource needs (a checkout service under heavy load vs. a rarely-used admin reporting feature).",
                "Domains with well-understood, stable bounded contexts where the seams between services are unlikely to need constant re-drawing."
            ],
            whenNotToUse: [
                "Early-stage products or small teams — start with a well-modularized monolith (clear internal module boundaries, one deployable) and only extract services once real, stable boundaries and scaling needs emerge.",
                "Components that almost always change together and are read/written together in the same request — splitting these just adds network calls and eventual-consistency handling without buying independence.",
                "Teams without the operational maturity yet for distributed tracing, on-call rotations per service, and CI/CD per service — the tax comes due immediately, the benefits accrue slowly."
            ],
            comparisons: [
                { vs: "Monolith", note: "A monolith deploys as one unit and can use simple in-process transactions across everything; it's far simpler to build and debug initially but every team is coupled to the same deploy pipeline and a single bug can take down unrelated features." },
                { vs: "Modular monolith", note: "A middle ground: enforce clear module boundaries (separate packages, no cross-module database access) inside a single deployable. It proves out real bounded contexts safely, and only the modules that actually need independent scaling/deployment get extracted into real services later." }
            ],
            advantages: ["Independent deployability per service — teams ship on their own schedule.", "Fault isolation — a crash or slowdown in one service doesn't directly crash unrelated services (with proper timeouts/circuit breakers).", "Independent, targeted scaling — scale only the services under load.", "Freedom to choose the best tech stack/datastore per service's actual needs."],
            disadvantages: ["Massively increased operational surface area — distributed tracing, service discovery, and per-service CI/CD/on-call all become mandatory, not optional.", "Cross-service business transactions require sagas instead of simple ACID transactions, adding real design complexity.", "Network calls between services introduce latency, partial failure, and retry/timeout logic that didn't exist as function calls in a monolith."],
            tradeoffs: [
                "Independent deployability vs consistency: splitting a database per service removes the ability to do a single ACID transaction across the old boundary, trading strong consistency for availability and independence.",
                "Team autonomy vs coordination overhead: each team owning a service end-to-end reduces cross-team blocking on day-to-day changes, but any cross-service contract change (an API, an event schema) now needs explicit coordination.",
                "Granularity: too few, too-large services recreate a monolith's coupling; too many, too-fine-grained services multiply network hops and operational overhead for little added independence."
            ],
            commonMistakes: [
                "Building a 'distributed monolith' — services so chatty and tightly coupled (shared database, synchronous call chains, must-deploy-together contracts) that you pay all the operational cost of microservices with none of the independence benefit.",
                "Sharing a database across 'independent' services, which silently defeats database-per-service and recreates the exact coupling the split was meant to remove.",
                "Skipping saga/compensation design and hoping a cross-service transaction 'just works,' discovering the gap only when a partial failure leaves the system in an inconsistent state in production.",
                "Putting business logic into the API gateway, turning it into a second, hidden monolith that every request must pass through."
            ]
        },
        practice: {
            think: "Before drawing service boundaries, list the bounded contexts in the domain first, independent of any existing codebase structure, and ask which of them truly need to scale, deploy, or fail independently. Boundaries drawn around technical layers (all validation, all database access) instead of domain concepts almost always regret themselves later.",
            attempt: "Design the service boundaries and the cross-service transaction handling for an e-commerce checkout: place order → reserve inventory → charge payment → schedule shipping. Decide how many services this needs, whether to coordinate the workflow via choreography or orchestration, and exactly what happens if the payment step fails after inventory has already been reserved.",
            hint: "Reserve-inventory and charge-payment are genuinely different bounded contexts (stock levels vs. financial transactions) with very different scaling and compliance needs (payment likely needs PCI-DSS isolation) — that's a strong signal they belong in separate services with separate databases, not a shared one.",
            solution: "Split into four services — order-service, inventory-service, payment-service, shipping-service — each with its own database. Coordinate the workflow with an orchestration-based saga: an OrderSagaOrchestrator (itself a small, focused service) calls reserve-inventory, then charge-payment, then schedule-shipping in sequence, persisting the saga's current step so it can resume correctly after a crash. If charge-payment fails, the orchestrator explicitly calls inventory-service's release-reservation endpoint (the compensating action for the step that already committed) and marks the saga failed before ever reaching schedule-shipping. Payment-service's stricter compliance/scaling needs are naturally isolated in its own service and database rather than being entangled with inventory's.",
            explanation: "Orchestration is chosen here because the compensation (releasing a specific prior reservation) needs to be applied precisely and in a known order — that's naturally an explicit sequence with explicit undo logic, not several services independently guessing what a PaymentFailed event should make them do. Database-per-service is what actually makes each service's independent deploy and scaling meaningful; without it, 'four services' would really just be one shared database with four deploy pipelines pointed at it."
        },
        interviewQuestions: {
            beginner: [
                "What is a microservice, and how is 'database-per-service' different from a monolith's shared database?",
                "What is a bounded context, and why should service boundaries follow it instead of technical layers?",
                "Why can't a business transaction spanning multiple microservices just use a normal ACID database transaction?"
            ],
            intermediate: [
                "Compare the saga pattern's choreography and orchestration flavors — what does each cost and gain?",
                "What is an API gateway, and how is a backend-for-frontend (BFF) different from a generic gateway?",
                "What specifically goes wrong when two 'independent' microservices share the same database?"
            ],
            advanced: [
                "Design compensating actions for a 5-step saga where step 3 can fail after steps 1 and 2 already committed — how do you guarantee the compensations themselves are safe to retry?",
                "How would you decide whether a piece of functionality should be its own microservice or stay inside an existing one?",
                "What operational infrastructure (tracing, discovery, config) has to exist before splitting a monolith into microservices is actually a net win?"
            ],
            followUps: [
                "What would you do differently if two of your 'independent' services turned out to always deploy together in practice?",
                "How would your saga design change if a compensation action itself could fail?"
            ]
        },
        videos: [{ title: "The Saga Pattern in Microservices | Orchestration VS Choreography | Distributed Transactions", creator: "Lazy Programmer", url: "https://www.youtube.com/watch?v=7xred44h4s0" }],
        revisionCheatSheet: [
            "Service boundaries follow DDD bounded contexts, not technical layers or the org chart.",
            "Database-per-service is what makes independent deployability real — a shared database recreates coupling.",
            "Sync (REST/gRPC) for immediate answers; async (messaging) for background/broadcast work — overusing sync creates cascading failures.",
            "Saga pattern replaces cross-service ACID: each step is a local transaction, with explicit compensating actions on failure.",
            "Choreography = no coordinator, implicit workflow; orchestration = explicit coordinator, visible/debuggable workflow.",
            "API gateway / BFF centralizes cross-cutting concerns and tailors APIs per client type — keep business logic out of it.",
            "The trade is always independent deployability vs operational complexity — never treat it as a free upgrade over a monolith."
        ],
        assessment: {
            questions: [
                { q: "What actually makes database-per-service deliver independent deployability, rather than just being a stylistic preference?", options: ["It makes queries run faster", "No other service can read or write another service's schema directly, so each service's internal data model can change without coordinating with anyone else", "It reduces the number of servers needed", "It automatically enforces the saga pattern"], correctIndex: 1, explanation: "If two services share a database, a schema change in one can break the other, and deploying one independently of the other is no longer safe — database-per-service is what actually removes that coupling." },
                { q: "In an orchestration-based saga, where does the logic for compensating (undoing) a failed step live?", options: ["Scattered across each service, which independently reacts to failure events", "Centralized in the saga orchestrator, which explicitly calls the compensating action for each step that already succeeded", "It doesn't exist — orchestration assumes steps never fail", "In the API gateway"], correctIndex: 1, explanation: "Orchestration's defining trait is a central coordinator that explicitly sequences steps and, on failure, explicitly invokes compensations for whatever already committed — this is what makes the workflow visible and centrally debuggable." },
                { q: "A 'distributed monolith' refers to which anti-pattern?", options: ["A monolith deployed across multiple data centers for redundancy", "A set of microservices so tightly coupled (shared database, chatty synchronous calls, must-deploy-together contracts) that they carry all the operational cost of microservices with none of the independence benefit", "Using more than 10 microservices in one system", "A microservice that has more than one database table"], correctIndex: 1, explanation: "The term describes services that are only nominally separate — in practice their coupling forces them to deploy and scale together, which means the system paid the full operational tax of being distributed without gaining real independent deployability." },
                { q: "Why is overusing synchronous (REST/gRPC) calls between microservices risky at scale?", options: ["Synchronous calls are always slower than asynchronous ones", "A slow or failing downstream service directly makes every synchronous upstream caller slow or fail too, creating cascading failures and requiring every service in the chain to be up simultaneously", "REST cannot carry structured data", "gRPC doesn't support authentication"], correctIndex: 1, explanation: "Synchronous call chains create tight temporal coupling — every hop in the chain must be available and responsive for the whole chain to succeed, and a slowdown anywhere propagates backward through the chain." },
                { q: "When is splitting a component out into its own microservice least justified?", options: ["When it has a genuinely different scaling profile than the rest of the system", "When it almost always changes together with, and is read/written together with, another component in the same request", "When it needs a different technology stack for good reasons", "When a different team needs to own its deployment schedule"], correctIndex: 1, explanation: "If two things nearly always change and get accessed together, splitting them into separate services adds network calls, a saga's complexity, and eventual consistency, without buying any real independence — that's the textbook sign of a boundary drawn in the wrong place." }
            ]
        }
    }),
    buildTopic({
        id: "service-discovery",
        module: "hld-messaging-microservices",
        order: 504,
        title: "Service Discovery",
        track: "HLD",
        prerequisites: ["microservices", "networking-basics"],
        relatedTopics: ["load-balancing", "observability", "fault-tolerance"],
        estimatedMinutes: 30,
        difficulty: "Medium",
        theory: {
            definition: `**Service discovery** is the mechanism by which a caller finds the current network location (IP address and port) of a healthy instance of the service it wants to call.

In a dynamic environment, instances are ephemeral — created and destroyed by autoscaling, redeployed, rescheduled to different hosts by an orchestrator, or crashed and restarted. A static, hardcoded list of addresses would go stale within minutes.`,
            whyItExists: `In a single monolith running on a fixed set of machines, there's nothing to discover — the whole application is one deployable unit.

Once a system is split into many independently-scaled, independently-deployed microservices running on dynamic infrastructure (containers rescheduled across hosts, instances scaled up/down by load), a hardcoded IP list breaks the moment any instance moves, restarts, or a new one is added — which, at any real scale, is constantly.

Service discovery replaces the unanswerable static question "what is the IP of the payment service" with a live, queryable one: "what are the currently healthy instances of the payment service, right now."`,
            coreConcepts: [
                "**Service registry**: the source of truth mapping a service name to its current set of healthy instance addresses (examples: Netflix Eureka, HashiCorp Consul, etcd, ZooKeeper, or the Kubernetes control plane exposed via its API/DNS).",
                "**Registration**: how an instance's address gets into the registry. **Self-registration** has the instance itself call the registry on startup and deregister on graceful shutdown (e.g. a Eureka client embedded in the service). **Third-party registration** has a separate component observe the instance's lifecycle and register/deregister on its behalf (e.g. the Kubernetes control plane registering pods based on scheduling events).",
                "**Health checks and heartbeats**: registry entries must be kept honest — instances send periodic heartbeats to prove they're alive, or the registry/platform actively probes a health endpoint. Entries that stop heartbeating or start failing health checks are evicted so callers stop being routed to dead instances.",
                "**Client-side discovery**: the calling service itself queries the registry, receives back the list of healthy instances, and applies its own load-balancing algorithm (e.g. round robin) to pick one before calling it directly — the classic Netflix Eureka + Ribbon combination. Puts discovery/load-balancing logic in every client, but avoids an extra network hop through an intermediary.",
                "**Server-side discovery**: the caller simply sends its request to a well-known, stable address — a load balancer or a platform-managed virtual endpoint — and that intermediary queries the registry and forwards the request onward (e.g. a Kubernetes Service, or a cloud load balancer). Client code stays simple, at the cost of the load balancer/proxy becoming a required hop and a component that itself must scale and stay available.",
                "**DNS-based discovery**: resolving a service name to instance address(es) via ordinary DNS lookups (e.g. Kubernetes' internal cluster DNS, or SRV records) — simple and language-agnostic since every runtime already speaks DNS, but subject to DNS caching/TTL staleness and lacking rich metadata (weights, real-time health) that a purpose-built registry API can expose.",
                "**Service mesh** (Envoy/Istio-style sidecar): the modern evolution, where a small proxy runs alongside every service instance and transparently handles discovery, load balancing, retries, timeouts, and mutual TLS — application code no longer talks to a registry at all; a mesh control plane continuously pushes the current routing configuration to every sidecar."
            ],
            howItWorks: `Two concrete setups show the mechanics end to end.

In a **self-registering, client-side** setup (Eureka): an instance boots, registers itself with the registry, and sends a heartbeat on a fixed interval to prove it's still alive. A calling service's client library periodically fetches (and locally caches) the registry's current view of healthy instances for the services it depends on, then applies its own load-balancing policy locally to pick one for each call.

In a **server-side, platform-managed** setup (Kubernetes): a pod is registered into a Service's backing \`Endpoints\` object once its readiness probe passes. \`kube-proxy\` watches for changes to that \`Endpoints\` object and programs routing rules so traffic sent to the Service's stable virtual IP/DNS name is distributed only across currently-ready pods — the calling code never queries anything itself, it just calls a fixed name.

| | Client-side discovery | Server-side discovery |
|---|---|---|
| **Who queries the registry** | The calling client itself | An intermediary (load balancer / platform) on the client's behalf |
| **Who picks the instance** | The client's own load-balancing logic | The intermediary |
| **Client complexity** | Higher — every client needs discovery + load-balancing logic | Lower — the client just calls a fixed address |
| **Extra network hop** | None | Yes — through the load balancer/proxy, which must itself scale and stay available |
| **Example** | Netflix Eureka + Ribbon | Kubernetes Service + kube-proxy |`,
            internalMechanics: `Eureka instances send a heartbeat roughly every 30 seconds by default, and the registry evicts an entry after missing heartbeats for about 90 seconds. Crucially, Eureka clients cache the registry's last-known-good view locally and keep using it even if the registry itself becomes briefly unreachable — deliberately favoring availability (serve a possibly slightly-stale list) over strict freshness during a network partition.

In Kubernetes, \`kube-proxy\` watches the API server for changes to a Service's \`Endpoints\` (or \`EndpointSlice\`) objects and programs \`iptables\`/\`IPVS\` rules on every node, so requests to the Service's virtual IP get load-balanced directly to a currently-ready pod's real IP. A pod only gets added to \`Endpoints\` once its readiness probe passes, which is what prevents traffic from reaching an instance before it's actually ready to serve.

In a service mesh, the control plane (e.g. \`istiod\`) computes the full routing/health picture and pushes it to every Envoy sidecar over a streaming config protocol (**xDS**), so discovery updates propagate to every proxy without any change to application code at all.`,
            analogy: "Client-side discovery is like every guest at a large conference personally checking the schedule board to find which room a session is in, then walking there directly. Server-side discovery is like there being a single information desk: a guest just tells the desk who they want to see, and the desk itself looks it up and points (or escorts) them there. A service mesh is like giving every guest a smart earpiece that quietly reroutes them around a room that just closed or an elevator that just broke, without the guest ever needing to know a schedule board exists at all."
        },
        mentalModel: "Every flavor of service discovery answers the same two questions differently: who actually queries the registry — the calling client itself, or something acting on the client's behalf — and how stale is 'currently healthy' allowed to be before a caller risks getting routed to a dead instance. Answer those two questions for any discovery mechanism and you've understood its real trade-offs.",
        examples: {
            realWorld: [
                "Netflix's original microservices platform used Eureka as a client-side registry paired with Ribbon for client-side load balancing, deliberately choosing to serve a possibly-stale cached instance list during a network partition rather than blocking calls entirely — availability over strict consistency.",
                "A Kubernetes Service gives every group of pods behind it one stable virtual IP and DNS name; kube-proxy transparently updates the underlying routing as pods are created, terminated, or rescheduled across nodes, so calling code just does an ordinary HTTP call to http://order-service and never touches a registry API directly.",
                "Istio deploys an Envoy sidecar next to every pod; istiod continuously pushes the current set of healthy endpoints to every sidecar, so mesh-wide load balancing, automatic retries, and mutual TLS between services all happen in the sidecar layer with zero changes to the application's own code."
            ],
            code: {
                language: "java",
                snippet: "public class ClientSideLoadBalancer {\n    private final ServiceRegistryClient registry; // e.g. a Eureka client, cached and refreshed periodically\n    private final AtomicInteger counter = new AtomicInteger();\n\n    public URI resolve(String serviceName) {\n        List<ServiceInstance> healthy = registry.getInstances(serviceName); // local cache, not a live call every time\n        if (healthy.isEmpty()) {\n            throw new NoHealthyInstanceException(serviceName);\n        }\n        int index = counter.getAndIncrement() % healthy.size();\n        return healthy.get(index).getUri(); // simple round robin over the currently healthy set\n    }\n}",
                explanation: "This is the mechanical core of client-side discovery: the calling service holds a locally cached, periodically-refreshed view of healthy instances and makes its own load-balancing decision — exactly what a Eureka-plus-Ribbon-style client does. The load-balancing decision never leaves the caller's own process, which avoids an extra network hop through an intermediary, at the cost of every client needing this logic (or a shared library implementing it) rather than a single load balancer implementing it once."
            }
        },
        diagram: {
            kind: "flowchart",
            mermaid: "flowchart TD\n    subgraph Client-side Discovery\n    C1[Calling Client] -->|query| R1[Service Registry]\n    R1 -->|list of healthy instances| C1\n    C1 -->|client picks and calls| I1[Instance A]\n    end\n    subgraph Server-side Discovery\n    C2[Calling Client] -->|request| LB[Load Balancer / K8s Service]\n    LB -->|query| R2[Service Registry]\n    LB -->|forwards to| I2[Instance B]\n    end\n    I1 -- heartbeat --> R1\n    I2 -- readiness probe / heartbeat --> R2",
            caption: "Client-side discovery: the caller queries the registry and load-balances itself. Server-side discovery: the caller talks to a load balancer, which queries the registry and forwards on its behalf."
        },
        application: {
            whenToUse: [
                "Dynamic, cloud-native environments with autoscaling and frequent instance churn, where hardcoded addresses would break constantly.",
                "Systems that need automatic failover away from unhealthy instances without manual intervention.",
                "Multi-service architectures where new service instances need to become callable the moment they're ready, without a deploy or config change elsewhere."
            ],
            whenNotToUse: [
                "Small, static deployments with a fixed, rarely-changing set of servers — a simple config file or static load balancer entry is simpler and has less to operate.",
                "When the platform already provides discovery transparently (e.g. Kubernetes Services) — building an additional application-level registry on top duplicates what the platform already does well.",
                "Extremely latency-sensitive internal calls where even a client-side registry lookup's caching interval is unacceptable — though this is rare in practice since registries are designed to be queried from a fast local cache."
            ],
            comparisons: [
                { vs: "DNS-based discovery", note: "DNS is simple and universally supported by every runtime, but DNS caching/TTL means clients can hold onto a stale address for longer than a purpose-built registry's heartbeat-driven eviction would allow, and plain DNS records carry no rich health/weight metadata." },
                { vs: "Bare client-side registry vs full service mesh", note: "A bare registry (Eureka) gives you discovery and load balancing but leaves retries, timeouts, and mTLS as separate concerns every service must implement; a service mesh sidecar bundles discovery with all of those cross-cutting concerns in one place, outside application code, at the cost of running and operating the mesh's control and data planes." }
            ],
            advantages: [
                "Removes hardcoded, constantly-stale address lists as instances scale up/down or get rescheduled.",
                "Enables automatic failover — callers stop being routed to instances that fail health checks or heartbeats.",
                "A service mesh additionally centralizes retries, timeouts, and security (mTLS) without touching application code."
            ],
            disadvantages: [
                "The registry itself becomes a critical piece of infrastructure — if it's unavailable or serving stale data, every dependent call is affected.",
                "Server-side discovery adds a mandatory extra hop through a load balancer/proxy that must itself be scaled and kept available.",
                "A full service mesh adds real operational complexity (control plane, sidecar resource overhead, a new layer to debug) on top of the registry itself."
            ],
            tradeoffs: [
                "Freshness vs availability: a registry can either strictly enforce up-to-the-second health (risking rejecting calls during a brief registry hiccup) or serve a cached, possibly slightly stale list (risking routing to an instance that just died) — most production registries (Eureka included) deliberately choose the latter.",
                "Client-side vs server-side: client-side avoids an extra network hop but pushes discovery/load-balancing logic into every client (and every language used); server-side keeps clients simple but makes the load balancer a required, must-scale component.",
                "Heartbeat/health-check interval: a shorter interval detects failures faster but adds more registry load and can prematurely evict an instance during a transient GC pause; a longer interval is gentler but slower to react to real failures."
            ],
            commonMistakes: [
                "Not tuning heartbeat/eviction timeouts, so instances are evicted prematurely during a normal GC pause, or dead instances keep receiving traffic far longer than acceptable.",
                "Treating a registry like Eureka as strongly consistent, when it deliberately favors availability and can legitimately serve a slightly stale instance list during a partition.",
                "Skipping readiness probes so a newly-started instance receives production traffic before it's actually ready to serve requests (e.g. before it's finished warming a local cache).",
                "Building a custom application-level registry on infrastructure (like Kubernetes) that already provides equivalent discovery natively, duplicating functionality and adding an unnecessary extra system to operate."
            ]
        },
        practice: {
            think: "Before choosing a discovery mechanism, identify who already knows about instance health changes fastest and most reliably in your environment — is it your application's own client library, or does your deployment platform (Kubernetes, an orchestrator) already track this natively? Building a custom mechanism on top of a platform that already solves this is a common and avoidable mistake.",
            attempt: "Design service discovery for a payment-service that autoscales from 3 instances to 30 during a flash sale and back down afterward, running on Kubernetes. Explain what a naive hardcoded IP-list configuration would get wrong here, then describe what changes (if anything) if you later add a service mesh like Istio on top.",
            hint: "Think through the full lifecycle: a hardcoded list is written once, but this fleet's actual healthy-instance set changes continuously as it scales — what specifically breaks, and at what point in that lifecycle?",
            solution: "A hardcoded IP list would go stale within minutes: as the deployment autoscales from 3 to 30 pods, new pod IPs are never added to the static list (missed capacity), and as it scales back down, old IPs remain in the list pointing at instances that no longer exist (failed calls). Instead, expose the payment service via a Kubernetes Service; each new pod is added to the Service's Endpoints only after its readiness probe passes, and kube-proxy continuously reprograms routing rules as pods are created and terminated — calling services simply call the Service's stable name and never touch a registry directly (server-side discovery via the platform). Adding Istio on top replaces plain kube-proxy routing with Envoy sidecars that add automatic retries on transient failures, per-request timeouts, mutual TLS between the caller and payment-service, and fine-grained traffic metrics — the discovery mechanism (still driven by the same Kubernetes Endpoints) doesn't fundamentally change, but the sidecar now handles the cross-cutting reliability and security concerns that would otherwise need to be built into every caller.",
            explanation: "This works because Kubernetes already tracks pod lifecycle natively via readiness probes and the Endpoints API — reusing that instead of building a parallel application-level registry avoids duplicating a solved problem. Layering a service mesh on top doesn't change who the source of truth is for 'which pods exist'; it changes what happens once a target is chosen, adding resilience and security transparently."
        },
        interviewQuestions: {
            beginner: [
                "What problem does service discovery solve that a monolith never has to deal with?",
                "What is a service registry, and what does it store?",
                "What is the difference between client-side and server-side service discovery?"
            ],
            intermediate: [
                "How do health checks and heartbeats keep a service registry from routing traffic to dead instances?",
                "Compare DNS-based discovery to a purpose-built registry like Eureka or Consul — what does each gain and lose?",
                "Why does Eureka favor serving a possibly-stale cached instance list over rejecting calls during a network partition?"
            ],
            advanced: [
                "Explain exactly how Kubernetes' Endpoints objects and kube-proxy work together to implement server-side discovery.",
                "How does a service mesh's control plane (e.g. istiod) propagate discovery and routing changes to every sidecar, and why is that more scalable than every application instance polling a central registry directly?",
                "How would you tune heartbeat interval and eviction timeout to balance fast failure detection against false-positive evictions during transient pauses (like GC)?"
            ],
            followUps: [
                "What would happen to your design if the service registry itself became unavailable for two minutes?",
                "How would your approach change for a legacy client that can't be updated to speak to a registry at all?"
            ]
        },
        videos: [{ title: "Service Discovery In Microservices | Netflix Eureka", creator: "CodeSnippet", url: "https://www.youtube.com/watch?v=kfOWyEfEE8s" }],
        revisionCheatSheet: [
            "Service registry: source of truth mapping service name → current healthy instance addresses.",
            "Registration: self-registration (instance registers itself) vs third-party registration (platform registers on its behalf).",
            "Health checks/heartbeats evict stale or dead instances so callers aren't routed to them.",
            "Client-side discovery: client queries registry and load-balances itself (Eureka + Ribbon) — no extra hop, more client logic.",
            "Server-side discovery: client calls a load balancer/platform endpoint, which queries the registry on its behalf (Kubernetes Service) — simpler clients, mandatory extra hop.",
            "DNS-based discovery: simple and universal, but subject to caching/TTL staleness and lacks rich health metadata.",
            "Service mesh (Envoy/Istio): sidecar-based evolution adding discovery + retries + timeouts + mTLS + observability, transparent to application code."
        ],
        assessment: {
            questions: [
                { q: "What is the defining difference between client-side and server-side service discovery?", options: ["Client-side discovery doesn't use a registry at all", "In client-side discovery the calling service itself queries the registry and load-balances; in server-side discovery, an intermediary (load balancer/platform) queries the registry on the client's behalf", "Server-side discovery is only possible with DNS", "Client-side discovery guarantees strong consistency, server-side does not"], correctIndex: 1, explanation: "The distinguishing factor is who performs the registry lookup and load-balancing decision — the client itself (client-side) versus a load balancer or platform component acting for the client (server-side)." },
                { q: "Why does Eureka intentionally serve a cached, potentially slightly-stale list of instances during a network partition rather than refusing to answer?", options: ["Because it doesn't support health checks", "Because it favors availability over strict freshness, so callers can still make progress instead of being blocked entirely", "Because stale data is always harmless", "Because it only supports server-side discovery"], correctIndex: 1, explanation: "Eureka deliberately trades some freshness for availability — clients keep using their last-known-good cached view rather than failing outright when the registry is briefly unreachable, which favors keeping the system operating over strict correctness of the instance list." },
                { q: "In Kubernetes, what specifically determines whether a newly-started pod starts receiving traffic through a Service?", options: ["Whether the pod's container image was built recently", "Whether the pod passes its readiness probe and gets added to the Service's Endpoints object", "Whether the pod has the most available CPU", "Whether the pod was manually added to a config file"], correctIndex: 1, explanation: "A pod is only added to a Service's Endpoints (and therefore becomes reachable through it) once its readiness probe passes — this is exactly what prevents traffic from reaching an instance before it's actually ready to serve requests." },
                { q: "What capability does a service mesh (e.g. Istio with Envoy sidecars) add on top of basic service discovery, without requiring application code changes?", options: ["Faster CPU execution for business logic", "Automatic retries, timeouts, mutual TLS, and traffic observability, handled transparently by the sidecar proxy", "A completely different network protocol replacing TCP", "Elimination of the need for a control plane"], correctIndex: 1, explanation: "A service mesh's sidecar handles cross-cutting reliability and security concerns — retries, timeouts, mTLS, observability — transparently, so application code doesn't need to implement any of it itself." },
                { q: "What is the main risk of setting a service registry's heartbeat/eviction timeout too aggressively short?", options: ["The registry will use too much disk space", "A healthy instance experiencing a transient pause (e.g. a GC pause) can be prematurely evicted and lose traffic even though it recovers immediately after", "It will make DNS resolution faster", "It has no meaningful downside"], correctIndex: 1, explanation: "A very short eviction timeout reacts fast to real failures, but it also risks treating a brief, harmless pause (like a GC pause that delays one heartbeat) as a failure, evicting an instance that was actually still healthy." }
            ]
        }
    })
];
