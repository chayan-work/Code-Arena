import { a } from "./util";

// Model answers for the "Interview Mastery" module (the end-to-end method).
// § = backtick, ~~~ = code fence.
export const answers = {
    "end-to-end-design-method": a({
        beginner: [
            `The ten-step flow (names may vary slightly, but the order is the point):

1. **Clarify the problem** and restate it.
2. **Requirements** (functional + non-functional) and scope (MoSCoW).
3. **Capacity estimation** (QPS, storage, bandwidth).
4. **High-level architecture** (components and data flow).
5. **API design.**
6. **Data model / database design.**
7. **Scaling** (caching, replication, sharding, queues).
8. **Failure scenarios and reliability** (single points of failure, retries, DR).
9. **Trade-offs** (state alternatives and why).
10. **LLD / detailed design drill-down** of one or two components, then wrap-up/evaluation.

Each step feeds the next: requirements drive numbers, numbers drive architecture and scaling choices.`,
            `Because architecture is only "right" **relative to requirements and scale**. Jumping to boxes and databases risks **solving the wrong problem**, wasting time on features that aren't needed, and missing the constraints (latency, consistency, scale) that decide the design.

Starting with requirements also **shows maturity** (interviewers grade this), lets you **limit scope to fit 45 minutes**, produces **assumptions you can defend**, and gives you measurable criteria (p99 latency, availability) to justify every later decision.`,
            `A reasonable 45-minute budget:

- **Requirements and scope:** 5 min.
- **Capacity estimation:** 3-5 min.
- **High-level design (components, API, data model):** 10-12 min.
- **Deep dive on one or two components (scaling, data, LLD):** 12-15 min.
- **Failure scenarios and trade-offs:** 5-6 min.
- **Wrap-up/Q&A buffer:** 2-3 min.

Adapt as the interviewer steers you, and watch the clock, with checkpoints at ~10, ~25 and ~40 minutes.`,
        ],
        intermediate: [
            `Estimation turns requirements into **numbers that choose the architecture**. Example: for a feed system, estimating **500 average / 2,000 peak read QPS and 1 TB/year** shows one relational primary with a Redis cache and a read replica is enough, so you **don't need sharding yet**. If instead you find **200K peak writes/s**, a single primary can't cope, so you pick a **partitioned, write-optimised store behind Kafka**.

It also exposes read-vs-write dominance (decides whether to invest in caching), storage growth (object storage vs DB) and bandwidth (CDN). Use it to justify later choices ("given 2K QPS, X suffices").`,
            `**Follow them, but stay in control:** treat the interviewer's steering as a **signal of what they want to evaluate**. Acknowledge it ("Sure, let me go deeper on that"), **briefly note what you're skipping** and how it would be handled ("I'll defer the API details; they follow the usual REST pattern"), and **dive into the requested area** with the same rigour (requirements for that part, numbers, trade-offs).

At natural points, **offer to return** to the remaining steps. Never insist on your script when the interviewer redirects; the goal is to demonstrate your skills where they care.`,
            `Choose components that are **most central, risky or interesting** for this problem, and where **design details matter**: the core algorithm or data structure, a tricky consistency or concurrency piece, or something the interviewer has probed.

For example, in a ride-sharing design: the **geo-index and matching** (not the login service); in a chat app: **message delivery and ordering**; for a booking system: **double-booking prevention**. Pick 1-2, ask "**Which part would you like me to drill into?**" if unsure, and show classes/interfaces, key APIs, data structures and failure handling.`,
        ],
        advanced: [
            `**20-minute phone screen:** compress aggressively: ~3 min requirements/assumptions, ~2 min rough estimates, ~7 min a **single high-level diagram** with the main flow, data model and API in one pass, ~6 min **one deep dive** or key trade-off, ~2 min failures/summary. Skip detailed LLD and exhaustive scaling, **state assumptions up front** and say what you'd cover with more time.

**60-minute onsite:** keep the full ten steps with more depth: richer estimation, API and schema detail, **two deep dives** (including LLD), thorough failure and trade-off discussion, and time for the interviewer's follow-ups. The method is the same; what changes is **depth and how many components get a drill-down**.`,
            `**Just listing pros and cons** ("SQL is consistent but harder to scale; NoSQL scales but is eventually consistent") shows knowledge but **no judgement**.

**A convincing trade-off** ties the options to **the requirements and numbers**, **makes a recommendation**, **states the cost you accept** and **what would change your mind**: "Given a 100:1 read-heavy workload and tolerance for seconds of staleness, I choose cache-aside with Redis over read-through consistency. We accept occasional stale reads and a stampede risk, mitigated with TTL jitter and request coalescing; if the product required read-your-writes everywhere, I'd route those reads to the primary."

Decisions, reasons, costs and triggers: that's the structure.`,
            `Recover **calmly and openly**: **say it** ("I realise I assumed X; let me re-check scope with you"), **ask or confirm** the corrected requirement, identify **which parts of the design are affected**, **keep what still holds**, and adjust only the impacted components, stating the new trade-off.

Don't hide the mistake or restart from scratch unless truly necessary. A quick re-plan with revised time allocation ("I'll compress estimation and focus on the changed requirement") shows adaptability, which interviewers rate highly. Fix the cheapest high-impact things first.`,
        ],
        followUps: [
            `Under severe pressure I'd cut **detailed capacity estimation** (or reduce it to one line of rough numbers), not requirements or trade-offs. Reason: requirements define the problem, and trade-offs/failure handling show judgement; a coarse estimate ("tens of thousands of QPS, terabytes of data") is usually enough to justify the architecture. (Typically cut: exhaustive API detail, a second deep dive, or secondary components.)

The step to *never* cut is clarifying requirements, because everything else depends on it.`,
            `**Say it explicitly**: name the shortcut and the reason, then describe what you'd do with more time.

Examples: "Given time, I'll assume a single region and skip multi-region DR; with more time I'd add async cross-region replication and discuss failover RTO/RPO." Or "I'm choosing a simple counter for IDs here; at larger scale I'd use a range-allocation service." This shows you **know the proper solution**, are consciously prioritising, and invites the interviewer to redirect you if they want that part.`,
        ],
    }),
};
