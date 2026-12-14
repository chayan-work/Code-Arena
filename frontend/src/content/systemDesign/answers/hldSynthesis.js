import { a } from "./util";

// Model answers for the "HLD Synthesis" module.
// § = backtick, ~~~ = code fence.
export const answers = {
    "tradeoffs-and-decision-making": a({
        beginner: [
            `"It depends" on its own is a **non-answer**: it admits that there are trade-offs but gives the interviewer no decision, no reasoning, and no evidence you can actually choose.

It becomes strong when you say **what it depends on, then commit**: "It depends on the read:write ratio and consistency needs. For a 100:1 read-heavy product catalogue where seconds of staleness are fine, I'd choose X because…; if it were a payments ledger I'd choose Y." Name the **decision factors**, state your **assumptions**, **pick** an option, and explain the **cost you're accepting** and when you'd revisit.`,
            `Common axes:

- **Consistency vs availability** (CAP/PACELC): strong vs eventual.
- **Latency vs throughput / cost** (caching, batching, replication).
- **Read-optimised vs write-optimised** designs (normalise vs denormalise, indexes, LSM vs B-tree).
- **Simplicity vs scalability** (monolith vs microservices).
- **SQL vs NoSQL**, **push vs pull** (fan-out), **sync vs async** communication, **build vs buy**, **cost vs redundancy**.

Naming the axis and where your system sits on it is the heart of a strong design answer.`,
            `Because architecture is only "right" **relative to the requirements and numbers**. Stating assumptions (DAU, read:write ratio, latency target, consistency needs, budget) shows your choices are **reasoned, not arbitrary**, lets the interviewer **correct** a wrong assumption early, and makes later trade-offs verifiable ("given the 10K QPS I assumed, a single primary suffices").

Without them, any design can be criticised as "but what if the scale is different?". Write them down and refer back to them.`,
        ],
        intermediate: [
            `Structure the answer as a **balanced, context-based argument**:

1. **Acknowledge the benefits:** independent deploys, team autonomy, targeted scaling, fault isolation.
2. **State the costs:** network failures and latency, distributed data consistency, harder debugging, operational/platform overhead (CI/CD, observability, discovery), and the "distributed monolith" risk with unclear boundaries.
3. **Tie it to context:** team size, domain maturity, scale. For a **small team with an evolving domain**, a **modular monolith** gives speed and simplicity, with clear module boundaries so you can extract services later.
4. **Give the decision and the trigger** to revisit: "I'd start modular, and extract the payment service when it needs independent scaling/compliance or separate team ownership."`,
            `- A **genuine alternative** is a **viable option with real strengths** that you weigh fairly against the chosen one.
  *Example:* "**PostgreSQL** gives ACID transactions, joins and mature tooling; **DynamoDB** gives effortless horizontal scale and predictable latency for key-based access but needs careful access-pattern design and has weaker ad-hoc querying. Given our need for multi-entity transactions at modest scale, I choose Postgres."
- A **strawman** is a deliberately weak option set up to lose.
  *Example:* "We could use NoSQL, but it's unreliable and loses data, so SQL." (False, dismissive, and shows no understanding.)

Interviewers value fair comparison with specific, accurate criteria.`,
            `Treat it as a **normal evolving requirement**, not a trap:

1. **Acknowledge it** and restate the new constraint with numbers ("10× is ~50K QPS peak").
2. **Re-run the numbers** to find the **first bottleneck** (DB writes? cache? single LB?).
3. **Adjust only the affected parts** (add caching/read replicas, shard, queue spikes, scale stateless tier) instead of redesigning everything.
4. State the **new trade-offs** (cost, consistency, complexity) and what you'd **monitor/load test**.

Show the design is **evolvable**: "my API and data model already allow sharding by user id, so this is an incremental change."`,
        ],
        advanced: [
            `Each added region buys **resilience (lower RTO/RPO)** but adds **cost** (duplicate infrastructure, cross-region data transfer), **complexity** (replication, conflict handling, failover testing) and **latency/consistency compromises**.

Quantify "enough":
- Start from **business impact**: cost of downtime per hour × expected outage frequency vs the yearly cost of the DR tier.
- Set **RTO/RPO** targets and pick the cheapest tier meeting them: backup/restore → pilot light → warm standby → active-active.
- Consider **failure probabilities**: multi-AZ covers most failures; a regional outage is rare. A second region captures a big step, a third adds little unless needed for quorum or latency.
- Check the **dependency chain** (a single-region third-party service caps your availability).
- Validate by **drills** and compute composite availability.

The right amount is where marginal risk reduction equals marginal cost.`,
            `Use the same framework (during a partition, choose C or A; PACELC otherwise) but **justify with the cost of being wrong**:

- **Ledger:** an incorrect or double-spent balance is a financial/legal failure, so choose **CP / strong consistency**: synchronous replication, ACID, quorum writes; accept errors/unavailability during a partition ("try again") and higher latency.
- **Like-counter:** being off by a few for seconds is harmless, while downtime hurts engagement; choose **AP / eventual consistency**: async replication, sharded counters, caching; accept stale reads.

Same trade-off, different stakes: say it in terms of the **business consequence** and the **user-visible behaviour** in each case.`,
            `**Example:** choosing **DynamoDB/Cassandra** (infinite scale, high availability) over **PostgreSQL** for an e-commerce **order/inventory** system. "Obviously better" for scale, but the key NFR was **strong consistency and multi-row transactions** (prevent overselling, atomic order + payment state), plus ad-hoc reporting queries. The NoSQL choice would force complex application-level transaction logic and eventual-consistency bugs, while actual traffic (a few hundred TPS) fit comfortably on a single Postgres primary with replicas.

Lesson: the technically "more scalable" option can be wrong when **correctness NFRs dominate and scale is modest**. Always validate options against the actual numbers and NFRs.`,
        ],
        followUps: [
            `**Strong:** stay curious and analytical: "That's a fair concern. What's driving it: consistency, cost, operability? Given that, [X] would handle it better, but we'd pay [Y]. Let me adjust: …" Acknowledge the valid point, restate the criteria, show you can **change your mind with evidence**, or defend with data ("at 5K writes/s, a single primary is fine; I'd revisit at 20K") while staying open.

**Defensive:** insisting you were right, dismissing the alternative, repeating the same argument, or silently caving. Interviewers test whether you can **disagree constructively** and collaborate.`,
            `**Prioritise by impact and risk**: spend time on the **3-4 decisions that most shape the architecture** (data store and consistency, scaling strategy, communication pattern, failure handling), and handle the rest in **one-liners with defaults** ("standard JWT auth, managed Kafka; happy to go deeper").

Technique: **state the decision, the chosen option, and the key reason** in 2-3 sentences, and flag trade-offs only where they're real. Use a **running list** of decisions, ask the interviewer which to explore, keep time checkpoints, and park low-value ones ("out of scope unless you'd like"). Depth where it matters beats shallow coverage of everything.`,
        ],
    }),
};
