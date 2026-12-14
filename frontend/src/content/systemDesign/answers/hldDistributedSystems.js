import { a } from "./util";

// Model answers for the "Distributed Systems Core" module.
// § = backtick, ~~~ = code fence.
export const answers = {
    "distributed-systems-fundamentals": a({
        beginner: [
            `Running on several machines isn't enough (a single app and its DB on two servers is just deployment). A system is **distributed** when **independent nodes that can fail separately coordinate over an unreliable network** to behave like one system, so the hard problems appear: **partial failure** (some nodes die while others live), **no shared memory or clock**, **variable network delay** and **message loss/reordering**.

These make it impossible to know instantly whether a remote node is dead or just slow, and force explicit choices around consistency, ordering and recovery.`,
            `From the "Fallacies of Distributed Computing":

1. **The network is reliable:** packets are dropped, connections reset, switches fail. So you need timeouts, retries and idempotency.
2. **Latency is zero:** cross-AZ/region calls cost ms to hundreds of ms, and chatty designs become slow. Batch calls and keep data close.
3. **Bandwidth is infinite:** large payloads saturate links and cost money; compress, paginate.
4. **The network is secure / topology doesn't change / there is one administrator / transport cost is zero** (also false).

Designing as if these were true is the root of many production incidents.`,
            `Each machine has its own **physical clock that drifts** (even with NTP the error can be milliseconds or more), and clocks can jump backwards when corrected. Two events on different nodes with timestamps 5 ms apart may really have happened in the opposite order.

So wall-clock timestamps can **silently reorder or lose updates** (e.g. last-write-wins). Use **logical clocks** (Lamport, vector clocks), **hybrid logical clocks**, a single **sequencer/consensus log** for ordering, or bounded-uncertainty clocks like **TrueTime**.`,
        ],
        intermediate: [
            `Two generals on opposite sides of an enemy must attack **simultaneously**, but their only communication is by messengers who may be captured. General A sends "attack at dawn"; to be sure B received it, A needs an acknowledgement; B needs to know A received the ack, and so on forever.

It **proves that with unreliable communication you can never reach guaranteed common knowledge** with a finite number of messages. In practice: we accept **probabilistic certainty** (retries, acks, timeouts), design for **idempotency**, and use protocols (consensus, 2PC with recovery) that tolerate uncertainty rather than eliminate it.`,
            `When a request times out, you only know **you didn't get a reply in time**. The remote operation may have **(a) never arrived, (b) executed and the response was lost, or (c) still be running**. They look identical from the caller.

So retrying a non-idempotent operation can **duplicate** it (double charge). The correct handling: treat timeout as "**unknown outcome**": use **idempotency keys**, make operations safe to retry, and/or **query the state** before retrying.`,
            `A **failure detector** is the component that **decides whether a remote node has failed**, usually from heartbeats or timeouts ("no heartbeat for 10 s, so suspect it dead").

In an asynchronous network you **cannot tell a crashed node from a slow or partitioned one**, so every detector must pick a side of a trade-off:

- **Aggressive (short timeout):** detects real failures quickly, but **falsely suspects live nodes** (GC pause, congestion), triggering needless failovers, split-brain risks and load shifts.
- **Conservative (long timeout):** rarely wrong, but **slow to react**, so clients wait on dead nodes and recovery is delayed.

That's why practical detectors are **unreliable** (may be wrong) and algorithms must **tolerate false suspicions** (fencing tokens, epochs, quorums). Improve accuracy with **adaptive timeouts** (phi-accrual detectors, as in Cassandra/Akka), gossip-based or indirect probes (SWIM: ask other nodes to ping the suspect), and multiple signals.`,
        ],
        advanced: [
            `**Raft** uses a **leader and majority quorums**. A candidate wins an election only with votes from a **majority (N/2 + 1)** of nodes; the leader replicates log entries and an entry is **committed** once stored on a majority. With 5 nodes it tolerates 2 failures.

Safety comes from the fact that **any two majorities overlap in at least one node**, so a new leader always includes every committed entry and two leaders can't both commit conflicting values (terms and log-matching rules enforce this). Unreachable nodes simply catch up later. A partitioned minority can't make progress, which preserves consistency.`,
            `Plain NTP gives clocks that are **synchronised only approximately, with unknown error bounds**, so you can't safely order events by timestamp.

**TrueTime** (GPS receivers + atomic clocks in each datacenter) returns an **interval [earliest, latest]** with a **known, small uncertainty bound** (a few ms). Spanner makes the uncertainty explicit: it assigns commit timestamps and **waits out the uncertainty ("commit wait")** before committing, so timestamps are globally ordered and **external consistency** holds. It spends hardware and a few ms of latency to get it.`,
            `Design principles:

- **Per-call timeouts and a total deadline**; **bounded retries with exponential backoff + jitter**, only for **idempotent** calls (pass **idempotency keys** downstream).
- **Circuit breakers and bulkheads** per dependency.
- **Orchestrated saga**: persist a **payment state machine** (§PENDING → AUTHORISED → CAPTURED / FAILED§) in a DB; each step is recorded before and after, so a crashed orchestrator resumes.
- **Compensations** for partial success (void the authorisation if capture fails).
- Treat **timeouts as unknown outcomes**: reconcile by querying the downstream's status.
- Use an **outbox** for events and a **reconciliation job** for anything stuck.`,
        ],
        followUps: [
            `Safe election needs **mutual exclusion on leadership** via quorum and fencing:

1. The old leader must be unable to commit: leadership requires a **majority**, and a minority-side leader **steps down** when it loses heartbeats/quorum.
2. A new leader is elected only with a **majority vote in a higher term/epoch**; each node votes once per term.
3. All writes carry the **epoch / fencing token**; followers and storage **reject writes with an older epoch**, so a paused ex-leader that wakes up can't corrupt state.
4. Leases with bounded clock-drift assumptions are used only for reads/optimisation, not correctness.`,
            `With **200 ms** instead of 2 ms, anything needing a **cross-region round trip** per operation becomes painful (a consensus commit takes ~400 ms+).

Adapt: keep **synchronous coordination within a region**, replicate **asynchronously** across regions; use **region-local leaders/home regions** for each entity; accept **eventual consistency** between regions; batch and pipeline requests; place read replicas and caches near users; use **locality-aware quorums** (majority in one region). Avoid designs with several sequential cross-region calls in a user request path.`,
        ],
    }),

    "consistency-cap-theorem": a({
        beginner: [
            `- **C (Consistency):** every read sees the **most recent write** (linearizability) or an error.
- **A (Availability):** every request to a non-failing node gets a **non-error response** (not necessarily the latest data).
- **P (Partition tolerance):** the system keeps operating despite the network dropping messages between nodes.

The theorem: **when a partition occurs, you must choose between C and A**. It applies only **during a partition**; when the network is healthy you can have both (though the trade-off shows up as latency, see PACELC).`,
            `**Guarantees:** if updates stop, all replicas **eventually converge** to the same value.

**Does not guarantee:** how long convergence takes (no bound), that a read reflects the latest write, **ordering** across replicas, or that two clients see the same value at the same moment. Stale reads, out-of-order observations and temporary conflicts are all allowed. (Stronger variants add guarantees: read-your-writes, monotonic reads, causal.)`,
            `Networks **will** drop or delay messages (switch failure, congested links, GC pauses mimic a partition), and you can't build a distributed system that magically avoids them. Dropping P would mean the system fails or becomes inconsistent whenever the network misbehaves, i.e. only a single-node system avoids partitions.

So in practice the real choice is **CP or AP** *during a partition*. "CA" systems exist only if you accept being a single node or a tightly coupled cluster that stops working on partition.`,
        ],
        intermediate: [
            `With **N replicas**, a write must be acknowledged by **W** replicas and a read must consult **R** replicas. If **W + R > N**, then the **read set and the write set must overlap in at least one replica**, and that replica holds the latest acknowledged write. The read picks the newest version (by version/timestamp) among responses.

Example N=3: W=2, R=2 → overlap guaranteed. Tune: W=N, R=1 (fast reads, slow/fragile writes); W=1, R=N (fast writes). Caveats: it gives strong-ish consistency only with proper version resolution; sloppy quorums, concurrent writes and failed partial writes still need care.`,
            `**PACELC:** *if there is a **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency.*

It extends CAP because even with no partition, keeping replicas strongly consistent needs **coordination (round trips)**, which costs latency. Examples: Dynamo/Cassandra are PA/EL (favour availability and low latency), traditional banking databases are PC/EC, and MongoDB defaults to PA/EC-ish depending on settings. It describes the **everyday** trade-off.`,
            `- **Strong (linearizable):** all clients see one up-to-date order. Right for **money, inventory counts, unique usernames, locks**.
- **Causal:** if event B was caused by A, everyone sees A before B (e.g. a reply after the comment it answers); unrelated events can appear in any order. Right for **comments/chat threads, collaborative apps**.
- **Read-your-writes:** after **you** write, **your** subsequent reads see it (others may not yet). Right for **profile edits, posting then seeing your own post**.

Weaker models cost less latency and give higher availability; choose the weakest that keeps the user experience correct.`,
        ],
        advanced: [
            `Classify **endpoints by the cost of being wrong**, then pick per endpoint:

- **Checkout/payment/inventory decrement → CP** (strong consistency; may return "try again" during a partition).
- **Product browsing, search, recommendations → AP** (cached/replicated, may be stale).
- **Cart → AP with merge** (never lose items, reconcile later).
- **Likes/views → AP/eventual**.

Implement with **per-operation consistency levels** (quorum reads for checkout; local reads for browsing) or separate data stores. Justify to stakeholders in business terms: "stale search results cost nothing; double-selling the last item costs a refund and trust," and show the user-visible failure mode of each.`,
            `With **W=1** both clients' writes are acknowledged by *different* replicas, so the replicas **diverge** (siblings). The system must **detect and reconcile**:

- It tracks causality with **vector clocks/version vectors**; if neither version descends from the other, they are **concurrent siblings**.
- On a later read (read repair) or background anti-entropy, the coordinator sees multiple versions and either applies a **policy** (last-write-wins by timestamp: simple but lossy) or returns **all siblings to the application** to merge (shopping cart union), then writes the merged value back.

Anti-entropy (Merkle trees) and hinted handoff help replicas converge.`,
            `Spanner offers **external consistency (strong) across regions** by running **Paxos** replication per shard (majority quorum, so it survives a minority of failures) and using **TrueTime** with commit-wait for globally ordered timestamps.

What it spends: **latency** (each write needs a cross-region quorum round trip and commit wait), **specialised hardware** (atomic clocks/GPS), and cost. It's CP: during a partition the minority side can't commit, but Google's network is engineered so partitions are rare, making it "effectively available" (5+ nines). So it's not breaking CAP; it makes partitions very unlikely and pays latency to stay consistent.`,
        ],
        followUps: [
            `Without a majority, **no side can safely make progress**, so a CP/quorum system should **refuse writes (and strongly consistent reads)** on the minority sides: return errors/unavailable. Allowing writes would risk divergent histories ("split brain").

Optional degradations: serve **stale read-only** data (explicitly marked) if the product tolerates it, or allow **sloppy quorum + hinted handoff** in AP systems like Dynamo (but then you accept conflicts). Clients should retry with backoff and surface a clear error.`,
            `With **reads 100× writes**, optimise the common path: choose **R=1 (or low R)** for fast, cheap reads and a **higher W** (e.g. W=N or a majority) so writes carry the cost of coordination, still satisfying **W + R > N**. With N=3: R=1, W=3 (but writes then fail if any replica is down, so consider R=2, W=2 as a balanced default).

Also add **caching** and read replicas, since reads dominate. Trade-off: write availability vs read speed.`,
        ],
    }),

    "replication-and-sharding": a({
        beginner: [
            `- **Replication** keeps **copies of the same data** on several nodes. It gives **availability** (failover), **durability**, and **read scaling**.
- **Sharding (partitioning)** **splits the data** so each node holds a **subset**. It gives **write and storage scaling** beyond one machine.

They're complementary: shard for capacity, then replicate each shard for resilience. Replication does not increase write capacity; sharding alone doesn't protect against node loss.`,
            `**Replication lag** is the delay between a write on the primary and its appearance on a replica. It exists with **asynchronous replication**, where the primary acknowledges before replicas have applied the change, so replicas can serve **stale reads** (e.g. you save a profile but the next page load, served by a lagging replica, shows the old one).

With **synchronous** replication the primary waits for replicas before acknowledging, so replicas are up to date, at the price of higher write latency and lower availability. Mitigate async lag with read-your-writes routing (read from primary for recent writers).`,
            `1. **Range-based:** contiguous key ranges per shard. Good for range queries; **downside: hotspots** (e.g. monotonically increasing keys hit the last shard).
2. **Hash-based:** shard = hash(key) mod N or on a ring. Even distribution; **downside: range queries scatter across all shards**, and resharding is costly (without consistent hashing).
3. **Directory / lookup-based:** a mapping service says which shard holds each key. Flexible; **downside: the directory is an extra hop and a single point of failure/bottleneck**.

(Geo-based sharding is another option, with uneven load.)`,
        ],
        intermediate: [
            `With §shard = hash(key) % N§, changing **N** changes the result for almost **every key**: going from 4 to 5 nodes remaps ~80% of keys. All those keys must move between nodes (a huge data migration), and for a cache it effectively **flushes everything**, causing a stampede on the DB.

That makes elasticity (autoscaling) and node failure handling very disruptive. Consistent hashing or fixed slots avoid it.`,
            `Nodes and keys are hashed onto a **ring**; a key belongs to the **next node clockwise**. When a node is added it takes over only the **arc between itself and its predecessor**, so only keys in that arc (about **K/N** of all keys) move, from one neighbour. Other keys stay put. Removing a node similarly hands its range to its successor.

This keeps rebalancing proportional to the capacity added, not to the whole dataset.`,
            `A **hot shard** is a shard receiving a disproportionate share of traffic or data, becoming a bottleneck while others are idle.

It happens even with a good key choice because **access isn't uniform**: a celebrity user, a viral item, a big tenant, or time-skewed keys (everything for "today"). Also **a few very large entities** concentrate load. Fixes: add a salt/suffix to split a hot key, cache the hot entity, dedicate shards to big tenants, or split shards.`,
        ],
        advanced: [
            `With plain consistent hashing, a few random points per node give **uneven load** (some nodes own much bigger arcs) and when a node fails **all its load moves to one neighbour**.

**Virtual nodes** place each physical node at **many points (e.g. 100-256 tokens)** on the ring, so the load is **statistically even**, a failed node's data is **spread across many nodes**, and adding a node takes small slices from many nodes (fast, parallel rebalancing). You can also give bigger machines more vnodes (weighted capacity).`,
            `| | Leader-follower | Multi-leader | Leaderless |
|---|---|---|---|
| Writes | One leader only | Any leader (usually per region) | Any replica (quorum) |
| Write availability | Lost until failover | High, writes continue per region | Highest, tolerates node failures |
| Conflicts | None (single writer) | **Possible; need resolution** | **Possible; versioning, read repair** |
| Example | PostgreSQL, MySQL | Multi-region setups, CouchDB | Cassandra, Dynamo |

Choose leader-follower for simplicity and strong consistency; multi-leader for multi-region write locality; leaderless for maximum availability and tunable consistency.`,
            `Zero-downtime resharding (online):

1. **Add new shards** and define the new mapping (e.g. more hash slots or a new ring).
2. **Snapshot/backfill** the moving ranges to the new shards while the old ones continue to serve.
3. **Dual-write** (or stream changes via CDC/binlog) so new shards catch up with live writes.
4. **Verify** consistency (counts, checksums).
5. **Cut over** per slice: flip the routing (directory/config) for that range, with a short write fence or retry on moved keys; keep old data for rollback.
6. **Clean up** the old copies later.

Do it **incrementally, one small range at a time**, throttled, with a rollback plan; use a routing layer/proxy so apps are unaware (Vitess, Citus style).`,
        ],
        followUps: [
            `Monitor **per-shard** (not just aggregate) metrics:

- **Request rate (QPS), latency percentiles (p99), CPU, memory, disk I/O, connections** and **storage size** per shard.
- **Skew indicators:** ratio of max to median load, top-N hot keys (sampled), queue depth, lock contention, replication lag.
- **Error and timeout rates** per shard.

Alert when one shard deviates from the fleet (e.g. 3× median), and track trends so you can **split or rebalance proactively** before a saturated shard causes an outage.`,
            `Surviving a whole data centre needs **cross-DC (or cross-region) replication** with **failover**:

- Replicate each shard to at least one other **DC/region** (synchronous within a region, typically **asynchronous across regions** for latency, accepting small data loss RPO, or synchronous/quorum across 3 DCs for zero loss at higher latency).
- Use **quorum spanning ≥3 failure domains** (e.g. 2 of 3 regions) so a DC loss doesn't lose majority.
- Automate **failover and leader election**, run **DR drills**, and define **RPO/RTO** targets.
- Ensure capacity: the surviving DCs must absorb the load.`,
        ],
    }),

    "distributed-locks": a({
        beginner: [
            `§synchronized§ locks an object's **monitor inside one JVM**. Two service instances are **different processes (often on different machines)** with separate memory, so they can't see each other's monitors; both would enter the "critical section" simultaneously.

You need a lock whose state lives in a **shared external system** (Redis, ZooKeeper/etcd, or a database row/advisory lock) that all instances coordinate through.`,
            `The **TTL** makes the lock **expire automatically** if the holder crashes, hangs or is partitioned before releasing it. Without it, a dead process would hold the lock forever and block everyone (a deadlock). The TTL must be chosen **longer than the operation's normal duration** (with a renewal/heartbeat for long tasks), because expiry while still working allows two holders at once.`,
            `Without an expiry, **any failure of the holder (crash, network loss, a bug that skips release) leaves the lock held forever**. Every other client waits indefinitely, a service-wide stall requiring manual intervention. Also, a lost connection can leave an orphan lock. Leases (locks with TTL) trade that failure mode for a different one: the lock may expire while the holder is still alive, so you need fencing for safety.`,
        ],
        intermediate: [
            `**Redlock** (proposed by the Redis author) acquires a lock on **N independent Redis masters (typically 5)**:

1. Get the current time; try to §SET key token NX PX ttl§ on each node sequentially with short per-node timeouts.
2. The lock is acquired only if **a majority (≥3 of 5)** succeeded **and** the total elapsed time is less than the TTL (remaining validity = TTL − elapsed − drift).
3. On failure, release on all nodes.

A **majority** is needed so that a single node crash or failover (where an acquired lock could be lost from a replica) cannot let two clients both believe they hold the lock; any two majorities overlap.`,
            `Martin Kleppmann argued that Redlock is **unsafe for correctness**, as it relies on **timing assumptions** (bounded network delay, process pauses and clock drift). A client can be **paused (GC, VM stall)** after acquiring the lock, the lock expires, another client acquires it, and then the first resumes and **writes anyway**, believing it still holds the lock. Clock jumps on Redis nodes can also expire locks early.

His conclusion: Redlock is fine for **efficiency** (avoiding duplicate work), but for **correctness** you need **fencing tokens** and a consensus-based system (ZooKeeper/etcd).`,
            `Each time the lock is granted the lock service issues a **monotonically increasing number (fencing token)**. The client passes the token with every write to the protected resource, and the **resource remembers the highest token seen and rejects any request with a lower one**.

If client A pauses, its lock expires and client B gets a higher token and writes, then when A wakes and sends its old token the resource **rejects it**, so stale holders can't corrupt state. The check must be enforced **at the resource**.`,
        ],
        advanced: [
            `- **ZooKeeper/etcd ephemeral node (or lease):** the lock is tied to the client's **session/lease**; it is released when the client **disconnects or its session times out**, detected via heartbeats through a **consensus (Zab/Raft) cluster**. You get **ordered, linearizable** state, and a monotonic **zxid/revision** usable as a **fencing token**. Waiters use watches (efficient). It's stronger but slower and more operationally heavy.
- **Redis TTL lock:** released when the **TTL expires or the owner deletes it**; a single Redis (with async replication) can lose the lock on failover, no built-in fencing, and it relies on timing. Fast and simple; fine for efficiency locks.`,
            `When the protected work has an **unpredictable duration**, a fixed TTL is either too short (lock lost mid-work) or too long (slow recovery after a crash).

Strategy:
- Use a **lease with a heartbeat (watchdog)** that extends the TTL while the holder is alive, so it expires quickly only if the holder dies.
- Add **fencing tokens** so work done after losing the lease is rejected.
- Make operations **idempotent and resumable**, with a **maximum overall deadline**.
- Break the work into **smaller locked steps** (chunking) where possible.
- Prefer **ZooKeeper/etcd sessions** (which tie to liveness) for long operations.`,
            `If the third-party resource can't check tokens, **move the check into something you control**:

- Put a **gateway/proxy or an intermediate service** in front that checks the token, and funnel all calls to the third party through it.
- Use an **optimistic concurrency mechanism** the API already supports (**ETags, If-Match, version numbers**, conditional updates).
- Make calls **idempotent** with idempotency keys.
- Keep a **local ledger** (DB with a unique constraint on the operation/token) and only call the third party when you've successfully recorded the token transition.
- Otherwise reduce the window: short operations, renewal, and **reconciliation** to detect and repair double effects.`,
        ],
        followUps: [
            `It depends on what the lock protects:

- **Correctness-critical** (money, uniqueness): **fail closed**: block/retry with backoff, then fail the request. Proceeding without the lock risks corruption.
- **Efficiency-only** (avoid duplicate work, cache refresh): **fail open**: proceed without the lock; duplicates are acceptable.

Add timeouts, circuit breakers and alerting, and design so the **underlying resource still has its own protection** (unique constraints, conditional writes) as a last line of defence.`,
            `You must enforce safety with whatever **atomic primitive** the external system offers: **conditional operations** (If-Match/ETag, compare-and-set, version fields), **idempotency keys**, or a unique-constraint ledger in **your own DB**.

Pass the token (or version) through, use a **proxy/anti-corruption layer** that you own and can fence, and run **reconciliation** with the external system's source of truth. Where none of these exist, minimise overlap (short TTL + heartbeat) and accept and detect residual risk.`,
        ],
    }),

    "idempotency": a({
        beginner: [
            `An operation is **idempotent** if applying it **once or many times produces the same resulting state** (and the effect isn't repeated). Formally f(f(x)) = f(x) with respect to system state.

Examples: "set status = SHIPPED", "delete item 42" (idempotent), vs "add $10 to balance" or "create new order" (not idempotent). It is about **state effects**, not identical responses (a second delete may return 404).`,
            `**Naturally idempotent:** GET, HEAD, OPTIONS, PUT (replace with the same representation), DELETE. **Not:** POST (each call typically creates something new), and PATCH may not be.

POST needs extra work because the server can't tell a **legitimate second request** from a **retry** of the first. The usual fix is an **Idempotency-Key** header recorded server-side, so repeats return the original result instead of repeating the action.`,
            `Only the **client knows** whether two requests are the **same logical operation (a retry)** or two different ones. The client generates one key per intended operation and **reuses it on every retry**. If the server generated it, a retry after a lost response would get a **new** key and be treated as new, defeating the purpose (the client never received the first key).

Also, generating on the client allows the key to survive client crashes if persisted before sending.`,
        ],
        intermediate: [
            `When a request **times out**, the client doesn't know whether the operation executed (the response was lost), never arrived, or is still running. If it **retries a non-idempotent operation** (charge card, create order), it may **execute twice**: a double charge or duplicate order.

Not retrying risks losing a legitimate operation. The way out is to make the operation **idempotent** so the retry is safe, or to check the state before retrying.`,
            `Use a **unique constraint** on (client/tenant, idempotency key) and an **atomic insert-first** approach:

1. §INSERT§ the key with status §IN_PROGRESS§ and request hash: the **unique constraint makes concurrent retries collide**; only one insert wins.
2. The winner performs the operation (ideally in the **same DB transaction** as the business write) and updates the row with status §COMPLETED§ and the **stored response**.
3. The loser sees the existing row: if COMPLETED → return the stored response; if IN_PROGRESS → return **409/425** or wait briefly.

Avoid "check then insert" in application code, which races. In Redis, use §SET key value NX EX ttl§.`,
            `**Usually yes**, because PUT **replaces** the resource with the same representation, so repeating it ends in the same state.

**Counter-examples:** a PUT whose server logic has **side effects** (sends an email, increments a version, appends an audit row, charges something on each call), or a PUT that depends on a **read-modify-write with concurrent updates** (a retry overwriting someone else's newer change: lost update). Also PUT with a **server-generated field** (updated timestamp) changes state slightly. Use **ETag/If-Match** to avoid overwriting newer data.`,
        ],
        advanced: [
            `Exactly-once delivery is impossible in the general case, but **at-least-once delivery + idempotent processing = effectively-once processing**.

The broker may redeliver after crashes, timeouts or rebalances (at-least-once guarantees no loss). The consumer **dedupes using a unique message/event id** (processed-events table with a unique constraint, in the same transaction as the side effect) or uses naturally idempotent operations (upsert, set-state). So duplicates arrive but have **no extra effect**, and you avoid the heavy machinery of distributed transactions.`,
            `Use a **saga / durable workflow with idempotent steps**:

1. Generate **one operation id** for the whole workflow and pass it to both services as the idempotency key.
2. **Service A** debits the wallet idempotently (unique operation id) and, **in the same transaction**, writes an **outbox event** "WalletDebited(opId)".
3. The outbox relay publishes it; **Service B** consumes **idempotently** (dedupe by opId) and sends the notification. Retries are safe.
4. If B never confirms, the orchestrator/reconciler **retries B** (or compensates A with an idempotent credit).
5. Track the state (§DEBITED → NOTIFIED§) so a crash resumes from the right step.

Partial failure becomes "eventually completes or compensates", never half-done silently.`,
            `Retain a key **at least as long as any client could plausibly retry** the same request, usually **24 hours to several days** (longer for async/batch clients), and document it.

- **Too short:** a late retry looks new and **executes twice** (double charge).
- **Too long:** the key store grows unbounded (cost/performance) and a client reusing keys (a bug) is blocked for longer; very long retention rarely adds safety.

Complement the key with a **business-level uniqueness** constraint (e.g. unique order reference) so even an expired key can't create a duplicate.`,
        ],
        followUps: [
            `Return a response that says "**in progress**" rather than starting a second execution: typically **409 Conflict** (or **425/202 with a Retry-After**) so the client waits and retries later and then receives the stored final response.

Alternatives: **block briefly** (long poll) until the first completes, and return its result. Never run the operation again. The IN_PROGRESS marker should have a **timeout** so a crashed first attempt doesn't block retries forever (then allow takeover safely, using the operation's own idempotency).`,
            `The key must identify **the intent, not the item**. Two deliberate purchases of the same item need **different idempotency keys** (a new key per user action, e.g. generated when the user taps "Buy"), while retries of the *same tap* reuse that key.

The server should therefore **never derive the key from the request content alone** (item id would block the second purchase), or if it does, include something that distinguishes intent (a client-generated nonce, cart/checkout id). Reject the same key with a **different payload** (error) to catch misuse.`,
        ],
    }),
};
